import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import { PrismaClient } from '@crafty/infra/prisma/generated/client.js';
import { StubDateProvider } from '@crafty/infra/stub-date-provider.js';
import { startTestDatabase } from '@crafty/infra/tests/test-database.js';
import type { TestDatabase } from '@crafty/infra/tests/test-database.js';
import { StubPasswordHasher } from '@crafty/infra/stub-password-hasher.js';
import { createProgram } from '../create-program.js';
import { CraftyModule, DATE_PROVIDER, PASSWORD_HASHER } from '@crafty/shared/crafty.module.js';

const now = new Date('2023-02-14T19:00:00.000Z');

let database: TestDatabase;
let crafty: TestingModule;

beforeAll(async () => {
  database = await startTestDatabase();
  const dateProvider = new StubDateProvider();
  dateProvider.now = now;

  crafty = await Test.createTestingModule({ imports: [CraftyModule] })
    .overrideProvider(PrismaClient)
    .useValue(database.prisma)
    .overrideProvider(DATE_PROVIDER)
    .useValue(dateProvider)
    .overrideProvider(PASSWORD_HASHER)
    .useValue(new StubPasswordHasher())
    .compile();
});

beforeEach(async () => {
  await database.clear();
  await database.givenUsers('Alice', 'Bob');
  // On garde ce que le terminal aurait affiché.
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'table').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  // Sinon, une commande refusée exprès ferait échouer tous les tests.
  process.exitCode = undefined;
});

afterAll(async () => {
  await crafty?.close();
  await database?.stop();
});

// Ce que la personne tape quand on lui demande un mot de passe.
let typedPasswords: string[] = [];
const askPassword = async () => typedPasswords.shift() ?? '';

const run = (...args: string[]) =>
  createProgram(crafty, askPassword).parseAsync(args, { from: 'user' });

