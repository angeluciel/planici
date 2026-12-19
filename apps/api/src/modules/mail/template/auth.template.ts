import { MailMessage } from '../mail.service.js';
import {
  renderPasswordReset,
  renderCodeVerification,
  renderEmailChangeCode,
  renderEmailChangedNotice,
  type EmailChangeCodeEmailProps,
  type EmailChangedNoticeEmailProps,
  type PasswordResetEmailProps,
  type VerificationCodeEmailProps,
} from '@planici/emails';

export async function verificationCodeEmail(
  to: string,
  props: VerificationCodeEmailProps,
): Promise<MailMessage> {
  return {
    to,
    ...(await renderCodeVerification(props)),
  };
}

export async function passwordResetEmail(
  to: string,
  props: PasswordResetEmailProps,
): Promise<MailMessage> {
  return {
    to,
    ...(await renderPasswordReset(props)),
  };
}

export async function emailChangeCodeEmail(
  to: string,
  props: EmailChangeCodeEmailProps,
): Promise<MailMessage> {
  return {
    to,
    ...(await renderEmailChangeCode(props)),
  };
}

export async function emailChangedNoticeEmail(
  to: string,
  props: EmailChangedNoticeEmailProps,
): Promise<MailMessage> {
  return {
    to,
    ...(await renderEmailChangedNotice(props)),
  };
}
