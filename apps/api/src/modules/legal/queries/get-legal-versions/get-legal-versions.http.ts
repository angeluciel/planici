import { Controller, Get, Header, HttpStatus } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { LegalVersionsResponse } from '@planici/schemas';
import { routesV1 } from '@src/config/app.routes.js';
import { GetLegalVersionsQuery } from './get-legal-versions.query.js';

@ApiTags(routesV1.legal.root)
@Controller({
  path: routesV1.legal.root,
  version: '1',
})
export class GetLegalVersionsHttpController {
  constructor(private readonly queries: QueryBus) {}

  @Get('versions')
  // a cached answer from before a release would refuse the registration again (SPEC-0013 P-2)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Current version of the Terms of Service and the Privacy Policy',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '{ termsVersion, privacyVersion }, never cached',
  })
  versions(): Promise<LegalVersionsResponse> {
    return this.queries.execute(new GetLegalVersionsQuery());
  }
}
