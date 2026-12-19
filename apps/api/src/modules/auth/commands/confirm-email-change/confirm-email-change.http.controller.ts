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
  type ConfirmEmailChangeInput,
  ConfirmEmailChangeSchema,
  type Profile,
} from '@planici/schemas';
import { routesV1 } from '@src/config/app.routes.js';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '@src/modules/auth/http/current-user.decorator.js';
import { JwtAccessGuard } from '@src/modules/auth/http/jwt-access.guard.js';
import { ZodBody } from '@src/shared/http/zod-validation.pipe.js';
import { ConfirmEmailChangeCommand } from './confirm-email-change.command.js';

@ApiTags(routesV1.auth.root)
@Controller({
  path: routesV1.auth.root,
  version: '1',
})
export class ConfirmEmailChangeHttpController {
  constructor(private readonly commands: CommandBus) {}

  /** POST /v1/auth/me/email, SPEC-0011 AC-0011-25..28, -36..41, -67..70, -98, -112, -113. */
  @ApiBearerAuth()
  @Post('me/email')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAccessGuard)
  confirm(
    @Body(new ZodBody(ConfirmEmailChangeSchema)) body: ConfirmEmailChangeInput,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Profile> {
    return this.commands.execute(new ConfirmEmailChangeCommand(user.id, body));
  }
}
