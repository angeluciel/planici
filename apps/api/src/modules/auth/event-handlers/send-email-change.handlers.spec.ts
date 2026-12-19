import { describe, expect, it, vi } from 'vitest';
import type { Mailer } from '@modules/mail/mail.service.js';
import {
  EmailChangeCodeRequestedEvent,
  EmailChangedEvent,
} from '../domain/events/auth.events.js';
import { SendEmailChangeCodeHandler } from './send-email-change-code.handler.js';
import {
  SendEmailChangedNoticeHandler,
  maskEmail,
} from './send-email-changed-notice.handler.js';

describe('maskEmail', () => {
  it('keeps the first letter and the domain', () => {
    expect(maskEmail('ana.lima@example.com')).toBe('a***@example.com');
  });
});

describe('e-mail change handlers', () => {
  it('sends the code to the new address in the event language', async () => {
    const mailer = { send: vi.fn() } as unknown as Mailer;

    await new SendEmailChangeCodeHandler(mailer).handle(
      new EmailChangeCodeRequestedEvent(
        'user-1',
        'nova@example.com',
        '482913',
        15,
        'en-US',
      ),
    );

    expect(mailer.send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'nova@example.com',
        subject: 'Confirm your new email for Planici',
      }),
    );
  });

  it('tells the old address, with the new one partly hidden', async () => {
    const mailer = { send: vi.fn() } as unknown as Mailer;

    await new SendEmailChangedNoticeHandler(mailer).handle(
      new EmailChangedEvent(
        'user-1',
        'ana@example.com',
        'ana.lima@example.com',
        'pt-BR',
        new Date('2026-12-19T12:00:00Z'),
      ),
    );

    const [message] = vi.mocked(mailer.send).mock.calls[0] ?? [];
    expect(message?.to).toBe('ana@example.com');
    expect(message?.html).toContain('a***@example.com');
    expect(message?.html).not.toContain('ana.lima@example.com');
  });

  it('does not let a mail failure escape', async () => {
    const mailer = {
      send: vi.fn().mockRejectedValue(new Error('quoted ana@example.com')),
    } as unknown as Mailer;

    await expect(
      new SendEmailChangeCodeHandler(mailer).handle(
        new EmailChangeCodeRequestedEvent(
          'user-1',
          'n@example.com',
          '1',
          15,
          'pt-BR',
        ),
      ),
    ).resolves.toBeUndefined();
  });
});
