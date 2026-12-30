import type { Message } from '../domain/message.js';

export interface MessageRepository {
  save(message: Message): Promise<void>;
  delete(id: string): Promise<void>;
  getById(id: string): Promise<Message | undefined>;
  findByAuthor(author: string): Promise<Message[]>;
  findReplies(messageId: string): Promise<Message[]>;
}
