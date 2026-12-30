import { InMemoryMessageRepository } from '../message.inmemory.repository.js';
import { StubDateProvider } from '../stub-date-provider.js';
import { ViewTimelineUseCase } from '../view-timeline.usecase.js';

test('Alice sees her messages from newest to oldest', async () => {
  const messageRepository = new InMemoryMessageRepository();
  messageRepository.givenExistingMessages([
    {
      id: 'message-1',
      author: 'Alice',
      text: 'My first message',
      publishedAt: new Date('2023-02-07T16:28:00.000Z'),
    },
    {
      id: 'message-2',
      author: 'Bob',
      text: "Hi it's Bob",
      publishedAt: new Date('2023-02-07T16:29:00.000Z'),
    },
    {
      id: 'message-3',
      author: 'Alice',
      text: 'How are you all?',
      publishedAt: new Date('2023-02-07T16:30:00.000Z'),
    },
    {
      id: 'message-4',
      author: 'Alice',
      text: 'My last message',
      publishedAt: new Date('2023-02-07T16:30:30.000Z'),
    },
  ]);
  const dateProvider = new StubDateProvider();
  dateProvider.now = new Date('2023-02-07T16:31:00.000Z');
  const viewTimelineUseCase = new ViewTimelineUseCase(messageRepository, dateProvider);

  const timeline = await viewTimelineUseCase.handle({ user: 'Alice' });

  expect(timeline).toEqual([
    { author: 'Alice', text: 'My last message', publicationTime: 'less than a minute ago' },
    { author: 'Alice', text: 'How are you all?', publicationTime: '1 minute ago' },
    { author: 'Alice', text: 'My first message', publicationTime: '3 minutes ago' },
  ]);
});
