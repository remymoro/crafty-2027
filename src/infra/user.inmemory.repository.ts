import type { UserRepository } from '../application/user.repository.js';
import { User, userKey } from '../domain/user.js';

export class InMemoryUserRepository implements UserRepository {
  private readonly users = new Map<string, User>();

  async save(user: User): Promise<void> {
    this.users.set(user.key, user);
  }

  async getByName(name: string): Promise<User | undefined> {
    return this.users.get(userKey(name));
  }

  async findByNameStart(start: string): Promise<User[]> {
    return [...this.users.values()]
      .filter((user) => user.key.startsWith(userKey(start)))
      .toSorted((a, b) => a.key.localeCompare(b.key));
  }

  givenExistingUsers(...names: string[]): void {
    names.map((name) => User.named(name)).forEach((user) => this.users.set(user.key, user));
  }
}
