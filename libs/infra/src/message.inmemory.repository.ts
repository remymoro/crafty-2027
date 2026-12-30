import { Message } from '@crafty/core/domain/messaging/message.js';
import type { MessagePageQuery, MessageRepository } from '@crafty/core/application/messaging/message.repository.js';
import { messagePage } from './message-page.js';

export class InMemoryMessageRepository implements MessageRepository {
  messages = new Map<string, Message>();

  async save(message: Message): Promise<void> {
    this.messages.set(message.id, message);
  }

  async delete(id: string): Promise<void> {
    this.messages.delete(id);
  }

  givenExistingMessages(messages: Message[]): void {
    messages.forEach((message) => this.messages.set(message.id, message));
  }

  async findByAuthor(author: string): Promise<Message[]> {
    // Des copies, comme le ferait un vrai stockage.
    return [...this.messages.values()]
      .filter((message) => message.author === author)
      .map((message) => Message.fromData(message.data));
  }

  async findPage(query: MessagePageQuery): Promise<Message[]> {
    return messagePage([...this.messages.values()], query).map((message) =>
      Message.fromData(message.data),
    );
  }

  async findReplies(messageId: string): Promise<Message[]> {
    return [...this.messages.values()]
      .filter((message) => message.replyTo === messageId)
      .map((message) => Message.fromData(message.data));
  }

  async getById(id: string): Promise<Message | undefined> {
    const message = this.messages.get(id);
    return message && Message.fromData(message.data);
  }
}
