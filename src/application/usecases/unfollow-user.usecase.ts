import type { FolloweeRepository } from '../followee.repository.js';

export type UnfollowUserCommand = {
  user: string;
  userToUnfollow: string;
};

export class UnfollowUserUseCase {
  constructor(private readonly followeeRepository: FolloweeRepository) {}

  // Pas de Result : si on ne suivait pas cette personne, il n'y a rien à refuser.
  async handle(command: UnfollowUserCommand): Promise<void> {
    await this.followeeRepository.deleteFollowee({
      user: command.user,
      followee: command.userToUnfollow,
    });
  }
}
