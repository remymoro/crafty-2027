import type { Message, MessageData } from './message.js';

// Des messages triés du plus récent au plus ancien, sans mise en forme.
export class Timeline {
  constructor(private readonly messages: Message[]) {}

  get data(): MessageData[] {
    return this.messages
      .toSorted((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
      .map((message) => message.data);
  }
}
