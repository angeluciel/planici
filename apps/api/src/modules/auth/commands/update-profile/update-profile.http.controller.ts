import { Body, Controller, Patch, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  type Profile,
  type UpdateProfileInput,
  UpdateProfileSchema,
} from '@planici/schemas';
import { routesV1 } from '@src/config/app.routes.js';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '@src/modules/auth/http/current-user.decorator.js';
import { JwtAccessGuard } from '@src/modules/auth/http/jwt-access.guard.js';
import { ZodBody } from '@src/shared/http/zod-validation.pipe.js';
import { UpdateProfileCommand } from './update-profile.command.js';

@ApiTags(routesV1.auth.root)
@Controller({
  path: routesV1.auth.root,
  version: '1',
})
export class UpdateProfileHttpController {
  constructor(private readonly commands: CommandBus) {}

  /** PATCH /v1/auth/me, SPEC-0011 AC-0011-11..23. The account is the token's. */
  @ApiBearerAuth()
  @Patch('me')
  @UseGuards(JwtAccessGuard)
  update(
    @Body(new ZodBody(UpdateProfileSchema)) body: UpdateProfileInput,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Profile> {
    return this.commands.execute(new UpdateProfileCommand(user.id, body));
  }
}
