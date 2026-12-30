import type { User } from '../domain/user.js';

export interface UserRepository {
  save(user: User): Promise<void>;
  // Sans tenir compte des majuscules : getByName('alice') trouve Alice.
  getByName(name: string): Promise<User | undefined>;
  // Sans tenir compte des majuscules, dans l'ordre alphabétique.
  findByNameStart(start: string): Promise<User[]>;
}
