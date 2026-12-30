import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { EditMessageUseCase } from '../application/usecases/edit-message.usecase.js';
import { FollowUserUseCase } from '../application/usecases/follow-user.usecase.js';
import { PostMessageUseCase } from '../application/usecases/post-message.usecase.js';
import { ViewTimelineUseCase } from '../application/usecases/view-timeline.usecase.js';
import { ViewWallUseCase } from '../application/usecases/view-wall.usecase.js';
import { createPrismaClient } from '../infra/prisma/create-prisma-client.js';
import { PrismaFolloweeRepository } from '../infra/prisma/followee.prisma.repository.js';
import { PrismaMessageRepository } from '../infra/prisma/message.prisma.repository.js';
import { RealDateProvider } from '../infra/real-date-provider.js';

// Assemble les cas d'usage avec les vrais outils. Le terminal et l'API s'en servent tous les deux.
export const createCrafty = () => {
  if (existsSync('.env')) {
    loadEnvFile();
  }
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL est absente : copie .env.example dans un fichier .env');
  }

  const prisma = createPrismaClient(databaseUrl);
  const messageRepository = new PrismaMessageRepository(prisma);
  const followeeRepository = new PrismaFolloweeRepository(prisma);
  const dateProvider = new RealDateProvider();

  return {
    postMessage: new PostMessageUseCase(messageRepository, dateProvider),
    editMessage: new EditMessageUseCase(messageRepository),
    followUser: new FollowUserUseCase(followeeRepository),
    viewTimeline: new ViewTimelineUseCase(messageRepository, dateProvider),
    viewWall: new ViewWallUseCase(messageRepository, followeeRepository, dateProvider),
    close: () => prisma.$disconnect(),
  };
};
