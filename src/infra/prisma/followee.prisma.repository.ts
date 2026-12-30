import type { Followee, FolloweeRepository } from '../../application/followee.repository.js';
import type { PrismaClient } from './generated/client.js';

export class PrismaFolloweeRepository implements FolloweeRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async saveFollowee({ user, followee }: Followee): Promise<void> {
    // Tout réussit ou rien n'est enregistré.
    await this.prisma.$transaction([
      this.createUserIfMissing(user),
      this.createUserIfMissing(followee),
      this.prisma.user.update({
        where: { name: user },
        data: { following: { connect: { name: followee } } },
      }),
    ]);
  }

  async deleteFollowee({ user, followee }: Followee): Promise<void> {
    // update échoue si l'utilisateur n'existe pas : dans ce cas, il ne suit personne.
    if (!(await this.prisma.user.findUnique({ where: { name: user } }))) {
      return;
    }
    await this.prisma.user.update({
      where: { name: user },
      data: { following: { disconnect: { name: followee } } },
    });
  }

  async getFolloweesOf(user: string): Promise<string[]> {
    const row = await this.prisma.user.findUnique({
      where: { name: user },
      include: { following: true },
    });
    return row?.following.map((followee) => followee.name) ?? [];
  }

  private createUserIfMissing(name: string) {
    return this.prisma.user.upsert({ where: { name }, update: {}, create: { name } });
  }
}
