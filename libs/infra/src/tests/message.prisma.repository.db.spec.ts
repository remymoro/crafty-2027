import { messageBuilder } from '@crafty/core/testing/message.builder.js';
import { PrismaMessageRepository } from '../prisma/message.prisma.repository.js';
import { startTestDatabase } from './test-database.js';
import type { TestDatabase } from './test-database.js';

let database: TestDatabase;
let repository: PrismaMessageRepository;

beforeAll(async () => {
  database = await startTestDatabase();
  repository = new PrismaMessageRepository(database.prisma);
});

beforeEach(async () => {
  await database.clear();
  await database.givenUsers('Alice', 'Bob');
});

// ?. : si le démarrage a échoué, il n'y a rien à arrêter.
afterAll(() => database?.stop());

const publishedAt = new Date('2023-02-09T15:50:00.000Z');
const aliceMessage = messageBuilder()
  .withId('m1')
  .authoredBy('Alice')
  .withText('Hello World')
  .publishedAt(publishedAt);

describe('PrismaMessageRepository', () => {
  test('save() saves a new message', async () => {
    await repository.save(aliceMessage.build());

    // On relit avec Prisma directement, sans passer par le repository.
    expect(await database.prisma.message.findMany()).toEqual([
      { id: 'm1', authorId: 'Alice', text: 'Hello World', publishedAt, replyToId: null },
    ]);
  });

  test('save() updates an existing message', async () => {
    await repository.save(aliceMessage.build());

    await repository.save(aliceMessage.withText('Edited').build());

    expect(await database.prisma.message.findMany()).toEqual([
      { id: 'm1', authorId: 'Alice', text: 'Edited', publishedAt, replyToId: null },
    ]);
  });

  test('findPage() returns the newest messages of these authors, after a position', async () => {
    const at = (minute: number) => new Date(Date.UTC(2023, 1, 9, 15, minute));
    await repository.save(aliceMessage.withId('m1').publishedAt(at(1)).build());
    await repository.save(aliceMessage.withId('m2').publishedAt(at(2)).build());
    await repository.save(aliceMessage.withId('m3').publishedAt(at(2)).authoredBy('Bob').build());
    await repository.save(aliceMessage.withId('m4').publishedAt(at(3)).build());
    await database.givenUsers('Tom');
    await repository.save(aliceMessage.withId('m5').publishedAt(at(4)).authoredBy('Tom').build());
    const authors = ['Alice', 'Bob'];

    const first = await repository.findPage({ authors, limit: 2 });
    const second = await repository.findPage({ authors, limit: 2, before: first[1]!.position });

    expect(first.map((message) => message.id)).toEqual(['m4', 'm3']);
    expect(second.map((message) => message.id)).toEqual(['m2', 'm1']);
  });

  test('findReplies() returns only the replies to this message', async () => {
    const reply = aliceMessage.withId('m2').authoredBy('Bob').replyingTo('m1').build();
    await repository.save(aliceMessage.build());
    await repository.save(reply);
    await repository.save(aliceMessage.withId('m3').replyingTo('m2').build());

    expect(await repository.findReplies('m1')).toEqual([reply]);
  });

  test('delete() keeps the replies', async () => {
    const reply = aliceMessage.withId('m2').authoredBy('Bob').replyingTo('m1').build();
    await repository.save(aliceMessage.build());
    await repository.save(reply);

    await repository.delete('m1');

    expect(await repository.findReplies('m1')).toEqual([reply]);
  });

  test('delete() removes only this message', async () => {
    await repository.save(aliceMessage.build());
    await repository.save(aliceMessage.withId('m2').build());

    await repository.delete('m1');

    expect(await database.prisma.message.findMany()).toMatchObject([{ id: 'm2' }]);
  });

  test('getById() returns the message with this id', async () => {
    await repository.save(aliceMessage.build());
    await repository.save(aliceMessage.withId('m2').withText('Another').build());

    expect(await repository.getById('m1')).toEqual(aliceMessage.build());
  });

  test('getById() returns undefined when the message does not exist', async () => {
    expect(await repository.getById('unknown')).toBeUndefined();
  });

  test('findByAuthor() returns only the messages of this author', async () => {
    const second = aliceMessage.withId('m2').withText('Second');
    await repository.save(aliceMessage.build());
    await repository.save(second.build());
    await repository.save(aliceMessage.withId('m3').authoredBy('Bob').build());

    const messages = await repository.findByAuthor('Alice');

    expect(messages).toHaveLength(2);
    expect(messages).toEqual(expect.arrayContaining([aliceMessage.build(), second.build()]));
  });
});
