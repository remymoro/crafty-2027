import { EmptyMessageError, MessageTooLongError } from '../../domain/message.js';
import type { MessageRepository } from '../message.repository.js';
import { Err, Ok } from '../result.js';
import type { Result } from '../result.js';

export type EditMessageCommand = {
  messageId: string;
  text: string;
};

export class MessageNotFoundError extends Error {}

export class EditMessageUseCase {
  constructor(private readonly messageRepository: MessageRepository) {}

  async handle(
    command: EditMessageCommand,
  ): Promise<Result<void, MessageNotFoundError | EmptyMessageError | MessageTooLongError>> {
    const message = await this.messageRepository.getById(command.messageId);
    if (!message) {
      return Err.of(new MessageNotFoundError());
    }

    try {
      message.editText(command.text);
    } catch (error) {
      if (error instanceof EmptyMessageError || error instanceof MessageTooLongError) {
        return Err.of(error);
      }
      throw error;
    }

    await this.messageRepository.save(message);
    return Ok.of(undefined);
  }
}
