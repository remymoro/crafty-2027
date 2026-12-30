import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MessageText } from './message.js';
import type { Message } from './message.js';
import type { MessageRepository } from './message.repository.js';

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

  async save(message: Message): Promise<void> {
    const messages = await this.getMessages();
    const index = messages.findIndex((existing) => existing.id === message.id);
    if (index === -1) {
      messages.push(message); // nouveau message
    } else {
      messages[index] = message; // message modifié : on le remplace
    }
    await writeFile(this.filePath, JSON.stringify(
      // Dans le fichier, le texte reste une simple chaîne.
      messages.map((m) => ({ ...m, text: m.text.value })),
      null,
      2,
    ), 'utf8');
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
    const messages = JSON.parse(data) as (Omit<Message, 'text' | 'publishedAt'> & { text: string; publishedAt: string })[];
    return messages.map((message) => ({
      ...message,
      text: MessageText.of(message.text),
      publishedAt: new Date(message.publishedAt),
    }));
  }
}
