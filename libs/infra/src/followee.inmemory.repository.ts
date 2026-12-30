import type { Followee, FolloweeRepository } from '@crafty/core/application/following/followee.repository.js';

export class InMemoryFolloweeRepository implements FolloweeRepository {
  private readonly followeesByUser = new Map<string, string[]>();

  async saveFollowee(followee: Followee): Promise<void> {
    this.addFollowee(followee);
  }

  async deleteFollowee({ user, followee }: Followee): Promise<void> {
    const followees = this.followeesByUser.get(user) ?? [];
    this.followeesByUser.set(user, followees.filter((name) => name !== followee));
  }

  givenExistingFollowees(followees: Followee[]): void {
    followees.forEach((followee) => this.addFollowee(followee));
  }

  async getFolloweesOf(user: string): Promise<string[]> {
    return [...(this.followeesByUser.get(user) ?? [])];
  }

  private addFollowee({ user, followee }: Followee): void {
    this.followeesByUser.set(user, [...(this.followeesByUser.get(user) ?? []), followee]);
  }
}
