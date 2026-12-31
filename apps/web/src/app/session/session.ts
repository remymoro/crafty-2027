import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export type Credentials = { user: string; password: string };

// Une connexion ratée que l'API ne peut pas expliquer. Le message est pour l'utilisateur.
export class SessionError extends Error {}

const isNotConnected = (error: unknown): boolean =>
  error instanceof HttpErrorResponse && error.status === 401;

// Qui est connecté, et les appels à l'API pour le changer.
// Le jeton est dans un cookie que cette page ne peut pas lire.
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly http = inject(HttpClient);
  private readonly currentUser = signal<string | undefined>(undefined);

  // undefined : personne n'est connecté
  readonly user = this.currentUser.asReadonly();

  // Demande à l'API qui est connecté, avec le nom écrit comme à l'inscription.
  async load(): Promise<string | undefined> {
    try {
      const { user } = await firstValueFrom(this.http.get<{ user: string }>('/api/me'));
      this.currentUser.set(user);
    } catch (error) {
      if (!isNotConnected(error)) {
        throw error;
      }
      this.currentUser.set(undefined);
    }
    return this.user();
  }

  async login(credentials: Credentials): Promise<void> {
    await firstValueFrom(this.http.post('/api/web/login', credentials));
    if (!(await this.load())) {
      // L'API a accepté, mais ne nous reconnaît pas ensuite : le cookie n'a pas été gardé.
      throw new SessionError(
        "La connexion n'a pas été gardée. Vérifie que ton navigateur accepte les cookies.",
      );
    }
  }

  async register(credentials: Credentials): Promise<void> {
    // Hors du try : si l'inscription est refusée, le compte n'existe pas.
    await firstValueFrom(this.http.post('/api/register', credentials));
    try {
      await this.login(credentials);
    } catch {
      throw new SessionError(
        "Ton compte est créé, mais la connexion n'a pas marché. Va sur « Se connecter ».",
      );
    }
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(this.http.post('/api/logout', null));
    } catch (error) {
      if (!isNotConnected(error)) {
        throw error;
      }
      // La session était déjà finie : le résultat est le même.
    }
    this.currentUser.set(undefined);
  }
}
