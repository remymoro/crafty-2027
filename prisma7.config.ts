import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { defineConfig } from 'prisma/config';

if (existsSync('.env')) {
  loadEnvFile();
}

export default defineConfig({
  schema: 'src/infra/prisma/schema.prisma',
  migrations: { path: 'src/infra/prisma/migrations' },
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
