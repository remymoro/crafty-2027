import { readPosition, writePosition } from '@crafty/shared/message-position.js';

test('A position is written as text, then read back', () => {
  const position = { publishedAt: new Date('2023-02-09T15:00:00.000Z'), id: 'an_id' };

  expect(writePosition(position)).toBe('2023-02-09T15:00:00.000Z_an_id');
  expect(readPosition('2023-02-09T15:00:00.000Z_an_id')).toEqual(position);
});

test.each(['', 'hello', '2023-02-09T15:00:00.000Z', '2023-02-09T15:00:00.000Z_', 'hello_id'])(
  '"%s" is not a position',
  (text) => {
    expect(readPosition(text)).toBeUndefined();
  },
);
