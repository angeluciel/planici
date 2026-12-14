import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  AppointmentListQuerySchema,
  type AppointmentListQueryData,
  type AppointmentListResponse,
} from '@planici/schemas';
import { routesV1 } from '@src/config/app.routes.js';
import { JwtAccessGuard } from '@modules/auth/http/jwt-access.guard.js';
import { ActiveTenantGuard } from '@modules/tenants/http/active-tenant.guard.js';
import { CurrentMembership } from '@modules/tenants/http/current-tenant.decorator.js';
import type { Membership } from '@modules/tenants/domain/tenant.entity.js';
import { ZodBody } from '@shared/http/zod-validation.pipe.js';
import { ListAppointmentsQuery } from './list-appointments.query.js';

@ApiTags(routesV1.appointments.root)
@Controller({ path: routesV1.appointments.root, version: '1' })
export class ListAppointmentsHttpController {
  constructor(private readonly queries: QueryBus) {}

  /** SPEC-0014 section 7: `from`, `to`, `limit?`, `after?`; no notes (R17). */
  @ApiBearerAuth()
  @Get()
  @UseGuards(JwtAccessGuard, ActiveTenantGuard)
  list(
    @CurrentMembership() membership: Membership,
    @Query({
      schema: AppointmentListQuerySchema,
      pipes: [new ZodBody(AppointmentListQuerySchema)],
    })
    query: AppointmentListQueryData,
  ): Promise<AppointmentListResponse> {
    return this.queries.execute(new ListAppointmentsQuery(membership, query));
  }
}
