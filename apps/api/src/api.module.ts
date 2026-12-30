import { AuthenticationModule } from '@nestjs/authentication';
import { Module } from '@nestjs/common';
import { CraftyModule } from '@crafty/shared/crafty.module.js';
import { ApiController } from './api.controller.js';
import { AuthenticationController } from './authentication.controller.js';
import { SessionTokenProvider } from './session-token.provider.js';

@Module({
  // AuthenticationModule ferme toutes les routes, sauf celles marquées @Public().
  imports: [CraftyModule, AuthenticationModule.forRoot()],
  controllers: [ApiController, AuthenticationController],
  providers: [SessionTokenProvider],
})
export class ApiModule {}
