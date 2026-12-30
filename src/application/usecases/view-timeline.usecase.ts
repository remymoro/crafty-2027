import { Timeline } from '../../domain/timeline.js';
import type { TimelineMessage } from '../../domain/timeline.js';
import type { DateProvider } from '../date-provider.js';
import type { MessageRepository } from '../message.repository.js';

export class ViewTimelineUseCase {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly dateProvider: DateProvider,
  ) {}

  async handle({ user }: { user: string }): Promise<TimelineMessage[]> {
    const messages = await this.messageRepository.findByAuthor(user);

    return new Timeline(messages, this.dateProvider.getNow()).data;
  }
}
