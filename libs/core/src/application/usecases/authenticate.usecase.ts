import type { DateProvider } from '../date-provider.js';
import type { SessionRepository } from '../session.repository.js';

// À qui est ce jeton ? undefined : jeton inconnu ou expiré.
export class AuthenticateUseCase {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly dateProvider: DateProvider,
  ) {}

  async handle({ token }: { token: string }): Promise<string | undefined> {
    const session = await this.sessionRepository.getByToken(token);
    if (!session || session.isExpiredAt(this.dateProvider.getNow())) {
      return undefined;
    }
    return session.userName;
  }
}
