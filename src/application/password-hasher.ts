// Transforme un mot de passe en une empreinte qu'on ne peut pas relire.
export interface PasswordHasher {
  hash(password: string): Promise<string>;
  // Sans empreinte : la réponse est non, mais après le même temps de calcul.
  // Sinon, une réponse plus rapide révélerait que le compte n'existe pas.
  verify(password: string, passwordHash: string | undefined): Promise<boolean>;
}
