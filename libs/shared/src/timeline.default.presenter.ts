import type { DateProvider } from '@crafty/core/application/date-provider.js';
import type { TimelinePresenter } from '@crafty/core/application/messaging/timeline.presenter.js';
import type { Timeline } from '@crafty/core/domain/messaging/timeline.js';
import { publicationTime } from './publication-time.js';

export type TimelineLine = {
  author: string;
  text: string;
  publicationTime: string;
};

// La mise en forme pour un humain : « 1 minute ago » au lieu d'une date.
export class DefaultTimelinePresenter implements TimelinePresenter {
  constructor(private readonly dateProvider: DateProvider) {}

  show(timeline: Timeline): TimelineLine[] {
    const now = this.dateProvider.getNow();

    return timeline.data.map(({ author, text, publishedAt }) => ({
      author,
      text,
      publicationTime: publicationTime(now, publishedAt),
    }));
  }
}
