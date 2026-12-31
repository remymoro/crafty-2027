import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { errorText } from './error-text';
import { Session } from './session/session';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly session = inject(Session);
  private readonly router = inject(Router);

  protected readonly user = this.session.user;
  protected readonly error = signal('');

  protected async logout(): Promise<void> {
    this.error.set('');
    try {
      await this.session.logout();
      await this.router.navigateByUrl('/connexion');
    } catch (error) {
      this.error.set(errorText(error));
    }
  }
}
