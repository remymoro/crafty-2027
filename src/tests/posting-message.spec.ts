import { MessageTooLongError, PostMessageUseCase } from '../post-message.usecase.js';
import type {
  DateProvider,
  Message,
  MessageRepository,
  PostMessageCommand,
} from '../post-message.usecase.js';

class InMemoryMessageRepository implements MessageRepository {
  save(msg: Message): void {
    message = msg;
  }
}

class StubDateProvider implements DateProvider {
  now!: Date;

  getNow(): Date {
    return this.now;
  }
}

describe('Feature: Posting a message', () => {
  describe('Rule: A message can contain a maximum of 280 characters', () => {
    test('Alice can post a message on her timeline', () => {
      givenNowIs(new Date('2023-01-19T19:00:00.000Z'));

      whenUserPostsMessage({
        id: 'message-id',
        text: 'Hello World',
        author: 'Alice',
      });

      thenPostedMessageShouldBe({
        id: 'message-id',
        text: 'Hello World',
        author: 'Alice',
        publishedAt: new Date('2023-01-19T19:00:00.000Z'),
      });
    });

    test('Alice cannot post a message of 281 characters', () => {
      givenNowIs(new Date('2023-01-19T19:00:00.000Z'));

      const longMessage = 'a'.repeat(281);

      whenUserPostsMessage({
        id: 'message-id-3',
        text: longMessage,
        author: 'Alice',
      });

      thenErrorShouldBe(MessageTooLongError);
    });
  });
});

let message: Message;

const messageRepository = new InMemoryMessageRepository();
const dateProvider = new StubDateProvider();
const postMessageUseCase = new PostMessageUseCase(messageRepository, dateProvider);

function givenNowIs(now: Date) {
  dateProvider.now = now;
}

function thenPostedMessageShouldBe(expectedMessage: Message) {
  expect(message).toEqual(expectedMessage);
}


let error: Error | undefined;

function whenUserPostsMessage(command: PostMessageCommand) {
  try {
    postMessageUseCase.handle(command);
  } catch (err) {
    error = err as Error;
  }
}

function thenErrorShouldBe(expectedError: new (...args: any[]) => Error) {
  expect(error).toBeInstanceOf(expectedError);
}
