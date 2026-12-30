import type { FolloweeRepository } from '../followee.repository.js';

export type FollowUserCommand = {
  user: string;
  userToFollow: string;
};

export class FollowUserUseCase {
  constructor(private readonly followeeRepository: FolloweeRepository) {}

  async handle(command: FollowUserCommand): Promise<void> {
    await this.followeeRepository.saveFollowee({
      user: command.user,
      followee: command.userToFollow,
    });
  }
}
