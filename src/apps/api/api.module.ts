import { Module } from '@nestjs/common';
import { CraftyModule } from '../crafty.module.js';
import { ApiController } from './api.controller.js';

@Module({
  imports: [CraftyModule],
  controllers: [ApiController],
})
export class ApiModule {}
