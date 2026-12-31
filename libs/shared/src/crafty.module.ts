import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { PasswordHasher as ScryptPasswordHasher } from '@nestjs/authentication';
import { Inject, Module } from '@nestjs/common';
import type { OnApplicationShutdown } from '@nestjs/common';
import type { DateProvider } from '@crafty/core/application/date-provider.js';
import type { FolloweeRepository } from '@crafty/core/application/following/followee.repository.js';
import type { MessageRepository } from '@crafty/core/application/messaging/message.repository.js';
import { AuthenticateUseCase } from '@crafty/core/application/authentication/authenticate.usecase.js';
import { DeleteMessageUseCase } from '@crafty/core/application/messaging/delete-message.usecase.js';
import type { PasswordHasher } from '@crafty/core/application/authentication/password-hasher.js';
import type { SessionRepository } from '@crafty/core/application/authentication/session.repository.js';
import type { TokenGenerator } from '@crafty/core/application/authentication/token-generator.js';
import type { UserRepository } from '@crafty/core/application/users/user.repository.js';
import { EditMessageUseCase } from '@crafty/core/application/messaging/edit-message.usecase.js';
import { FollowUserUseCase } from '@crafty/core/application/following/follow-user.usecase.js';
import { LoginUseCase } from '@crafty/core/application/authentication/login.usecase.js';
import { LogoutUseCase } from '@crafty/core/application/authentication/logout.usecase.js';
import { PostMessageUseCase } from '@crafty/core/application/messaging/post-message.usecase.js';
import { RegisterUserUseCase } from '@crafty/core/application/authentication/register-user.usecase.js';
import { ReplyToMessageUseCase } from '@crafty/core/application/messaging/reply-to-message.usecase.js';
import { SearchUsersUseCase } from '@crafty/core/application/users/search-users.usecase.js';
import { SetPasswordUseCase } from '@crafty/core/application/authentication/set-password.usecase.js';
import { UnfollowUserUseCase } from '@crafty/core/application/following/unfollow-user.usecase.js';
import { ViewFolloweesUseCase } from '@crafty/core/application/following/view-followees.usecase.js';
import { ViewConversationUseCase } from '@crafty/core/application/messaging/view-conversation.usecase.js';
import { ViewTimelineUseCase } from '@crafty/core/application/messaging/view-timeline.usecase.js';
import { ViewWallUseCase } from '@crafty/core/application/messaging/view-wall.usecase.js';
import { createPrismaClient } from '@crafty/infra/prisma/create-prisma-client.js';
import { PrismaFolloweeRepository } from '@crafty/infra/prisma/followee.prisma.repository.js';
import { PrismaClient } from '@crafty/infra/prisma/generated/client.js';
import { PrismaMessageRepository } from '@crafty/infra/prisma/message.prisma.repository.js';
import { PrismaSessionRepository } from '@crafty/infra/prisma/session.prisma.repository.js';
import { PrismaUserRepository } from '@crafty/infra/prisma/user.prisma.repository.js';
import { RandomTokenGenerator } from '@crafty/infra/random-token-generator.js';
import { RealDateProvider } from '@crafty/infra/real-date-provider.js';

// Une interface disparaît à l'exécution : NestJS a besoin d'un nom pour retrouver chaque port.
export const MESSAGE_REPOSITORY = Symbol('MessageRepository');
export const FOLLOWEE_REPOSITORY = Symbol('FolloweeRepository');
export const USER_REPOSITORY = Symbol('UserRepository');
export const SESSION_REPOSITORY = Symbol('SessionRepository');
export const TOKEN_GENERATOR = Symbol('TokenGenerator');
export const PASSWORD_HASHER = Symbol('PasswordHasher');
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
    {
      provide: SESSION_REPOSITORY,
      useFactory: (prisma: PrismaClient) => new PrismaSessionRepository(prisma),
      inject: [PrismaClient],
    },
    { provide: TOKEN_GENERATOR, useClass: RandomTokenGenerator },
    // Celui du module officiel de NestJS : il a déjà la forme de notre port.
    { provide: PASSWORD_HASHER, useFactory: (): PasswordHasher => new ScryptPasswordHasher() },
    { provide: DATE_PROVIDER, useClass: RealDateProvider },

    // Les cas d'usage
    {
      provide: RegisterUserUseCase,
      useFactory: (users: UserRepository, passwords: PasswordHasher) =>
        new RegisterUserUseCase(users, passwords),
      inject: [USER_REPOSITORY, PASSWORD_HASHER],
    },
    {
      provide: SetPasswordUseCase,
      useFactory: (
        users: UserRepository,
        sessions: SessionRepository,
        passwords: PasswordHasher,
      ) => new SetPasswordUseCase(users, sessions, passwords),
      inject: [USER_REPOSITORY, SESSION_REPOSITORY, PASSWORD_HASHER],
    },
    {
      provide: LoginUseCase,
      useFactory: (
        users: UserRepository,
        sessions: SessionRepository,
        passwords: PasswordHasher,
        tokens: TokenGenerator,
        dates: DateProvider,
      ) => new LoginUseCase(users, sessions, passwords, tokens, dates),
      inject: [
        USER_REPOSITORY,
        SESSION_REPOSITORY,
        PASSWORD_HASHER,
        TOKEN_GENERATOR,
        DATE_PROVIDER,
      ],
    },
    {
      provide: LogoutUseCase,
      useFactory: (sessions: SessionRepository) => new LogoutUseCase(sessions),
      inject: [SESSION_REPOSITORY],
    },
    {
      provide: AuthenticateUseCase,
      useFactory: (sessions: SessionRepository, dates: DateProvider) =>
        new AuthenticateUseCase(sessions, dates),
      inject: [SESSION_REPOSITORY, DATE_PROVIDER],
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
      provide: ViewFolloweesUseCase,
      useFactory: (followees: FolloweeRepository, users: UserRepository) =>
        new ViewFolloweesUseCase(followees, users),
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
    SetPasswordUseCase,
    LoginUseCase,
    LogoutUseCase,
    AuthenticateUseCase,
    SearchUsersUseCase,
    PostMessageUseCase,
    ReplyToMessageUseCase,
    ViewConversationUseCase,
    EditMessageUseCase,
    DeleteMessageUseCase,
    FollowUserUseCase,
    UnfollowUserUseCase,
    ViewFolloweesUseCase,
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
