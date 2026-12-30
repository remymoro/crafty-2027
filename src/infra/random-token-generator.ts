import { randomBytes } from 'node:crypto';
import type { TokenGenerator } from '../application/token-generator.js';

export class RandomTokenGenerator implements TokenGenerator {
  generate(): string {
    return randomBytes(32).toString('base64url');
  }
}
