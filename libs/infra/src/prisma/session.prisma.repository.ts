import { createHash } from 'node:crypto';
import type { SessionRepository } from '@crafty/core/application/authentication/session.repository.js';
import { Session } from '@crafty/core/domain/authentication/session.js';
import type { PrismaClient } from './generated/client.js';

// Un calcul rapide suffit ici : le jeton est trop long pour être deviné, contrairement à un mot de passe.
const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

export class PrismaSessionRepository implements SessionRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async save(token: string, { userName, expiresAt }: Session): Promise<void> {
    await this.prisma.session.create({
      data: { tokenHash: hashToken(token), userName, expiresAt },
    });
  }

  async getByToken(token: string): Promise<Session | undefined> {
    const row = await this.prisma.session.findUnique({ where: { tokenHash: hashToken(token) } });
    return row ? new Session(row.userName, row.expiresAt) : undefined;
  }

  async delete(token: string): Promise<void> {
    // deleteMany : pas d'erreur si la session est déjà fermée.
    await this.prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  }

  async deleteAllOf(userName: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { userName } });
  }

  async deleteExpired(now: Date): Promise<void> {
    await this.prisma.session.deleteMany({ where: { expiresAt: { lte: now } } });
  }
}
