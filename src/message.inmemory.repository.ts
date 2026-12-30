import type { Message, MessageRepository } from './post-message.usecase.js';

export class InMemoryMessageRepository implements MessageRepository {
  message: Message | undefined;

  save(message: Message): void {
    this.message = message;
  }
}
