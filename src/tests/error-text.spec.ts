import { MessageNotFoundError } from '../application/usecases/edit-message.usecase.js';
import { errorText } from '../apps/error-text.js';
import { EmptyMessageError, MessageTooLongError } from '../domain/message.js';

test.each([
  [new EmptyMessageError(), 'Le message est vide'],
  [new MessageTooLongError(), 'Le message dépasse 280 caractères'],
  [new MessageNotFoundError(), "Ce message n'existe pas"],
])('each expected error has its own text', (error, text) => {
  expect(errorText(error)).toBe(text);
});
