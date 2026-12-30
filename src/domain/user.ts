export class EmptyUserNameError extends Error {}
export class CannotFollowYourselfError extends Error {}

// « alice » et « Alice » désignent la même personne.
export const userKey = (name: string): string => name.trim().toLowerCase();

// Entité : un utilisateur inscrit, reconnu par son nom.
export class User {
  private constructor(readonly name: string) {}

  static named(name: string): User {
    const trimmedName = name.trim();
    if (trimmedName.length === 0) {
      throw new EmptyUserNameError();
    }
    return new User(trimmedName);
  }

  get key(): string {
    return userKey(this.name);
  }

  // Règle : on ne peut pas se suivre soi-même.
  checkCanFollow(other: User): void {
    if (this.key === other.key) {
      throw new CannotFollowYourselfError();
    }
  }
}
