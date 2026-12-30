import type { FolloweeRepository } from '../followee.repository.js';
import { Err, Ok } from '../result.js';
import type { Result } from '../result.js';

export type FollowUserCommand = {
  user: string;
  userToFollow: string;
};

export class CannotFollowYourselfError extends Error {}

export class FollowUserUseCase {
  constructor(private readonly followeeRepository: FolloweeRepository) {}

  async handle(command: FollowUserCommand): Promise<Result<void, CannotFollowYourselfError>> {
    // Règle : on ne peut pas se suivre soi-même.
    if (command.user === command.userToFollow) {
      return Err.of(new CannotFollowYourselfError());
    }

    await this.followeeRepository.saveFollowee({
      user: command.user,
      followee: command.userToFollow,
    });
    return Ok.of(undefined);
  }
}
