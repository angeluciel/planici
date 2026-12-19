import { Module } from '@nestjs/common';
import { ConfirmEmailChangeHandler } from './commands/confirm-email-change/confirm-email-change.handler.js';
import { ConfirmEmailChangeHttpController } from './commands/confirm-email-change/confirm-email-change.http.controller.js';
import { RequestEmailChangeHandler } from './commands/request-email-change/request-email-change.handler.js';
import { RequestEmailChangeHttpController } from './commands/request-email-change/request-email-change.http.controller.js';
import { UpdatePhoneHandler } from './commands/update-phone/update-phone.handler.js';
import { UpdatePhoneHttpController } from './commands/update-phone/update-phone.http.controller.js';
import { UpdatePreferencesHandler } from './commands/update-preferences/update-preferences.handler.js';
import { UpdatePreferencesHttpController } from './commands/update-preferences/update-preferences.http.controller.js';
import { UpdateProfileHandler } from './commands/update-profile/update-profile.handler.js';
import { UpdateProfileHttpController } from './commands/update-profile/update-profile.http.controller.js';
import { SendEmailChangeCodeHandler } from './event-handlers/send-email-change-code.handler.js';
import { SendEmailChangedNoticeHandler } from './event-handlers/send-email-changed-notice.handler.js';
import { EMAIL_CHANGE_REPOSITORY } from './ports/repositories/email-change.repository.js';
import { DrizzleEmailChangeRepository } from './infrastructure/persistence/email-change.drizzle.repository.js';
import { LoginHandler } from './commands/login/login.handler.js';
import { LogoutHandler } from './commands/logout/logout.handler.js';
import { RefreshSessionHandler } from './commands/refresh-session/refresh-session.handler.js';
import { RegisterUserHandler } from './commands/register-user/register-user.handler.js';
import { RequestEmailCodeHandler } from './commands/request-email-code/request-email-code.handler.js';
import { RequestPasswordResetHandler } from './commands/request-password-reset/request-password-reset.handler.js';
import { ResetPasswordHandler } from './commands/reset-password/reset-password.handler.js';
import { VerifyEmailCodeHandler } from './commands/verify-email-code/verify-email-code.handler.js';
import { SendPasswordResetEmailHandler } from './event-handlers/send-password-reset-email.handler.js';
import { SendVerificationEmailHandler } from './event-handlers/send-verification-email.handler.js';
import { CheckAvailabilityHandler } from './queries/check-availability/check-availability.handler.js';
import { GetCurrentUserHandler } from './queries/get-current-user/get-current-user.handler.js';
import { EMAIL_VERIFICATION_REPOSITORY } from './ports/repositories/email-verification.repository.js';
import { LOGIN_ATTEMPT_REPOSITORY } from './ports/repositories/login-attempt.repository.js';
import { PASSWORD_RESET_REPOSITORY } from './ports/repositories/password-reset.repository.js';
import { REFRESH_TOKEN_REPOSITORY } from './ports/repositories/refresh-token.repository.js';
import { USER_REPOSITORY } from './ports/repositories/user.repository.js';
import { GOOGLE_VERIFIER } from './ports/services/google-verifier.js';
import { TOKEN_SERVICE } from './ports/services/token.service.js';
import { DrizzleEmailVerificationRepository } from './infrastructure/persistence/email-verification.drizzle.repository.js';
import { DrizzleLoginAttemptRepository } from './infrastructure/persistence/login-attempt.drizzle.repository.js';
import { DrizzlePasswordResetRepository } from './infrastructure/persistence/password-reset.drizzle.repository.js';
import { DrizzleRefreshTokenRepository } from './infrastructure/persistence/refresh-token.drizzle.repository.js';
import { DrizzleUserRepository } from './infrastructure/persistence/user.drizzle.repository.js';
import { GoogleTokenVerifier } from './infrastructure/services/google-token.verifier.js';
import { JwtTokenService } from './infrastructure/services/jwt-token.service.js';
import { CqrsModule } from '@nestjs/cqrs';
import { JwtModule } from '@nestjs/jwt';
import { LegalModule } from '@modules/legal/legal.module.js';
import { SessionFactory } from './ports/services/session.factory.js';
import { PasswordHasher } from '@shared/crypto/password.hasher.js';
import { TokenGenerator } from '@shared/crypto/token.generator.js';
import { JwtAccessGuard } from './http/jwt-access.guard.js';
import { LoginHttpController } from './commands/login/login.http.controller.js';
import { LogoutHttpController } from './commands/logout/logout.http.controller.js';
import { RegisterUserHttpController } from './commands/register-user/register-user.http.controller.js';
import { ResetPasswordHttpController } from './commands/reset-password/reset-password.http.controller.js';
import { RefreshSessionHttpController } from './commands/refresh-session/refresh-session.http.controller.js';
import { VerifyEmailCodeHttpController } from './commands/verify-email-code/verify-email-code.http.controller.js';
import { RequestEmailCodeHttpController } from './commands/request-email-code/request-email-code.http.controller.js';
import { RequestPasswordResetHttpController } from './commands/request-password-reset/request-password-reset.http.controller.js';
import { GetCurrentUserHttpController } from './queries/get-current-user/get-current-user.http.js';
import { CheckAvailabilityHttpController } from './queries/check-availability/check-availability.http.js';

