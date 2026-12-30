import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { Credentials, SessionGateway } from '../application/session.gateway';

const isNotConnected = (error: unknown): boolean =>
  error instanceof HttpErrorResponse && error.status === 401;

// L'adapter : les adresses de l'API, et le sens de ses réponses.
// Le jeton est dans un cookie que cette page ne peut pas lire.
@Injectable({ providedIn: 'root' })
export class HttpSessionGateway implements SessionGateway {
  private readonly http = inject(HttpClient);

  async register(credentials: Credentials): Promise<void> {
    await firstValueFrom(this.http.post('/api/register', credentials));
  }

  async login(credentials: Credentials): Promise<void> {
    await firstValueFrom(this.http.post('/api/web/login', credentials));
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
  }

  async currentUser(): Promise<string | undefined> {
    try {
      const { user } = await firstValueFrom(this.http.get<{ user: string }>('/api/me'));
      return user;
    } catch (error) {
      if (!isNotConnected(error)) {
        throw error;
      }
      return undefined;
    }
  }
}
