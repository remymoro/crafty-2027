import { randomUUID } from 'node:crypto';
import type { INestApplicationContext } from '@nestjs/common';
import { Command } from 'commander';
import type { DateProvider } from '@crafty/core/application/date-provider.js';
import { DeleteMessageUseCase } from '@crafty/core/application/messaging/delete-message.usecase.js';
import { EditMessageUseCase } from '@crafty/core/application/messaging/edit-message.usecase.js';
import { FollowUserUseCase } from '@crafty/core/application/following/follow-user.usecase.js';
import { PostMessageUseCase } from '@crafty/core/application/messaging/post-message.usecase.js';
import { RegisterUserUseCase } from '@crafty/core/application/authentication/register-user.usecase.js';
import { ReplyToMessageUseCase } from '@crafty/core/application/messaging/reply-to-message.usecase.js';
import { SearchUsersUseCase } from '@crafty/core/application/users/search-users.usecase.js';
import { SetPasswordUseCase } from '@crafty/core/application/authentication/set-password.usecase.js';
import { UnfollowUserUseCase } from '@crafty/core/application/following/unfollow-user.usecase.js';
import { ViewConversationUseCase } from '@crafty/core/application/messaging/view-conversation.usecase.js';
import { ViewTimelineUseCase } from '@crafty/core/application/messaging/view-timeline.usecase.js';
import { ViewWallUseCase } from '@crafty/core/application/messaging/view-wall.usecase.js';
import { DATE_PROVIDER } from '@crafty/shared/crafty.module.js';
import { errorText } from '@crafty/shared/error-text.js';
import { POSITION_ERROR_TEXT, readPosition } from '@crafty/shared/message-position.js';
import { DefaultTimelinePresenter } from '@crafty/shared/timeline.default.presenter.js';
import { askHiddenText } from './ask-hidden-text.js';
import { CliConversationPresenter } from './cli.conversation.presenter.js';
import { CliTimelinePresenter } from './cli.timeline.presenter.js';

// Les commandes du terminal. main.ts les lance avec la vraie base, les tests avec une base neuve.
export const createProgram = (
  crafty: INestApplicationContext,
  askPassword: (question: string) => Promise<string> = askHiddenText,
): Command => {
  const dateProvider = crafty.get<DateProvider>(DATE_PROVIDER);
  const timelinePresenter = new CliTimelinePresenter(new DefaultTimelinePresenter(dateProvider));
  const conversationPresenter = new CliConversationPresenter(dateProvider);

  const program = new Command();
  program.version('1.0.0').description('Crafty social network');

  program
    .command('register')
    .argument('<user>', 'the name of the new user')
    .action(async (user: string) => {
      try {
        const result = await crafty.get(RegisterUserUseCase).handle({ name: user });
        if (result.isErr()) {
          console.error('❌', errorText(result.error));
          process.exitCode = 1;
          return;
        }
        console.log(`✅ ${user} est inscrit`);
      } catch (error) {
        console.error('❌', error);
        process.exitCode = 1;
      }
    });

  program
    .command('set-password')
    .argument('<user>', 'the user who gets a new password')
    .action(async (user: string) => {
      try {
        const password = await askPassword('Nouveau mot de passe : ');
        if (password !== (await askPassword('Encore une fois : '))) {
          console.error('❌', 'Les deux mots de passe sont différents');
          process.exitCode = 1;
          return;
        }

        const result = await crafty.get(SetPasswordUseCase).handle({ user, password });
        if (result.isErr()) {
          console.error('❌', errorText(result.error));
          process.exitCode = 1;
          return;
        }
        console.log('✅ Mot de passe enregistré');
      } catch (error) {
        console.error('❌', error);
        process.exitCode = 1;
      }
    });

  program
    .command('search')
    .argument('<text>', 'the beginning of the name')
    .action(async (search: string) => {
      try {
        const names = await crafty.get(SearchUsersUseCase).handle({ search });
        console.log(names.length > 0 ? names.join('\n') : 'Aucun utilisateur');
      } catch (error) {
        console.error('❌', error);
        process.exitCode = 1;
      }
    });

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
    .command('reply')
    .argument('<user>', 'the current user')
    .argument('<message-id>', 'the id of the message to reply to')
    .argument('<message>', 'the reply')
    .action(async (user: string, messageId: string, message: string) => {
      try {
        const result = await crafty.get(ReplyToMessageUseCase).handle({
          id: randomUUID(),
          author: user,
          text: message,
          messageId,
        });
        if (result.isErr()) {
          console.error('❌', errorText(result.error));
          process.exitCode = 1;
          return;
        }
        console.log('✅ Réponse postée');
      } catch (error) {
        console.error('❌', error);
        process.exitCode = 1;
      }
    });

  program
    .command('conversation')
    .argument('<message-id>', 'the id of the first message')
    .action(async (messageId: string) => {
      try {
        const result = await crafty
          .get(ViewConversationUseCase)
          .handle({ messageId }, conversationPresenter);
        if (result.isErr()) {
          console.error('❌', errorText(result.error));
          process.exitCode = 1;
        }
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
        const result = await crafty.get(EditMessageUseCase).handle({
          user,
          messageId,
          text: message,
        });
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
    .command('delete')
    .argument('<user>', 'the current user')
    .argument('<message-id>', 'the id of the message to delete')
    .action(async (user: string, messageId: string) => {
      try {
        const result = await crafty.get(DeleteMessageUseCase).handle({ user, messageId });
        if (result.isErr()) {
          console.error('❌', errorText(result.error));
          process.exitCode = 1;
          return;
        }
        console.log('✅ Message supprimé');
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
        const result = await crafty.get(ViewTimelineUseCase).handle({ user }, timelinePresenter);
        if (result.isErr()) {
          console.error('❌', errorText(result.error));
          process.exitCode = 1;
        }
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
        const result = await crafty.get(FollowUserUseCase).handle({ user, userToFollow });
        if (result.isErr()) {
          console.error('❌', errorText(result.error));
          process.exitCode = 1;
          return;
        }
        console.log(`✅ ${user} suit maintenant ${userToFollow}`);
      } catch (error) {
        console.error('❌', error);
        process.exitCode = 1;
      }
    });

  program
    .command('unfollow')
    .argument('<user>', 'the current user')
    .argument('<user-to-unfollow>', 'the user to unfollow')
    .action(async (user: string, userToUnfollow: string) => {
      try {
        const result = await crafty.get(UnfollowUserUseCase).handle({ user, userToUnfollow });
        if (result.isErr()) {
          console.error('❌', errorText(result.error));
          process.exitCode = 1;
          return;
        }
        console.log(`✅ ${user} ne suit plus ${userToUnfollow}`);
      } catch (error) {
        console.error('❌', error);
        process.exitCode = 1;
      }
    });

  program
    .command('wall')
    .argument('<user>', 'the user to view the wall of')
    .option('--before <position>', 'where to continue, given at the end of the previous page')
    .action(async (user: string, options: { before?: string }) => {
      try {
        const before = options.before === undefined ? undefined : readPosition(options.before);
        if (options.before !== undefined && !before) {
          console.error('❌', POSITION_ERROR_TEXT);
          process.exitCode = 1;
          return;
        }

        const result = await crafty
          .get(ViewWallUseCase)
          .handle({ user, before }, timelinePresenter);
        if (result.isErr()) {
          console.error('❌', errorText(result.error));
          process.exitCode = 1;
        }
      } catch (error) {
        console.error('❌', error);
        process.exitCode = 1;
      }
    });

  return program;
};
