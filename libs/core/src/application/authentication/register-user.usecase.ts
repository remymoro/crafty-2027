import { Password, PasswordTooLongError, PasswordTooShortError } from '../../domain/authentication/password.js';
import { EmptyUserNameError, User } from '../../domain/users/user.js';
import type { PasswordHasher } from './password-hasher.js';
import { Err, Ok } from '../result.js';
import type { Result } from '../result.js';
import type { UserRepository } from '../users/user.repository.js';

export type RegisterUserCommand = {
  name: string;
  password?: string; // absent : un compte sans mot de passe
};

export class UserNameTakenError extends Error {}

export type RegisterUserError =
  | EmptyUserNameError
  | UserNameTakenError
  | PasswordTooShortError
  | PasswordTooLongError;

export class RegisterUserUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async handle(command: RegisterUserCommand): Promise<Result<void, RegisterUserError>> {
    let user: User;
    let password: Password | undefined;
    try {
      user = User.named(command.name);
      password = command.password === undefined ? undefined : Password.of(command.password);
    } catch (error) {
      if (
        error instanceof EmptyUserNameError ||
        error instanceof PasswordTooShortError ||
        error instanceof PasswordTooLongError
      ) {
        return Err.of(error);
      }
      throw error;
    }

    // Il faut interroger le stockage : la règle ne peut pas être dans User.
    if (await this.userRepository.getByName(user.name)) {
      return Err.of(new UserNameTakenError());
    }

    const passwordHash = password && (await this.passwordHasher.hash(password.value));
    await this.userRepository.save(user, passwordHash);
    return Ok.of(undefined);
  }
}
