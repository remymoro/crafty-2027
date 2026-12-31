import { HttpErrorResponse } from '@angular/common/http';
import { SessionError } from './session/session';

// L'API choisit déjà les mots de ses refus. Ici, on ajoute le cas où elle ne répond pas.
export function errorText(error: unknown): string {
  if (error instanceof SessionError) {
    return error.message;
  }
  if (error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500) {
    const message: unknown = error.error?.message;
    if (typeof message === 'string') {
      return message;
    }
  }
  return 'Le serveur ne répond pas. Réessaie dans un instant.';
}
