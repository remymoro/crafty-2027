import { expect, test } from 'vitest';
import { InMemoryMessageRepository } from '../message.inmemory.repository.js';
import { ViewTimelineUseCase } from '../view-timeline.usecase.js';
import type { Message } from '../message.js';

test('Alice sees her messages from newest to oldest', async () => {
  const messageRepository = new InMemoryMessageRepository();
  messageRepository.givenExistingMessages([
    {
      id: 'message-1',
      author: 'Alice',
      text: 'My first message',
      publishedAt: new Date('2023-02-07T16:28:00'),
    },
    {
      id: 'message-2',
      author: 'Bob',
      text: "Hi it's Bob",
      publishedAt: new Date('2023-02-07T16:29:00'),
    },
    {
      id: 'message-3',
      author: 'Alice',
      text: 'How are you all?',
      publishedAt: new Date('2023-02-07T16:30:00'),
    },
  ] satisfies Message[]);
  const viewTimelineUseCase = new ViewTimelineUseCase(messageRepository);

  const timeline = await viewTimelineUseCase.handle({ user: 'Alice' });

  expect(timeline).toEqual([
    { author: 'Alice', text: 'How are you all?' },
    { author: 'Alice', text: 'My first message' },
  ]);
});
