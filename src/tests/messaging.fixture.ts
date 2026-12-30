import { EditMessageUseCase } from '../edit-message.usecase.js';
import type { EditMessageCommand } from '../edit-message.usecase.js';
import { InMemoryMessageRepository } from '../message.inmemory.repository.js';
import type { Message } from '../message.js';
import { PostMessageUseCase } from '../post-message.usecase.js';
import type { PostMessageCommand } from '../post-message.usecase.js';
import { StubDateProvider } from '../stub-date-provider.js';
import { ViewTimelineUseCase } from '../view-timeline.usecase.js';
import type { TimelineMessage } from '../view-timeline.usecase.js';

// Toutes les étapes (given / when / then) de la messagerie, à un seul endroit.
export const createMessagingFixture = () => {
  const messageRepository = new InMemoryMessageRepository();
  const dateProvider = new StubDateProvider();
  const postMessageUseCase = new PostMessageUseCase(messageRepository, dateProvider);
  const editMessageUseCase = new EditMessageUseCase(messageRepository);
  const viewTimelineUseCase = new ViewTimelineUseCase(messageRepository, dateProvider);
  let error: Error | undefined;
  let timeline: TimelineMessage[] = [];

  return {
    givenTheFollowingMessagesExist(messages: Message[]) {
      messageRepository.givenExistingMessages(messages);
    },
    givenNowIs(now: Date) {
      dateProvider.now = now;
    },
    async whenUserPostsMessage(command: PostMessageCommand) {
      try {
        await postMessageUseCase.handle(command);
      } catch (caught) {
        error = caught as Error;
      }
    },
    async whenUserSeesTheTimelineOf(user: string) {
      timeline = await viewTimelineUseCase.handle({ user });
    },
    async whenUserEditsMessage(command: EditMessageCommand) {
      try {
        await editMessageUseCase.handle(command);
      } catch (caught) {
        error = caught as Error;
      }
    },
    async thenMessageShouldBe(expectedMessage: Message) {
      expect(await messageRepository.getById(expectedMessage.id)).toEqual(expectedMessage);
    },
    thenErrorShouldBe(expectedError: new () => Error) {
      expect(error).toBeInstanceOf(expectedError);
    },
    thenUserShouldSee(expectedTimeline: TimelineMessage[]) {
      expect(timeline).toEqual(expectedTimeline);
    },
  };
};

export type MessagingFixture = ReturnType<typeof createMessagingFixture>;
