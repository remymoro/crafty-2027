import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { Credentials } from '../application/session.gateway';
import { CredentialsForm } from './credentials-form';
import { SessionStore } from './session.store';

@Component({
  selector: 'app-login-page',
  imports: [CredentialsForm, RouterLink],
  template: `
    <h1>Se connecter</h1>
    <app-credentials-form label="Se connecter" passwordKind="current-password" [send]="send" />
    <p>Pas encore de compte ? <a routerLink="/inscription">S'inscrire</a></p>
  `,
})
export class LoginPage {
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);

  protected readonly send = async (credentials: Credentials): Promise<void> => {
    await this.session.login(credentials);
    await this.router.navigateByUrl('/mur');
  };
}
