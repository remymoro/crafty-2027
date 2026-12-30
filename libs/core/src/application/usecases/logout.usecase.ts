import type { SessionRepository } from '../session.repository.js';

export class LogoutUseCase {
  constructor(private readonly sessionRepository: SessionRepository) {}

  async handle({ token }: { token: string }): Promise<void> {
    await this.sessionRepository.delete(token);
  }
}
