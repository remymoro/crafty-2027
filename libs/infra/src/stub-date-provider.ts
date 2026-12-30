import type { DateProvider } from '@crafty/core/application/date-provider.js';

export class StubDateProvider implements DateProvider {
  now!: Date;

  getNow(): Date {
    return this.now;
  }
}
