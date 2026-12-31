import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { errorText } from '../error-text';
import { Session } from '../session/session';
import { MessageCard } from './message-card';
import type { Message } from './message-card';
import { MessageForm } from './message-form';

type WallPart = { messages: Message[]; next: string | null };

// Ce qui est ouvert sous un message. Un seul à la fois sur la page.
type Action = 'reply' | 'edit' | 'delete';
type Panel = { messageId: string; action: Action };

@Component({
  selector: 'app-wall-page',
  imports: [MessageCard, MessageForm, RouterLink],
  templateUrl: './wall.page.html',
  styleUrl: './wall.page.css',
})
export class WallPage implements OnInit {
  private readonly http = inject(HttpClient);
  protected readonly now = signal(new Date());
  private readonly panel = signal<Panel | undefined>(undefined);
  private readonly writing = signal(false);

  protected readonly user = inject(Session).user;
  protected readonly messages = signal<Message[]>([]);
  protected readonly next = signal<string | null>(null);
  protected readonly loading = signal(false);
  // Une seule demande à la fois : lire et écrire en même temps mélangerait la liste.
  protected readonly busy = computed(() => this.loading() || this.writing());
  protected readonly error = signal('');
  protected readonly deleteError = signal('');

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
      this.now.set(new Date());
      this.messages.update((messages) => [...messages, ...part.messages]);
      this.next.set(part.next);
    } catch (error) {
      this.error.set(errorText(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected readonly publish = async (message: string): Promise<void> => {
    await this.write('/api/post', { message });
    await this.reload();
  };

  protected readonly reply = async (message: string): Promise<void> => {
    await this.write('/api/reply', { messageId: this.panel()?.messageId, message });
    this.close();
    await this.reload();
  };

  protected readonly edit = async (text: string): Promise<void> => {
    const messageId = this.panel()?.messageId;
    await this.write('/api/edit', { messageId, message: text });
    this.messages.update((messages) =>
      messages.map((each) => (each.id === messageId ? { ...each, text } : each)),
    );
    this.close();
  };

  protected async delete(): Promise<void> {
    const messageId = this.panel()?.messageId;
    this.deleteError.set('');
    try {
      await this.write('/api/delete', { messageId });
      this.messages.update((messages) => messages.filter((each) => each.id !== messageId));
      this.close();
    } catch (error) {
      this.deleteError.set(errorText(error));
    }
  }

  protected open({ id }: Message, action: Action): void {
    // Pendant un envoi, le message concerné ne doit pas changer.
    if (!this.writing()) {
      this.deleteError.set('');
      this.panel.set({ messageId: id, action });
    }
  }

  protected close(): void {
    if (!this.writing()) {
      this.panel.set(undefined);
    }
  }

  protected panelOf({ id }: Message): Action | undefined {
    const panel = this.panel();
    return panel?.messageId === id ? panel.action : undefined;
  }

  private async write(url: string, body: object): Promise<void> {
    this.writing.set(true);
    try {
      await firstValueFrom(this.http.post(url, body));
    } finally {
      this.writing.set(false);
    }
  }

  // Relit le mur depuis le début : le nouveau message est en haut.
  private async reload(): Promise<void> {
    this.messages.set([]);
    this.next.set(null);
    await this.load();
  }
}
