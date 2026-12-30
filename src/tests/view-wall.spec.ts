import { ViewWallUseCase } from '../application/usecases/view-wall.usecase.js';
import type { TimelinePresenter } from '../application/timeline.presenter.js';
import { DefaultTimelinePresenter } from '../apps/timeline.default.presenter.js';
import type { TimelineLine } from '../apps/timeline.default.presenter.js';
import { StubDateProvider } from '../infra/stub-date-provider.js';
import { createFollowingFixture } from './following.fixture.js';
import { messageBuilder } from './message.builder.js';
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
});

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
  // Les mêmes repositories que ceux remplis par les deux fixtures.
  const viewWallUseCase = new ViewWallUseCase(
    messaging.messageRepository,
    following.followeeRepository,
    messaging.userRepository,
  );
  let wall: TimelineLine[] = [];
  const defaultTimelinePresenter = new DefaultTimelinePresenter(dateProvider);
  const wallPresenter: TimelinePresenter = {
    show(timeline) {
      wall = defaultTimelinePresenter.show(timeline);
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
    thenUserShouldSee(expectedWall: TimelineLine[]) {
      expect(wall).toEqual(expectedWall);
    },
  };
};
