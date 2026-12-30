import type { Session } from '../../domain/authentication/session.js';

// Le vrai stockage garde seulement l'empreinte du jeton, jamais le jeton.
export interface SessionRepository {
  save(token: string, session: Session): Promise<void>;
  getByToken(token: string): Promise<Session | undefined>;
  delete(token: string): Promise<void>;
  deleteAllOf(userName: string): Promise<void>;
  deleteExpired(now: Date): Promise<void>;
}
