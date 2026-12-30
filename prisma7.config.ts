import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { defineConfig } from 'prisma/config';

if (existsSync('.env')) {
  loadEnvFile();
}

export default defineConfig({
  schema: 'libs/infra/src/prisma/schema.prisma',
  migrations: { path: 'libs/infra/src/prisma/migrations' },
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
