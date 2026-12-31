import { Component, input, signal } from '@angular/core';
import { errorText } from '../error-text';

// Le même formulaire pour publier, répondre et modifier.
// Il ne vérifie pas les 280 caractères : la règle est dans l'API, qui explique son refus.
@Component({
  selector: 'app-message-form',
  templateUrl: './message-form.html',
  styleUrl: './message-form.css',
})
export class MessageForm {
  readonly name = input.required<string>(); // un nom différent pour chaque formulaire de la page
  readonly label = input.required<string>();
  readonly button = input.required<string>();
  readonly text = input('');
  readonly busy = input.required<boolean>();
  readonly send = input.required<(text: string) => Promise<void>>();

  protected readonly error = signal('');

  protected async submit(event: Event, field: HTMLTextAreaElement): Promise<void> {
    event.preventDefault(); // sinon le navigateur recharge la page
    this.error.set('');
    try {
      await this.send()(field.value);
      field.value = '';
    } catch (error) {
      this.error.set(errorText(error)); // le texte reste dans le champ
    }
  }
}
