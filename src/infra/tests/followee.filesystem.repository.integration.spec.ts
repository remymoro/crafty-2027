import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FileSystemFolloweeRepository } from '../followee.filesystem.repository.js';

let directory: string;
let filePath: string;
let repository: FileSystemFolloweeRepository;

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'crafty-'));
  filePath = join(directory, 'followees.json');
  repository = new FileSystemFolloweeRepository(filePath);
});

afterEach(async () => {
  await rm(directory, { recursive: true, force: true });
});

const givenTheFileContains = (followees: Record<string, string[]>) =>
  writeFile(filePath, JSON.stringify(followees), 'utf8');

const fileContent = async () => JSON.parse(await readFile(filePath, 'utf8'));

describe('FileSystemFolloweeRepository', () => {
  test('saveFollowee() creates the file when it does not exist', async () => {
    await repository.saveFollowee({ user: 'Alice', followee: 'Bob' });

    expect(await fileContent()).toEqual({ Alice: ['Bob'] });
  });

  test('saveFollowee() adds a followee and keeps the others', async () => {
    await givenTheFileContains({ Alice: ['Bob'], Bob: ['Charlie'] });

    await repository.saveFollowee({ user: 'Alice', followee: 'Charlie' });

    expect(await fileContent()).toEqual({ Alice: ['Bob', 'Charlie'], Bob: ['Charlie'] });
  });

  test('deleteFollowee() removes only this followee', async () => {
    await givenTheFileContains({ Alice: ['Bob', 'Charlie'], Bob: ['Charlie'] });

    await repository.deleteFollowee({ user: 'Alice', followee: 'Charlie' });

    expect(await fileContent()).toEqual({ Alice: ['Bob'], Bob: ['Charlie'] });
  });

  test('getFolloweesOf() returns the followees of this user', async () => {
    await givenTheFileContains({ Alice: ['Bob', 'Charlie'], Bob: ['Charlie'] });

    expect(await repository.getFolloweesOf('Alice')).toEqual(['Bob', 'Charlie']);
    expect(await repository.getFolloweesOf('Bob')).toEqual(['Charlie']);
  });

  test('getFolloweesOf() returns an empty list when the user follows nobody', async () => {
    await givenTheFileContains({ Bob: ['Charlie'] });

    expect(await repository.getFolloweesOf('Alice')).toEqual([]);
  });
});
