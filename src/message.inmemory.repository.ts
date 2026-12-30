import type { Message, MessageRepository } from './post-message.usecase.js';

export class InMemoryMessageRepository implements MessageRepository {
  message: Message | undefined;

  async save(message: Message): Promise<void> {
    this.message = message;
  }
}
