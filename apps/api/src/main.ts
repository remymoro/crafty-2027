import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter } from '@nestjs/platform-fastify';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { ApiModule } from './api.module.js';

const app = await NestFactory.create<NestFastifyApplication>(ApiModule, new FastifyAdapter());

// Ctrl+C : terminer les requêtes en cours et fermer la base.
app.enableShutdownHooks();
await app.listen(Number(process.env.PORT ?? 3000));
