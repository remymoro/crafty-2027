import { HttpErrorResponse } from '@angular/common/http';
import { SessionNotKeptError } from './session/application/login';
import { AccountCreatedButNotConnectedError } from './session/application/register-and-login';

// L'API choisit déjà les mots de ses refus. Ici, on ajoute le cas où elle ne répond pas.
export function errorText(error: unknown): string {
  if (error instanceof AccountCreatedButNotConnectedError) {
    return "Ton compte est créé, mais la connexion n'a pas marché. Va sur « Se connecter ».";
  }
  if (error instanceof SessionNotKeptError) {
    return "La connexion n'a pas été gardée. Vérifie que ton navigateur accepte les cookies.";
  }
  if (error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500) {
    const message: unknown = error.error?.message;
    if (typeof message === 'string') {
      return message;
    }
  }
  return 'Le serveur ne répond pas. Réessaie dans un instant.';
}
