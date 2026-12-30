import { userKey } from './user.js';

export class MessageTooLongError extends Error {}
export class EmptyMessageError extends Error {}
export class NotMessageAuthorError extends Error {}

// Entité : elle a une identité (id) et protège ses données.
export class Message {
  constructor(
    private readonly _id: string,
    private readonly _author: string,
    private _text: MessageText,
    private readonly _publishedAt: Date,
  ) {}

  get id() {
    return this._id;
  }

  get author() {
    return this._author;
  }

  get text() {
    return this._text.value;
  }

  get publishedAt() {
    return this._publishedAt;
  }

  editText(user: string, text: string): void {
    this.checkAuthor(user);
    this._text = MessageText.of(text);
  }

  // Règle : seul l'auteur peut modifier ou supprimer son message.
  checkAuthor(user: string): void {
    if (userKey(user) !== userKey(this._author)) {
      throw new NotMessageAuthorError();
    }
  }

  // Sérialisation : uniquement des valeurs simples.
  get data() {
    return {
      id: this.id,
      author: this.author,
      text: this.text,
      publishedAt: this.publishedAt,
    };
  }

  // Désérialisation : le texte est revérifié au passage.
  static fromData(data: Message['data']): Message {
    return new Message(data.id, data.author, MessageText.of(data.text), data.publishedAt);
  }
}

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
