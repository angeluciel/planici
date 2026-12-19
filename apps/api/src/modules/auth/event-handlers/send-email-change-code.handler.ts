import { Inject, Logger } from '@nestjs/common';
import { EventsHandler, type IEventHandler } from '@nestjs/cqrs';
import { MAILER, type Mailer } from '@modules/mail/mail.service.js';
import { emailChangeCodeEmail } from '@modules/mail/template/auth.template.js';
import { EmailChangeCodeRequestedEvent } from '../domain/events/auth.events.js';

@EventsHandler(EmailChangeCodeRequestedEvent)
export class SendEmailChangeCodeHandler implements IEventHandler<EmailChangeCodeRequestedEvent> {
  private readonly logger = new Logger(SendEmailChangeCodeHandler.name);

  constructor(@Inject(MAILER) private readonly mailer: Mailer) {}

  async handle(event: EmailChangeCodeRequestedEvent): Promise<void> {
    try {
      await this.mailer.send(
        await emailChangeCodeEmail(event.newEmail, {
          code: event.code,
          expiresInMinutes: event.expiresInMinutes,
          locale: event.language,
          baseUrl: 'https://cdn.joaoizidoro.com',
        }),
      );
    } catch (error) {
      // SES errors can quote the address: log the account and the error class only
      const reason =
        error instanceof Error ? error.constructor.name : 'unknown error';
      this.logger.error(
        `Failed to send the e-mail change code of account ${event.userId}: ${reason}`,
      );
    }
  }
}
