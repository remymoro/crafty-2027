import type { Message } from './message.js';
import { publicationTime } from './publication-time.js';

export type TimelineMessage = {
  author: string;
  text: string;
  publicationTime: string;
};

// Une liste de messages prête à afficher, du plus récent au plus ancien.
export class Timeline {
  constructor(
    private readonly messages: Message[],
    private readonly now: Date,
  ) {}

  get data(): TimelineMessage[] {
    return this.messages
      .toSorted((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
      .map((message) => ({
        author: message.author,
        text: message.text,
        publicationTime: publicationTime(this.now, message.publishedAt),
      }));
  }
}
