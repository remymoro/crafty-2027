import type {
  MessagePageQuery,
  MessageRepository,
} from '@crafty/core/application/messaging/message.repository.js';
import { Message } from '@crafty/core/domain/messaging/message.js';
import type { Message as MessageRow, PrismaClient } from './generated/client.js';

export class PrismaMessageRepository implements MessageRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async save(message: Message): Promise<void> {
    const { id, author, text, publishedAt, replyTo } = message.data;
    const row = {
      text,
      publishedAt,
      authorId: author, // la base refuse un auteur qui n'est pas inscrit
      replyToId: replyTo ?? null,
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

  async findPage({ authors, limit, before }: MessagePageQuery): Promise<Message[]> {
    const rows = await this.prisma.message.findMany({
      where: {
        authorId: { in: authors },
        // Plus ancien, ou publié au même instant avec un id plus petit.
        ...(before && {
          OR: [
            { publishedAt: { lt: before.publishedAt } },
            { publishedAt: before.publishedAt, id: { lt: before.id } },
          ],
        }),
      },
      orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
      take: limit,
    });
    return rows.map(toMessage);
  }

  async findReplies(messageId: string): Promise<Message[]> {
    const rows = await this.prisma.message.findMany({ where: { replyToId: messageId } });
    return rows.map(toMessage);
  }
}

// De la ligne de la base vers l'entité du domaine.
const toMessage = ({ id, authorId, text, publishedAt, replyToId }: MessageRow): Message =>
  Message.fromData({
    id,
    author: authorId,
    text,
    publishedAt,
    replyTo: replyToId ?? undefined,
  });