const commandHandlers = [
  RequestEmailCodeHandler,
  VerifyEmailCodeHandler,
  RegisterUserHandler,
  LoginHandler,
  RefreshSessionHandler,
  LogoutHandler,
  RequestPasswordResetHandler,
  ResetPasswordHandler,
  UpdateProfileHandler,
  UpdatePreferencesHandler,
  UpdatePhoneHandler,
  RequestEmailChangeHandler,
  ConfirmEmailChangeHandler,
];

const queryHandlers = [GetCurrentUserHandler, CheckAvailabilityHandler];

const eventHandlers = [
  SendVerificationEmailHandler,
  SendPasswordResetEmailHandler,
  SendEmailChangeCodeHandler,
  SendEmailChangedNoticeHandler,
];

// As ports são linkadas nos adapters aqui
// Handlers dependem da interface, entao um repositorio pode ser trocado sem tocar nele

const adapters = [
  { provide: USER_REPOSITORY, useClass: DrizzleUserRepository },
  {
    provide: EMAIL_VERIFICATION_REPOSITORY,
    useClass: DrizzleEmailVerificationRepository,
  },
  {
    provide: PASSWORD_RESET_REPOSITORY,
    useClass: DrizzlePasswordResetRepository,
  },
  {
    provide: REFRESH_TOKEN_REPOSITORY,
    useClass: DrizzleRefreshTokenRepository,
  },
  {
    provide: LOGIN_ATTEMPT_REPOSITORY,
    useClass: DrizzleLoginAttemptRepository,
  },
  {
    provide: EMAIL_CHANGE_REPOSITORY,
    useClass: DrizzleEmailChangeRepository,
  },
  {
    provide: TOKEN_SERVICE,
    useClass: JwtTokenService,
  },
  {
    provide: GOOGLE_VERIFIER,
    useClass: GoogleTokenVerifier,
  },
];

const httpControllers = [
  LoginHttpController,
  LogoutHttpController,
  RegisterUserHttpController,
  ResetPasswordHttpController,
  RefreshSessionHttpController,
  VerifyEmailCodeHttpController,
  RequestEmailCodeHttpController,
  RequestPasswordResetHttpController,
  GetCurrentUserHttpController,
  CheckAvailabilityHttpController,
  UpdateProfileHttpController,
  UpdatePreferencesHttpController,
  UpdatePhoneHttpController,
  RequestEmailChangeHttpController,
  ConfirmEmailChangeHttpController,
];

@Module({
  imports: [CqrsModule, JwtModule.register({}), LegalModule],
  controllers: [...httpControllers],
  providers: [
    ...commandHandlers,
    ...queryHandlers,
    ...eventHandlers,
    ...adapters,
    SessionFactory,
    PasswordHasher,
    TokenGenerator,
    JwtAccessGuard,
  ],
  exports: [JwtAccessGuard],
})
export class AuthModule {}
