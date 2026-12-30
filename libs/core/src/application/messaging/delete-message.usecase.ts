import { NotMessageAuthorError } from '../../domain/messaging/message.js';
import { MessageNotFoundError } from './message-not-found.error.js';
import type { MessageRepository } from './message.repository.js';
import { Err, Ok } from '../result.js';
import type { Result } from '../result.js';

export type DeleteMessageCommand = {
  user: string; // qui demande la suppression
  messageId: string;
};

export class DeleteMessageUseCase {
  constructor(private readonly messageRepository: MessageRepository) {}

  async handle(
    command: DeleteMessageCommand,
  ): Promise<Result<void, MessageNotFoundError | NotMessageAuthorError>> {
    const message = await this.messageRepository.getById(command.messageId);
    if (!message) {
      return Err.of(new MessageNotFoundError());
    }

    try {
      message.checkAuthor(command.user);
    } catch (error) {
      if (error instanceof NotMessageAuthorError) {
        return Err.of(error);
      }
      throw error;
    }

    await this.messageRepository.delete(message.id);
    return Ok.of(undefined);
  }
}
