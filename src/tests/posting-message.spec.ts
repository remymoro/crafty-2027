import { EmptyMessageError, MessageTooLongError, PostMessageUseCase } from '../post-message.usecase.js';
import { InMemoryMessageRepository } from '../message.inmemory.repository.js';
import type { DateProvider, PostMessageCommand } from '../post-message.usecase.js';
import type { Message } from '../message.js';

class StubDateProvider implements DateProvider {
  now!: Date;

  getNow(): Date {
    return this.now;
  }
}

const createFixture = () => {
  let error: Error | undefined;
  const messageRepository = new InMemoryMessageRepository();
  const dateProvider = new StubDateProvider();
  const postMessageUseCase = new PostMessageUseCase(messageRepository, dateProvider);

  return {
    givenNowIs(now: Date) {
      dateProvider.now = now;
    },
    async whenUserPostsMessage(command: PostMessageCommand) {
      try {
        await postMessageUseCase.handle(command);
      } catch (caught) {
        error = caught as Error;
      }
    },
    thenPostedMessageShouldBe(expectedMessage: Message) {
      expect(messageRepository.getMessageById(expectedMessage.id)).toEqual(expectedMessage);
    },
    thenErrorShouldBe(expectedError: new () => Error) {
      expect(error).toBeInstanceOf(expectedError);
    },
  };
};

let fixture: ReturnType<typeof createFixture>;

beforeEach(() => {
  fixture = createFixture();
});

describe('Feature: Posting a message', () => {
  describe('Rule: A message can contain a maximum of 280 characters', () => {
    test('Alice can post a message on her timeline', async () => {
      fixture.givenNowIs(new Date('2023-01-19T19:00:00.000Z'));

      await fixture.whenUserPostsMessage({
        id: 'message-id',
        text: 'Hello World',
        author: 'Alice',
      });

      fixture.thenPostedMessageShouldBe({
        id: 'message-id',
        text: 'Hello World',
        author: 'Alice',
        publishedAt: new Date('2023-01-19T19:00:00.000Z'),
      });
    });

    test('Alice cannot post a message of 281 characters', async () => {
      fixture.givenNowIs(new Date('2023-01-19T19:00:00.000Z'));

      await fixture.whenUserPostsMessage({
        id: 'message-id-3',
        text: 'a'.repeat(281),
        author: 'Alice',
      });

      fixture.thenErrorShouldBe(MessageTooLongError);
    });
  });

  describe('Rule: A message cannot be empty', () => {
    test('Alice cannot post an empty message', async () => {
      fixture.givenNowIs(new Date('2023-01-19T19:00:00.000Z'));

      await fixture.whenUserPostsMessage({
        id: 'message-id-1',
        text: '',
        author: 'Alice',
      });

      fixture.thenErrorShouldBe(EmptyMessageError);
    });

    test('Alice cannot post a message containing only spaces', async () => {
      fixture.givenNowIs(new Date('2023-01-19T19:00:00.000Z'));

      await fixture.whenUserPostsMessage({
        id: 'message-id-2',
        text: '     ',
        author: 'Alice',
      });

      fixture.thenErrorShouldBe(EmptyMessageError);
    });
  });
});
