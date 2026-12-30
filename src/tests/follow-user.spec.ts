import { FollowUserUseCase } from '../application/usecases/follow-user.usecase.js';
import type { FollowUserCommand } from '../application/usecases/follow-user.usecase.js';
import { InMemoryFolloweeRepository } from '../infra/followee.inmemory.repository.js';

describe('Feature: Following a user', () => {
  test('Alice can follow Bob', async () => {
    const fixture = createFixture();
    fixture.givenUserFollowees({ user: 'Alice', followees: ['Charlie'] });

    await fixture.whenUserFollows({ user: 'Alice', userToFollow: 'Bob' });

    fixture.thenUserFolloweesAre({ user: 'Alice', followees: ['Charlie', 'Bob'] });
  });

  test('Alice can follow Bob when she follows nobody yet', async () => {
    const fixture = createFixture();

    await fixture.whenUserFollows({ user: 'Alice', userToFollow: 'Bob' });

    fixture.thenUserFolloweesAre({ user: 'Alice', followees: ['Bob'] });
  });
});

type UserFollowees = { user: string; followees: string[] };

const createFixture = () => {
  const followeeRepository = new InMemoryFolloweeRepository();
  const followUserUseCase = new FollowUserUseCase(followeeRepository);

  return {
    givenUserFollowees({ user, followees }: UserFollowees) {
      followeeRepository.givenExistingFollowees(followees.map((followee) => ({ user, followee })));
    },
    async whenUserFollows(command: FollowUserCommand) {
      await followUserUseCase.handle(command);
    },
    thenUserFolloweesAre({ user, followees }: UserFollowees) {
      expect(followeeRepository.getFolloweesOf(user)).toEqual(followees);
    },
  };
};
