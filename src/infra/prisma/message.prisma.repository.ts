import type { MessageRepository } from '../../application/message.repository.js';
import { Message } from '../../domain/message.js';
import type { Message as MessageRow, PrismaClient } from './generated/client.js';

export class PrismaMessageRepository implements MessageRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async save(message: Message): Promise<void> {
    const { id, author, text, publishedAt } = message.data;
    const row = {
      text,
      publishedAt,
      // L'auteur est créé dans la table User s'il n'existe pas encore.
      author: { connectOrCreate: { where: { name: author }, create: { name: author } } },
    };
    // upsert : modifie le message s'il existe, le crée sinon.
    await this.prisma.message.upsert({
      where: { id },
      update: row,
      create: { id, ...row },
    });
  }

  async delete(id: string): Promise<void> {
    // deleteMany : pas d'erreur si le message vient déjà d'être supprimé.
    await this.prisma.message.deleteMany({ where: { id } });
  }

  async getById(id: string): Promise<Message | undefined> {
    const row = await this.prisma.message.findUnique({ where: { id } });
    return row ? toMessage(row) : undefined;
  }

  async findByAuthor(author: string): Promise<Message[]> {
    const rows = await this.prisma.message.findMany({ where: { authorId: author } });
    return rows.map(toMessage);
  }
}

// De la ligne de la base vers l'entité du domaine.
const toMessage = ({ id, authorId, text, publishedAt }: MessageRow): Message =>
  Message.fromData({ id, author: authorId, text, publishedAt });
