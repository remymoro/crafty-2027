import { CurrentUser, Public } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  Inject,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { RouteSchema } from '@nestjs/platform-fastify';
import { LoginUseCase } from '@crafty/core/application/usecases/login.usecase.js';
import type { LoginResult } from '@crafty/core/application/usecases/login.usecase.js';
import { LogoutUseCase } from '@crafty/core/application/usecases/logout.usecase.js';
import { errorText } from '@crafty/shared/error-text.js';
import { readBearerToken } from './bearer-token.js';
import { required } from './required-fields.js';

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

  @Post('logout')
  @HttpCode(204)
  async logout(@Headers('authorization') authorization?: string): Promise<void> {
    await this.logoutUseCase.handle({ token: readBearerToken(authorization) ?? '' });
  }

  @Get('me')
  me(@CurrentUser('id') user: string): { user: string } {
    return { user };
  }
}
