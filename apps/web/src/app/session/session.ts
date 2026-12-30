import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export type Credentials = { user: string; password: string };

// Qui est connecté ? Le jeton est dans un cookie que cette page ne peut pas lire :
// il faut donc demander le nom à l'API.
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly http = inject(HttpClient);
  private readonly currentUser = signal<string | undefined>(undefined);

  readonly user = this.currentUser.asReadonly();

  async load(): Promise<string | undefined> {
    try {
      const { user } = await firstValueFrom(this.http.get<{ user: string }>('/api/me'));
      this.currentUser.set(user);
    } catch (error) {
      if (!(error instanceof HttpErrorResponse && error.status === 401)) {
        throw error;
      }
      this.currentUser.set(undefined);
    }
    return this.user();
  }

  async register(credentials: Credentials): Promise<void> {
    await firstValueFrom(this.http.post('/api/register', credentials));
    await this.login(credentials);
  }

  async login(credentials: Credentials): Promise<void> {
    await firstValueFrom(this.http.post('/api/web/login', credentials));
    await this.load();
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(this.http.post('/api/logout', null));
    } catch (error) {
      // 401 : la session était déjà finie, le résultat est le même.
      if (!(error instanceof HttpErrorResponse && error.status === 401)) {
        throw error;
      }
    }
    this.currentUser.set(undefined);
  }
}
