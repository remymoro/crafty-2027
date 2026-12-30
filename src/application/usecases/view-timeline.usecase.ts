import { Timeline } from '../../domain/timeline.js';
import type { MessageRepository } from '../message.repository.js';
import type { TimelinePresenter } from '../timeline.presenter.js';

export class ViewTimelineUseCase {
  constructor(private readonly messageRepository: MessageRepository) {}

  async handle({ user }: { user: string }, timelinePresenter: TimelinePresenter): Promise<void> {
    const messages = await this.messageRepository.findByAuthor(user);

    timelinePresenter.show(new Timeline(messages));
  }
}
