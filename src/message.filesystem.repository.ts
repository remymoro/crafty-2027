import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Message } from './message.js';
import type { MessageRepository } from './message.repository.js';

export class FileSystemMessageRepository implements MessageRepository {
  async findByAuthor(_author: string): Promise<Message[]> {
    throw new Error('Not implemented');
  }

  async save(message: Message): Promise<void> {
    const filePath = join(process.cwd(), 'message.json');
    await writeFile(filePath, JSON.stringify(message, null, 2), 'utf8');
  }
}
