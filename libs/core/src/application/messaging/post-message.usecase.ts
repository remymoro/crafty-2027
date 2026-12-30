import { EmptyMessageError, Message, MessageTooLongError } from '../../domain/messaging/message.js';
import type { DateProvider } from '../date-provider.js';
import type { MessageRepository } from './message.repository.js';
import { Err, Ok } from '../result.js';
import type { Result } from '../result.js';
import { UserNotFoundError } from '../users/user-not-found.error.js';
import type { UserRepository } from '../users/user.repository.js';

export type PostMessageCommand = {
  id: string;
  text: string;
  author: string;
};

export class PostMessageUseCase {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly userRepository: UserRepository,
    private readonly dateProvider: DateProvider,
  ) {}

  async handle(
    command: PostMessageCommand,
  ): Promise<Result<void, UserNotFoundError | EmptyMessageError | MessageTooLongError>> {
    const author = await this.userRepository.getByName(command.author);
    if (!author) {
      return Err.of(new UserNotFoundError());
    }

    let message: Message;
    try {
      message = Message.fromData({
        id: command.id,
        author: author.name,
        text: command.text,
        publishedAt: this.dateProvider.getNow(),
      });
    } catch (error) {
      if (error instanceof EmptyMessageError || error instanceof MessageTooLongError) {
        return Err.of(error);
      }
      throw error;
    }

    // Une panne de la base reste une exception : ce n'est pas une erreur attendue.
    await this.messageRepository.save(message);
    return Ok.of(undefined);
  }
}
