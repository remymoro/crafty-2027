import type { DateProvider } from './post-message.usecase.js';

export class StubDateProvider implements DateProvider {
  now!: Date;

  getNow(): Date {
    return this.now;
  }
}
