import type { ConversationPresenter } from '@crafty/core/application/messaging/conversation.presenter.js';
import type { DateProvider } from '@crafty/core/application/date-provider.js';
import type { Conversation } from '@crafty/core/domain/messaging/conversation.js';
import type { MessageData } from '@crafty/core/domain/messaging/message.js';
import { publicationTime } from '@crafty/shared/publication-time.js';

// Pour le terminal : le message, puis ses réponses décalées à droite.
export class CliConversationPresenter implements ConversationPresenter {
  constructor(private readonly dateProvider: DateProvider) {}

  show(conversation: Conversation): void {
    const { message, replies } = conversation.data;
    const lines = [
      message ? this.line(message) : 'Message supprimé',
      ...replies.map((reply) => `  ↳ ${this.line(reply)}`),
    ];
    console.log(lines.join('\n'));
  }

  private line({ author, text, publishedAt }: MessageData): string {
    return `${author} : ${text} (${publicationTime(this.dateProvider.getNow(), publishedAt)})`;
  }
}
