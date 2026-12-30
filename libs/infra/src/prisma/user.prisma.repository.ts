import type { UserRepository } from '@crafty/core/application/users/user.repository.js';
import { User, userKey } from '@crafty/core/domain/users/user.js';
import type { PrismaClient } from './generated/client.js';

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  // key est unique dans la base : deux inscriptions au même moment ne passent pas toutes les deux.
  async save(user: User, passwordHash?: string): Promise<void> {
    await this.prisma.user.create({
      data: {
        name: user.name,
        key: user.key,
        ...(passwordHash !== undefined && { password: { create: { hash: passwordHash } } }),
      },
    });
  }

  async savePasswordHash(userName: string, passwordHash: string): Promise<void> {
    await this.prisma.password.upsert({
      where: { userName },
      update: { hash: passwordHash },
      create: { userName, hash: passwordHash },
    });
  }

  async getPasswordHash(userName: string): Promise<string | undefined> {
    const row = await this.prisma.password.findUnique({ where: { userName } });
    return row?.hash;
  }

  async getByName(name: string): Promise<User | undefined> {
    const row = await this.prisma.user.findUnique({ where: { key: userKey(name) } });
    return row ? User.named(row.name) : undefined;
  }

  async findByNameStart(start: string): Promise<User[]> {
    // Pour PostgreSQL, % et _ veulent dire « n'importe quoi » : on les lit comme du texte.
    const text = userKey(start).replace(/[\\%_]/g, '\\$&');
    const rows = await this.prisma.user.findMany({
      where: { key: { startsWith: text } },
      orderBy: { key: 'asc' },
    });
    return rows.map((row) => User.named(row.name));
  }
}
