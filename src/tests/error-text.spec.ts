import { MessageNotFoundError } from '../application/message-not-found.error.js';
import { UserNotFoundError } from '../application/user-not-found.error.js';
import { InvalidCredentialsError } from '../application/usecases/login.usecase.js';
import { UserNameTakenError } from '../application/usecases/register-user.usecase.js';
import { errorText } from '../apps/error-text.js';
import { EmptyMessageError, MessageTooLongError, NotMessageAuthorError } from '../domain/message.js';
import { PasswordTooLongError, PasswordTooShortError } from '../domain/password.js';
import { CannotFollowYourselfError, EmptyUserNameError } from '../domain/user.js';

test.each([
  [new EmptyMessageError(), 'Le message est vide'],
  [new MessageTooLongError(), 'Le message dépasse 280 caractères'],
  [new MessageNotFoundError(), "Ce message n'existe pas"],
  [new NotMessageAuthorError(), "Seul l'auteur peut modifier ou supprimer ce message"],
  [new CannotFollowYourselfError(), 'On ne peut pas se suivre soi-même'],
  [new EmptyUserNameError(), 'Le nom est vide'],
  [new UserNameTakenError(), 'Ce nom est déjà pris'],
  [new UserNotFoundError(), "Ce compte n'existe pas"],
  [new PasswordTooShortError(), 'Le mot de passe doit avoir au moins 15 caractères'],
  [new PasswordTooLongError(), 'Le mot de passe dépasse 256 caractères'],
  [new InvalidCredentialsError(), 'Nom ou mot de passe incorrect'],
])('each expected error has its own text', (error, text) => {
  expect(errorText(error)).toBe(text);
});
