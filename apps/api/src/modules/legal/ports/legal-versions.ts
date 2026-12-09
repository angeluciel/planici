import type { LegalVersions } from '@planici/schemas';

/**
 * The current version of each legal document (SPEC-0013 R3, P-1). A provider
 * whose default value is `LEGAL_VERSIONS` from `@planici/schemas`; e2e tests
 * override it through `createTestApp({ legalVersions })`.
 */
export const LEGAL_VERSIONS = Symbol('LEGAL_VERSIONS');

export type { LegalVersions };
