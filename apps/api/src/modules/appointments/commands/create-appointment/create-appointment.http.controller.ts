import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  AppointmentCreateRequestSchema,
  type AppointmentCreateRequestData,
  type AppointmentResponse,
} from '@planici/schemas';
import { routesV1 } from '@src/config/app.routes.js';
import { JwtAccessGuard } from '@modules/auth/http/jwt-access.guard.js';
import { ActiveTenantGuard } from '@modules/tenants/http/active-tenant.guard.js';
import { CurrentMembership } from '@modules/tenants/http/current-tenant.decorator.js';
import type { Membership } from '@modules/tenants/domain/tenant.entity.js';
import { ZodBody } from '@shared/http/zod-validation.pipe.js';
import { CreateAppointmentCommand } from './create-appointment.command.js';

@ApiTags(routesV1.appointments.root)
@Controller({ path: routesV1.appointments.root, version: '1' })
export class CreateAppointmentHttpController {
  constructor(private readonly commands: CommandBus) {}

  /**
   * SPEC-0014 section 6, 201. Keys the schema does not define (`status`,
   * `source`) are dropped by it, not refused.
   */
  @ApiBearerAuth()
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAccessGuard, ActiveTenantGuard)
  create(
    @CurrentMembership() membership: Membership,
    @Body(new ZodBody(AppointmentCreateRequestSchema))
    body: AppointmentCreateRequestData,
  ): Promise<AppointmentResponse> {
    return this.commands.execute(
      new CreateAppointmentCommand(membership, body),
    );
  }
}
