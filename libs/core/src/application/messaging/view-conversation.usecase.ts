import { Conversation } from '../../domain/messaging/conversation.js';
import type { ConversationPresenter } from './conversation.presenter.js';
import { MessageNotFoundError } from './message-not-found.error.js';
import type { MessageRepository } from './message.repository.js';
import { Err, Ok } from '../result.js';
import type { Result } from '../result.js';

export class ViewConversationUseCase {
  constructor(private readonly messageRepository: MessageRepository) {}

  async handle(
    { messageId }: { messageId: string },
    conversationPresenter: ConversationPresenter,
  ): Promise<Result<void, MessageNotFoundError>> {
    const message = await this.messageRepository.getById(messageId);
    const replies = await this.messageRepository.findReplies(messageId);
    if (!message && replies.length === 0) {
      return Err.of(new MessageNotFoundError());
    }

    conversationPresenter.show(new Conversation(message, replies));
    return Ok.of(undefined);
  }
}
