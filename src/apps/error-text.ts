import { MessageNotFoundError } from '../application/message-not-found.error.js';
import { CannotFollowYourselfError } from '../application/usecases/follow-user.usecase.js';
import { EmptyMessageError, MessageTooLongError, NotMessageAuthorError } from '../domain/message.js';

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
  return 'Action refusée';
}
