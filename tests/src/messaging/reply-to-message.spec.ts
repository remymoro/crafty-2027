import { MessageNotFoundError } from '@crafty/core/application/messaging/message-not-found.error.js';
import { UserNotFoundError } from '@crafty/core/application/users/user-not-found.error.js';
import { EmptyMessageError, MessageTooLongError } from '@crafty/core/domain/messaging/message.js';
import { messageBuilder } from '@crafty/core/testing/message.builder.js';
import { createMessagingFixture } from './messaging.fixture.js';
import type { MessagingFixture } from './messaging.fixture.js';

const now = new Date('2023-02-14T19:00:00.000Z');
const aliceMessage = messageBuilder().withId('alice-id').authoredBy('Alice').build();
const bobReply = messageBuilder()
  .withId('bob-id')
  .authoredBy('Bob')
  .withText('Hi Alice')
  .publishedAt(now)
  .replyingTo('alice-id')
  .build();

let fixture: MessagingFixture;

beforeEach(() => {
  fixture = createMessagingFixture();
  fixture.givenUsersExist('Bob');
  fixture.givenNowIs(now);
});

describe('Feature: Replying to a message', () => {
  test("Bob can reply to Alice's message", async () => {
    fixture.givenTheFollowingMessagesExist([aliceMessage]);

    await fixture.whenUserReplies({
      id: 'bob-id',
      author: 'bob',
      text: 'Hi Alice',
      messageId: 'alice-id',
    });

    await fixture.thenMessageShouldBe(bobReply);
  });

  test.each([
    ['', EmptyMessageError],
    ['a'.repeat(281), MessageTooLongError],
  ])('A reply follows the rules of a message', async (text, expectedError) => {
    fixture.givenTheFollowingMessagesExist([aliceMessage]);

    await fixture.whenUserReplies({ id: 'bob-id', author: 'Bob', text, messageId: 'alice-id' });

    fixture.thenErrorShouldBe(expectedError);
    await fixture.thenMessageShouldNotExist('bob-id');
  });

  test('Bob cannot reply to an unknown message', async () => {
    await fixture.whenUserReplies({
      id: 'bob-id',
      author: 'Bob',
      text: 'Hi',
      messageId: 'unknown',
    });

    fixture.thenErrorShouldBe(MessageNotFoundError);
    await fixture.thenMessageShouldNotExist('bob-id');
  });

  test('Zorro is not registered, he cannot reply', async () => {
    fixture.givenTheFollowingMessagesExist([aliceMessage]);

    await fixture.whenUserReplies({
      id: 'zorro-id',
      author: 'Zorro',
      text: 'Hi',
      messageId: 'alice-id',
    });

    fixture.thenErrorShouldBe(UserNotFoundError);
  });
});

describe('Feature: Viewing a conversation', () => {
  test('The message comes first, then its replies from oldest to newest', async () => {
    const laterReply = messageBuilder()
      .withId('later-id')
      .authoredBy('Alice')
      .publishedAt(new Date(now.getTime() + 60_000))
      .replyingTo('alice-id')
      .build();
    const otherMessage = messageBuilder().withId('other-id').authoredBy('Bob').build();
    fixture.givenTheFollowingMessagesExist([laterReply, otherMessage, bobReply, aliceMessage]);

    await fixture.whenConversationIsViewed('alice-id');

    fixture.thenConversationShouldBe({ message: aliceMessage, replies: [bobReply, laterReply] });
  });

  test("Bob's reply stays when Alice deletes her message", async () => {
    fixture.givenTheFollowingMessagesExist([aliceMessage, bobReply]);

    await fixture.whenUserDeletesMessage({ user: 'Alice', messageId: 'alice-id' });
    await fixture.whenConversationIsViewed('alice-id');

    fixture.thenConversationShouldBe({ message: null, replies: [bobReply] });
  });

  test('An unknown message without replies has no conversation', async () => {
    await fixture.whenConversationIsViewed('unknown');

    fixture.thenErrorShouldBe(MessageNotFoundError);
  });
});
