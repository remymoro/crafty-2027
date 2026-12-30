import { Injectable, inject, signal } from '@angular/core';
import { LoginUseCase } from '../application/login';
import { RegisterAndLoginUseCase } from '../application/register-and-login';
import type { Credentials, SessionGateway } from '../application/session.gateway';
import { HttpSessionGateway } from '../infrastructure/http-session.gateway';

// Assemble les cas d'usage, et garde le nom de l'utilisateur pour les pages.
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly gateway: SessionGateway = inject(HttpSessionGateway);
  private readonly loginUseCase = new LoginUseCase(this.gateway);
  private readonly registerUseCase = new RegisterAndLoginUseCase(this.gateway, this.loginUseCase);
  private readonly currentUser = signal<string | undefined>(undefined);

  readonly user = this.currentUser.asReadonly();

  async load(): Promise<string | undefined> {
    this.currentUser.set(await this.gateway.currentUser());
    return this.user();
  }

  async register(credentials: Credentials): Promise<void> {
    this.currentUser.set(await this.registerUseCase.handle(credentials));
  }

  async login(credentials: Credentials): Promise<void> {
    this.currentUser.set(await this.loginUseCase.handle(credentials));
  }

  async logout(): Promise<void> {
    await this.gateway.logout();
    this.currentUser.set(undefined);
  }
}
