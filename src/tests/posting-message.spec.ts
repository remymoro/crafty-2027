import { PostMessageUseCase } from '../post-message.usecase.js';

describe('Feature: Posting a message', () => {
  describe('Rule: A message can contain a maximum of 280 characters', () => {
    test('Alice can post a message on her timeline', () => {
      givenNowIs(new Date('2023-01-19T19:00:00.000Z'));

      whenUserPostsMessage({
        id: 'message-id',
        text: 'Hello World',
        author: 'Alice',
      });

      thenPostedMessageShouldBe({
        id: 'message-id',
        text: 'Hello World',
        author: 'Alice',
        publishedAt: new Date('2023-01-19T19:00:00.000Z'),
      });
    });
  });
});

// Leçon 29 : à toi de relier ces trois étapes.



let message: {
  id: string;
  text: string;
  author: string;
  publishedAt: Date;
};


function givenNowIs(now: Date) {
  vi.setSystemTime(now);
}

function whenUserPostsMessage(command: {
  id: string;
  text: string;
  author: string;
}) {
   message = new PostMessageUseCase().handle(command);
}

function thenPostedMessageShouldBe(expectedMessage: {
  id: string;
  text: string;
  author: string;
  publishedAt: Date;
}) {
  expect(message).toEqual(expectedMessage);
}