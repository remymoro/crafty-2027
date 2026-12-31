import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { elapsedTime } from './elapsed-time';

// Un message, comme l'API le donne dans GET /wall et GET /conversation. Recopié à la main :
// le site n'importe rien du serveur, donc Nx ne prévient pas si l'API change cette forme
// (voir docs/nx.md).
export type Message = {
  id: string;
  author: string;
  text: string;
  publishedAt: string;
  replyTo?: string;
};

// Un message sur son papier. Le mur et la conversation ajoutent leurs boutons en dessous.
@Component({
  selector: 'app-message-card',
  imports: [RouterLink],
  templateUrl: './message-card.html',
  styleUrl: './message-card.css',
})
export class MessageCard {
  readonly message = input.required<Message>();
  readonly now = input.required<Date>();

  protected readonly when = computed(() =>
    elapsedTime(this.now(), new Date(this.message().publishedAt)),
  );
}
