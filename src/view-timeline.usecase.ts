import type { MessageRepository } from './message.repository.js';

export type TimelineMessage = {
  author: string;
  text: string;
};

export class ViewTimelineUseCase {
  constructor(private readonly messageRepository: MessageRepository) {}

  async handle({ user }: { user: string }) {
    const messages = await this.messageRepository.findByAuthor(user);

    return messages
      .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
      .map((message) => ({ author: message.author, text: message.text }));
  }
}
