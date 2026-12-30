import { User } from '@crafty/core/domain/users/user.js';
import { PrismaUserRepository } from '../prisma/user.prisma.repository.js';
import { startTestDatabase } from './test-database.js';
import type { TestDatabase } from './test-database.js';

let database: TestDatabase;
let repository: PrismaUserRepository;

beforeAll(async () => {
  database = await startTestDatabase();
  repository = new PrismaUserRepository(database.prisma);
});

beforeEach(() => database.clear());

afterAll(() => database?.stop());

describe('PrismaUserRepository', () => {
  test('save() adds the user', async () => {
    await repository.save(User.named('Alice'));

    expect(await database.prisma.user.findMany()).toEqual([{ name: 'Alice', key: 'alice' }]);
  });

  test('save() keeps the hash of the password apart from the user', async () => {
    await repository.save(User.named('Alice'), 'the hash');
    await repository.save(User.named('Bob'));

    expect(await database.prisma.password.findMany()).toEqual([
      { userName: 'Alice', hash: 'the hash' },
    ]);
  });

  test('savePasswordHash() adds the hash, then replaces it', async () => {
    await repository.save(User.named('Alice'));

    await repository.savePasswordHash('Alice', 'first');
    await repository.savePasswordHash('Alice', 'second');

    expect(await database.prisma.password.findMany()).toEqual([
      { userName: 'Alice', hash: 'second' },
    ]);
  });

  test('the database refuses the same name in another case', async () => {
    await repository.save(User.named('Alice'));

    await expect(repository.save(User.named('ALICE'))).rejects.toThrow();
  });

  test('getByName() ignores the case and the spaces around', async () => {
    await repository.save(User.named('Élodie'));

    expect((await repository.getByName(' élodie '))?.name).toBe('Élodie');
  });

  test('findByNameStart() ignores the case and sorts by name', async () => {
    await database.givenUsers('Bob', 'Alice', 'albert', 'Chantal');

    const users = await repository.findByNameStart('AL');

    expect(users.map((user) => user.name)).toEqual(['albert', 'Alice']);
  });

  test('findByNameStart() finds a name containing special characters', async () => {
    await database.givenUsers('a_b%c\\d', 'axb');

    const users = await repository.findByNameStart('a_b%c\\');

    expect(users.map((user) => user.name)).toEqual(['a_b%c\\d']);
  });

  test.each(['%', '_', '\\'])('findByNameStart() reads "%s" as a plain character', async (search) => {
    await database.givenUsers('Alice');

    expect(await repository.findByNameStart(search)).toEqual([]);
  });

  test('getByName() returns undefined for an unknown user', async () => {
    expect(await repository.getByName('Nobody')).toBeUndefined();
  });
});
