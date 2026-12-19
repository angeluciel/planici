import { Body, Controller, Patch, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  type Profile,
  type UpdatePhoneInput,
  UpdatePhoneSchema,
} from '@planici/schemas';
import { routesV1 } from '@src/config/app.routes.js';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '@src/modules/auth/http/current-user.decorator.js';
import { JwtAccessGuard } from '@src/modules/auth/http/jwt-access.guard.js';
import { ZodBody } from '@src/shared/http/zod-validation.pipe.js';
import { UpdatePhoneCommand } from './update-phone.command.js';

@ApiTags(routesV1.auth.root)
@Controller({
  path: routesV1.auth.root,
  version: '1',
})
export class UpdatePhoneHttpController {
  constructor(private readonly commands: CommandBus) {}

  /** PATCH /v1/auth/me/phone, SPEC-0011 AC-0011-105..107. */
  @ApiBearerAuth()
  @Patch('me/phone')
  @UseGuards(JwtAccessGuard)
  update(
    @Body(new ZodBody(UpdatePhoneSchema)) body: UpdatePhoneInput,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Profile> {
    return this.commands.execute(new UpdatePhoneCommand(user.id, body.phone));
  }
}
