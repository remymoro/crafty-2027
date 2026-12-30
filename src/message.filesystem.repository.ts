import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Message, MessageRepository } from './post-message.usecase.js';

export class FileSystemMessageRepository implements MessageRepository {
  async save(message: Message): Promise<void> {
    const filePath = join(process.cwd(), 'message.json');
    await writeFile(filePath, JSON.stringify(message, null, 2), 'utf8');
  }
}
