import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { LEGAL_VERSIONS as CURRENT_LEGAL_VERSIONS } from '@planici/schemas';
import { LEGAL_VERSIONS } from './ports/legal-versions.js';
import { GetLegalVersionsHandler } from './queries/get-legal-versions/get-legal-versions.handler.js';
import { GetLegalVersionsHttpController } from './queries/get-legal-versions/get-legal-versions.http.js';

/**
 * The Terms of Service and Privacy Policy versions (SPEC-0013). Exports the
 * current versions so registration refuses an outdated acceptance.
 */
@Module({
  imports: [CqrsModule],
  controllers: [GetLegalVersionsHttpController],
  providers: [
    { provide: LEGAL_VERSIONS, useValue: CURRENT_LEGAL_VERSIONS },
    GetLegalVersionsHandler,
  ],
  exports: [LEGAL_VERSIONS],
})
export class LegalModule {}
