import type { FolloweeRepository } from './followee.repository.js';
import { Err, Ok } from '../result.js';
import type { Result } from '../result.js';
import { UserNotFoundError } from '../users/user-not-found.error.js';
import type { UserRepository } from '../users/user.repository.js';

export type UnfollowUserCommand = {
  user: string;
  userToUnfollow: string;
};

export class UnfollowUserUseCase {
  constructor(
    private readonly followeeRepository: FolloweeRepository,
    private readonly userRepository: UserRepository,
  ) {}

  async handle(command: UnfollowUserCommand): Promise<Result<void, UserNotFoundError>> {
    const user = await this.userRepository.getByName(command.user);
    const userToUnfollow = await this.userRepository.getByName(command.userToUnfollow);
    if (!user || !userToUnfollow) {
      return Err.of(new UserNotFoundError());
    }

    // Si on ne suivait pas cette personne, rien ne change : ce n'est pas une erreur.
    await this.followeeRepository.deleteFollowee({
      user: user.name,
      followee: userToUnfollow.name,
    });
    return Ok.of(undefined);
  }
}
