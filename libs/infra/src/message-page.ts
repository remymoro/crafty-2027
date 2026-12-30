import type { MessagePageQuery } from '@crafty/core/application/messaging/message.repository.js';
import type { Message, MessagePosition } from '@crafty/core/domain/messaging/message.js';

// Négatif si a est plus récent que b.
const newestFirst = (a: MessagePosition, b: MessagePosition): number => {
  const difference = b.publishedAt.getTime() - a.publishedAt.getTime();
  if (difference !== 0 || a.id === b.id) {
    return difference;
  }
  return a.id > b.id ? -1 : 1;
};

// La même chose que la requête Prisma, pour les stockages en mémoire et en fichier.
export const messagePage = (
  messages: Message[],
  { authors, limit, before }: MessagePageQuery,
): Message[] =>
  messages
    .filter((message) => authors.includes(message.author))
    .filter((message) => !before || newestFirst(before, message.position) < 0)
    .toSorted((a, b) => newestFirst(a.position, b.position))
    .slice(0, limit);
