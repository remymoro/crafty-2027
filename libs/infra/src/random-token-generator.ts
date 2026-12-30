import { randomBytes } from 'node:crypto';
import type { TokenGenerator } from '@crafty/core/application/authentication/token-generator.js';

export class RandomTokenGenerator implements TokenGenerator {
  generate(): string {
    return randomBytes(32).toString('base64url');
  }
}