describe('Terminal (de bout en bout)', () => {
  test('set-password stores the hash of the password', async () => {
    typedPasswords = ['a long enough password', 'a long enough password'];

    await run('set-password', 'Alice');

    expect(await database.prisma.password.findMany()).toEqual([
      { userName: 'Alice', hash: 'hash of a long enough password' },
    ]);
  });

  test.each([
    ['different passwords', ['a long enough password', 'another good password']],
    ['a short password', ['short', 'short']],
  ])('set-password refuses %s', async (_, passwords) => {
    typedPasswords = passwords;

    await run('set-password', 'Alice');

    expect(console.error).toHaveBeenCalledOnce();
    expect(process.exitCode).toBe(1);
    expect(await database.prisma.password.count()).toBe(0);
  });

  test('search shows the names found', async () => {
    await run('search', 'al');

    expect(console.log).toHaveBeenCalledWith('Alice');
  });

  test('search says when nobody is found', async () => {
    await run('search', 'zo');

    expect(console.log).toHaveBeenCalledWith('Aucun utilisateur');
  });

  test('register then post', async () => {
    await run('register', 'Charlie');
    await run('post', 'Charlie', 'Hello');

    expect(await database.prisma.message.findMany()).toMatchObject([{ authorId: 'Charlie' }]);
  });

  test.each([
    ['register', 'alice'],
    ['post', 'Zorro', 'Hello'],
    ['reply', 'Alice', 'unknown', 'Hello'],
    ['conversation', 'unknown'],
    ['view', 'Zorro'],
    ['follow', 'Alice', 'Zorro'],
    ['unfollow', 'Alice', 'Zorro'],
    ['wall', 'Zorro'],
    ['wall', 'Alice', '--before', 'hello'],
  ])('%s is refused for %s', async (...args) => {
    await run(...args);

    expect(console.error).toHaveBeenCalledOnce();
    expect(console.table).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });

  test('post saves the message', async () => {
    await run('post', 'Alice', 'Hello');

    expect(await database.prisma.message.findMany()).toEqual([
      { id: expect.any(String), authorId: 'Alice', text: 'Hello', publishedAt: now, replyToId: null },
    ]);
  });

  test('post refuses an empty message', async () => {
    await run('post', 'Alice', '');

    expect(console.error).toHaveBeenCalledWith('❌', 'Le message est vide');
    expect(process.exitCode).toBe(1);
    expect(await database.prisma.message.count()).toBe(0);
  });

  test('edit changes the text', async () => {
    await run('post', 'Alice', 'Hello');
    const { id } = await database.prisma.message.findFirstOrThrow();

    await run('edit', 'Alice', id, 'Edited');

    expect(await database.prisma.message.findMany()).toMatchObject([{ id, text: 'Edited' }]);
  });

  test('edit refuses another user and changes nothing', async () => {
    await run('post', 'Alice', 'Hello');
    const { id } = await database.prisma.message.findFirstOrThrow();

    await run('edit', 'Bob', id, 'Hacked');

    expect(console.error).toHaveBeenCalledWith('❌', "Seul l'auteur peut modifier ou supprimer ce message");
    expect(process.exitCode).toBe(1);
    expect(await database.prisma.message.findMany()).toMatchObject([{ id, text: 'Hello' }]);
  });

  test('edit refuses an unknown message', async () => {
    await run('edit', 'Alice', 'unknown', 'Edited');

    expect(console.error).toHaveBeenCalledWith('❌', "Ce message n'existe pas");
    expect(process.exitCode).toBe(1);
  });

  test('reply, delete the message, then conversation', async () => {
    await run('post', 'Alice', 'Hello');
    const { id } = await database.prisma.message.findFirstOrThrow();
    await run('reply', 'Bob', id, 'Hi Alice');

    await run('conversation', id);
    expect(console.log).toHaveBeenLastCalledWith(
      'Alice : Hello (less than a minute ago)\n  ↳ Bob : Hi Alice (less than a minute ago)',
    );

    await run('delete', 'Alice', id);
    await run('conversation', id);
    expect(console.log).toHaveBeenLastCalledWith(
      'Message supprimé\n  ↳ Bob : Hi Alice (less than a minute ago)',
    );
  });

  test('delete removes the message', async () => {
    await run('post', 'Alice', 'Hello');
    const { id } = await database.prisma.message.findFirstOrThrow();

    await run('delete', 'Alice', id);

    expect(console.log).toHaveBeenLastCalledWith('✅ Message supprimé');
    expect(await database.prisma.message.count()).toBe(0);
  });

  test('delete refuses another user and keeps the message', async () => {
    await run('post', 'Alice', 'Hello');
    const { id } = await database.prisma.message.findFirstOrThrow();

    await run('delete', 'Bob', id);

    expect(process.exitCode).toBe(1);
    expect(await database.prisma.message.count()).toBe(1);
  });

  test('view shows the elapsed time', async () => {
    await run('post', 'Alice', 'Hello');

    await run('view', 'Alice');

    expect(console.table).toHaveBeenCalledWith([
      {
        id: expect.any(String),
        author: 'Alice',
        text: 'Hello',
        publicationTime: 'less than a minute ago',
      },
    ]);
  });

  test('follow refuses to follow oneself', async () => {
    await run('follow', 'Alice', 'Alice');

    expect(console.error).toHaveBeenCalledWith('❌', 'On ne peut pas se suivre soi-même');
    expect(process.exitCode).toBe(1);
  });

  test('unfollow removes the messages from the wall', async () => {
    await run('post', 'Bob', 'Hi, it is Bob');
    await run('follow', 'Alice', 'Bob');

    await run('unfollow', 'Alice', 'Bob');
    await run('wall', 'Alice');

    expect(console.table).toHaveBeenCalledWith([]);
  });

  test('wall shows how to read the next page', async () => {
    for (let number = 1; number <= 21; number += 1) {
      await run('post', 'Alice', `Message ${number}`);
    }

    await run('wall', 'Alice');
    const [help] = vi.mocked(console.log).mock.lastCall ?? [];
    expect(help).toContain('--before ');

    await run('wall', 'Alice', '--before', String(help).split('--before ')[1] ?? '');
    expect(vi.mocked(console.table).mock.lastCall?.[0]).toHaveLength(1);
  });

  test('follow then wall shows the messages of the followee', async () => {
    await run('post', 'Bob', 'Hi, it is Bob');

    await run('follow', 'Alice', 'Bob');
    await run('wall', 'Alice');

    expect(console.table).toHaveBeenCalledWith([
      {
        id: expect.any(String),
        author: 'Bob',
        text: 'Hi, it is Bob',
        publicationTime: 'less than a minute ago',
      },
    ]);
  });
});
