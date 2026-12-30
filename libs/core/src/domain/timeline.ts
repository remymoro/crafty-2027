import type { Message, MessageData, MessagePosition } from './message.js';

// Des messages triés du plus récent au plus ancien, sans mise en forme.
export class Timeline {
  constructor(
    private readonly messages: Message[],
    private readonly hasMore = false,
  ) {}

  get data(): MessageData[] {
    return this.sortedMessages.map((message) => message.data);
  }

  // D'où repartir pour lire la suite. undefined : il n'y a rien après.
  get next(): MessagePosition | undefined {
    return this.hasMore ? this.sortedMessages.at(-1)?.position : undefined;
  }

  private get sortedMessages(): Message[] {
    return this.messages.toSorted((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
  }
}
