import { randomUUID } from 'node:crypto';
import { Command } from 'commander';
import { EditMessageUseCase } from './edit-message.usecase.js';
import { FileSystemMessageRepository } from './message.filesystem.repository.js';
import { DateProvider, PostMessageUseCase } from './post-message.usecase.js';
import { ViewTimelineUseCase } from './view-timeline.usecase.js';

class RealDateProvider implements DateProvider {
  getNow(): Date {
    return new Date();
  }
}

const messageRepository = new FileSystemMessageRepository();
const dateProvider = new RealDateProvider();
const postMessageUseCase = new PostMessageUseCase(messageRepository, dateProvider);
const editMessageUseCase = new EditMessageUseCase(messageRepository);
const viewTimelineUseCase = new ViewTimelineUseCase(messageRepository, dateProvider);

const program = new Command();
program.version('1.0.0').description('Crafty social network');

program
  .command('post')
  .argument('<user>', 'the current user')
  .argument('<message>', 'the message to post')
  .action(async (user: string, message: string) => {
    try {
      await postMessageUseCase.handle({ id: randomUUID(), author: user, text: message });
      console.log('✅ Message posté');
    } catch (error) {
      console.error('❌', error);
      process.exitCode = 1;
    }
  });

program
  .command('edit')
  .argument('<message-id>', 'the id of the message to edit')
  .argument('<message>', 'the new text')
  .action(async (messageId: string, message: string) => {
    try {
      await editMessageUseCase.handle({ messageId, text: message });
      console.log('✅ Message modifié');
    } catch (error) {
      console.error('❌', error);
      process.exitCode = 1;
    }
  });

program
  .command('view')
  .argument('<user>', 'the user to view the timeline of')
  .action(async (user: string) => {
    try {
      console.table(await viewTimelineUseCase.handle({ user }));
    } catch (error) {
      console.error('❌', error);
      process.exitCode = 1;
    }
  });

await program.parseAsync();
