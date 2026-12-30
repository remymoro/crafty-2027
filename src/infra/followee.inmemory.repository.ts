import type { Followee, FolloweeRepository } from '../application/followee.repository.js';

export class InMemoryFolloweeRepository implements FolloweeRepository {
  private readonly followeesByUser = new Map<string, string[]>();

  async saveFollowee(followee: Followee): Promise<void> {
    this.addFollowee(followee);
  }

  givenExistingFollowees(followees: Followee[]): void {
    followees.forEach((followee) => this.addFollowee(followee));
  }

  getFolloweesOf(user: string): string[] {
    return [...(this.followeesByUser.get(user) ?? [])];
  }

  private addFollowee({ user, followee }: Followee): void {
    this.followeesByUser.set(user, [...this.getFolloweesOf(user), followee]);
  }
}
