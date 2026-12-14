import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  AppointmentIdSchema,
  type AppointmentResponse,
} from '@planici/schemas';
import { routesV1 } from '@src/config/app.routes.js';
import { JwtAccessGuard } from '@modules/auth/http/jwt-access.guard.js';
import { ActiveTenantGuard } from '@modules/tenants/http/active-tenant.guard.js';
import { CurrentMembership } from '@modules/tenants/http/current-tenant.decorator.js';
import type { Membership } from '@modules/tenants/domain/tenant.entity.js';
import { ZodParam } from '@shared/http/zod-validation.pipe.js';
import { AppointmentNotFoundError } from '../../domain/errors/appointment.errors.js';
import { GetAppointmentQuery } from './get-appointment.query.js';

@ApiTags(routesV1.appointments.root)
@Controller({ path: routesV1.appointments.root, version: '1' })
export class GetAppointmentHttpController {
  constructor(private readonly queries: QueryBus) {}

  /** SPEC-0014 section 7: one appointment with its notes; 404 otherwise. */
  @ApiBearerAuth()
  @Get(':appointmentId')
  @UseGuards(JwtAccessGuard, ActiveTenantGuard)
  get(
    @CurrentMembership() membership: Membership,
    @Param(
      'appointmentId',
      new ZodParam(AppointmentIdSchema, () => new AppointmentNotFoundError()),
    )
    appointmentId: string,
  ): Promise<AppointmentResponse> {
    return this.queries.execute(
      new GetAppointmentQuery(membership, appointmentId),
    );
  }
}
