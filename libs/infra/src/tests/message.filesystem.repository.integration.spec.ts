import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FileSystemMessageRepository } from '../message.filesystem.repository.js';
import { messageBuilder } from '@crafty/core/testing/message.builder.js';

// Test d'intégration : on lit et on écrit de vrais fichiers, dans un dossier temporaire.
let directory: string;
let filePath: string;
let repository: FileSystemMessageRepository;

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'crafty-'));
  filePath = join(directory, 'message.json');
  repository = new FileSystemMessageRepository(filePath);
});

afterEach(async () => {
  await rm(directory, { recursive: true, force: true });
});

// Ce que le fichier doit contenir, écrit à la main pour ne pas dépendre du repository.
const stored = (id: string, author: string, text: string) => ({
  id,
  author,
  text,
  publishedAt: '2023-02-16T14:54:00.000Z',
});

const message = (id: string, author: string, text: string) =>
  messageBuilder()
    .withId(id)
    .authoredBy(author)
    .withText(text)
    .publishedAt(new Date('2023-02-16T14:54:00.000Z'))
    .build();

const givenTheFileContains = (messages: object[]) =>
  writeFile(filePath, JSON.stringify(messages), 'utf8');

const fileContent = async () => JSON.parse(await readFile(filePath, 'utf8'));

describe('FileSystemMessageRepository', () => {
  test('save() creates the file when it does not exist', async () => {
    await repository.save(message('m1', 'Alice', 'Test message'));

    expect(await fileContent()).toEqual([stored('m1', 'Alice', 'Test message')]);
  });

  test('save() replaces an existing message', async () => {
    await givenTheFileContains([stored('m1', 'Alice', 'Test message')]);

    await repository.save(message('m1', 'Alice', 'Edited message'));

    expect(await fileContent()).toEqual([stored('m1', 'Alice', 'Edited message')]);
  });

  test('findPage() returns only the messages of these authors, up to the limit', async () => {
    await givenTheFileContains([
      stored('m1', 'Alice', 'Test message'),
      stored('m2', 'Bob', 'Hello from Bob'),
      stored('m3', 'Alice', 'Alice message 2'),
    ]);

    const messages = await repository.findPage({ authors: ['Alice'], limit: 1 });

    expect(messages.map((message) => message.id)).toEqual(['m3']);
  });

  test('findReplies() returns only the replies to this message', async () => {
    await givenTheFileContains([
      stored('m1', 'Alice', 'Test message'),
      { ...stored('m2', 'Bob', 'A reply'), replyTo: 'm1' },
    ]);

    const replies = await repository.findReplies('m1');

    expect(replies.map((reply) => reply.id)).toEqual(['m2']);
  });

  test('delete() removes only this message', async () => {
    await givenTheFileContains([
      stored('m1', 'Alice', 'Test message'),
      stored('m2', 'Bob', 'Hello from Bob'),
    ]);

    await repository.delete('m1');

    expect(await fileContent()).toEqual([stored('m2', 'Bob', 'Hello from Bob')]);
  });

  test('getById() returns the message with this id', async () => {
    await givenTheFileContains([
      stored('m1', 'Alice', 'Test message'),
      stored('m2', 'Bob', 'Hello from Bob'),
    ]);

    expect(await repository.getById('m2')).toEqual(message('m2', 'Bob', 'Hello from Bob'));
  });

  test('findByAuthor() returns only the messages of this author', async () => {
    await givenTheFileContains([
      stored('m1', 'Alice', 'Test message'),
      stored('m2', 'Bob', 'Hello from Bob'),
      stored('m3', 'Alice', 'Alice message 2'),
    ]);

    const messages = await repository.findByAuthor('Alice');

    // L'ordre n'est pas garanti par le repository.
    expect(messages).toHaveLength(2);
    expect(messages).toEqual(
      expect.arrayContaining([
        message('m1', 'Alice', 'Test message'),
        message('m3', 'Alice', 'Alice message 2'),
      ]),
    );
  });
});
