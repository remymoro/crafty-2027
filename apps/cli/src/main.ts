import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { CraftyModule } from '@crafty/shared/crafty.module.js';
import { createProgram } from './create-program.js';

// NestJS sans serveur web : juste pour assembler les cas d'usage.
const crafty = await NestFactory.createApplicationContext(CraftyModule, { logger: ['error'] });

try {
  await createProgram(crafty).parseAsync();
} finally {
  await crafty.close();
}
