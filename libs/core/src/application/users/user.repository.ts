import type { User } from '../../domain/users/user.js';

export interface UserRepository {
  // Sans empreinte : un compte sans mot de passe. Les deux sont enregistrés ensemble, ou rien.
  save(user: User, passwordHash?: string): Promise<void>;
  // Remplace l'ancienne empreinte s'il y en a une.
  savePasswordHash(userName: string, passwordHash: string): Promise<void>;
  getPasswordHash(userName: string): Promise<string | undefined>;
  // Sans tenir compte des majuscules : getByName('alice') trouve Alice.
  getByName(name: string): Promise<User | undefined>;
  // Sans tenir compte des majuscules, dans l'ordre alphabétique.
  findByNameStart(start: string): Promise<User[]>;
}
