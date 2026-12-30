import type { MessageRepository } from './message.repository.js';
import { EmptyMessageError, MessageTooLongError } from './post-message.usecase.js';

export type EditMessageCommand = {
  messageId: string;
  text: string;
};

export class MessageNotFoundError extends Error {}

export class EditMessageUseCase {
  constructor(private readonly messageRepository: MessageRepository) {}

  async handle(command: EditMessageCommand): Promise<void> {
    if (command.text.length > 280) {
      throw new MessageTooLongError();
    }
    if (command.text.trim().length === 0) {
      throw new EmptyMessageError();
    }
    const message = await this.messageRepository.getById(command.messageId);
    if (!message) {
      throw new MessageNotFoundError();
    }
    await this.messageRepository.save({ ...message, text: command.text });
  }
}
