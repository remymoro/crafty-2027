import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Message } from './message.js';
import type { MessageRepository } from './message.repository.js';

export class FileSystemMessageRepository implements MessageRepository {
  private readonly filePath = join(process.cwd(), 'message.json');

  async findByAuthor(author: string): Promise<Message[]> {
    const messages = await this.getMessages();
    return messages.filter((message) => message.author === author);
  }

  async save(message: Message): Promise<void> {
    const messages = await this.getMessages();
    messages.push(message);
    await writeFile(this.filePath, JSON.stringify(messages, null, 2), 'utf8');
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
    const messages = JSON.parse(data) as (Omit<Message, 'publishedAt'> & { publishedAt: string })[];
    return messages.map((message) => ({ ...message, publishedAt: new Date(message.publishedAt) }));
  }
}
