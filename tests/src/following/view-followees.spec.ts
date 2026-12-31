import { UserNotFoundError } from '@crafty/core/application/users/user-not-found.error.js';
import { createFollowingFixture } from './following.fixture.js';

describe('Feature: Viewing the followees', () => {
  test.each(['Alice', 'alice'])('"%s" sees only the people she follows', async (user) => {
    const fixture = createFollowingFixture();
    fixture.givenUserFollowees({ user: 'Alice', followees: ['Bob', 'Charlie'] });
    fixture.givenUserFollowees({ user: 'Bob', followees: ['Tom'] });

    await fixture.whenFolloweesAreViewed(user);

    fixture.thenFolloweesSeenAre(['Bob', 'Charlie']);
  });

  test('Alice sees nobody when she follows nobody', async () => {
    const fixture = createFollowingFixture();
    fixture.givenUsersExist('Alice');

    await fixture.whenFolloweesAreViewed('Alice');

    fixture.thenFolloweesSeenAre([]);
  });

  test('Somebody who is not registered has no followees to view', async () => {
    const fixture = createFollowingFixture();

    await fixture.whenFolloweesAreViewed('Zorro');

    fixture.thenErrorShouldBe(UserNotFoundError);
  });
});
