import type { Message, MessageData } from './message.js';

export type ConversationData = {
  message: MessageData | null; // null : le message a été supprimé
  replies: MessageData[];
};

// Un message et ses réponses, de la plus ancienne à la plus récente.
// Règle : supprimer un message n'efface pas les réponses des autres.
export class Conversation {
  constructor(
    private readonly message: Message | undefined,
    private readonly replies: Message[],
  ) {}

  get data(): ConversationData {
    return {
      message: this.message?.data ?? null,
      replies: this.replies
        .toSorted((a, b) => a.publishedAt.getTime() - b.publishedAt.getTime())
        .map((reply) => reply.data),
    };
  }
}
