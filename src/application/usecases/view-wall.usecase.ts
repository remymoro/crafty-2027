import { Timeline } from '../../domain/timeline.js';
import type { TimelineMessage } from '../../domain/timeline.js';
import type { DateProvider } from '../date-provider.js';
import type { FolloweeRepository } from '../followee.repository.js';
import type { MessageRepository } from '../message.repository.js';

export class ViewWallUseCase {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly followeeRepository: FolloweeRepository,
    private readonly dateProvider: DateProvider,
  ) {}

  async handle({ user }: { user: string }): Promise<TimelineMessage[]> {
    const followees = await this.followeeRepository.getFolloweesOf(user);
    // Set : chaque auteur une seule fois, même s'il est suivi deux fois.
    const authors = [...new Set([user, ...followees])];
    const messagesByAuthor = await Promise.all(
      authors.map((author) => this.messageRepository.findByAuthor(author)),
    );

    return new Timeline(messagesByAuthor.flat(), this.dateProvider.getNow()).data;
  }
}
