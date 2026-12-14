import { describe, expect, it } from 'vitest';
import { ZeroSystemFieldPresence } from './zero-system-field-presence.js';

describe('zero adapters', () => {
  it('reports no records missing client.phone', async () => {
    expect(
      await new ZeroSystemFieldPresence().findRecordIdsWithoutClientPhone(),
    ).toEqual([]);
  });
});
