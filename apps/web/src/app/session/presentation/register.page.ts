import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { Credentials } from '../application/session.gateway';
import { CredentialsForm } from './credentials-form';
import { SessionStore } from './session.store';

@Component({
  selector: 'app-register-page',
  imports: [CredentialsForm, RouterLink],
  template: `
    <h1>S'inscrire</h1>
    <app-credentials-form label="S'inscrire" passwordKind="new-password" [send]="send" />
    <p>Déjà un compte ? <a routerLink="/connexion">Se connecter</a></p>
  `,
})
export class RegisterPage {
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);

  protected readonly send = async (credentials: Credentials): Promise<void> => {
    await this.session.register(credentials);
    await this.router.navigateByUrl('/mur');
  };
}
