import type { MessagePosition } from '@crafty/core/domain/messaging/message.js';

// Une position sous forme de texte, pour l'adresse de l'API et le terminal : date_id.
export const writePosition = ({ publishedAt, id }: MessagePosition): string =>
  `${publishedAt.toISOString()}_${id}`;

export const readPosition = (text: string): MessagePosition | undefined => {
  const separator = text.indexOf('_');
  const publishedAt = new Date(text.slice(0, separator));
  const id = text.slice(separator + 1);
  if (separator === -1 || id === '' || Number.isNaN(publishedAt.getTime())) {
    return undefined;
  }
  return { publishedAt, id };
};

export const POSITION_ERROR_TEXT = 'La position de la page suivante est incorrecte';
