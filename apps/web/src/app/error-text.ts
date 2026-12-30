import { HttpErrorResponse } from '@angular/common/http';

// L'API choisit déjà les mots de ses refus. Ici, on ajoute le cas où elle ne répond pas.
export function errorText(error: unknown): string {
  if (error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500) {
    const message: unknown = error.error?.message;
    if (typeof message === 'string') {
      return message;
    }
  }
  return 'Le serveur ne répond pas. Réessaie dans un instant.';
}
