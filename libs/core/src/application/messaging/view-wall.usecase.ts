import type { MessagePosition } from '../../domain/messaging/message.js';
import { Timeline } from '../../domain/messaging/timeline.js';
import type { FolloweeRepository } from '../following/followee.repository.js';
import type { MessageRepository } from './message.repository.js';
import { Err, Ok } from '../result.js';
import type { Result } from '../result.js';
import type { TimelinePresenter } from './timeline.presenter.js';
import { UserNotFoundError } from '../users/user-not-found.error.js';
import type { UserRepository } from '../users/user.repository.js';

export const WALL_PAGE_SIZE = 20;

export type ViewWallCommand = {
  user: string;
  before?: MessagePosition; // le dernier message déjà lu
};

export class ViewWallUseCase {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly followeeRepository: FolloweeRepository,
    private readonly userRepository: UserRepository,
  ) {}

  async handle(
    command: ViewWallCommand,
    timelinePresenter: TimelinePresenter,
  ): Promise<Result<void, UserNotFoundError>> {
    const user = await this.userRepository.getByName(command.user);
    if (!user) {
      return Err.of(new UserNotFoundError());
    }

    const followees = await this.followeeRepository.getFolloweesOf(user.name);
    // Un message de plus que la page : s'il existe, il y a une suite.
    const messages = await this.messageRepository.findPage({
      authors: [user.name, ...followees],
      limit: WALL_PAGE_SIZE + 1,
      before: command.before,
    });

    timelinePresenter.show(
      new Timeline(messages.slice(0, WALL_PAGE_SIZE), messages.length > WALL_PAGE_SIZE),
    );
    return Ok.of(undefined);
  }
}
