import { Session } from '../../domain/authentication/session.js';
import type { DateProvider } from '../date-provider.js';
import type { PasswordHasher } from './password-hasher.js';
import { Err, Ok } from '../result.js';
import type { Result } from '../result.js';
import type { SessionRepository } from './session.repository.js';
import type { TokenGenerator } from './token-generator.js';
import type { UserRepository } from '../users/user.repository.js';

export type LoginCommand = {
  user: string;
  password: string;
};

export type LoginResult = {
  token: string;
  expiresAt: Date;
};

// Une seule erreur : on ne dit pas si c'est le nom ou le mot de passe qui est faux.
export class InvalidCredentialsError extends Error {}

export class LoginUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly sessionRepository: SessionRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenGenerator: TokenGenerator,
    private readonly dateProvider: DateProvider,
  ) {}

  async handle(command: LoginCommand): Promise<Result<LoginResult, InvalidCredentialsError>> {
    const user = await this.userRepository.getByName(command.user);
    const passwordHash = user && (await this.userRepository.getPasswordHash(user.name));
    // On vérifie toujours, même sans utilisateur, pour répondre dans le même temps.
    const isCorrect = await this.passwordHasher.verify(command.password, passwordHash);
    if (!user || !isCorrect) {
      return Err.of(new InvalidCredentialsError());
    }

    const now = this.dateProvider.getNow();
    const token = this.tokenGenerator.generate();
    const session = Session.start(user.name, now);
    await this.sessionRepository.deleteExpired(now);
    await this.sessionRepository.save(token, session);
    return Ok.of({ token, expiresAt: session.expiresAt });
  }
}
