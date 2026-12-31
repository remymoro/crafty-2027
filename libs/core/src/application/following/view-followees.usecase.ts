import type { FolloweeRepository } from './followee.repository.js';
import { Err, Ok } from '../result.js';
import type { Result } from '../result.js';
import { UserNotFoundError } from '../users/user-not-found.error.js';
import type { UserRepository } from '../users/user.repository.js';

export class ViewFolloweesUseCase {
  constructor(
    private readonly followeeRepository: FolloweeRepository,
    private readonly userRepository: UserRepository,
  ) {}

  // Les noms des personnes suivies.
  async handle(command: { user: string }): Promise<Result<string[], UserNotFoundError>> {
    const user = await this.userRepository.getByName(command.user);
    if (!user) {
      return Err.of(new UserNotFoundError());
    }
    return Ok.of(await this.followeeRepository.getFolloweesOf(user.name));
  }
}
