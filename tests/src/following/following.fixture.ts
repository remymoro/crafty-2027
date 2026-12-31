import { FollowUserUseCase } from '@crafty/core/application/following/follow-user.usecase.js';
import type { FollowUserCommand } from '@crafty/core/application/following/follow-user.usecase.js';
import { RegisterUserUseCase } from '@crafty/core/application/authentication/register-user.usecase.js';
import type { RegisterUserCommand } from '@crafty/core/application/authentication/register-user.usecase.js';
import { SetPasswordUseCase } from '@crafty/core/application/authentication/set-password.usecase.js';
import type { SetPasswordCommand } from '@crafty/core/application/authentication/set-password.usecase.js';
import { SearchUsersUseCase } from '@crafty/core/application/users/search-users.usecase.js';
import { UnfollowUserUseCase } from '@crafty/core/application/following/unfollow-user.usecase.js';
import { ViewFolloweesUseCase } from '@crafty/core/application/following/view-followees.usecase.js';
import type { UnfollowUserCommand } from '@crafty/core/application/following/unfollow-user.usecase.js';
import { InMemoryFolloweeRepository } from '@crafty/infra/followee.inmemory.repository.js';
import { InMemorySessionRepository } from '@crafty/infra/session.inmemory.repository.js';
import { StubPasswordHasher } from '@crafty/infra/stub-password-hasher.js';
import { InMemoryUserRepository } from '@crafty/infra/user.inmemory.repository.js';

type UserFollowees = { user: string; followees: string[] };

export const createFollowingFixture = () => {
  const followeeRepository = new InMemoryFolloweeRepository();
  const userRepository = new InMemoryUserRepository();
  const passwordHasher = new StubPasswordHasher();
  const registerUserUseCase = new RegisterUserUseCase(userRepository, passwordHasher);
  const setPasswordUseCase = new SetPasswordUseCase(
    userRepository,
    new InMemorySessionRepository(),
    passwordHasher,
  );
  const followUserUseCase = new FollowUserUseCase(followeeRepository, userRepository);
  const unfollowUserUseCase = new UnfollowUserUseCase(followeeRepository, userRepository);
  const searchUsersUseCase = new SearchUsersUseCase(userRepository);
  const viewFolloweesUseCase = new ViewFolloweesUseCase(followeeRepository, userRepository);
  let error: Error | undefined;
  let followeesSeen: string[] | undefined;
  let usersFound: string[] = [];

  return {
    followeeRepository,
    givenUsersExist(...names: string[]) {
      userRepository.givenExistingUsers(...names);
    },
    givenUserFollowees({ user, followees }: UserFollowees) {
      userRepository.givenExistingUsers(user, ...followees);
      followeeRepository.givenExistingFollowees(followees.map((followee) => ({ user, followee })));
    },
    async whenUserRegisters(command: RegisterUserCommand) {
      const result = await registerUserUseCase.handle(command);
      if (result.isErr()) {
        error = result.error;
      }
    },
    async whenPasswordIsSet(command: SetPasswordCommand) {
      const result = await setPasswordUseCase.handle(command);
      if (result.isErr()) {
        error = result.error;
      }
    },
    thenPasswordHashShouldBe(name: string, hash: string | undefined) {
      expect(userRepository.passwordHashes.get(name)).toBe(hash);
    },
    async whenUserFollows(command: FollowUserCommand) {
      const result = await followUserUseCase.handle(command);
      if (result.isErr()) {
        error = result.error;
      }
    },
    async whenUserUnfollows(command: UnfollowUserCommand) {
      const result = await unfollowUserUseCase.handle(command);
      if (result.isErr()) {
        error = result.error;
      }
    },
    async whenFolloweesAreViewed(user: string) {
      const result = await viewFolloweesUseCase.handle({ user });
      if (result.isErr()) {
        error = result.error;
        return;
      }
      followeesSeen = result.value;
    },
    thenFolloweesSeenAre(names: string[]) {
      expect(followeesSeen).toEqual(names);
    },
    async whenUsersAreSearched(search: string) {
      usersFound = await searchUsersUseCase.handle({ search });
    },
    thenUsersFoundAre(names: string[]) {
      expect(usersFound).toEqual(names);
    },
    thenErrorShouldBe(expectedError: new () => Error) {
      expect(error).toBeInstanceOf(expectedError);
    },
    async thenUserShouldExist(name: string) {
      expect((await userRepository.getByName(name))?.name).toBe(name);
    },
    async thenUserShouldNotExist(name: string) {
      expect(await userRepository.getByName(name)).toBeUndefined();
    },
    async thenUserFolloweesAre({ user, followees }: UserFollowees) {
      expect(await followeeRepository.getFolloweesOf(user)).toEqual(followees);
    },
  };
};
