const DURATION_IN_MS = 7 * 24 * 60 * 60 * 1000;

// Une connexion en cours. Règle : elle dure 7 jours.
export class Session {
  constructor(
    readonly userName: string,
    readonly expiresAt: Date,
  ) {}

  static start(userName: string, now: Date): Session {
    return new Session(userName, new Date(now.getTime() + DURATION_IN_MS));
  }

  isExpiredAt(now: Date): boolean {
    return now.getTime() >= this.expiresAt.getTime();
  }
}
