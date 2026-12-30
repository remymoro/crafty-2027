import { randomUUID } from 'node:crypto';
import { Command } from 'commander';
import type { TimelinePresenter } from '../application/timeline.presenter.js';
import type { Timeline } from '../domain/timeline.js';
import { RealDateProvider } from '../infra/real-date-provider.js';
import { createCrafty } from './create-crafty.js';
import { errorText } from './error-text.js';
import { DefaultTimelinePresenter } from './timeline.default.presenter.js';

// Pour le terminal : un tableau, avec le temps écoulé.
class CliTimelinePresenter implements TimelinePresenter {
  constructor(private readonly defaultTimelinePresenter: DefaultTimelinePresenter) {}

  show(timeline: Timeline): void {
    console.table(this.defaultTimelinePresenter.show(timeline));
  }
}

const crafty = createCrafty();
const timelinePresenter = new CliTimelinePresenter(
  new DefaultTimelinePresenter(new RealDateProvider()),
);

const program = new Command();
program.version('1.0.0').description('Crafty social network');

program
  .command('post')
  .argument('<user>', 'the current user')
  .argument('<message>', 'the message to post')
  .action(async (user: string, message: string) => {
    try {
      const result = await crafty.postMessage.handle({ id: randomUUID(), author: user, text: message });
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
      const result = await crafty.editMessage.handle({ messageId, text: message });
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
      await crafty.viewTimeline.handle({ user }, timelinePresenter);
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
      await crafty.followUser.handle({ user, userToFollow });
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
      await crafty.viewWall.handle({ user }, timelinePresenter);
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
