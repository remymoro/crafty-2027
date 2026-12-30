import { Timeline } from '../../domain/messaging/timeline.js';
import type { MessageRepository } from './message.repository.js';
import { Err, Ok } from '../result.js';
import type { Result } from '../result.js';
import type { TimelinePresenter } from './timeline.presenter.js';
import { UserNotFoundError } from '../users/user-not-found.error.js';
import type { UserRepository } from '../users/user.repository.js';

export class ViewTimelineUseCase {
  constructor(
    private readonly messageRepository: MessageRepository,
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

    const messages = await this.messageRepository.findByAuthor(user.name);

    timelinePresenter.show(new Timeline(messages));
    return Ok.of(undefined);
  }
}
