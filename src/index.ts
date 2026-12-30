import { Command } from 'commander';
import { InMemoryMessageRepository } from './message.inmemory.repository.js';
import { DateProvider, PostMessageUseCase } from './post-message.usecase.js';

export {
  EmptyMessageError,
  MessageTooLongError,
  PostMessageUseCase,
} from './post-message.usecase.js';
export type {
  DateProvider,
  Message,
  MessageRepository,
  PostMessageCommand,
} from './post-message.usecase.js';
export { InMemoryMessageRepository } from './message.inmemory.repository.js';


class RealDateProvider implements DateProvider {
  getNow(): Date {
    return new Date();
  }
}

const messageRepository = new InMemoryMessageRepository();
const postMessageUseCase = new PostMessageUseCase(messageRepository, new RealDateProvider());

const program = new Command();
program.version('1.0.0').description('Crafty social network');

program
  .command('post')
  .argument('<user>', 'the current user')
  .argument('<message>', 'the message to post')
  .action((user: string, message: string) => {
    try {
      postMessageUseCase.handle({ id: 'some-id', author: user, text: message });
      console.log('✅ Message posté');
      console.table([messageRepository.message]);
    } catch (error) {
      console.error('❌', error);
      process.exitCode = 1;
    }
  });

await program.parseAsync();