import type { MessageRepository } from '../message.repository.js';

export type EditMessageCommand = {
  user: string; // qui demande la modification
  messageId: string;
  text: string;
};

export class MessageNotFoundError extends Error {}

export class EditMessageUseCase {
  constructor(private readonly messageRepository: MessageRepository) {}

  async handle(command: EditMessageCommand): Promise<void> {
    const message = await this.messageRepository.getById(command.messageId);
    if (!message) {
      throw new MessageNotFoundError();
    }
    message.editText(command.user, command.text);
    await this.messageRepository.save(message);
  }
}
