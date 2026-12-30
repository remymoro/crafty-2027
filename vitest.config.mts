import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      // text : à l'écran ; lcov : pour Codecov ; summary.txt : pour GitHub.
      reporter: ['text', 'lcov', ['text', { file: 'summary.txt' }]],
      include: ['apps/**/*.ts', 'libs/**/*.ts'],
      exclude: ['apps/web/**', 'apps/web-e2e/**', '**/tests/**', '**/testing/**', '**/*.spec.ts', 'libs/infra/src/prisma/generated/**'],
    },
    projects: [
      {
        // Rapides, sans Docker.
        test: {
          name: 'unit',
          globals: true,
          include: ['**/*.spec.ts'],
          exclude: ['**/node_modules/**', 'apps/web/**', '**/*.db.spec.ts', '**/*.e2e.spec.ts'],
        },
      },
      {
        // Une vraie base dans Docker : intégration (db) et bout en bout (e2e).
        test: {
          name: 'db',
          globals: true,
          include: ['**/*.db.spec.ts', '**/*.e2e.spec.ts'],
          hookTimeout: 120_000,
        },
      },
    ],
  },
});
