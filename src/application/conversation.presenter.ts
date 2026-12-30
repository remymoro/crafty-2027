import type { Conversation } from '../domain/conversation.js';

export interface ConversationPresenter {
  show(conversation: Conversation): void;
}
