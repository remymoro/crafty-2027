import { FollowUserUseCase } from '../application/usecases/follow-user.usecase.js';
import type { FollowUserCommand } from '../application/usecases/follow-user.usecase.js';
import { InMemoryFolloweeRepository } from '../infra/followee.inmemory.repository.js';

type UserFollowees = { user: string; followees: string[] };

export const createFollowingFixture = () => {
  const followeeRepository = new InMemoryFolloweeRepository();
  const followUserUseCase = new FollowUserUseCase(followeeRepository);

  return {
    followeeRepository,
    givenUserFollowees({ user, followees }: UserFollowees) {
      followeeRepository.givenExistingFollowees(followees.map((followee) => ({ user, followee })));
    },
    async whenUserFollows(command: FollowUserCommand) {
      await followUserUseCase.handle(command);
    },
    async thenUserFolloweesAre({ user, followees }: UserFollowees) {
      expect(await followeeRepository.getFolloweesOf(user)).toEqual(followees);
    },
  };
};
