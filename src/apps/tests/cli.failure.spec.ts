import type { INestApplicationContext } from '@nestjs/common';
import { createProgram } from '../cli/create-program.js';

const failure = new Error('Database failure');

// Une fausse application, sans base : chaque cas d'usage tombe en panne.
const brokenCrafty = {
  get: () => ({ handle: () => Promise.reject(failure) }),
} as unknown as INestApplicationContext;

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  process.exitCode = undefined;
});

describe('Terminal en cas de panne', () => {
  test.each([
    ['register', 'Alice'],
    ['set-password', 'Alice'],
    ['search', 'al'],
    ['post', 'Alice', 'Hello'],
    ['edit', 'Alice', 'message-id', 'Edited'],
    ['reply', 'Bob', 'message-id', 'Hello'],
    ['conversation', 'message-id'],
    ['delete', 'Alice', 'message-id'],
    ['view', 'Alice'],
    ['follow', 'Alice', 'Bob'],
    ['unfollow', 'Alice', 'Bob'],
    ['wall', 'Alice'],
  ])('%s shows the error and never announces a success', async (...args) => {
    await createProgram(brokenCrafty, async () => 'a password').parseAsync(args, { from: 'user' });

    expect(console.error).toHaveBeenCalledWith('❌', failure);
    expect(console.log).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });
});
