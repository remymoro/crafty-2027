import type { Credentials, SessionGateway } from './session.gateway';

// L'API a accepté, mais elle ne nous reconnaît pas ensuite : le navigateur n'a pas gardé le cookie.
export class SessionNotKeptError extends Error {}

// Connexion → profil. Renvoie le nom, écrit comme à l'inscription.
export class LoginUseCase {
  constructor(private readonly gateway: SessionGateway) {}

  async handle(credentials: Credentials): Promise<string> {
    await this.gateway.login(credentials);
    const user = await this.gateway.currentUser();
    if (user === undefined) {
      throw new SessionNotKeptError();
    }
    return user;
  }
}
