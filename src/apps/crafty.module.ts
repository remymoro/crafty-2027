import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { Inject, Module } from '@nestjs/common';
import type { OnApplicationShutdown } from '@nestjs/common';
import type { DateProvider } from '../application/date-provider.js';
import type { FolloweeRepository } from '../application/followee.repository.js';
import type { MessageRepository } from '../application/message.repository.js';
import { DeleteMessageUseCase } from '../application/usecases/delete-message.usecase.js';
import type { UserRepository } from '../application/user.repository.js';
import { EditMessageUseCase } from '../application/usecases/edit-message.usecase.js';
import { FollowUserUseCase } from '../application/usecases/follow-user.usecase.js';
import { PostMessageUseCase } from '../application/usecases/post-message.usecase.js';
import { RegisterUserUseCase } from '../application/usecases/register-user.usecase.js';
import { ReplyToMessageUseCase } from '../application/usecases/reply-to-message.usecase.js';
import { SearchUsersUseCase } from '../application/usecases/search-users.usecase.js';
import { UnfollowUserUseCase } from '../application/usecases/unfollow-user.usecase.js';
import { ViewConversationUseCase } from '../application/usecases/view-conversation.usecase.js';
import { ViewTimelineUseCase } from '../application/usecases/view-timeline.usecase.js';
import { ViewWallUseCase } from '../application/usecases/view-wall.usecase.js';
import { createPrismaClient } from '../infra/prisma/create-prisma-client.js';
import { PrismaFolloweeRepository } from '../infra/prisma/followee.prisma.repository.js';
import { PrismaClient } from '../infra/prisma/generated/client.js';
import { PrismaMessageRepository } from '../infra/prisma/message.prisma.repository.js';
import { PrismaUserRepository } from '../infra/prisma/user.prisma.repository.js';
import { RealDateProvider } from '../infra/real-date-provider.js';

// Une interface disparaît à l'exécution : NestJS a besoin d'un nom pour retrouver chaque port.
export const MESSAGE_REPOSITORY = Symbol('MessageRepository');
export const FOLLOWEE_REPOSITORY = Symbol('FolloweeRepository');
export const USER_REPOSITORY = Symbol('UserRepository');
export const DATE_PROVIDER = Symbol('DateProvider');

const databaseUrl = (): string => {
  if (existsSync('.env')) {
    loadEnvFile();
  }
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL est absente : copie .env.example dans un fichier .env');
  }
  return url;
};

// Assemble les cas d'usage avec les vrais outils. Le terminal et l'API s'en servent tous les deux.
// Seul ce fichier relie NestJS au cœur : domain et application ne connaissent pas NestJS.
@Module({
  providers: [
    // Les outils derrière les ports
    { provide: PrismaClient, useFactory: () => createPrismaClient(databaseUrl()) },
    {
      provide: MESSAGE_REPOSITORY,
      useFactory: (prisma: PrismaClient) => new PrismaMessageRepository(prisma),
      inject: [PrismaClient],
    },
    {
      provide: FOLLOWEE_REPOSITORY,
      useFactory: (prisma: PrismaClient) => new PrismaFolloweeRepository(prisma),
      inject: [PrismaClient],
    },
    {
      provide: USER_REPOSITORY,
      useFactory: (prisma: PrismaClient) => new PrismaUserRepository(prisma),
      inject: [PrismaClient],
    },
    { provide: DATE_PROVIDER, useClass: RealDateProvider },

    // Les cas d'usage
    {
      provide: RegisterUserUseCase,
      useFactory: (users: UserRepository) => new RegisterUserUseCase(users),
      inject: [USER_REPOSITORY],
    },
    {
      provide: SearchUsersUseCase,
      useFactory: (users: UserRepository) => new SearchUsersUseCase(users),
      inject: [USER_REPOSITORY],
    },
    {
      provide: PostMessageUseCase,
      useFactory: (messages: MessageRepository, users: UserRepository, dates: DateProvider) =>
        new PostMessageUseCase(messages, users, dates),
      inject: [MESSAGE_REPOSITORY, USER_REPOSITORY, DATE_PROVIDER],
    },
    {
      provide: ReplyToMessageUseCase,
      useFactory: (messages: MessageRepository, users: UserRepository, dates: DateProvider) =>
        new ReplyToMessageUseCase(messages, users, dates),
      inject: [MESSAGE_REPOSITORY, USER_REPOSITORY, DATE_PROVIDER],
    },
    {
      provide: ViewConversationUseCase,
      useFactory: (messages: MessageRepository) => new ViewConversationUseCase(messages),
      inject: [MESSAGE_REPOSITORY],
    },
    {
      provide: EditMessageUseCase,
      useFactory: (messages: MessageRepository) => new EditMessageUseCase(messages),
      inject: [MESSAGE_REPOSITORY],
    },
    {
      provide: DeleteMessageUseCase,
      useFactory: (messages: MessageRepository) => new DeleteMessageUseCase(messages),
      inject: [MESSAGE_REPOSITORY],
    },
    {
      provide: FollowUserUseCase,
      useFactory: (followees: FolloweeRepository, users: UserRepository) =>
        new FollowUserUseCase(followees, users),
      inject: [FOLLOWEE_REPOSITORY, USER_REPOSITORY],
    },
    {
      provide: UnfollowUserUseCase,
      useFactory: (followees: FolloweeRepository, users: UserRepository) =>
        new UnfollowUserUseCase(followees, users),
      inject: [FOLLOWEE_REPOSITORY, USER_REPOSITORY],
    },
    {
      provide: ViewTimelineUseCase,
      useFactory: (messages: MessageRepository, users: UserRepository) =>
        new ViewTimelineUseCase(messages, users),
      inject: [MESSAGE_REPOSITORY, USER_REPOSITORY],
    },
    {
      provide: ViewWallUseCase,
      useFactory: (
        messages: MessageRepository,
        followees: FolloweeRepository,
        users: UserRepository,
      ) => new ViewWallUseCase(messages, followees, users),
      inject: [MESSAGE_REPOSITORY, FOLLOWEE_REPOSITORY, USER_REPOSITORY],
    },
  ],
  exports: [
    RegisterUserUseCase,
    SearchUsersUseCase,
    PostMessageUseCase,
    ReplyToMessageUseCase,
    ViewConversationUseCase,
    EditMessageUseCase,
    DeleteMessageUseCase,
    FollowUserUseCase,
    UnfollowUserUseCase,
    ViewTimelineUseCase,
    ViewWallUseCase,
    DATE_PROVIDER,
  ],
})
export class CraftyModule implements OnApplicationShutdown {
  constructor(@Inject(PrismaClient) private readonly prisma: PrismaClient) {}

  // Après la dernière requête : fermer la base.
  async onApplicationShutdown(): Promise<void> {
    await this.prisma.$disconnect();
  }
}
