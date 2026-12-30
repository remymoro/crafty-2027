import type { Message } from './message.js';
import type { MessageRepository } from './message.repository.js';

export class InMemoryMessageRepository implements MessageRepository {
  messages = new Map<string, Message>();

  async save(message: Message): Promise<void> {
    this.messages.set(message.id, message);
  }

  givenExistingMessages(messages: Message[]): void {
    messages.forEach((message) => this.messages.set(message.id, message));
  }

  async findByAuthor(author: string): Promise<Message[]> {
    return [...this.messages.values()].filter((message) => message.author === author);
  }

  getMessageById(id: string): Message | undefined {
    return this.messages.get(id);
  }
}
