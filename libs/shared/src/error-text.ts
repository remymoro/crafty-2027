import { MessageNotFoundError } from '@crafty/core/application/message-not-found.error.js';
import { UserNotFoundError } from '@crafty/core/application/user-not-found.error.js';
import { InvalidCredentialsError } from '@crafty/core/application/usecases/login.usecase.js';
import { UserNameTakenError } from '@crafty/core/application/usecases/register-user.usecase.js';
import { EmptyMessageError, MessageTooLongError, NotMessageAuthorError } from '@crafty/core/domain/message.js';
import { PasswordTooLongError, PasswordTooShortError } from '@crafty/core/domain/password.js';
import { CannotFollowYourselfError, EmptyUserNameError } from '@crafty/core/domain/user.js';

// Le texte montré à l'utilisateur. Le domaine donne l'erreur, apps choisit les mots.
export function errorText(error: Error): string {
  if (error instanceof EmptyMessageError) {
    return 'Le message est vide';
  }
  if (error instanceof MessageTooLongError) {
    return 'Le message dépasse 280 caractères';
  }
  if (error instanceof MessageNotFoundError) {
    return "Ce message n'existe pas";
  }
  if (error instanceof NotMessageAuthorError) {
    return "Seul l'auteur peut modifier ou supprimer ce message";
  }
  if (error instanceof CannotFollowYourselfError) {
    return 'On ne peut pas se suivre soi-même';
  }
  if (error instanceof EmptyUserNameError) {
    return 'Le nom est vide';
  }
  if (error instanceof UserNameTakenError) {
    return 'Ce nom est déjà pris';
  }
  if (error instanceof UserNotFoundError) {
    return "Ce compte n'existe pas";
  }
  if (error instanceof PasswordTooShortError) {
    return 'Le mot de passe doit avoir au moins 15 caractères';
  }
  if (error instanceof PasswordTooLongError) {
    return 'Le mot de passe dépasse 256 caractères';
  }
  if (error instanceof InvalidCredentialsError) {
    return 'Nom ou mot de passe incorrect';
  }
  return 'Action refusée';
}
