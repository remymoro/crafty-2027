import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { errorText } from './error-text';
import { SessionStore } from './session/presentation/session.store';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly session = inject(SessionStore);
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
