import type { SessionGateway } from '../application/session.gateway';

type Step = keyof SessionGateway;

// Note les appels, et tombe en panne à l'étape choisie par le test.
export class FakeSessionGateway implements SessionGateway {
  readonly calls: Step[] = [];
  readonly failures: Partial<Record<Step, Error>> = {};
  connectedUser: string | undefined = 'Alice';

  register(): Promise<void> {
    return this.play('register');
  }

  login(): Promise<void> {
    return this.play('login');
  }

  logout(): Promise<void> {
    return this.play('logout');
  }

  async currentUser(): Promise<string | undefined> {
    await this.play('currentUser');
    return this.connectedUser;
  }

  private async play(step: Step): Promise<void> {
    this.calls.push(step);
    const failure = this.failures[step];
    if (failure) {
      throw failure;
    }
  }
}
