import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Followee, FolloweeRepository } from '@crafty/core/application/following/followee.repository.js';

// Format du fichier : { "Alice": ["Bob", "Charlie"] }
export class FileSystemFolloweeRepository implements FolloweeRepository {
  constructor(private readonly filePath = join(process.cwd(), 'followees.json')) {}

  async saveFollowee({ user, followee }: Followee): Promise<void> {
    const followeesByUser = await this.getFolloweesByUser();
    followeesByUser.set(user, [...(followeesByUser.get(user) ?? []), followee]);
    await this.writeFollowees(followeesByUser);
  }

  async deleteFollowee({ user, followee }: Followee): Promise<void> {
    const followeesByUser = await this.getFolloweesByUser();
    const followees = followeesByUser.get(user) ?? [];
    followeesByUser.set(user, followees.filter((name) => name !== followee));
    await this.writeFollowees(followeesByUser);
  }

  private async writeFollowees(followeesByUser: Map<string, string[]>): Promise<void> {
    await writeFile(
      this.filePath,
      JSON.stringify(Object.fromEntries(followeesByUser), null, 2),
      'utf8',
    );
  }

  async getFolloweesOf(user: string): Promise<string[]> {
    const followeesByUser = await this.getFolloweesByUser();
    return followeesByUser.get(user) ?? [];
  }

  private async getFolloweesByUser(): Promise<Map<string, string[]>> {
    let data: string;
    try {
      data = await readFile(this.filePath, 'utf8');
    } catch (error) {
      // Premier lancement : le fichier n'existe pas encore.
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return new Map();
      }
      throw error;
    }
    return new Map(Object.entries(JSON.parse(data) as Record<string, string[]>));
  }
}
