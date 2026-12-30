import type { DateProvider } from '../application/date-provider.js';

export class StubDateProvider implements DateProvider {
  now!: Date;

  getNow(): Date {
    return this.now;
  }
}
