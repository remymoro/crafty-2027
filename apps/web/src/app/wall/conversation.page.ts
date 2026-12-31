import { HttpClient, httpResource } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { errorText } from '../error-text';
import { MessageCard } from './message-card';
import type { Message } from './message-card';
import { MessageForm } from './message-form';

// message vaut null s'il a été supprimé : les réponses restent.
type Conversation = { message: Message | null; replies: Message[] };

@Component({
  selector: 'app-conversation-page',
  imports: [MessageCard, MessageForm, RouterLink],
  templateUrl: './conversation.page.html',
  styleUrl: './conversation.page.css',
})
export class ConversationPage {
  private readonly http = inject(HttpClient);

  readonly id = input.required<string>(); // dans l'adresse : /conversation/:id

  // Relit la conversation tout seul quand l'adresse change.
  protected readonly conversation = httpResource<Conversation>(() => ({
    url: '/api/conversation',
    params: { messageId: this.id() },
  }));
  protected readonly now = computed(() => {
    this.conversation.status(); // l'heure de la dernière lecture
    return new Date();
  });
  protected readonly error = computed(() => {
    const error = this.conversation.error();
    return error ? errorText(error) : '';
  });
  protected readonly sending = signal(false);

  protected readonly reply = async (message: string): Promise<void> => {
    this.sending.set(true);
    try {
      await firstValueFrom(this.http.post('/api/reply', { messageId: this.id(), message }));
      this.conversation.reload();
    } finally {
      this.sending.set(false);
    }
  };
}
