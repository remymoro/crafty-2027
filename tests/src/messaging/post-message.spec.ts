import { PostMessageUseCase } from '@crafty/core/application/messaging/post-message.usecase.js';
import { UserNotFoundError } from '@crafty/core/application/users/user-not-found.error.js';
import { EmptyMessageError, MessageTooLongError } from '@crafty/core/domain/messaging/message.js';
import { messageBuilder } from '@crafty/core/testing/message.builder.js';
import { createMessagingFixture } from './messaging.fixture.js';
import type { MessagingFixture } from './messaging.fixture.js';

let fixture: MessagingFixture;

beforeEach(() => {
  fixture = createMessagingFixture();
  fixture.givenUsersExist('Alice');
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

      await fixture.thenMessageShouldBe(
        messageBuilder()
          .withId('message-id')
          .authoredBy('Alice')
          .withText('Hello World')
          .publishedAt(new Date('2023-01-19T19:00:00.000Z'))
          .build(),
      );
    });

    test('Alice can post a message of exactly 280 characters', async () => {
      const now = new Date('2023-01-19T19:00:00.000Z');
      const text = 'a'.repeat(280);
      fixture.givenNowIs(now);

      await fixture.whenUserPostsMessage({ id: 'message-id', text, author: 'Alice' });

      await fixture.thenMessageShouldBe(
        messageBuilder()
          .withId('message-id')
          .authoredBy('Alice')
          .withText(text)
          .publishedAt(now)
          .build(),
      );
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

  describe('Rule: Only a registered user can post', () => {
    test('Zorro is not registered, he cannot post', async () => {
      fixture.givenNowIs(new Date('2023-01-19T19:00:00.000Z'));

      await fixture.whenUserPostsMessage({ id: 'message-id', text: 'Hello', author: 'Zorro' });

      fixture.thenErrorShouldBe(UserNotFoundError);
      await fixture.thenMessageShouldNotExist('message-id');
    });

    test('"alice" posts as Alice', async () => {
      fixture.givenNowIs(new Date('2023-01-19T19:00:00.000Z'));

      await fixture.whenUserPostsMessage({ id: 'message-id', text: 'Hello', author: 'alice' });

      await fixture.thenAuthorShouldBe('message-id', 'Alice');
    });
  });

  describe('Rule: A technical failure is not an expected error', () => {
    test('The failure is thrown, not hidden in a Result', async () => {
      const brokenClock = {
        getNow(): Date {
          throw new Error('Clock failure');
        },
      };
      const useCase = new PostMessageUseCase(
        fixture.messageRepository,
        fixture.userRepository,
        brokenClock,
      );

      const posting = useCase.handle({ id: 'message-id', text: 'Hello', author: 'Alice' });

      await expect(posting).rejects.toThrow('Clock failure');
    });
  });
});
