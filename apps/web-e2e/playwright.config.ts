import { defineConfig } from '@playwright/test';
import { WEB_PORT } from './src/ports.js';

const site = `http://localhost:${WEB_PORT}`;

export default defineConfig({
  testDir: 'src',
  testMatch: '**/*.e2e.ts',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: site,
    trace: 'retain-on-failure', // en cas d'échec : le film de ce qui s'est passé
  },
  webServer: {
    command: 'npx tsx apps/web-e2e/src/start-site.ts',
    cwd: '../..',
    // Passe par le site jusqu'à l'API : une réponse (401) prouve que les deux sont prêts.
    url: `${site}/api/me`,
    timeout: 120_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
  },
});
