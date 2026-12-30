import type { PasswordHasher } from '@crafty/core/application/authentication/password-hasher.js';

// Pour les tests seulement : immédiat, et on voit d'où vient l'empreinte.
export class StubPasswordHasher implements PasswordHasher {
  async hash(password: string): Promise<string> {
    return `hash of ${password}`;
  }

  async verify(password: string, passwordHash: string | undefined): Promise<boolean> {
    return passwordHash === `hash of ${password}`;
  }
}
