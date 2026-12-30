import type { LoginUseCase } from './login';
import type { Credentials, SessionGateway } from './session.gateway';

// Le compte existe : il ne faut pas recommencer l'inscription, seulement se connecter.
export class AccountCreatedButNotConnectedError extends Error {}

// Inscription → connexion → profil.
export class RegisterAndLoginUseCase {
  constructor(
    private readonly gateway: SessionGateway,
    private readonly loginUseCase: LoginUseCase,
  ) {}

  async handle(credentials: Credentials): Promise<string> {
    // Hors du try : si l'inscription est refusée, le compte n'existe pas.
    await this.gateway.register(credentials);
    try {
      return await this.loginUseCase.handle(credentials);
    } catch (cause) {
      throw new AccountCreatedButNotConnectedError('Account created, login failed', { cause });
    }
  }
}
