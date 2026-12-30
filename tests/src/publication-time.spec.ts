import { publicationTime } from '@crafty/shared/publication-time.js';

describe('publicationTime', () => {
  test('returns "less than a minute ago" under one minute', () => {
    const now = new Date('2023-02-16T10:57:00.000Z');
    const publishedAt = new Date('2023-02-16T10:56:30.000Z');

    expect(publicationTime(now, publishedAt)).toBe('less than a minute ago');
  });

  test('returns "1 minute ago" at one minute', () => {
    const now = new Date('2023-02-16T10:57:00.000Z');
    const publishedAt = new Date('2023-02-16T10:56:00.000Z');

    expect(publicationTime(now, publishedAt)).toBe('1 minute ago');
  });

  test('returns "1 minute ago" at one minute and 59 seconds', () => {
    const now = new Date('2023-02-16T10:57:00.000Z');
    const publishedAt = new Date('2023-02-16T10:55:01.000Z');

    expect(publicationTime(now, publishedAt)).toBe('1 minute ago');
  });
  test('returns whole minutes at four minutes and thirty seconds', () => {
    const now = new Date('2023-02-16T10:57:00.000Z');
    const publishedAt = new Date('2023-02-16T10:52:30.000Z');

    expect(publicationTime(now, publishedAt)).toBe('4 minutes ago');
  });

});
