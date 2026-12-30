import { EmptyUserNameError, User } from '../../domain/user.js';
import { Err, Ok } from '../result.js';
import type { Result } from '../result.js';
import type { UserRepository } from '../user.repository.js';

export type RegisterUserCommand = {
  name: string;
};

export class UserNameTakenError extends Error {}

export class RegisterUserUseCase {
  constructor(private readonly userRepository: UserRepository) {}

  async handle(
    command: RegisterUserCommand,
  ): Promise<Result<void, EmptyUserNameError | UserNameTakenError>> {
    let user: User;
    try {
      user = User.named(command.name);
    } catch (error) {
      if (error instanceof EmptyUserNameError) {
        return Err.of(error);
      }
      throw error;
    }

    // Il faut interroger le stockage : la règle ne peut pas être dans User.
    if (await this.userRepository.getByName(user.name)) {
      return Err.of(new UserNameTakenError());
    }

    await this.userRepository.save(user);
    return Ok.of(undefined);
  }
}
