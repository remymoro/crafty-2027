import { Session } from '@crafty/core/domain/authentication/session.js';
import { PrismaSessionRepository } from '../prisma/session.prisma.repository.js';
import { startTestDatabase } from './test-database.js';
import type { TestDatabase } from './test-database.js';

let database: TestDatabase;
let repository: PrismaSessionRepository;

beforeAll(async () => {
  database = await startTestDatabase();
  repository = new PrismaSessionRepository(database.prisma);
});

beforeEach(async () => {
  await database.clear();
  await database.givenUsers('Alice', 'Bob');
});

afterAll(() => database?.stop());

const now = new Date('2023-02-14T19:00:00.000Z');
const aliceSession = Session.start('Alice', now);
const bobSession = Session.start('Bob', now);

describe('PrismaSessionRepository', () => {
  test('save() never stores the token itself', async () => {
    await repository.save('secret-token', aliceSession);

    const rows = await database.prisma.session.findMany();

    expect(rows).toHaveLength(1);
    expect(JSON.stringify(rows)).not.toContain('secret-token');
  });

  test('getByToken() returns the session of this token', async () => {
    await repository.save('alice-token', aliceSession);
    await repository.save('bob-token', bobSession);

    expect(await repository.getByToken('bob-token')).toEqual(bobSession);
    expect(await repository.getByToken('unknown')).toBeUndefined();
  });

  test('delete() removes only this session, twice without error', async () => {
    await repository.save('phone', aliceSession);
    await repository.save('computer', aliceSession);

    await repository.delete('phone');
    await repository.delete('phone');

    expect(await repository.getByToken('phone')).toBeUndefined();
    expect(await repository.getByToken('computer')).toEqual(aliceSession);
  });

  test('deleteAllOf() removes the sessions of this user', async () => {
    await repository.save('phone', aliceSession);
    await repository.save('computer', aliceSession);
    await repository.save('bob-token', bobSession);

    await repository.deleteAllOf('Alice');

    expect(await database.prisma.session.findMany()).toMatchObject([{ userName: 'Bob' }]);
  });

  test('deleteExpired() removes only the expired sessions', async () => {
    const later = new Date(now.getTime() + 1);
    await repository.save('old', aliceSession);
    await repository.save('recent', Session.start('Alice', later));

    await repository.deleteExpired(aliceSession.expiresAt);

    expect(await repository.getByToken('old')).toBeUndefined();
    expect(await repository.getByToken('recent')).toBeDefined();
  });
});
