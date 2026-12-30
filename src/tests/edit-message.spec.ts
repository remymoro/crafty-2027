import { messageBuilder } from './message.builder.js';
import { createMessagingFixture } from './messaging.fixture.js';
import type { MessagingFixture } from './messaging.fixture.js';

let fixture: MessagingFixture;

beforeEach(() => {
  fixture = createMessagingFixture();
});

describe('Feature: Editing a message', () => {
  describe('Rule: The edited text cannot be longer than 280 characters', () => {
    // Mis de côté (skip) tant que le cas d'usage n'existe pas.
    test.skip('Alice can edit her message', async () => {
      const aliceMessage = messageBuilder()
        .withId('message-id')
        .authoredBy('Alice')
        .withText('Hello Wrld');
      fixture.givenTheFollowingMessagesExist([aliceMessage.build()]);

      await fixture.whenUserEditsMessage({ messageId: 'message-id', text: 'Hello World' });

      fixture.thenMessageShouldBe(aliceMessage.withText('Hello World').build());
    });
  });
});
