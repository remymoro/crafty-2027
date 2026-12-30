import { Command } from 'commander';
import { FileSystemMessageRepository } from './message.filesystem.repository.js';
import { DateProvider, PostMessageUseCase } from './post-message.usecase.js';

export {
  EmptyMessageError,
  MessageTooLongError,
  PostMessageUseCase,
} from './post-message.usecase.js';
export type {
  DateProvider,
  PostMessageCommand,
} from './post-message.usecase.js';
export type { Message } from './message.js';
export type { MessageRepository } from './message.repository.js';
export { InMemoryMessageRepository } from './message.inmemory.repository.js';
export { FileSystemMessageRepository } from './message.filesystem.repository.js';


class RealDateProvider implements DateProvider {
  getNow(): Date {
    return new Date();
  }
}

const messageRepository = new FileSystemMessageRepository();
const postMessageUseCase = new PostMessageUseCase(messageRepository, new RealDateProvider());

const program = new Command();
program.version('1.0.0').description('Crafty social network');

program
  .command('post')
  .argument('<user>', 'the current user')
  .argument('<message>', 'the message to post')
  .action(async (user: string, message: string) => {
    try {
      await postMessageUseCase.handle({ id: 'some-id', author: user, text: message });
      console.log('✅ Message posté');
    } catch (error) {
      console.error('❌', error);
      process.exitCode = 1;
    }
  });

await program.parseAsync();