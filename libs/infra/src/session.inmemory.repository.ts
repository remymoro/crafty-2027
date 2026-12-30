import type { SessionRepository } from '@crafty/core/application/authentication/session.repository.js';
import type { Session } from '@crafty/core/domain/authentication/session.js';

export class InMemorySessionRepository implements SessionRepository {
  private readonly sessions = new Map<string, Session>();

  get count(): number {
    return this.sessions.size;
  }

  async save(token: string, session: Session): Promise<void> {
    this.sessions.set(token, session);
  }

  async getByToken(token: string): Promise<Session | undefined> {
    return this.sessions.get(token);
  }

  async delete(token: string): Promise<void> {
    this.sessions.delete(token);
  }

  async deleteAllOf(userName: string): Promise<void> {
    this.deleteWhere((session) => session.userName === userName);
  }

  async deleteExpired(now: Date): Promise<void> {
    this.deleteWhere((session) => session.isExpiredAt(now));
  }

  private deleteWhere(condition: (session: Session) => boolean): void {
    for (const [token, session] of this.sessions) {
      if (condition(session)) {
        this.sessions.delete(token);
      }
    }
  }
}
