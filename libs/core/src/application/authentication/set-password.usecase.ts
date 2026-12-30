import { Password, PasswordTooLongError, PasswordTooShortError } from '../../domain/authentication/password.js';
import type { PasswordHasher } from './password-hasher.js';
import { Err, Ok } from '../result.js';
import type { Result } from '../result.js';
import type { SessionRepository } from './session.repository.js';
import { UserNotFoundError } from '../users/user-not-found.error.js';
import type { UserRepository } from '../users/user.repository.js';

export type SetPasswordCommand = {
  user: string;
  password: string;
};

// Réservé à l'administration, dans le terminal : on ne demande pas l'ancien mot de passe.
export class SetPasswordUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly sessionRepository: SessionRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async handle(
    command: SetPasswordCommand,
  ): Promise<Result<void, UserNotFoundError | PasswordTooShortError | PasswordTooLongError>> {
    const user = await this.userRepository.getByName(command.user);
    if (!user) {
      return Err.of(new UserNotFoundError());
    }

    let password: Password;
    try {
      password = Password.of(command.password);
    } catch (error) {
      if (error instanceof PasswordTooShortError || error instanceof PasswordTooLongError) {
        return Err.of(error);
      }
      throw error;
    }

    const passwordHash = await this.passwordHasher.hash(password.value);
    await this.userRepository.savePasswordHash(user.name, passwordHash);
    // Si quelqu'un avait volé l'ancien mot de passe, il est déconnecté.
    await this.sessionRepository.deleteAllOf(user.name);
    return Ok.of(undefined);
  }
}
