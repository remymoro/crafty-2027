import { EmptyMessageError, Message, MessageTooLongError } from '../../domain/messaging/message.js';
import type { DateProvider } from '../date-provider.js';
import { MessageNotFoundError } from './message-not-found.error.js';
import type { MessageRepository } from './message.repository.js';
import { Err, Ok } from '../result.js';
import type { Result } from '../result.js';
import { UserNotFoundError } from '../users/user-not-found.error.js';
import type { UserRepository } from '../users/user.repository.js';

export type ReplyToMessageCommand = {
  id: string;
  author: string;
  text: string;
  messageId: string; // le message auquel on répond
};

export type ReplyToMessageError =
  | UserNotFoundError
  | MessageNotFoundError
  | EmptyMessageError
  | MessageTooLongError;

export class ReplyToMessageUseCase {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly userRepository: UserRepository,
    private readonly dateProvider: DateProvider,
  ) {}

  async handle(command: ReplyToMessageCommand): Promise<Result<void, ReplyToMessageError>> {
    const author = await this.userRepository.getByName(command.author);
    if (!author) {
      return Err.of(new UserNotFoundError());
    }
    if (!(await this.messageRepository.getById(command.messageId))) {
      return Err.of(new MessageNotFoundError());
    }

    // Une réponse est un message : elle suit les mêmes règles.
    let reply: Message;
    try {
      reply = Message.fromData({
        id: command.id,
        author: author.name,
        text: command.text,
        publishedAt: this.dateProvider.getNow(),
        replyTo: command.messageId,
      });
    } catch (error) {
      if (error instanceof EmptyMessageError || error instanceof MessageTooLongError) {
        return Err.of(error);
      }
      throw error;
    }

    await this.messageRepository.save(reply);
    return Ok.of(undefined);
  }
}
