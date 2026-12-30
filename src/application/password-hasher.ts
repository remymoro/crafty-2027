// Transforme un mot de passe en une empreinte qu'on ne peut pas relire.
export interface PasswordHasher {
  hash(password: string): Promise<string>;
}
