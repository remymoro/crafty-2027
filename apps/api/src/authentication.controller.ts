import { CurrentUser, Public } from '@nestjs/authentication';
import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
  HttpCode,
  Inject,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { RouteSchema } from '@nestjs/platform-fastify';
import { LoginUseCase } from '@crafty/core/application/authentication/login.usecase.js';
import type { LoginResult } from '@crafty/core/application/authentication/login.usecase.js';
import { LogoutUseCase } from '@crafty/core/application/authentication/logout.usecase.js';
import { errorText } from '@crafty/shared/error-text.js';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { readRequestToken } from './request-token.js';
import { required } from './required-fields.js';
import { isSameOrigin } from './same-origin.js';
import { emptySessionCookie, sessionCookie } from './session-cookie.js';

@Controller()
export class AuthenticationController {
  constructor(
    @Inject(LoginUseCase) private readonly loginUseCase: LoginUseCase,
    @Inject(LogoutUseCase) private readonly logoutUseCase: LogoutUseCase,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  // Le jeton est secret : rien ne doit garder une copie de cette réponse.
  @Header('Cache-Control', 'no-store')
  @RouteSchema({ body: required('user', 'password') })
  async login(@Body() body: { user: string; password: string }): Promise<LoginResult> {
    const result = await this.loginUseCase.handle({ user: body.user, password: body.password });
    if (result.isErr()) {
      throw new UnauthorizedException(errorText(result.error));
    }
    return result.value;
  }

  // Pour le site : le jeton part dans un cookie, jamais dans la réponse lue par la page.
  @Public()
  @Post('web/login')
  @HttpCode(204)
  @Header('Cache-Control', 'no-store')
  @RouteSchema({ body: required('user', 'password') })
  async webLogin(
    @Body() body: { user: string; password: string },
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<void> {
    if (!isSameOrigin(request.headers)) {
      throw new ForbiddenException('Cette demande vient d’un autre site');
    }
    const { token, expiresAt } = await this.login(body);
    reply.header('set-cookie', sessionCookie(token, expiresAt));
  }

  @Post('logout')
  @HttpCode(204)
  async logout(
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<void> {
    await this.logoutUseCase.handle({ token: readRequestToken(request.headers)?.token ?? '' });
    reply.header('set-cookie', emptySessionCookie());
  }

  @Get('me')
  me(@CurrentUser('id') user: string): { user: string } {
    return { user };
  }
}
