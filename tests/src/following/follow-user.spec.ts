import { UserNotFoundError } from '@crafty/core/application/users/user-not-found.error.js';
import { CannotFollowYourselfError } from '@crafty/core/domain/users/user.js';
import { createFollowingFixture } from './following.fixture.js';

describe('Feature: Following a user', () => {
  test('Alice can follow Bob', async () => {
    const fixture = createFollowingFixture();
    fixture.givenUserFollowees({ user: 'Alice', followees: ['Charlie'] });
    fixture.givenUsersExist('Bob');

    await fixture.whenUserFollows({ user: 'Alice', userToFollow: 'Bob' });

    await fixture.thenUserFolloweesAre({ user: 'Alice', followees: ['Charlie', 'Bob'] });
  });

  test('Alice can follow Bob when she follows nobody yet', async () => {
    const fixture = createFollowingFixture();
    fixture.givenUsersExist('Alice', 'Bob');

    await fixture.whenUserFollows({ user: 'Alice', userToFollow: 'Bob' });

    await fixture.thenUserFolloweesAre({ user: 'Alice', followees: ['Bob'] });
  });

  test('Alice can write the name in lowercase', async () => {
    const fixture = createFollowingFixture();
    fixture.givenUsersExist('Alice', 'Bob');

    await fixture.whenUserFollows({ user: 'alice', userToFollow: 'bob' });

    await fixture.thenUserFolloweesAre({ user: 'Alice', followees: ['Bob'] });
  });

  test.each([
    { user: 'Alice', userToFollow: 'Zorro' },
    { user: 'Zorro', userToFollow: 'Alice' },
  ])('$user cannot follow $userToFollow: Zorro is not registered', async (command) => {
    const fixture = createFollowingFixture();
    fixture.givenUsersExist('Alice');

    await fixture.whenUserFollows(command);

    fixture.thenErrorShouldBe(UserNotFoundError);
    await fixture.thenUserFolloweesAre({ user: command.user, followees: [] });
  });

  test.each(['Alice', 'alice'])('Alice cannot follow herself as "%s"', async (userToFollow) => {
    const fixture = createFollowingFixture();
    fixture.givenUserFollowees({ user: 'Alice', followees: ['Charlie'] });

    await fixture.whenUserFollows({ user: 'Alice', userToFollow });

    fixture.thenErrorShouldBe(CannotFollowYourselfError);
    await fixture.thenUserFolloweesAre({ user: 'Alice', followees: ['Charlie'] });
  });
});
