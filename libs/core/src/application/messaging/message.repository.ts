import type { Message, MessagePosition } from '../../domain/messaging/message.js';

export type MessagePageQuery = {
  authors: string[];
  limit: number;
  before?: MessagePosition; // seulement les messages plus anciens que cette position
};

export interface MessageRepository {
  save(message: Message): Promise<void>;
  delete(id: string): Promise<void>;
  getById(id: string): Promise<Message | undefined>;
  findByAuthor(author: string): Promise<Message[]>;
  // Du plus récent au plus ancien.
  findPage(query: MessagePageQuery): Promise<Message[]>;
  findReplies(messageId: string): Promise<Message[]>;
}
