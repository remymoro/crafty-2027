import { Timeline } from '../../domain/timeline.js';
import type { FolloweeRepository } from '../followee.repository.js';
import type { MessageRepository } from '../message.repository.js';
import type { TimelinePresenter } from '../timeline.presenter.js';

export class ViewWallUseCase {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly followeeRepository: FolloweeRepository,
  ) {}

  async handle({ user }: { user: string }, timelinePresenter: TimelinePresenter): Promise<void> {
    const followees = await this.followeeRepository.getFolloweesOf(user);
    // Set : chaque auteur une seule fois, même s'il est suivi deux fois.
    const authors = [...new Set([user, ...followees])];
    const messagesByAuthor = await Promise.all(
      authors.map((author) => this.messageRepository.findByAuthor(author)),
    );

    timelinePresenter.show(new Timeline(messagesByAuthor.flat()));
  }
}
