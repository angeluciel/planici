import { Inject, Logger } from '@nestjs/common';
import { EventsHandler, type IEventHandler } from '@nestjs/cqrs';
import { MAILER, type Mailer } from '@modules/mail/mail.service.js';
import { emailChangedNoticeEmail } from '@modules/mail/template/auth.template.js';
import { EmailChangedEvent } from '../domain/events/auth.events.js';

/** "ana.lima@example.com" becomes "a***@example.com" (SPEC-0011 R19). */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');

  return `${email.slice(0, 1)}***${email.slice(at)}`;
}

@EventsHandler(EmailChangedEvent)
export class SendEmailChangedNoticeHandler implements IEventHandler<EmailChangedEvent> {
  private readonly logger = new Logger(SendEmailChangedNoticeHandler.name);

  constructor(@Inject(MAILER) private readonly mailer: Mailer) {}

  async handle(event: EmailChangedEvent): Promise<void> {
    try {
      await this.mailer.send(
        await emailChangedNoticeEmail(event.oldEmail, {
          date: new Intl.DateTimeFormat(event.language, {
            dateStyle: 'long',
            timeZone: 'UTC',
          }).format(event.changedAt),
          maskedEmail: maskEmail(event.newEmail),
          locale: event.language,
          baseUrl: 'https://cdn.joaoizidoro.com',
        }),
      );
    } catch (error) {
      const reason =
        error instanceof Error ? error.constructor.name : 'unknown error';
      this.logger.error(
        `Failed to send the e-mail change notice of account ${event.userId}: ${reason}`,
      );
    }
  }
}
