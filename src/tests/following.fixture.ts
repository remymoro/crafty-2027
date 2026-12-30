import { FollowUserUseCase } from '../application/usecases/follow-user.usecase.js';
import type { FollowUserCommand } from '../application/usecases/follow-user.usecase.js';
import { UnfollowUserUseCase } from '../application/usecases/unfollow-user.usecase.js';
import type { UnfollowUserCommand } from '../application/usecases/unfollow-user.usecase.js';
import { InMemoryFolloweeRepository } from '../infra/followee.inmemory.repository.js';

type UserFollowees = { user: string; followees: string[] };

export const createFollowingFixture = () => {
  const followeeRepository = new InMemoryFolloweeRepository();
  const followUserUseCase = new FollowUserUseCase(followeeRepository);
  const unfollowUserUseCase = new UnfollowUserUseCase(followeeRepository);
  let error: Error | undefined;

  return {
    followeeRepository,
    givenUserFollowees({ user, followees }: UserFollowees) {
      followeeRepository.givenExistingFollowees(followees.map((followee) => ({ user, followee })));
    },
    async whenUserFollows(command: FollowUserCommand) {
      const result = await followUserUseCase.handle(command);
      if (result.isErr()) {
        error = result.error;
      }
    },
    async whenUserUnfollows(command: UnfollowUserCommand) {
      await unfollowUserUseCase.handle(command);
    },
    thenErrorShouldBe(expectedError: new () => Error) {
      expect(error).toBeInstanceOf(expectedError);
    },
    async thenUserFolloweesAre({ user, followees }: UserFollowees) {
      expect(await followeeRepository.getFolloweesOf(user)).toEqual(followees);
    },
  };
};
