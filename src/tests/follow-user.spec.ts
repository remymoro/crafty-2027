import { CannotFollowYourselfError } from '../application/usecases/follow-user.usecase.js';
import { createFollowingFixture } from './following.fixture.js';

describe('Feature: Following a user', () => {
  test('Alice can follow Bob', async () => {
    const fixture = createFollowingFixture();
    fixture.givenUserFollowees({ user: 'Alice', followees: ['Charlie'] });

    await fixture.whenUserFollows({ user: 'Alice', userToFollow: 'Bob' });

    await fixture.thenUserFolloweesAre({ user: 'Alice', followees: ['Charlie', 'Bob'] });
  });

  test('Alice can follow Bob when she follows nobody yet', async () => {
    const fixture = createFollowingFixture();

    await fixture.whenUserFollows({ user: 'Alice', userToFollow: 'Bob' });

    await fixture.thenUserFolloweesAre({ user: 'Alice', followees: ['Bob'] });
  });

  test('Alice cannot follow herself', async () => {
    const fixture = createFollowingFixture();
    fixture.givenUserFollowees({ user: 'Alice', followees: ['Charlie'] });

    await fixture.whenUserFollows({ user: 'Alice', userToFollow: 'Alice' });

    fixture.thenErrorShouldBe(CannotFollowYourselfError);
    await fixture.thenUserFolloweesAre({ user: 'Alice', followees: ['Charlie'] });
  });
});
