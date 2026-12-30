import type { PasswordHasher } from '../application/password-hasher.js';

// Pour les tests seulement : immédiat, et on voit d'où vient l'empreinte.
export class StubPasswordHasher implements PasswordHasher {
  async hash(password: string): Promise<string> {
    return `hash of ${password}`;
  }
}
