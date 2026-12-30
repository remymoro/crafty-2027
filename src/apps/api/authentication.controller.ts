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
import { AuthenticateUseCase } from '../../application/usecases/authenticate.usecase.js';
import { LoginUseCase } from '../../application/usecases/login.usecase.js';
import type { LoginResult } from '../../application/usecases/login.usecase.js';
import { LogoutUseCase } from '../../application/usecases/logout.usecase.js';
import { errorText } from '../error-text.js';
import { required } from './required-fields.js';

// L'en-tête attendu est « Authorization: Bearer <jeton> ».
const readToken = (authorization = ''): string => {
  const [, token] = /^Bearer (\S+)$/i.exec(authorization) ?? [];
  if (!token) {
    throw new UnauthorizedException('Il faut se connecter');
  }
  return token;
};

@Controller()
export class AuthenticationController {
  constructor(
    @Inject(LoginUseCase) private readonly loginUseCase: LoginUseCase,
    @Inject(LogoutUseCase) private readonly logoutUseCase: LogoutUseCase,
    @Inject(AuthenticateUseCase) private readonly authenticateUseCase: AuthenticateUseCase,
  ) {}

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
    await this.logoutUseCase.handle({ token: readToken(authorization) });
  }

  @Get('me')
  async me(@Headers('authorization') authorization?: string): Promise<{ user: string }> {
    const user = await this.authenticateUseCase.handle({ token: readToken(authorization) });
    if (!user) {
      throw new UnauthorizedException('Il faut se connecter');
    }
    return { user };
  }
}
