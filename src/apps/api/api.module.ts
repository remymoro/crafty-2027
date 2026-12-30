import { Module } from '@nestjs/common';
import { CraftyModule } from '../crafty.module.js';
import { ApiController } from './api.controller.js';
import { AuthenticationController } from './authentication.controller.js';

@Module({
  imports: [CraftyModule],
  controllers: [ApiController, AuthenticationController],
})
export class ApiModule {}
