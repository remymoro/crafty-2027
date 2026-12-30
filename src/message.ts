export class MessageTooLongError extends Error {}
export class EmptyMessageError extends Error {}

export type Message = {
  id: string;
  text: MessageText;
  author: string;
  publishedAt: Date;
};

// Value object : s'il existe, le texte est forcément valide.
export class MessageText {
  private constructor(readonly value: string) {}

  static of(text: string): MessageText {
    if (text.length > 280) {
      throw new MessageTooLongError();
    }
    if (text.trim().length === 0) {
      throw new EmptyMessageError();
    }
    return new MessageText(text);
  }
}
