import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { LegalVersionsResponse } from '@planici/schemas';
import {
  LEGAL_VERSIONS,
  type LegalVersions,
} from '../../ports/legal-versions.js';
import { GetLegalVersionsQuery } from './get-legal-versions.query.js';

/**
 * The versions a registration must accept (SPEC-0013 R6, §7): a tab loaded
 * before a release reads them here instead of the ones built into it.
 */
@QueryHandler(GetLegalVersionsQuery)
export class GetLegalVersionsHandler implements IQueryHandler<GetLegalVersionsQuery> {
  constructor(
    @Inject(LEGAL_VERSIONS) private readonly versions: LegalVersions,
  ) {}

  execute(_query: GetLegalVersionsQuery): Promise<LegalVersionsResponse> {
    return Promise.resolve({
      termsVersion: this.versions.terms,
      privacyVersion: this.versions.privacy,
    });
  }
}
