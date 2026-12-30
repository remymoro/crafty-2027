import { Timeline } from '../../domain/timeline.js';
import type { FolloweeRepository } from '../followee.repository.js';
import type { MessageRepository } from '../message.repository.js';
import { Err, Ok } from '../result.js';
import type { Result } from '../result.js';
import type { TimelinePresenter } from '../timeline.presenter.js';
import { UserNotFoundError } from '../user-not-found.error.js';
import type { UserRepository } from '../user.repository.js';

export class ViewWallUseCase {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly followeeRepository: FolloweeRepository,
    private readonly userRepository: UserRepository,
  ) {}

  async handle(
    command: { user: string },
    timelinePresenter: TimelinePresenter,
  ): Promise<Result<void, UserNotFoundError>> {
    const user = await this.userRepository.getByName(command.user);
    if (!user) {
      return Err.of(new UserNotFoundError());
    }

    const followees = await this.followeeRepository.getFolloweesOf(user.name);
    // Set : chaque auteur une seule fois, même s'il est suivi deux fois.
    const authors = [...new Set([user.name, ...followees])];
    const messagesByAuthor = await Promise.all(
      authors.map((author) => this.messageRepository.findByAuthor(author)),
    );

    timelinePresenter.show(new Timeline(messagesByAuthor.flat()));
    return Ok.of(undefined);
  }
}
