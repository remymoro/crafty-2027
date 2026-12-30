import { DeleteMessageUseCase } from '@crafty/core/application/messaging/delete-message.usecase.js';
import type { DeleteMessageCommand } from '@crafty/core/application/messaging/delete-message.usecase.js';
import { EditMessageUseCase } from '@crafty/core/application/messaging/edit-message.usecase.js';
import type { EditMessageCommand } from '@crafty/core/application/messaging/edit-message.usecase.js';
import { InMemoryMessageRepository } from '@crafty/infra/message.inmemory.repository.js';
import { InMemoryUserRepository } from '@crafty/infra/user.inmemory.repository.js';
import type { Message } from '@crafty/core/domain/messaging/message.js';
import { PostMessageUseCase } from '@crafty/core/application/messaging/post-message.usecase.js';
import type { PostMessageCommand } from '@crafty/core/application/messaging/post-message.usecase.js';
import { ReplyToMessageUseCase } from '@crafty/core/application/messaging/reply-to-message.usecase.js';
import type { ReplyToMessageCommand } from '@crafty/core/application/messaging/reply-to-message.usecase.js';
import { ViewConversationUseCase } from '@crafty/core/application/messaging/view-conversation.usecase.js';
import type { ConversationData } from '@crafty/core/domain/messaging/conversation.js';
import { StubDateProvider } from '@crafty/infra/stub-date-provider.js';
import { ViewTimelineUseCase } from '@crafty/core/application/messaging/view-timeline.usecase.js';
import type { TimelinePresenter } from '@crafty/core/application/messaging/timeline.presenter.js';
import { DefaultTimelinePresenter } from '@crafty/shared/timeline.default.presenter.js';
import type { TimelineLine } from '@crafty/shared/timeline.default.presenter.js';

// Toutes les étapes (given / when / then) de la messagerie, à un seul endroit.
export const createMessagingFixture = () => {
  const messageRepository = new InMemoryMessageRepository();
  const userRepository = new InMemoryUserRepository();
  const dateProvider = new StubDateProvider();
  const postMessageUseCase = new PostMessageUseCase(
    messageRepository,
    userRepository,
    dateProvider,
  );
  const replyToMessageUseCase = new ReplyToMessageUseCase(
    messageRepository,
    userRepository,
    dateProvider,
  );
  const viewConversationUseCase = new ViewConversationUseCase(messageRepository);
  const editMessageUseCase = new EditMessageUseCase(messageRepository);
  const deleteMessageUseCase = new DeleteMessageUseCase(messageRepository);
  const viewTimelineUseCase = new ViewTimelineUseCase(messageRepository, userRepository);
  let error: Error | undefined;
  let conversation: ConversationData | undefined;
  let timeline: TimelineLine[] = [];
  // Un presenter pour les tests : il garde le résultat pour pouvoir le vérifier.
  const defaultTimelinePresenter = new DefaultTimelinePresenter(dateProvider);
  const timelinePresenter: TimelinePresenter = {
    show(theTimeline) {
      timeline = defaultTimelinePresenter.show(theTimeline);
    },
  };

  return {
    messageRepository,
    userRepository,
    givenUsersExist(...names: string[]) {
      userRepository.givenExistingUsers(...names);
    },
    givenTheFollowingMessagesExist(messages: Message[]) {
      // Un message existe : son auteur est forcément inscrit.
      userRepository.givenExistingUsers(...messages.map((message) => message.author));
      messageRepository.givenExistingMessages(messages);
    },
    givenNowIs(now: Date) {
      dateProvider.now = now;
    },
    async whenUserPostsMessage(command: PostMessageCommand) {
      const result = await postMessageUseCase.handle(command);
      if (result.isErr()) {
        error = result.error;
      }
    },
    async whenUserSeesTheTimelineOf(user: string) {
      const result = await viewTimelineUseCase.handle({ user }, timelinePresenter);
      if (result.isErr()) {
        error = result.error;
      }
    },
    async whenUserEditsMessage(command: EditMessageCommand) {
      const result = await editMessageUseCase.handle(command);
      if (result.isErr()) {
        error = result.error;
      }
    },
    async whenUserReplies(command: ReplyToMessageCommand) {
      const result = await replyToMessageUseCase.handle(command);
      if (result.isErr()) {
        error = result.error;
      }
    },
    async whenConversationIsViewed(messageId: string) {
      const result = await viewConversationUseCase.handle(
        { messageId },
        {
          show(theConversation) {
            conversation = theConversation.data;
          },
        },
      );
      if (result.isErr()) {
        error = result.error;
      }
    },
    thenConversationShouldBe(expected: { message: Message | null; replies: Message[] }) {
      expect(conversation).toEqual({
        message: expected.message?.data ?? null,
        replies: expected.replies.map((reply) => reply.data),
      });
    },
    async whenUserDeletesMessage(command: DeleteMessageCommand) {
      const result = await deleteMessageUseCase.handle(command);
      if (result.isErr()) {
        error = result.error;
      }
    },
    async thenAuthorShouldBe(id: string, author: string) {
      expect((await messageRepository.getById(id))?.author).toBe(author);
    },
    async thenMessageShouldNotExist(id: string) {
      expect(await messageRepository.getById(id)).toBeUndefined();
    },
    async thenMessageShouldBe(expectedMessage: Message) {
      expect(await messageRepository.getById(expectedMessage.id)).toEqual(expectedMessage);
    },
    thenErrorShouldBe(expectedError: new () => Error) {
      expect(error).toBeInstanceOf(expectedError);
    },
    thenUserShouldSee(expectedTimeline: TimelineLine[]) {
      expect(timeline).toEqual(expectedTimeline);
    },
  };
};

export type MessagingFixture = ReturnType<typeof createMessagingFixture>;
