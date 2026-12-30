import { UserNotFoundError } from '@crafty/core/application/users/user-not-found.error.js';
import { messageBuilder } from '@crafty/core/testing/message.builder.js';
import { createMessagingFixture } from './messaging.fixture.js';

test('Alice sees her messages from newest to oldest', async () => {
  const fixture = createMessagingFixture();
  const aliceMessage = messageBuilder().authoredBy('Alice');
  fixture.givenTheFollowingMessagesExist([
    aliceMessage
      .withId('message-1')
      .withText('My first message')
      .publishedAt(new Date('2023-02-07T16:28:00.000Z'))
      .build(),
    messageBuilder()
      .withId('message-2')
      .authoredBy('Bob')
      .withText("Hi it's Bob")
      .publishedAt(new Date('2023-02-07T16:29:00.000Z'))
      .build(),
    aliceMessage
      .withId('message-3')
      .withText('How are you all?')
      .publishedAt(new Date('2023-02-07T16:30:00.000Z'))
      .build(),
    aliceMessage
      .withId('message-4')
      .withText('My last message')
      .publishedAt(new Date('2023-02-07T16:30:30.000Z'))
      .build(),
  ]);
  fixture.givenNowIs(new Date('2023-02-07T16:31:00.000Z'));

  await fixture.whenUserSeesTheTimelineOf('Alice');

  fixture.thenUserShouldSee([
    { author: 'Alice', text: 'My last message', publicationTime: 'less than a minute ago' },
    { author: 'Alice', text: 'How are you all?', publicationTime: '1 minute ago' },
    { author: 'Alice', text: 'My first message', publicationTime: '3 minutes ago' },
  ]);
});

test('"alice" shows the messages of Alice', async () => {
  const fixture = createMessagingFixture();
  const now = new Date('2023-02-07T16:30:00.000Z');
  fixture.givenTheFollowingMessagesExist([
    messageBuilder().authoredBy('Alice').withText('Hello').publishedAt(now).build(),
  ]);
  fixture.givenNowIs(now);

  await fixture.whenUserSeesTheTimelineOf('alice');

  fixture.thenUserShouldSee([
    { author: 'Alice', text: 'Hello', publicationTime: 'less than a minute ago' },
  ]);
});

test('The timeline of an unregistered user cannot be seen', async () => {
  const fixture = createMessagingFixture();

  await fixture.whenUserSeesTheTimelineOf('Zorro');

  fixture.thenErrorShouldBe(UserNotFoundError);
});
