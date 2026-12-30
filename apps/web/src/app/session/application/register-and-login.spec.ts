import { FakeSessionGateway } from '../testing/fake-session.gateway';
import { LoginUseCase, SessionNotKeptError } from './login';
import { AccountCreatedButNotConnectedError, RegisterAndLoginUseCase } from './register-and-login';

const credentials = { user: 'alice', password: 'a long enough password' };

describe('register and login', () => {
  let gateway: FakeSessionGateway;
  let registerAndLogin: RegisterAndLoginUseCase;

  beforeEach(() => {
    gateway = new FakeSessionGateway();
    registerAndLogin = new RegisterAndLoginUseCase(gateway, new LoginUseCase(gateway));
  });

  test('registers, logs in, then gives the name', async () => {
    await expect(registerAndLogin.handle(credentials)).resolves.toBe('Alice');
    expect(gateway.calls).toEqual(['register', 'login', 'currentUser']);
  });

  test('stops when the registration is refused', async () => {
    const refusal = new Error('name taken');
    gateway.failures.register = refusal;

    await expect(registerAndLogin.handle(credentials)).rejects.toBe(refusal);
    expect(gateway.calls).toEqual(['register']);
  });

  test.each(['login', 'currentUser'] as const)(
    'says that the account exists when « %s » fails',
    async (step) => {
      const cause = new Error('server down');
      gateway.failures[step] = cause;

      const error = await registerAndLogin.handle(credentials).catch((reason: unknown) => reason);

      expect(error).toBeInstanceOf(AccountCreatedButNotConnectedError);
      expect(error).toHaveProperty('cause', cause);
    },
  );

  test('says that the account exists when the session was not kept', async () => {
    gateway.connectedUser = undefined;

    const error = await registerAndLogin.handle(credentials).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(AccountCreatedButNotConnectedError);
    expect((error as Error).cause).toBeInstanceOf(SessionNotKeptError);
  });
});
