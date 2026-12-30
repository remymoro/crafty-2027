import { PrismaFolloweeRepository } from '../prisma/followee.prisma.repository.js';
import { startTestDatabase } from './test-database.js';
import type { TestDatabase } from './test-database.js';

let database: TestDatabase;
let repository: PrismaFolloweeRepository;

beforeAll(async () => {
  database = await startTestDatabase();
  repository = new PrismaFolloweeRepository(database.prisma);
});

beforeEach(async () => {
  await database.clear();
  await database.givenUsers('Alice', 'Bob', 'Charlie', 'Tom');
});

afterAll(() => database?.stop());

const followeesInDatabase = async (name: string) => {
  const user = await database.prisma.user.findUniqueOrThrow({
    where: { name },
    include: { following: { orderBy: { name: 'asc' } } },
  });
  return user.following.map((followee) => followee.name);
};

describe('PrismaFolloweeRepository', () => {
  test('saveFollowee() adds a followee and keeps the others', async () => {
    await repository.saveFollowee({ user: 'Alice', followee: 'Charlie' });
    await repository.saveFollowee({ user: 'Bob', followee: 'Tom' });

    await repository.saveFollowee({ user: 'Alice', followee: 'Bob' });

    expect(await followeesInDatabase('Alice')).toEqual(['Bob', 'Charlie']);
    expect(await followeesInDatabase('Bob')).toEqual(['Tom']);
  });

  test('saveFollowee() keeps a followee once when followed twice', async () => {
    await repository.saveFollowee({ user: 'Alice', followee: 'Bob' });

    await repository.saveFollowee({ user: 'Alice', followee: 'Bob' });

    expect(await followeesInDatabase('Alice')).toEqual(['Bob']);
  });

  test('deleteFollowee() removes only this followee', async () => {
    await repository.saveFollowee({ user: 'Alice', followee: 'Bob' });
    await repository.saveFollowee({ user: 'Alice', followee: 'Charlie' });
    await repository.saveFollowee({ user: 'Bob', followee: 'Alice' });

    await repository.deleteFollowee({ user: 'Alice', followee: 'Bob' });

    expect(await followeesInDatabase('Alice')).toEqual(['Charlie']);
    expect(await followeesInDatabase('Bob')).toEqual(['Alice']);
  });

  test('deleteFollowee() changes nothing when the user or the followee is unknown', async () => {
    await repository.saveFollowee({ user: 'Alice', followee: 'Bob' });

    await repository.deleteFollowee({ user: 'Alice', followee: 'Nobody' });
    await repository.deleteFollowee({ user: 'Nobody', followee: 'Bob' });

    expect(await followeesInDatabase('Alice')).toEqual(['Bob']);
  });

  test('getFolloweesOf() returns the followees of this user', async () => {
    await repository.saveFollowee({ user: 'Alice', followee: 'Bob' });
    await repository.saveFollowee({ user: 'Alice', followee: 'Charlie' });
    await repository.saveFollowee({ user: 'Bob', followee: 'Tom' });

    const followees = await repository.getFolloweesOf('Alice');

    expect(followees.toSorted()).toEqual(['Bob', 'Charlie']);
  });

  test('getFolloweesOf() returns an empty list for an unknown user', async () => {
    expect(await repository.getFolloweesOf('Nobody')).toEqual([]);
  });
});
