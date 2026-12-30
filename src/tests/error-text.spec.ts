import { MessageNotFoundError } from '../application/message-not-found.error.js';
import { errorText } from '../apps/error-text.js';
import { EmptyMessageError, MessageTooLongError, NotMessageAuthorError } from '../domain/message.js';

test.each([
  [new EmptyMessageError(), 'Le message est vide'],
  [new MessageTooLongError(), 'Le message dépasse 280 caractères'],
  [new MessageNotFoundError(), "Ce message n'existe pas"],
  [new NotMessageAuthorError(), "Seul l'auteur peut modifier ou supprimer ce message"],
])('each expected error has its own text', (error, text) => {
  expect(errorText(error)).toBe(text);
});
