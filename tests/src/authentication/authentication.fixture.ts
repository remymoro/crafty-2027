import { AuthenticateUseCase } from '@crafty/core/application/authentication/authenticate.usecase.js';
import { LoginUseCase } from '@crafty/core/application/authentication/login.usecase.js';
import type { LoginCommand } from '@crafty/core/application/authentication/login.usecase.js';
import { LogoutUseCase } from '@crafty/core/application/authentication/logout.usecase.js';
import { SetPasswordUseCase } from '@crafty/core/application/authentication/set-password.usecase.js';
import { User } from '@crafty/core/domain/users/user.js';
import { InMemorySessionRepository } from '@crafty/infra/session.inmemory.repository.js';
import { StubDateProvider } from '@crafty/infra/stub-date-provider.js';
import { StubPasswordHasher } from '@crafty/infra/stub-password-hasher.js';
import { StubTokenGenerator } from '@crafty/infra/stub-token-generator.js';
import { InMemoryUserRepository } from '@crafty/infra/user.inmemory.repository.js';

export const createAuthenticationFixture = () => {
  const userRepository = new InMemoryUserRepository();
  const sessionRepository = new InMemorySessionRepository();
  const passwordHasher = new StubPasswordHasher();
  const dateProvider = new StubDateProvider();
  const loginUseCase = new LoginUseCase(
    userRepository,
    sessionRepository,
    passwordHasher,
    new StubTokenGenerator(),
    dateProvider,
  );
  const logoutUseCase = new LogoutUseCase(sessionRepository);
  const authenticateUseCase = new AuthenticateUseCase(sessionRepository, dateProvider);
  const setPasswordUseCase = new SetPasswordUseCase(
    userRepository,
    sessionRepository,
    passwordHasher,
  );
  let error: Error | undefined;

  return {
    async givenUser(name: string, password?: string) {
      const hash = password === undefined ? undefined : await passwordHasher.hash(password);
      await userRepository.save(User.named(name), hash);
    },
    givenNowIs(now: Date) {
      dateProvider.now = now;
    },
    // Renvoie le jeton, ou undefined si la connexion est refusée.
    async whenUserLogsIn(command: LoginCommand): Promise<string | undefined> {
      const result = await loginUseCase.handle(command);
      if (result.isErr()) {
        error = result.error;
        return undefined;
      }
      return result.isOk() ? result.value.token : undefined;
    },
    async whenUserLogsOut(token: string) {
      await logoutUseCase.handle({ token });
    },
    async whenPasswordIsSet(user: string, password: string) {
      await setPasswordUseCase.handle({ user, password });
    },
    async thenTokenShouldBelongTo(token: string | undefined, name: string | undefined) {
      expect(await authenticateUseCase.handle({ token: token ?? '' })).toBe(name);
    },
    thenErrorShouldBe(expectedError: new () => Error) {
      expect(error).toBeInstanceOf(expectedError);
    },
    thenSessionCountShouldBe(count: number) {
      expect(sessionRepository.count).toBe(count);
    },
  };
};
