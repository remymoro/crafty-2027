import type { TokenGenerator } from '@crafty/core/application/authentication/token-generator.js';

// Pour les tests seulement : token-1, token-2…
export class StubTokenGenerator implements TokenGenerator {
  private count = 0;

  generate(): string {
    this.count += 1;
    return `token-${this.count}`;
  }
}
