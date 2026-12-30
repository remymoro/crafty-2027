import { MessageText } from './message.js';
import type { MessageRepository } from './message.repository.js';

export type PostMessageCommand = {
  id: string;
  text: string;
  author: string;
};

export interface DateProvider {
  getNow(): Date;
}

export class PostMessageUseCase {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly dateProvider: DateProvider,
  ) {}

  async handle(command: PostMessageCommand): Promise<void> {
    const text = MessageText.of(command.text);
    await this.messageRepository.save({
      id: command.id,
      text,
      author: command.author,
      publishedAt: this.dateProvider.getNow(), 
    });
  }
}   
    