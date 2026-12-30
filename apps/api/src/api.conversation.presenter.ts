import type { FastifyReply } from 'fastify';
import type { ConversationPresenter } from '@crafty/core/application/messaging/conversation.presenter.js';
import type { Conversation } from '@crafty/core/domain/messaging/conversation.js';

// Pour l'API : du JSON brut. message vaut null s'il a été supprimé.
export class ApiConversationPresenter implements ConversationPresenter {
  constructor(private readonly reply: FastifyReply) {}

  show(conversation: Conversation): void {
    this.reply.status(200).send(conversation.data);
  }
}
