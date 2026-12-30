export type Message = {
  id: string;
  text: string;
  author: string;
  publishedAt: Date;
};

export type PostMessageCommand = {
  id: string;
  text: string;
  author: string;
};

export class PostMessageUseCase {
  handle(command: PostMessageCommand): Message {
    return {
      id: command.id,
      text: command.text,
      author: command.author,
      publishedAt: new Date(),
    };
  }
}