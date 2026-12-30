import { RandomTokenGenerator } from '@crafty/infra/random-token-generator.js';

test('Tokens are long, different, and safe in a header', () => {
  const generator = new RandomTokenGenerator();
  const tokens = Array.from({ length: 100 }, () => generator.generate());

  expect(new Set(tokens).size).toBe(100);
  tokens.forEach((token) => expect(token).toMatch(/^[\w-]{43}$/));
});
