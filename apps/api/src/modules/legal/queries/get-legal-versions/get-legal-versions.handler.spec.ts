import { describe, expect, it } from 'vitest';
import { GetLegalVersionsHandler } from './get-legal-versions.handler.js';
import { GetLegalVersionsQuery } from './get-legal-versions.query.js';

describe('GetLegalVersionsHandler', () => {
  it('AC-0013-31 returns the provided versions', async () => {
    const handler = new GetLegalVersionsHandler({
      terms: '2026-12-01',
      privacy: '2026-12-15',
    });

    expect(await handler.execute(new GetLegalVersionsQuery())).toEqual({
      termsVersion: '2026-12-01',
      privacyVersion: '2026-12-15',
    });
  });
});
