import { inject } from '@angular/core';
import { Router } from '@angular/router';
import type { CanActivateFn } from '@angular/router';
import { SessionStore } from './session.store';

// Confort seulement : la vraie protection est dans l'API.
export const connectedOnly: CanActivateFn = async () => {
  const session = inject(SessionStore);
  const loginPage = inject(Router).parseUrl('/connexion');
  try {
    return (session.user() ?? (await session.load())) ? true : loginPage;
  } catch {
    return loginPage; // l'API ne répond pas : la page de connexion le dira
  }
};
