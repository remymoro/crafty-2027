import type { Message } from './message.js';

export interface MessageRepository {
  save(message: Message): Promise<void>;
  findByAuthor(author: string): Promise<Message[]>;
}
