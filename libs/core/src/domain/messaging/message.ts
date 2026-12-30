import { userKey } from '../users/user.js';

export class MessageTooLongError extends Error {}
export class EmptyMessageError extends Error {}
export class NotMessageAuthorError extends Error {}

export type MessageData = {
  id: string;
  author: string;
  text: string;
  publishedAt: Date;
  replyTo?: string; // l'id du message auquel on répond
};

// La place d'un message dans le temps. L'id départage deux messages publiés au même instant.
export type MessagePosition = {
  publishedAt: Date;
  id: string;
};

// Entité : elle a une identité (id) et protège ses données.
export class Message {
  constructor(
    private readonly _id: string,
    private readonly _author: string,
    private _text: MessageText,
    private readonly _publishedAt: Date,
    private readonly _replyTo?: string,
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

  get replyTo() {
    return this._replyTo;
  }

  get position(): MessagePosition {
    return { publishedAt: this.publishedAt, id: this.id };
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
  get data(): MessageData {
    return {
      id: this.id,
      author: this.author,
      text: this.text,
      publishedAt: this.publishedAt,
      replyTo: this.replyTo,
    };
  }

  // Désérialisation : le texte est revérifié au passage.
  static fromData(data: MessageData): Message {
    return new Message(
      data.id,
      data.author,
      MessageText.of(data.text),
      data.publishedAt,
      data.replyTo,
    );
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
