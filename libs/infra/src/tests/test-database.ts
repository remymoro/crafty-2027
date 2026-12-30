import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { createPrismaClient } from '../prisma/create-prisma-client.js';

// Démarre un PostgreSQL neuf dans Docker, réservé aux tests, et y crée les tables.
export const startTestDatabase = async () => {
  const container = await new PostgreSqlContainer('postgres:17').start();
  const databaseUrl = container.getConnectionUri();

  // DATABASE_URL vise le conteneur, jamais la base du fichier .env.
  await promisify(execFile)('npx', ['prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: databaseUrl },
  });
  const prisma = createPrismaClient(databaseUrl);

  return {
    url: databaseUrl,
    prisma,
    // Des utilisateurs déjà inscrits.
    async givenUsers(...names: string[]) {
      await prisma.user.createMany({
        data: names.map((name) => ({ name, key: name.toLowerCase() })),
      });
    },
    async clear() {
      // Les messages d'abord : ils dépendent des utilisateurs.
      await prisma.message.deleteMany();
      await prisma.user.deleteMany();
    },
    async stop() {
      await prisma.$disconnect();
      await container.stop();
    },
  };
};

export type TestDatabase = Awaited<ReturnType<typeof startTestDatabase>>;
