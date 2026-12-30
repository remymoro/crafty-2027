import { elapsedTime } from './elapsed-time';

describe('elapsed time', () => {
  test.each([
    ['2023-02-14T18:59:30.000Z', "à l'instant"],
    ['2023-02-14T18:59:00.000Z', 'il y a 1 minute'],
    ['2023-02-14T18:01:00.000Z', 'il y a 59 minutes'],
    ['2023-02-14T18:00:00.000Z', 'il y a 1 heure'],
    ['2023-02-13T19:00:00.000Z', 'hier'],
    ['2023-02-10T19:00:00.000Z', 'il y a 4 jours'],
    ['2023-02-14T19:00:05.000Z', "à l'instant"],
  ])('%s is shown as « %s »', (publishedAt, expected) => {
    expect(elapsedTime(new Date('2023-02-14T19:00:00.000Z'), new Date(publishedAt))).toBe(expected);
  });
});
