import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { errorText } from '../error-text';
import { SessionStore } from '../session/presentation/session.store';
import { elapsedTime } from './elapsed-time';

// Ce que répond GET /wall. Recopié à la main : le site n'importe rien du serveur,
// donc Nx ne prévient pas si l'API change cette forme (voir docs/nx.md).
type Message = { id: string; author: string; text: string; publishedAt: string; replyTo?: string };
type WallPart = { messages: Message[]; next: string | null };

@Component({
  selector: 'app-wall-page',
  templateUrl: './wall.page.html',
  styleUrl: './wall.page.css',
})
export class WallPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly user = inject(SessionStore).user;
  private readonly now = new Date();

  protected readonly messages = signal<Message[]>([]);
  protected readonly next = signal<string | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  ngOnInit(): Promise<void> {
    return this.load();
  }

  // Lit la suite du mur, ou le début si rien n'est encore lu.
  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    const before = this.next();
    const params = { user: this.user() ?? '', ...(before && { before }) };
    try {
      const part = await firstValueFrom(this.http.get<WallPart>('/api/wall', { params }));
      this.messages.update((messages) => [...messages, ...part.messages]);
      this.next.set(part.next);
    } catch (error) {
      this.error.set(errorText(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected when(message: Message): string {
    return elapsedTime(this.now, new Date(message.publishedAt));
  }
}
