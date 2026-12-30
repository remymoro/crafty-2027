import { randomUUID } from 'node:crypto';
import { Command } from 'commander';
import { EditMessageUseCase } from './application/usecases/edit-message.usecase.js';
import { FollowUserUseCase } from './application/usecases/follow-user.usecase.js';
import { FileSystemFolloweeRepository } from './infra/followee.filesystem.repository.js';
import { FileSystemMessageRepository } from './infra/message.filesystem.repository.js';
import { PostMessageUseCase } from './application/usecases/post-message.usecase.js';
import { RealDateProvider } from './infra/real-date-provider.js';
import { ViewTimelineUseCase } from './application/usecases/view-timeline.usecase.js';
import { ViewWallUseCase } from './application/usecases/view-wall.usecase.js';

const messageRepository = new FileSystemMessageRepository();
const followeeRepository = new FileSystemFolloweeRepository();
const dateProvider = new RealDateProvider();
const postMessageUseCase = new PostMessageUseCase(messageRepository, dateProvider);
const editMessageUseCase = new EditMessageUseCase(messageRepository);
const viewTimelineUseCase = new ViewTimelineUseCase(messageRepository, dateProvider);
const followUserUseCase = new FollowUserUseCase(followeeRepository);
const viewWallUseCase = new ViewWallUseCase(messageRepository, followeeRepository, dateProvider);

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
  .argument('<user>', 'the current user')
  .argument('<message-id>', 'the id of the message to edit')
  .argument('<message>', 'the new text')
  .action(async (user: string, messageId: string, message: string) => {
    try {
      await editMessageUseCase.handle({ user, messageId, text: message });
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

program
  .command('follow')
  .argument('<user>', 'the current user')
  .argument('<user-to-follow>', 'the user to follow')
  .action(async (user: string, userToFollow: string) => {
    try {
      await followUserUseCase.handle({ user, userToFollow });
      console.log(`✅ ${user} suit maintenant ${userToFollow}`);
    } catch (error) {
      console.error('❌', error);
      process.exitCode = 1;
    }
  });

program
  .command('wall')
  .argument('<user>', 'the user to view the wall of')
  .action(async (user: string) => {
    try {
      console.table(await viewWallUseCase.handle({ user }));
    } catch (error) {
      console.error('❌', error);
      process.exitCode = 1;
    }
  });

await program.parseAsync();
