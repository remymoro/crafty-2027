import { ViewWallUseCase } from '@crafty/core/application/messaging/view-wall.usecase.js';
import type { MessagePosition } from '@crafty/core/domain/messaging/message.js';
import type { TimelinePresenter } from '@crafty/core/application/messaging/timeline.presenter.js';
import { DefaultTimelinePresenter } from '@crafty/shared/timeline.default.presenter.js';
import type { TimelineLine } from '@crafty/shared/timeline.default.presenter.js';
import { StubDateProvider } from '@crafty/infra/stub-date-provider.js';
import { createFollowingFixture } from '../following/following.fixture.js';
import { messageBuilder } from '@crafty/core/testing/message.builder.js';
import { createMessagingFixture } from './messaging.fixture.js';

describe('Feature: Viewing a wall', () => {
  describe('Rule: The wall shows the messages of the user and her followees, newest first', () => {
    test("Charlie sees his messages and Alice's, but not Bob's", async () => {
      const fixture = createFixture();
      fixture.messaging.givenTheFollowingMessagesExist(messages);
      fixture.following.givenUserFollowees({ user: 'Charlie', followees: ['Alice'] });
      fixture.givenNowIs(new Date('2023-02-09T15:15:30.000Z'));

      await fixture.whenUserSeesTheWallOf('Charlie');

      fixture.thenUserShouldSee([charlieLine, aliceLine]);
    });

    test('Messages appear once even if Alice is followed twice', async () => {
      const fixture = createFixture();
      fixture.messaging.givenTheFollowingMessagesExist(messages);
      fixture.following.givenUserFollowees({ user: 'Charlie', followees: ['Alice', 'Alice'] });
      fixture.givenNowIs(new Date('2023-02-09T15:15:30.000Z'));

      await fixture.whenUserSeesTheWallOf('Charlie');

      fixture.thenUserShouldSee([charlieLine, aliceLine]);
    });
  });

  describe('Rule: The wall is read by pages of 20 messages', () => {
    test('20 messages fit in one page, there is no next page', async () => {
      const fixture = createFixture();
      fixture.messaging.givenTheFollowingMessagesExist(manyMessages(20));

      await fixture.whenUserSeesTheWallOf('Alice');

      fixture.thenTextsShouldBe(range(20, 1));
      fixture.thenThereIsNoNextPage();
    });

    test('The next page starts after the last message read', async () => {
      const fixture = createFixture();
      fixture.messaging.givenTheFollowingMessagesExist(manyMessages(25));

      await fixture.whenUserSeesTheWallOf('Alice');
      fixture.thenTextsShouldBe(range(25, 6));

      await fixture.whenUserSeesTheNextPageOf('Alice');
      fixture.thenTextsShouldBe(range(5, 1));
      fixture.thenThereIsNoNextPage();
    });

    test('A message posted in the meantime does not shift the next page', async () => {
      const fixture = createFixture();
      fixture.messaging.givenTheFollowingMessagesExist(manyMessages(25));
      await fixture.whenUserSeesTheWallOf('Alice');
      fixture.messaging.givenTheFollowingMessagesExist([numberedMessage(26)]);

      await fixture.whenUserSeesTheNextPageOf('Alice');

      fixture.thenTextsShouldBe(range(5, 1));
    });

    test('The next page works even if the last message read is deleted', async () => {
      const fixture = createFixture();
      fixture.messaging.givenTheFollowingMessagesExist(manyMessages(25));
      await fixture.whenUserSeesTheWallOf('Alice');
      await fixture.messaging.whenUserDeletesMessage({ user: 'Alice', messageId: 'id-06' });

      await fixture.whenUserSeesTheNextPageOf('Alice');

      fixture.thenTextsShouldBe(range(5, 1));
    });

    test('Messages posted at the same time are all shown once', async () => {
      const fixture = createFixture();
      const sameDate = new Date('2023-02-09T15:00:00.000Z');
      fixture.messaging.givenTheFollowingMessagesExist(manyMessages(25, sameDate));

      await fixture.whenUserSeesTheWallOf('Alice');
      const firstPage = fixture.textsSeen();
      await fixture.whenUserSeesTheNextPageOf('Alice');

      expect([...firstPage, ...fixture.textsSeen()].toSorted()).toEqual(range(25, 1).toSorted());
    });
  });
});

const numberedMessage = (number: number, date = new Date(Date.UTC(2023, 1, 9, 15, number))) =>
  messageBuilder()
    .withId(`id-${String(number).padStart(2, '0')}`)
    .authoredBy('Alice')
    .withText(`Message ${number}`)
    .publishedAt(date)
    .build();

const manyMessages = (count: number, date?: Date) =>
  Array.from({ length: count }, (_, index) => numberedMessage(index + 1, date));

// range(5, 1) : « Message 5 », « Message 4 »… jusqu'à « Message 1 ».
const range = (first: number, last: number) =>
  Array.from({ length: first - last + 1 }, (_, index) => `Message ${first - index}`);

const messages = [
  messageBuilder()
    .withId('m1')
    .authoredBy('Alice')
    .withText('I love the weather today')
    .publishedAt(new Date('2023-02-09T15:00:30.000Z'))
    .build(),
  messageBuilder()
    .withId('m2')
    .authoredBy('Bob')
    .withText('Damn! We lost!')
    .publishedAt(new Date('2023-02-09T15:01:00.000Z'))
    .build(),
  messageBuilder()
    .withId('m3')
    .authoredBy('Charlie')
    .withText('Having a coffee')
    .publishedAt(new Date('2023-02-09T15:15:00.000Z'))
    .build(),
];

const charlieLine = {
  author: 'Charlie',
  text: 'Having a coffee',
  publicationTime: 'less than a minute ago',
};

const aliceLine = {
  author: 'Alice',
  text: 'I love the weather today',
  publicationTime: '15 minutes ago',
};

const createFixture = () => {
  const messaging = createMessagingFixture();
  const following = createFollowingFixture();
  const dateProvider = new StubDateProvider();
  dateProvider.now = new Date('2023-02-09T16:00:00.000Z');
  // Les mêmes repositories que ceux remplis par les deux fixtures.
  const viewWallUseCase = new ViewWallUseCase(
    messaging.messageRepository,
    following.followeeRepository,
    messaging.userRepository,
  );
  let wall: TimelineLine[] = [];
  let next: MessagePosition | undefined;
  const defaultTimelinePresenter = new DefaultTimelinePresenter(dateProvider);
  const wallPresenter: TimelinePresenter = {
    show(timeline) {
      wall = defaultTimelinePresenter.show(timeline);
      next = timeline.next;
    },
  };

  return {
    messaging,
    following,
    givenNowIs(now: Date) {
      dateProvider.now = now;
    },
    async whenUserSeesTheWallOf(user: string) {
      await viewWallUseCase.handle({ user }, wallPresenter);
    },
    async whenUserSeesTheNextPageOf(user: string) {
      expect(next).toBeDefined();
      await viewWallUseCase.handle({ user, before: next }, wallPresenter);
    },
    textsSeen: () => wall.map((line) => line.text),
    thenTextsShouldBe(texts: string[]) {
      expect(wall.map((line) => line.text)).toEqual(texts);
    },
    thenThereIsNoNextPage() {
      expect(next).toBeUndefined();
    },
    thenUserShouldSee(expectedWall: TimelineLine[]) {
      expect(wall).toEqual(expectedWall);
    },
  };
};
