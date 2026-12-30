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

export interface DateProvider {
  getNow(): Date;
}

export interface MessageRepository {
  save(message: Message): Promise<void>;
}

export class MessageTooLongError extends Error {}
export class EmptyMessageError extends Error {}

export class PostMessageUseCase {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly dateProvider: DateProvider,
  ) {}

  async handle(command: PostMessageCommand): Promise<void> {
    if (command.text.length > 280) {
      throw new MessageTooLongError();
    }
    if (command.text.trim().length === 0) {
      throw new EmptyMessageError();
    }
    await this.messageRepository.save({
      id: command.id,
      text: command.text,
      author: command.author,
      publishedAt: this.dateProvider.getNow(), 
    });
  }
}   
    