import { createFollowingFixture } from './following.fixture.js';

describe('Feature: Unfollowing a user', () => {
  test('Alice can unfollow Bob, she still follows Charlie', async () => {
    const fixture = createFollowingFixture();
    fixture.givenUserFollowees({ user: 'Alice', followees: ['Bob', 'Charlie'] });

    await fixture.whenUserUnfollows({ user: 'Alice', userToUnfollow: 'Bob' });

    await fixture.thenUserFolloweesAre({ user: 'Alice', followees: ['Charlie'] });
  });

  test('Nothing changes when Alice was not following Bob', async () => {
    const fixture = createFollowingFixture();
    fixture.givenUserFollowees({ user: 'Alice', followees: ['Charlie'] });

    await fixture.whenUserUnfollows({ user: 'Alice', userToUnfollow: 'Bob' });

    await fixture.thenUserFolloweesAre({ user: 'Alice', followees: ['Charlie'] });
  });

  test('Bob still follows Alice when Alice unfollows Bob', async () => {
    const fixture = createFollowingFixture();
    fixture.givenUserFollowees({ user: 'Alice', followees: ['Bob'] });
    fixture.givenUserFollowees({ user: 'Bob', followees: ['Alice'] });

    await fixture.whenUserUnfollows({ user: 'Alice', userToUnfollow: 'Bob' });

    await fixture.thenUserFolloweesAre({ user: 'Alice', followees: [] });
    await fixture.thenUserFolloweesAre({ user: 'Bob', followees: ['Alice'] });
  });
});
