import { emptySessionCookie, readSessionCookie, sessionCookie } from '../session-cookie.js';

describe('session cookie', () => {
  test('hides the token from the page and only travels over HTTPS', () => {
    const cookie = sessionCookie('abc', new Date('2023-02-21T19:00:00.000Z'));

    expect(cookie).toBe(
      '__Host-crafty=abc; Path=/; HttpOnly; Secure; SameSite=Lax; Expires=Tue, 21 Feb 2023 19:00:00 GMT',
    );
  });

  test('is removed with a date in the past', () => {
    expect(emptySessionCookie()).toContain('__Host-crafty=; ');
    expect(emptySessionCookie()).toContain('Expires=Thu, 01 Jan 1970 00:00:00 GMT');
  });

  test.each([
    ['__Host-crafty=abc', 'abc'],
    ['theme=dark; __Host-crafty=abc; lang=fr', 'abc'],
    ['__Host-crafty=', undefined],
    ['other__Host-crafty=abc', undefined],
    ['crafty=abc', undefined],
    ['', undefined],
    [undefined, undefined],
  ])('reads "%s" as %s', (header, expected) => {
    expect(readSessionCookie(header)).toBe(expected);
  });
});
