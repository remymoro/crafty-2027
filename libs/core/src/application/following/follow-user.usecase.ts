import { CannotFollowYourselfError } from '../../domain/users/user.js';
import type { FolloweeRepository } from './followee.repository.js';
import { Err, Ok } from '../result.js';
import type { Result } from '../result.js';
import { UserNotFoundError } from '../users/user-not-found.error.js';
import type { UserRepository } from '../users/user.repository.js';

export type FollowUserCommand = {
  user: string;
  userToFollow: string;
};

export class FollowUserUseCase {
  constructor(
    private readonly followeeRepository: FolloweeRepository,
    private readonly userRepository: UserRepository,
  ) {}

  async handle(
    command: FollowUserCommand,
  ): Promise<Result<void, UserNotFoundError | CannotFollowYourselfError>> {
    const user = await this.userRepository.getByName(command.user);
    const userToFollow = await this.userRepository.getByName(command.userToFollow);
    if (!user || !userToFollow) {
      return Err.of(new UserNotFoundError());
    }

    try {
      user.checkCanFollow(userToFollow);
    } catch (error) {
      if (error instanceof CannotFollowYourselfError) {
        return Err.of(error);
      }
      throw error;
    }

    await this.followeeRepository.saveFollowee({ user: user.name, followee: userToFollow.name });
    return Ok.of(undefined);
  }
}
