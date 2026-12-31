import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter } from '@nestjs/platform-fastify';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { ApiModule } from './api.module.js';

const app = await NestFactory.create<NestFastifyApplication>(ApiModule, new FastifyAdapter());

// Ctrl+C : terminer les requêtes en cours et fermer la base.
app.enableShutdownHooks();
// Dans un conteneur, HOST vaut 0.0.0.0 : sinon l'API ne répondrait qu'à elle-même.
await app.listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? 'localhost');
