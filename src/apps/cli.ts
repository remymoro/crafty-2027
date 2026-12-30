import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import { Command } from 'commander';
import type { DateProvider } from '../application/date-provider.js';
import type { TimelinePresenter } from '../application/timeline.presenter.js';
import { EditMessageUseCase } from '../application/usecases/edit-message.usecase.js';
import { FollowUserUseCase } from '../application/usecases/follow-user.usecase.js';
import { PostMessageUseCase } from '../application/usecases/post-message.usecase.js';
import { ViewTimelineUseCase } from '../application/usecases/view-timeline.usecase.js';
import { ViewWallUseCase } from '../application/usecases/view-wall.usecase.js';
import type { Timeline } from '../domain/timeline.js';
import { CraftyModule, DATE_PROVIDER } from './crafty.module.js';
import { errorText } from './error-text.js';
import { DefaultTimelinePresenter } from './timeline.default.presenter.js';

// Pour le terminal : un tableau, avec le temps écoulé.
class CliTimelinePresenter implements TimelinePresenter {
  constructor(private readonly defaultTimelinePresenter: DefaultTimelinePresenter) {}

  show(timeline: Timeline): void {
    console.table(this.defaultTimelinePresenter.show(timeline));
  }
}

// NestJS sans serveur web : juste pour assembler les cas d'usage.
const crafty = await NestFactory.createApplicationContext(CraftyModule, { logger: ['error'] });
const timelinePresenter = new CliTimelinePresenter(
  new DefaultTimelinePresenter(crafty.get<DateProvider>(DATE_PROVIDER)),
);

const program = new Command();
program.version('1.0.0').description('Crafty social network');

program
  .command('post')
  .argument('<user>', 'the current user')
  .argument('<message>', 'the message to post')
  .action(async (user: string, message: string) => {
    try {
      const result = await crafty.get(PostMessageUseCase).handle({
        id: randomUUID(),
        author: user,
        text: message,
      });
      if (result.isErr()) {
        console.error('❌', errorText(result.error));
        process.exitCode = 1;
        return;
      }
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
      const result = await crafty.get(EditMessageUseCase).handle({ messageId, text: message });
      if (result.isErr()) {
        console.error('❌', errorText(result.error));
        process.exitCode = 1;
        return;
      }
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
      await crafty.get(ViewTimelineUseCase).handle({ user }, timelinePresenter);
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
      await crafty.get(FollowUserUseCase).handle({ user, userToFollow });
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
      await crafty.get(ViewWallUseCase).handle({ user }, timelinePresenter);
    } catch (error) {
      console.error('❌', error);
      process.exitCode = 1;
    }
  });

try {
  await program.parseAsync();
} finally {
  await crafty.close();
}
