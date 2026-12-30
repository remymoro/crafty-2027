import { FakeSessionGateway } from '../testing/fake-session.gateway';
import { LoginUseCase, SessionNotKeptError } from './login';

const credentials = { user: 'alice', password: 'a long enough password' };

describe('login', () => {
  let gateway: FakeSessionGateway;
  let login: LoginUseCase;

  beforeEach(() => {
    gateway = new FakeSessionGateway();
    login = new LoginUseCase(gateway);
  });

  test('gives the name known by the server', async () => {
    await expect(login.handle(credentials)).resolves.toBe('Alice');
    expect(gateway.calls).toEqual(['login', 'currentUser']);
  });

  test('stops when the login is refused', async () => {
    const refusal = new Error('refused');
    gateway.failures.login = refusal;

    await expect(login.handle(credentials)).rejects.toBe(refusal);
    expect(gateway.calls).toEqual(['login']);
  });

  test('fails when the session was not kept', async () => {
    gateway.connectedUser = undefined;

    await expect(login.handle(credentials)).rejects.toBeInstanceOf(SessionNotKeptError);
  });
});
