import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  type RequestEmailChangeInput,
  RequestEmailChangeSchema,
} from '@planici/schemas';
import type { Request } from 'express';
import { routesV1 } from '@src/config/app.routes.js';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '@src/modules/auth/http/current-user.decorator.js';
import { JwtAccessGuard } from '@src/modules/auth/http/jwt-access.guard.js';
import { ipOf } from '@src/modules/auth/http/request-context.js';
import { ZodBody } from '@src/shared/http/zod-validation.pipe.js';
import { RequestEmailChangeCommand } from './request-email-change.command.js';

@ApiTags(routesV1.auth.root)
@Controller({
  path: routesV1.auth.root,
  version: '1',
})
export class RequestEmailChangeHttpController {
  constructor(private readonly commands: CommandBus) {}

  /** POST /v1/auth/me/email/code, SPEC-0011 AC-0011-24, -29..35, -42..44, -63..66, -71. */
  @ApiBearerAuth()
  @Post('me/email/code')
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(JwtAccessGuard)
  async request(
    @Body(new ZodBody(RequestEmailChangeSchema)) body: RequestEmailChangeInput,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<void> {
    await this.commands.execute(
      new RequestEmailChangeCommand(user.id, body, ipOf(request)),
    );
  }
}
