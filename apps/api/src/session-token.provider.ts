import {
  AuthenticationError,
  AuthenticationProvider,
  AuthenticationRegistry,
} from '@nestjs/authentication';
import type { AuthenticationResult } from '@nestjs/authentication';
import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { AuthenticateUseCase } from '@crafty/core/application/authentication/authenticate.usecase.js';
import type { FastifyRequest } from 'fastify';
import { readRequestToken } from './request-token.js';
import { isSameOrigin } from './same-origin.js';

const READ_ONLY_METHODS = ['GET', 'HEAD'];

// Dit au Guard de NestJS à qui appartient le jeton de la requête.
// Pour Google ou GitHub, on ajoutera un autre provider à côté de celui-ci.
@Injectable()
export class SessionTokenProvider extends AuthenticationProvider {
  constructor(
    @Inject(AuthenticationRegistry) registry: AuthenticationRegistry,
    @Inject(AuthenticateUseCase) private readonly authenticateUseCase: AuthenticateUseCase,
  ) {
    super();
    registry.registerProvider(this);
  }

  async authenticate(context: ExecutionContext): Promise<AuthenticationResult | null> {
    const { headers, method } = context.switchToHttp().getRequest<FastifyRequest>();
    const found = readRequestToken(headers);
    if (!found) {
      return null; // pas de jeton : le Guard répond 401, sauf si la route est @Public()
    }
    if (found.fromCookie && !READ_ONLY_METHODS.includes(method) && !isSameOrigin(headers)) {
      throw new ForbiddenException('Cette demande vient d’un autre site');
    }

    const userName = await this.authenticateUseCase.handle({ token: found.token });
    if (!userName) {
      throw new AuthenticationError('Il faut se connecter', { challenge: this.challenge() });
    }
    return { user: { id: userName } };
  }

  override challenge(): string {
    return 'Bearer';
  }
}
