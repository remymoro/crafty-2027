import type { MessageRepository } from './message.repository.js';
import type { DateProvider } from './post-message.usecase.js';
import { publicationTime } from './publication-time.js';

export type TimelineMessage = {
  author: string;
  text: string;
  publicationTime: string;
};

export class ViewTimelineUseCase {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly dateProvider: DateProvider,
  ) {}

  async handle({ user }: { user: string }): Promise<TimelineMessage[]> {
    const messages = await this.messageRepository.findByAuthor(user);
    const now = this.dateProvider.getNow();

    return messages
      .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
      .map((message) => ({
        author: message.author,
        text: message.text.value,
        publicationTime: publicationTime(now, message.publishedAt),
      }));
  }
}
