export type Credentials = { user: string; password: string };

// Le port : ce dont les cas d'usage ont besoin, sans savoir que c'est du HTTP.
export interface SessionGateway {
  register(credentials: Credentials): Promise<void>;
  login(credentials: Credentials): Promise<void>;
  logout(): Promise<void>;
  // undefined : personne n'est connecté
  currentUser(): Promise<string | undefined>;
}
