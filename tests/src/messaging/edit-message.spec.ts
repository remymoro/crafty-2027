import { MessageNotFoundError } from '@crafty/core/application/messaging/message-not-found.error.js';
import { EmptyMessageError, MessageTooLongError, NotMessageAuthorError } from '@crafty/core/domain/messaging/message.js';
import { messageBuilder } from '@crafty/core/testing/message.builder.js';
import { createMessagingFixture } from './messaging.fixture.js';
import type { MessagingFixture } from './messaging.fixture.js';

let fixture: MessagingFixture;

beforeEach(() => {
  fixture = createMessagingFixture();
});

const originalMessage = messageBuilder()
  .withId('message-id')
  .authoredBy('Alice')
  .withText('Hello World');

describe('Feature: Editing a message', () => {
  describe('Rule: The edited text cannot be longer than 280 characters', () => {
    test('Alice can edit her message', async () => {
      fixture.givenTheFollowingMessagesExist([originalMessage.withText('Hello Wrld').build()]);

      await fixture.whenUserEditsMessage({
        user: 'Alice',
        messageId: 'message-id',
        text: 'Hello World',
      });

      await fixture.thenMessageShouldBe(originalMessage.build());
    });

    test('Alice cannot edit her message to 281 characters', async () => {
      fixture.givenTheFollowingMessagesExist([originalMessage.build()]);

      await fixture.whenUserEditsMessage({
        user: 'Alice',
        messageId: 'message-id',
        text: 'a'.repeat(281),
      });

      await fixture.thenMessageShouldBe(originalMessage.build());
      fixture.thenErrorShouldBe(MessageTooLongError);
    });
  });

  describe('Rule: The edited text cannot be empty', () => {
    test.each(['', '     '])('Alice cannot edit her message to "%s"', async (text) => {
      fixture.givenTheFollowingMessagesExist([originalMessage.build()]);

      await fixture.whenUserEditsMessage({
        user: 'Alice',
        messageId: 'message-id',
        text,
      });

      await fixture.thenMessageShouldBe(originalMessage.build());
      fixture.thenErrorShouldBe(EmptyMessageError);
    });
  });

  describe('Rule: Only the author can edit a message', () => {
    test('"alice" is Alice, she can edit', async () => {
      fixture.givenTheFollowingMessagesExist([originalMessage.build()]);

      await fixture.whenUserEditsMessage({
        user: 'alice',
        messageId: 'message-id',
        text: 'Edited',
      });

      await fixture.thenMessageShouldBe(originalMessage.withText('Edited').build());
    });

    test("Bob cannot edit Alice's message", async () => {
      fixture.givenTheFollowingMessagesExist([originalMessage.build()]);

      await fixture.whenUserEditsMessage({
        user: 'Bob',
        messageId: 'message-id',
        text: 'Hacked by Bob',
      });

      fixture.thenErrorShouldBe(NotMessageAuthorError);
      await fixture.thenMessageShouldBe(originalMessage.build());
    });
  });

  describe('Rule: Only an existing message can be edited', () => {
    test('Editing a message leaves the other messages unchanged', async () => {
      const otherMessage = originalMessage.withId('other-id').withText('Another message').build();
      fixture.givenTheFollowingMessagesExist([otherMessage, originalMessage.build()]);

      await fixture.whenUserEditsMessage({
        user: 'Alice',
        messageId: 'message-id',
        text: 'Edited',
      });

      await fixture.thenMessageShouldBe(originalMessage.withText('Edited').build());
      await fixture.thenMessageShouldBe(otherMessage);
    });

    test('Alice cannot edit an unknown message', async () => {
      await fixture.whenUserEditsMessage({
        user: 'Alice',
        messageId: 'unknown',
        text: 'Hello',
      });

      fixture.thenErrorShouldBe(MessageNotFoundError);
    });
  });
});
