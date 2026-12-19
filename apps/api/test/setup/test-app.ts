import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Pool } from 'pg';
import { AppModule } from '@src/app.module.js';
import {
  MAILER,
  type Mailer,
  type MailMessage,
} from '@modules/mail/mail.service.js';
import { DomainExceptionFilter } from '@shared/http/domain-exception.filter.js';
import { applyTrustedCallers } from '@shared/http/trusted-callers.js';
import {
  GOOGLE_VERIFIER,
  type GoogleVerifier,
} from '@modules/auth/ports/services/google-verifier.js';
import { inject } from 'vitest';
import { PG_POOL } from '@src/database/database.constants.js';
import {
  RECORD_HISTORY_READER,
  type RecordHistoryReader,
} from '@modules/forms/ports/record-history.reader.js';
import {
  CLIENT_HISTORY_READER,
  type ClientHistoryReader,
} from '@modules/clients/ports/client-history.reader.js';
import {
  SERVICE_HISTORY_READER,
  type ServiceHistoryReader,
} from '@modules/services/ports/service-history.reader.js';
import { CLIENT_CONSENT_VERSION } from '@modules/clients/ports/client-consent-version.js';
import {
  LEGAL_VERSIONS,
  type LegalVersions,
} from '@modules/legal/ports/legal-versions.js';
import {
  SYSTEM_FIELD_PRESENCE,
  type SystemFieldPresence,
} from '@modules/forms/ports/system-field-presence.js';

// captura o e-mail enviado
export class CapturingMailer implements Mailer {
  readonly sent: MailMessage[] = [];

  async send(message: MailMessage): Promise<void> {
    this.sent.push(message);
  }

  lastTo(email: string): MailMessage | undefined {
    return [...this.sent].reverse().find((message) => message.to === email);
  }

  // envio pelo event bus pro código HTTP chegar antes do e-mail
  async waitFor(
    email: string,
    { timeoutMs = 2_000 }: { after?: number; timeoutMs?: number } = {},
  ): Promise<MailMessage> {
    const deadline = Date.now() + timeoutMs;

    while (Date.now() < deadline) {
      const message = this.lastTo(email);
      if (message) return message;

      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    throw new Error(`No mail to ${email} within ${timeoutMs}ms`);
  }

  clear(): void {
    this.sent.length = 0;
  }
}

export type TestContext = {
  app: INestApplication;
  mailer: CapturingMailer;
  pool: Pool;
  truncate: () => Promise<void>;
  close: () => Promise<void>;
};

export type TestAppOptions = {
  // replaces the SystemFieldPresence provider (the zero adapter runs when omitted)
  systemFieldPresence?: SystemFieldPresence;
  // replaces the RecordHistoryReader provider; the real adapter runs when omitted
  recordHistory?: RecordHistoryReader;
  // replaces the ClientHistoryReader provider (SPEC-0004 R7); the appointments adapter runs when omitted
  clientHistory?: ClientHistoryReader;
  // replaces the ServiceHistoryReader provider (SPEC-0005 R7); the appointments adapter runs when omitted
  serviceHistory?: ServiceHistoryReader;
  // replaces the current consent text version (SPEC-0004 R12); the shared constant applies when omitted
  consentTextVersion?: string;
  // replaces the current legal document versions (SPEC-0013 P-1); the shared LEGAL_VERSIONS apply when omitted
  legalVersions?: LegalVersions;
  // the TRUSTED_CALLERS value applied as `trust proxy` (SPEC-0009 P-5); 'loopback' when omitted
  trustedCallers?: string;
  // replaces the GoogleVerifier provider (SPEC-0011 AC-0011-28); the real verifier runs when omitted
  googleVerifier?: GoogleVerifier;
};

export async function createTestApp(
  options: TestAppOptions = {},
): Promise<TestContext> {
  const mailer = new CapturingMailer();
  const expectedUrl = inject('testDatabaseUrl');

  if (
    process.env.NODE_ENV !== 'test' ||
    !expectedUrl ||
    process.env.DATABASE_URL !== expectedUrl
  ) {
    throw new Error('Test app required the provisioned E2E database');
  }

  const builder = Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(MAILER)
    .useValue(mailer);

  if (options.recordHistory) {
    builder
      .overrideProvider(RECORD_HISTORY_READER)
      .useValue(options.recordHistory);
  }

  if (options.systemFieldPresence) {
    builder
      .overrideProvider(SYSTEM_FIELD_PRESENCE)
      .useValue(options.systemFieldPresence);
  }

  if (options.clientHistory) {
    builder
      .overrideProvider(CLIENT_HISTORY_READER)
      .useValue(options.clientHistory);
  }

  if (options.serviceHistory) {
    builder
      .overrideProvider(SERVICE_HISTORY_READER)
      .useValue(options.serviceHistory);
  }

  if (options.consentTextVersion) {
    builder
      .overrideProvider(CLIENT_CONSENT_VERSION)
      .useValue(options.consentTextVersion);
  }

  if (options.legalVersions) {
    builder.overrideProvider(LEGAL_VERSIONS).useValue(options.legalVersions);
  }

  if (options.googleVerifier) {
    builder.overrideProvider(GOOGLE_VERIFIER).useValue(options.googleVerifier);
  }

  const moduleRef = await builder.compile();

  const app = moduleRef.createNestApplication();
  app.setGlobalPrefix('v1');
  app.useGlobalFilters(new DomainExceptionFilter());
  applyTrustedCallers(app, options.trustedCallers ?? 'loopback');
  await app.init();

  const pool = app.get<Pool>(PG_POOL);

  const truncate = async () => {
    await pool.query(
      'truncate table users, user_identities, user_consents, email_verifications, password_reset_tokens, refresh_tokens, login_attempts, tenant_memberships, tenants restart identity cascade',
    );
    mailer.clear();
  };

  return {
    app,
    mailer,
    pool,
    truncate,
    close: () => app.close(),
  };
}

export function codeFrom(message: MailMessage | undefined): string {
  const match = /\b(\d{6})\b/.exec(message?.text ?? '');
  if (!match?.[1])
    throw new Error(`No verification code in: ${message?.text ?? '<no mail>'}`);

  return match[1];
}

export function resetTokenFrom(message: MailMessage | undefined): string {
  const match = /reset-password\?token=([^\s"]+)/.exec(message?.text ?? '');
  if (!match?.[1])
    throw new Error(`No reset token in: ${message?.text ?? '<no mail>'}`);

  return decodeURIComponent(match[1]);
}
