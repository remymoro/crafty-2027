import { Component, input, signal } from '@angular/core';
import { FormField, FormRoot, form, minLength, required } from '@angular/forms/signals';
import { errorText } from '../../error-text';
import type { Credentials } from '../application/session.gateway';

// Le même formulaire pour s'inscrire et se connecter.
@Component({
  selector: 'app-credentials-form',
  imports: [FormField, FormRoot],
  templateUrl: './credentials-form.html',
  styleUrl: './credentials-form.css',
})
export class CredentialsForm {
  readonly label = input.required<string>();
  readonly passwordKind = input.required<'new-password' | 'current-password'>();
  readonly send = input.required<(credentials: Credentials) => Promise<void>>();

  private readonly credentials = signal<Credentials>({ user: '', password: '' });

  protected readonly fields = form(
    this.credentials,
    (path) => {
      required(path.user, { message: 'Écris ton nom' });
      required(path.password, { message: 'Écris ton mot de passe' });
      minLength(path.password, () => (this.passwordKind() === 'new-password' ? 15 : undefined), {
        message: 'Le mot de passe doit avoir au moins 15 caractères',
      });
    },
    {
      submission: {
        action: async () => {
          try {
            await this.send()(this.credentials());
            return undefined;
          } catch (error) {
            return { kind: 'server', message: errorText(error) };
          }
        },
      },
    },
  );
}
