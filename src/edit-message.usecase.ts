import type { MessageRepository } from './message.repository.js';
import { MessageText } from './message.js';

export type EditMessageCommand = {
  messageId: string;
  text: string;
};

export class MessageNotFoundError extends Error {}

export class EditMessageUseCase {
  constructor(private readonly messageRepository: MessageRepository) {}

  async handle(command: EditMessageCommand): Promise<void> {
    const text = MessageText.of(command.text);
    const message = await this.messageRepository.getById(command.messageId);
    if (!message) {
      throw new MessageNotFoundError();
    }
    await this.messageRepository.save({ ...message, text });
  }
}
