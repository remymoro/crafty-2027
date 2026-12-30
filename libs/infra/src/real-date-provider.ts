import type { DateProvider } from '@crafty/core/application/date-provider.js';

export class RealDateProvider implements DateProvider {
  getNow(): Date {
    return new Date();
  }
}
