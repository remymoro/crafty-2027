import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      // text : à l'écran ; lcov : pour Codecov ; summary.txt : pour GitHub.
      reporter: ['text', 'lcov', ['text', { file: 'summary.txt' }]],
      include: ['src/**/*.ts'],
      exclude: ['src/**/tests/**', 'src/infra/prisma/generated/**'],
    },
    projects: [
      {
        // Rapides, sans Docker.
        test: {
          name: 'unit',
          globals: true,
          include: ['src/**/*.spec.ts'],
          exclude: ['src/**/*.db.spec.ts', 'src/**/*.e2e.spec.ts'],
        },
      },
      {
        // Une vraie base dans Docker : intégration (db) et bout en bout (e2e).
        test: {
          name: 'db',
          globals: true,
          include: ['src/**/*.db.spec.ts', 'src/**/*.e2e.spec.ts'],
          hookTimeout: 120_000,
        },
      },
    ],
  },
});
