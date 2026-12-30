import { Message } from '../../domain/message.js';
import type { DateProvider } from '../date-provider.js';
import type { MessageRepository } from '../message.repository.js';

export type PostMessageCommand = {
  id: string;
  text: string;
  author: string;
};

export class PostMessageUseCase {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly dateProvider: DateProvider,
  ) {}

  async handle(command: PostMessageCommand): Promise<void> {
    await this.messageRepository.save(
      Message.fromData({
        id: command.id,
        author: command.author,
        text: command.text,
        publishedAt: this.dateProvider.getNow(),
      }),
    );
  }
}
