import { Inject } from '@nestjs/common';
import { CommandHandler, EventBus, type ICommandHandler } from '@nestjs/cqrs';
import type { SessionResponse } from '@planici/schemas';
import { PasswordHasher } from '@shared/crypto/password.hasher.js';
import {
  EmailTakenError,
  InvalidTokenError,
  PrivacyOutdatedError,
  SlugTakenError,
  TermsOutdatedError,
} from '@modules/auth/domain/errors/auth.errors.js';
import {
  LEGAL_VERSIONS,
  type LegalVersions,
} from '@modules/legal/ports/legal-versions.js';
import { UserRegisteredEvent } from '@modules/auth/domain/events/auth.events.js';
import { Email } from '@modules/auth/domain/value-objects/email.vo.js';
import { Password } from '@modules/auth/domain/value-objects/password.vo.js';
import { Slug } from '@modules/auth/domain/value-objects/slug.vo.js';
import {
  type ConsentData,
  type GoogleIdentityData,
  USER_REPOSITORY,
  type UserRepository,
} from '../../ports/repositories/user.repository.js';
import {
  GOOGLE_VERIFIER,
  type GoogleVerifier,
} from '../../ports/services/google-verifier.js';
import { SessionFactory } from '../../ports/services/session.factory.js';
import {
  TOKEN_SERVICE,
  type TokenService,
} from '../../ports/services/token.service.js';
import { RegisterUserCommand } from './register-user.command.js';

@CommandHandler(RegisterUserCommand)
export class RegisterUserHandler implements ICommandHandler<RegisterUserCommand> {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
    @Inject(GOOGLE_VERIFIER) private readonly google: GoogleVerifier,
    private readonly hasher: PasswordHasher,
    private readonly sessions: SessionFactory,
    private readonly events: EventBus,
    @Inject(LEGAL_VERSIONS) private readonly versions: LegalVersions,
  ) {}

  async execute(command: RegisterUserCommand): Promise<SessionResponse> {
    const { payload, context } = command;

    const email = Email.create(payload.email);
    const slug = Slug.create(payload.slug);

    // SPEC-0013 §6: before the proof, e-mail and slug checks, so the person
    // fixes it on the acceptance step without losing what they entered
    if (payload.consent.termsVersion !== this.versions.terms) {
      throw new TermsOutdatedError();
    }
    if (payload.consent.privacyVersion !== this.versions.privacy) {
      throw new PrivacyOutdatedError();
    }

    let passwordHash: string | null = null;
    let identity: GoogleIdentityData | undefined;

    if (payload.provider === 'email') {
      // the address must be the one the code was sent to
      const verifiedEmail = await this.tokens.verifyEmailVerificationToken(
        payload.emailVerificationToken,
      );
      if (verifiedEmail !== email.value) throw new InvalidTokenError();

      passwordHash = await this.hasher.hash(
        Password.create(payload.password).expose(),
      );
    } else {
      const account = await this.google.verify(payload.idToken);
      if (account.email !== email.value) throw new InvalidTokenError();

      identity = {
        providerAccountId: account.providerAccountId,
        email: account.email,
      };
    }

    if (await this.users.emailExists(email.value)) throw new EmailTakenError();
    if (await this.users.slugExists(slug.value)) throw new SlugTakenError();

    const user = await this.users.create(
      {
        email: email.value,
        slug: slug.value,
        name: payload.name,
        surname: payload.surname,
        passwordHash,
        emailVerified: true,
        createdCountry: context.country,
      },
      this.consentRows(command),
      identity,
    );

    this.events.publish(
      new UserRegisteredEvent(user.id, user.email, user.name),
    );

    return this.sessions.issue(user, context);
  }

  /**
   * For a traceable record of the acceptance
   * */
  private consentRows(command: RegisterUserCommand): ConsentData[] {
    const { consent } = command;
    const base = {
      acceptedAt: new Date(consent.acceptedAt),
      ip: command.context.ip,
      userAgent: command.context.userAgent,
    };

    // each document stores its own version (SPEC-0013 R5); marketing has
    // no version of its own and keeps the Terms one (§9 Q13)
    return [
      {
        ...base,
        version: consent.termsVersion,
        document: 'terms_of_service',
        granted: true,
      },
      {
        ...base,
        version: consent.privacyVersion,
        document: 'privacy_policy',
        granted: true,
      },
      {
        ...base,
        version: consent.termsVersion,
        document: 'marketing',
        granted: consent.marketingOptIn,
      },
    ];
  }
}
