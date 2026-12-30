import type { User } from '../domain/user.js';

export interface UserRepository {
  save(user: User): Promise<void>;
  // Sans tenir compte des majuscules : getByName('alice') trouve Alice.
  getByName(name: string): Promise<User | undefined>;
}
