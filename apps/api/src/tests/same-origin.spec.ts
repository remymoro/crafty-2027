import { isSameOrigin } from '../same-origin.js';

const host = 'crafty.example.com';

describe('request origin', () => {
  test.each([
    ['the browser says same-origin', { host, 'sec-fetch-site': 'same-origin' }, true],
    ['the browser says cross-site', { host, 'sec-fetch-site': 'cross-site' }, false],
    ['another subdomain', { host, 'sec-fetch-site': 'same-site' }, false],
    [
      'the browser answer wins over Origin',
      { host, 'sec-fetch-site': 'cross-site', origin: `https://${host}` },
      false,
    ],
    ['an old browser, same address', { host, origin: `https://${host}` }, true],
    ['an old browser, another address', { host, origin: 'https://evil.com' }, false],
    ['an address that only starts the same', { host, origin: `https://${host}.evil.com` }, false],
    ['a hidden origin', { host, origin: 'null' }, false],
    ['no information', { host }, false],
  ])('%s', (_case, headers, expected) => {
    expect(isSameOrigin(headers)).toBe(expected);
  });
});
