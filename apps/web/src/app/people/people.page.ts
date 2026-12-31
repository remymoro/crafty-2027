import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { errorText } from '../error-text';
import { Session } from '../session/session';

type Person = { name: string; followed: boolean };

@Component({
  selector: 'app-people-page',
  templateUrl: './people.page.html',
  styleUrl: './people.page.css',
})
export class PeoplePage {
  private readonly http = inject(HttpClient);

  protected readonly user = inject(Session).user;
  // undefined : pas encore de recherche
  protected readonly people = signal<Person[] | undefined>(undefined);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  protected async search(event: Event, search: string): Promise<void> {
    event.preventDefault(); // sinon le navigateur recharge la page
    await this.run(async () => {
      const [names, followees] = await Promise.all([
        firstValueFrom(this.http.get<string[]>('/api/users', { params: { search } })),
        firstValueFrom(this.http.get<string[]>('/api/followees')),
      ]);
      this.people.set(names.map((name) => ({ name, followed: followees.includes(name) })));
    });
  }

  // Suit la personne, ou arrête de la suivre.
  protected async toggle({ name, followed }: Person): Promise<void> {
    await this.run(async () => {
      const url = followed ? '/api/unfollow' : '/api/follow';
      await firstValueFrom(this.http.post(url, { followee: name }));
      this.people.update((people) =>
        people?.map((each) => (each.name === name ? { name, followed: !followed } : each)),
      );
    });
  }

  // Une seule demande à la fois, et le même message si elle échoue.
  private async run(request: () => Promise<void>): Promise<void> {
    if (this.loading()) {
      return;
    }
    this.loading.set(true);
    this.error.set('');
    try {
      await request();
    } catch (error) {
      this.error.set(errorText(error));
    } finally {
      this.loading.set(false);
    }
  }
}
