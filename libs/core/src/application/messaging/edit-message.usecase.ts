import { EmptyMessageError, MessageTooLongError, NotMessageAuthorError } from '../../domain/messaging/message.js';
import { MessageNotFoundError } from './message-not-found.error.js';
import type { MessageRepository } from './message.repository.js';
import { Err, Ok } from '../result.js';
import type { Result } from '../result.js';

export type EditMessageCommand = {
  user: string; // qui demande la modification
  messageId: string;
  text: string;
};

export type EditMessageError =
  | MessageNotFoundError
  | NotMessageAuthorError
  | EmptyMessageError
  | MessageTooLongError;

export class EditMessageUseCase {
  constructor(private readonly messageRepository: MessageRepository) {}

  async handle(command: EditMessageCommand): Promise<Result<void, EditMessageError>> {
    const message = await this.messageRepository.getById(command.messageId);
    if (!message) {
      return Err.of(new MessageNotFoundError());
    }

    try {
      message.editText(command.user, command.text);
    } catch (error) {
      if (
        error instanceof NotMessageAuthorError ||
        error instanceof EmptyMessageError ||
        error instanceof MessageTooLongError
      ) {
        return Err.of(error);
      }
      throw error;
    }

    await this.messageRepository.save(message);
    return Ok.of(undefined);
  }
}
