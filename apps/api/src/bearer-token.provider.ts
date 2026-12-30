import {
  AuthenticationError,
  AuthenticationProvider,
  AuthenticationRegistry,
} from '@nestjs/authentication';
import type { AuthenticationResult } from '@nestjs/authentication';
import { Inject, Injectable } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { AuthenticateUseCase } from '@crafty/core/application/usecases/authenticate.usecase.js';
import { readBearerToken } from './bearer-token.js';

// Dit au Guard de NestJS à qui appartient le jeton de la requête.
// Pour Google ou GitHub, on ajoutera un autre provider à côté de celui-ci.
@Injectable()
export class BearerTokenProvider extends AuthenticationProvider {
  constructor(
    @Inject(AuthenticationRegistry) registry: AuthenticationRegistry,
    @Inject(AuthenticateUseCase) private readonly authenticateUseCase: AuthenticateUseCase,
  ) {
    super();
    registry.registerProvider(this);
  }

  async authenticate(context: ExecutionContext): Promise<AuthenticationResult | null> {
    const token = readBearerToken(this.header(context, 'authorization'));
    if (!token) {
      return null; // pas de jeton : le Guard répond 401, sauf si la route est @Public()
    }

    const userName = await this.authenticateUseCase.handle({ token });
    if (!userName) {
      throw new AuthenticationError('Il faut se connecter', { challenge: this.challenge() });
    }
    return { user: { id: userName } };
  }

  override challenge(): string {
    return 'Bearer';
  }
}
