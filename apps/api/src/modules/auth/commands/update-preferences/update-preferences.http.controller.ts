import { Body, Controller, Patch, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  type Profile,
  type UpdatePreferencesInput,
  UpdatePreferencesSchema,
} from '@planici/schemas';
import { routesV1 } from '@src/config/app.routes.js';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '@src/modules/auth/http/current-user.decorator.js';
import { JwtAccessGuard } from '@src/modules/auth/http/jwt-access.guard.js';
import { ZodBody } from '@src/shared/http/zod-validation.pipe.js';
import { UpdatePreferencesCommand } from './update-preferences.command.js';

@ApiTags(routesV1.auth.root)
@Controller({
  path: routesV1.auth.root,
  version: '1',
})
export class UpdatePreferencesHttpController {
  constructor(private readonly commands: CommandBus) {}

  /** PATCH /v1/auth/me/preferences, SPEC-0011 AC-0011-84, -89..91. */
  @ApiBearerAuth()
  @Patch('me/preferences')
  @UseGuards(JwtAccessGuard)
  update(
    @Body(new ZodBody(UpdatePreferencesSchema)) body: UpdatePreferencesInput,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Profile> {
    return this.commands.execute(new UpdatePreferencesCommand(user.id, body));
  }
}
