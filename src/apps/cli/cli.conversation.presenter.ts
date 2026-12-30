import type { ConversationPresenter } from '../../application/conversation.presenter.js';
import type { DateProvider } from '../../application/date-provider.js';
import type { Conversation } from '../../domain/conversation.js';
import type { MessageData } from '../../domain/message.js';
import { publicationTime } from '../publication-time.js';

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
