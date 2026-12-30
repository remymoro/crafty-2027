import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Message } from '@crafty/core/domain/messaging/message.js';
import type { MessagePageQuery, MessageRepository } from '@crafty/core/application/messaging/message.repository.js';
import { messagePage } from './message-page.js';

export class FileSystemMessageRepository implements MessageRepository {
  // Le chemin est paramétrable : les tests utilisent leur propre fichier.
  constructor(private readonly filePath = join(process.cwd(), 'message.json')) {}

  async getById(id: string): Promise<Message | undefined> {
    const messages = await this.getMessages();
    return messages.find((message) => message.id === id);
  }

  async findByAuthor(author: string): Promise<Message[]> {
    const messages = await this.getMessages();
    return messages.filter((message) => message.author === author);
  }

  async findPage(query: MessagePageQuery): Promise<Message[]> {
    return messagePage(await this.getMessages(), query);
  }

  async findReplies(messageId: string): Promise<Message[]> {
    const messages = await this.getMessages();
    return messages.filter((message) => message.replyTo === messageId);
  }

  async save(message: Message): Promise<void> {
    const messages = await this.getMessages();
    const index = messages.findIndex((existing) => existing.id === message.id);
    if (index === -1) {
      messages.push(message); // nouveau message
    } else {
      messages[index] = message; // message modifié : on le remplace
    }
    await this.writeMessages(messages);
  }

  async delete(id: string): Promise<void> {
    const messages = await this.getMessages();
    await this.writeMessages(messages.filter((message) => message.id !== id));
  }

  private async writeMessages(messages: Message[]): Promise<void> {
    await writeFile(
      this.filePath,
      JSON.stringify(messages.map((m) => m.data), null, 2),
      'utf8',
    );
  }

  private async getMessages(): Promise<Message[]> {
    let data: string;
    try {
      data = await readFile(this.filePath, 'utf8');
    } catch (error) {
      // Premier lancement : le fichier n'existe pas encore.
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return [];
      }
      throw error;
    }

    // JSON ne connaît pas le type Date : publishedAt est relu comme du texte.
    const messages = JSON.parse(data) as (Omit<Message['data'], 'publishedAt'> & {
      publishedAt: string;
    })[];
    return messages.map((m) => Message.fromData({ ...m, publishedAt: new Date(m.publishedAt) }));
  }
}
