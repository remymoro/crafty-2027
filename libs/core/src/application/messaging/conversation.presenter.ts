import type { Conversation } from '../../domain/messaging/conversation.js';

export interface ConversationPresenter {
  show(conversation: Conversation): void;
}
