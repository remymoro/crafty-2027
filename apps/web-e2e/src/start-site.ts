import { spawn } from 'node:child_process';
import { startTestDatabase } from '@crafty/infra/tests/test-database.js';
import { API_PORT, WEB_PORT } from './ports.js';

// Le vrai site et la vraie API, sur une base neuve qui disparaît à la fin.
const database = await startTestDatabase();

const start = (command: string, env: Record<string, string>) =>
  spawn(command, { shell: true, stdio: 'inherit', env: { ...process.env, ...env } });

const servers = [
  start('npm run start:api', { PORT: String(API_PORT), DATABASE_URL: database.url }),
  start(`npm run start:web -- -- --port ${WEB_PORT}`, { API_PORT: String(API_PORT) }),
];

const stop = async () => {
  servers.forEach((server) => server.kill());
  await database.stop();
  process.exit();
};
process.once('SIGTERM', stop);
process.once('SIGINT', stop);
