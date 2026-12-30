import { Password, PasswordTooLongError, PasswordTooShortError } from '@crafty/core/domain/authentication/password.js';

test.each(['a'.repeat(15), 'a'.repeat(256), 'une phrase facile à retenir', '🔒'.repeat(15)])(
  'A password of 15 to 256 characters is accepted, without other rules',
  (text) => {
    expect(Password.of(text).value).toBe(text);
  },
);

test.each(['', 'a'.repeat(14), '🔒'.repeat(14)])('A shorter password is refused', (text) => {
  expect(() => Password.of(text)).toThrow(PasswordTooShortError);
});

test('A longer password is refused', () => {
  expect(() => Password.of('a'.repeat(257))).toThrow(PasswordTooLongError);
});
