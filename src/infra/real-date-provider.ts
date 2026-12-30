import type { DateProvider } from '../application/date-provider.js';

export class RealDateProvider implements DateProvider {
  getNow(): Date {
    return new Date();
  }
}
