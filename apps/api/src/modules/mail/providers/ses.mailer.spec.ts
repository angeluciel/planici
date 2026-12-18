import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Logger } from '@nestjs/common';

const send = vi.hoisted(() => vi.fn());

vi.mock('@aws-sdk/client-sesv2', () => ({
  SESv2Client: class {
    send = send;
  },
  SendEmailCommand: class {
    constructor(readonly input: unknown) {}
  },
}));

import { SesMailer } from './ses.mailer.js';

const config = {
  driver: 'ses' as const,
  from: 'no-reply@example.com',
  region: 'us-east-2',
  webAppUrl: 'https://app.example.com',
};

describe('SesMailer', () => {
  beforeEach(() => {
    send.mockResolvedValue({ MessageId: 'message-id-123' });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('SPEC-0012 R12 logs a sent e-mail without its recipient', async () => {
    const levels = [
      'log',
      'warn',
      'error',
      'debug',
      'verbose',
      'fatal',
    ] as const;
    const spies = levels.map((level) =>
      vi.spyOn(Logger.prototype, level).mockImplementation(() => {}),
    );

    await new SesMailer(config).send({
      to: 'ana@example.com',
      subject: 'Planici | Password reset',
      html: '<p>hi</p>',
      text: 'hi',
    });

    const logs = JSON.stringify(spies.flatMap((spy) => spy.mock.calls));
    expect(logs).toContain('message-id-123');
    expect(logs).not.toContain('ana@example.com');
  });
});
