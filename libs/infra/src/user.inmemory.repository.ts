import type { UserRepository } from '@crafty/core/application/users/user.repository.js';
import { User, userKey } from '@crafty/core/domain/users/user.js';

export class InMemoryUserRepository implements UserRepository {
  readonly passwordHashes = new Map<string, string>();
  private readonly users = new Map<string, User>();

  async save(user: User, passwordHash?: string): Promise<void> {
    this.users.set(user.key, user);
    if (passwordHash !== undefined) {
      await this.savePasswordHash(user.name, passwordHash);
    }
  }

  async savePasswordHash(userName: string, passwordHash: string): Promise<void> {
    this.passwordHashes.set(userName, passwordHash);
  }

  async getPasswordHash(userName: string): Promise<string | undefined> {
    return this.passwordHashes.get(userName);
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
