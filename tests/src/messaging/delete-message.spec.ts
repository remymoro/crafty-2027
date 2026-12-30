import { MessageNotFoundError } from '@crafty/core/application/messaging/message-not-found.error.js';
import { NotMessageAuthorError } from '@crafty/core/domain/messaging/message.js';
import { messageBuilder } from '@crafty/core/testing/message.builder.js';
import { createMessagingFixture } from './messaging.fixture.js';
import type { MessagingFixture } from './messaging.fixture.js';

let fixture: MessagingFixture;

beforeEach(() => {
  fixture = createMessagingFixture();
});

const aliceMessage = messageBuilder().withId('message-id').authoredBy('Alice').build();

describe('Feature: Deleting a message', () => {
  test('Alice can delete her message, the others stay', async () => {
    const otherMessage = messageBuilder().withId('other-id').authoredBy('Alice').build();
    fixture.givenTheFollowingMessagesExist([aliceMessage, otherMessage]);

    await fixture.whenUserDeletesMessage({ user: 'Alice', messageId: 'message-id' });

    await fixture.thenMessageShouldNotExist('message-id');
    await fixture.thenMessageShouldBe(otherMessage);
  });

  test("Bob cannot delete Alice's message", async () => {
    fixture.givenTheFollowingMessagesExist([aliceMessage]);

    await fixture.whenUserDeletesMessage({ user: 'Bob', messageId: 'message-id' });

    fixture.thenErrorShouldBe(NotMessageAuthorError);
    await fixture.thenMessageShouldBe(aliceMessage);
  });

  test('Alice cannot delete an unknown message', async () => {
    await fixture.whenUserDeletesMessage({ user: 'Alice', messageId: 'unknown' });

    fixture.thenErrorShouldBe(MessageNotFoundError);
  });
});
