export class PasswordTooShortError extends Error {}
export class PasswordTooLongError extends Error {}

// Value object : un mot de passe acceptable. La longueur compte plus que les caractères spéciaux.
export class Password {
  private constructor(readonly value: string) {}

  static of(text: string): Password {
    // Un même accent peut s'écrire de deux façons : on garde toujours la même.
    const value = text.normalize('NFKC');
    const length = [...value].length;
    if (length < 15) {
      throw new PasswordTooShortError();
    }
    if (length > 256) {
      throw new PasswordTooLongError();
    }
    return new Password(value);
  }
}
