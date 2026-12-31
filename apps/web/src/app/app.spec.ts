import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

// Le vrai site, page par page. Seule l'API est fausse.
describe('web site', () => {
  let fixture: ComponentFixture<App>;
  let api: HttpTestingController;
  let page: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes, withComponentInputBinding()),
      ],
    });
    api = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(App);
    page = fixture.nativeElement;
  });

  afterEach(() => {
    try {
      api.verify();
    } finally {
      TestBed.resetTestingModule(); // un échec ne doit pas gêner les tests suivants
    }
  });

  // whenStable attendrait aussi la réponse de l'API : on laisse seulement la page avancer.
  const settle = async () => {
    for (let turn = 0; turn < 5; turn++) {
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
    }
  };
  const open = async (url: string) => {
    void TestBed.inject(Router).navigateByUrl(url);
    await settle();
  };
  const answer = async (url: string, body: object | null, status = 200) => {
    const request = api.expectOne((each) => each.urlWithParams === url);
    request.flush(body, { status, statusText: 'x' });
    await settle();
    return request.request;
  };
  const type = (id: string, value: string) => {
    const input = page.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const click = async (text: string) => {
    const buttons = [...page.querySelectorAll('button')];
    buttons.find((button) => button.textContent?.trim() === text)!.click();
    await settle();
  };
  const path = () => TestBed.inject(Router).url;
  const message = (id: string, text: string) => ({
    id,
    author: 'Bob',
    text,
    publishedAt: '2023-02-14T19:00:00.000Z',
  });
  const openWall = async (part: object) => {
    await open('/mur');
    await answer('/api/me', { user: 'Alice' });
    await answer('/api/wall?user=Alice', part);
  };

  test('sends a visitor to the login page', async () => {
    await open('/');
    await answer('/api/me', null, 401);

    expect(path()).toBe('/connexion');
    expect(page.querySelector('h1')?.textContent).toBe('Se connecter');
  });

  test('logs in, then shows the wall', async () => {
    await open('/connexion');
    type('user', 'alice');
    type('password', 'a long enough password');
    await click('Se connecter');

    const login = await answer('/api/web/login', null, 204);
    await answer('/api/me', { user: 'Alice' });
    await answer('/api/wall?user=Alice', { messages: [message('m1', 'Bonjour')], next: null });

    expect(login.body).toEqual({ user: 'alice', password: 'a long enough password' });
    expect(path()).toBe('/mur');
    expect(page.querySelector('header')?.textContent).toContain('Alice');
    expect(page.querySelector('li')?.textContent).toContain('Bonjour');
  });

  test('shows why the login was refused, and stays on the page', async () => {
    await open('/connexion');
    type('user', 'Alice');
    type('password', 'wrong');
    await click('Se connecter');
    await answer('/api/web/login', { message: 'Nom ou mot de passe incorrect' }, 401);

    expect(page.querySelector('[role=alert]')?.textContent).toBe('Nom ou mot de passe incorrect');
    expect(path()).toBe('/connexion');
  });

  test('says when the server does not answer', async () => {
    await open('/connexion');
    type('user', 'Alice');
    type('password', 'a long enough password');
    await click('Se connecter');
    await answer('/api/web/login', null, 502);

    expect(page.querySelector('[role=alert]')?.textContent).toContain('Le serveur ne répond pas');
  });

  test('says to wait after too many tries', async () => {
    await open('/connexion');
    type('user', 'Alice');
    type('password', 'wrong');
    await click('Se connecter');
    await answer('/api/web/login', null, 429);

    expect(page.querySelector('[role=alert]')?.textContent).toContain("Trop d'essais");
  });

  test('registers, then logs in', async () => {
    await open('/inscription');
    type('user', 'Charlie');
    type('password', 'a long enough password');
    await click("S'inscrire");
    await answer('/api/register', null, 201);
    await answer('/api/web/login', null, 204);
    await answer('/api/me', { user: 'Charlie' });
    await answer('/api/wall?user=Charlie', { messages: [], next: null });

    expect(path()).toBe('/mur');
    expect(page.textContent).toContain('Ton mur est vide');
  });

  test('says that the account exists when only the login fails', async () => {
    await open('/inscription');
    type('user', 'Charlie');
    type('password', 'a long enough password');
    await click("S'inscrire");
    await answer('/api/register', null, 201);
    await answer('/api/web/login', null, 502);

    expect(page.querySelector('[role=alert]')?.textContent).toContain('Ton compte est créé');
    expect(path()).toBe('/inscription');
  });

  test.each([401, 502])(
    'says that the account exists when the profile cannot be read (the API answers %i)',
    async (status) => {
      await open('/inscription');
      type('user', 'Charlie');
      type('password', 'a long enough password');
      await click("S'inscrire");
      await answer('/api/register', null, 201);
      await answer('/api/web/login', null, 204);
      await answer('/api/me', null, status);

      expect(page.querySelector('[role=alert]')?.textContent).toContain('Ton compte est créé');
      expect(path()).toBe('/inscription');
    },
  );

  test('shows the reason when the name is already taken', async () => {
    await open('/inscription');
    type('user', 'Alice');
    type('password', 'a long enough password');
    await click("S'inscrire");
    await answer('/api/register', { message: 'Ce nom est déjà pris' }, 409);

    expect(page.querySelector('[role=alert]')?.textContent).toBe('Ce nom est déjà pris');
  });

  test('says when the browser did not keep the cookie', async () => {
    await open('/connexion');
    type('user', 'Alice');
    type('password', 'a long enough password');
    await click('Se connecter');
    await answer('/api/web/login', null, 204);
    await answer('/api/me', null, 401);

    expect(page.querySelector('[role=alert]')?.textContent).toContain('accepte les cookies');
    expect(path()).toBe('/connexion');
  });

  test('refuses a short password without asking the server', async () => {
    await open('/inscription');
    type('user', 'Charlie');
    type('password', 'too short');
    await click("S'inscrire");

    expect(page.querySelector('#password-error')?.textContent).toContain('au moins 15 caractères');
  });

  test('reads the rest of the wall', async () => {
    await openWall({ messages: [message('m2', 'Deux')], next: 'position' });
    await click('Voir les messages plus anciens');
    await answer('/api/wall?user=Alice&before=position', {
      messages: [message('m1', 'Un')],
      next: null,
    });

    const texts = [...page.querySelectorAll('.text')].map((each) => each.textContent);
    expect(texts).toEqual(['Deux', 'Un']);
    expect(page.textContent).not.toContain('Voir les messages plus anciens');
  });

  test('shows a message as text, never as HTML', async () => {
    await openWall({ messages: [message('m1', '<img src=x onerror=alert(1)>')], next: null });

    expect(page.querySelector('li img')).toBeNull();
    expect(page.querySelector('.text')?.textContent).toBe('<img src=x onerror=alert(1)>');
  });

  test('can try again when the wall fails', async () => {
    await open('/mur');
    await answer('/api/me', { user: 'Alice' });
    await answer('/api/wall?user=Alice', null, 500);
    await click('Réessayer');
    await answer('/api/wall?user=Alice', { messages: [message('m1', 'Bonjour')], next: null });

    expect(page.querySelector('[role=alert]')).toBeNull();
    expect(page.querySelector('.text')?.textContent).toBe('Bonjour');
  });

  describe('finding somebody', () => {
    const search = async (text: string, names: string[], followees: string[]) => {
      await open('/trouver');
      await answer('/api/me', { user: 'Alice' });
      type('search', text);
      await click('Chercher');
      await answer(`/api/users?search=${text}`, names);
      await answer('/api/followees', followees);
    };
    const people = () =>
      [...page.querySelectorAll('li')].map((each) =>
        [...each.children].map((child) => child.textContent?.trim()),
      );

    test('sends a visitor to the login page', async () => {
      await open('/trouver');
      await answer('/api/me', null, 401);

      expect(path()).toBe('/connexion');
    });

    test('shows who is already followed, and no button for yourself', async () => {
      await search('a', ['Adam', 'Alice', 'Anna'], ['Anna']);

      expect(people()).toEqual([
        ['Adam', 'Suivre'],
        ['Alice', "C'est toi"],
        ['Anna', 'Ne plus suivre'],
      ]);
    });

    test('follows, then unfollows', async () => {
      await search('b', ['Bob'], []);

      await click('Suivre');
      const follow = await answer('/api/follow', null, 201);
      expect(follow.body).toEqual({ followee: 'Bob' });
      expect(people()).toEqual([['Bob', 'Ne plus suivre']]);

      await click('Ne plus suivre');
      const unfollow = await answer('/api/unfollow', null);
      expect(unfollow.body).toEqual({ followee: 'Bob' });
      expect(people()).toEqual([['Bob', 'Suivre']]);
    });

    test('sends one request when the button is clicked twice', async () => {
      await search('b', ['Bob'], []);

      await click('Suivre');
      await click('Suivre');
      await answer('/api/follow', null, 201);

      expect(people()).toEqual([['Bob', 'Ne plus suivre']]);
    });

    test('keeps the button when following fails, and says why', async () => {
      await search('b', ['Bob'], []);

      await click('Suivre');
      await answer('/api/follow', null, 502);

      expect(page.querySelector('[role=alert]')?.textContent).toContain('Le serveur ne répond pas');
      expect(people()).toEqual([['Bob', 'Suivre']]);
    });

    test('says when nobody is found', async () => {
      await search('zo', [], []);

      expect(page.querySelector('[role=status]')?.textContent).toContain("Personne n'a un nom");
    });
  });

  describe('writing on the wall', () => {
    const mine = { ...message('m1', 'Bonjuor'), author: 'Alice' };
    const texts = () => [...page.querySelectorAll('.text')].map((each) => each.textContent);
    const alert = () => page.querySelector('[role=alert]')?.textContent;

    test('publishes, then shows the wall again from the start', async () => {
      await openWall({ messages: [message('m1', 'Un')], next: 'position' });
      type('new-message', 'Deux');
      await click('Publier');

      const post = await answer('/api/post', null, 201);
      await answer('/api/wall?user=Alice', {
        messages: [{ ...message('m2', 'Deux'), author: 'Alice' }, message('m1', 'Un')],
        next: null,
      });

      expect(post.body).toEqual({ message: 'Deux' });
      expect(texts()).toEqual(['Deux', 'Un']);
      expect(page.querySelector<HTMLTextAreaElement>('#new-message')?.value).toBe('');
    });

    test('keeps the text when the message is refused', async () => {
      await openWall({ messages: [], next: null });
      type('new-message', 'trop long');
      await click('Publier');
      await answer('/api/post', { message: 'Le message dépasse 280 caractères' }, 400);

      expect(alert()).toBe('Le message dépasse 280 caractères');
      expect(page.querySelector<HTMLTextAreaElement>('#new-message')?.value).toBe('trop long');
    });

    test('publishes once when the button is clicked twice', async () => {
      await openWall({ messages: [], next: null });
      type('new-message', 'Bonjour');
      await click('Publier');
      await click('Publier');

      await answer('/api/post', null, 201); // échouerait avec deux demandes
      await answer('/api/wall?user=Alice', { messages: [], next: null });
    });

    test('replies to a message', async () => {
      await openWall({ messages: [message('m1', 'Un')], next: null });
      await click('Répondre');
      type('reply', 'Salut Bob');
      await click('Envoyer');

      const reply = await answer('/api/reply', null, 201);
      await answer('/api/wall?user=Alice', {
        messages: [{ ...message('m2', 'Salut Bob'), author: 'Alice', replyTo: 'm1' }],
        next: null,
      });

      expect(reply.body).toEqual({ messageId: 'm1', message: 'Salut Bob' });
      expect(page.querySelector('.when')?.textContent).toContain('en réponse à un message');
    });

    test('edits its own message', async () => {
      await openWall({ messages: [mine, message('m0', 'Zéro')], next: null });
      await click('Modifier');
      expect(page.querySelector<HTMLTextAreaElement>('#edit')?.value).toBe('Bonjuor');
      type('edit', 'Bonjour');
      await click('Enregistrer');
      const edit = await answer('/api/edit', null);

      expect(edit.body).toEqual({ messageId: 'm1', message: 'Bonjour' });
      expect(texts()).toEqual(['Bonjour', 'Zéro']);
      expect(page.querySelector('#edit')).toBeNull();
    });

    test('deletes its own message, after a confirmation', async () => {
      await openWall({ messages: [mine, message('m0', 'Zéro')], next: null });
      await click('Supprimer');
      expect(texts()).toEqual(['Bonjuor', 'Zéro']);
      await click('Oui, supprimer');
      const deletion = await answer('/api/delete', null);

      expect(deletion.body).toEqual({ messageId: 'm1' });
      expect(texts()).toEqual(['Zéro']);
    });

    test('keeps the message when the deletion fails or is cancelled', async () => {
      await openWall({ messages: [mine], next: null });
      await click('Supprimer');
      await click('Oui, supprimer');
      await answer('/api/delete', null, 502);
      expect(alert()).toContain('Le serveur ne répond pas');
      await click('Annuler');

      expect(alert()).toBeUndefined();
      expect(texts()).toEqual(['Bonjuor']);
    });

    test('can still read the older messages when the last one shown is deleted', async () => {
      await openWall({ messages: [mine], next: 'position' });
      await click('Supprimer');
      await click('Oui, supprimer');
      await answer('/api/delete', null);

      expect(page.textContent).toContain('Voir les messages plus anciens');
      expect(page.textContent).not.toContain('Ton mur est vide');
    });

    test("only offers to reply to somebody else's message", async () => {
      await openWall({ messages: [message('m1', 'Un')], next: null });

      const buttons = [...page.querySelectorAll('li button')].map((each) => each.textContent);
      expect(buttons).toEqual(['Répondre']);
    });
  });

  describe('reading a conversation', () => {
    const texts = () => [...page.querySelectorAll('.text')].map((each) => each.textContent);
    const follow = async (text: string) => {
      const links = [...page.querySelectorAll('a')];
      links.find((link) => link.textContent === text)!.click();
      await settle();
    };
    const reply = { ...message('m2', 'Salut'), replyTo: 'm1' };

    test('opens the original message from a reply on the wall', async () => {
      await openWall({ messages: [reply], next: null });
      await follow('en réponse à un message');
      await answer('/api/conversation?messageId=m1', {
        message: message('m1', 'Bonjour'),
        replies: [reply],
      });

      expect(path()).toBe('/conversation/m1');
      expect(texts()).toEqual(['Bonjour', 'Salut']);
    });

    test('goes from a reply to its own replies', async () => {
      await openWall({ messages: [message('m1', 'Bonjour')], next: null });
      await follow('Conversation');
      await answer('/api/conversation?messageId=m1', {
        message: message('m1', 'Bonjour'),
        replies: [reply],
      });
      await follow('Voir ses réponses');
      await answer('/api/conversation?messageId=m2', { message: reply, replies: [] });

      expect(texts()).toEqual(['Salut']);
      expect(page.textContent).toContain('Aucune réponse');
    });

    test('replies, then shows the reply', async () => {
      await openWall({ messages: [message('m1', 'Bonjour')], next: null });
      await follow('Conversation');
      const original = message('m1', 'Bonjour');
      await answer('/api/conversation?messageId=m1', { message: original, replies: [] });
      type('reply', 'Salut');
      await click('Envoyer');
      const sent = await answer('/api/reply', null, 201);
      await answer('/api/conversation?messageId=m1', { message: original, replies: [reply] });

      expect(sent.body).toEqual({ messageId: 'm1', message: 'Salut' });
      expect(texts()).toEqual(['Bonjour', 'Salut']);
    });

    test('keeps the replies of a deleted message, but cannot reply to it', async () => {
      await openWall({ messages: [reply], next: null });
      await follow('en réponse à un message');
      await answer('/api/conversation?messageId=m1', { message: null, replies: [reply] });

      expect(page.textContent).toContain('Ce message a été supprimé');
      expect(texts()).toEqual(['Salut']);
      expect(page.querySelector('textarea')).toBeNull();
    });

    test('says when the message does not exist', async () => {
      await open('/conversation/unknown');
      await answer('/api/me', { user: 'Alice' });
      await answer(
        '/api/conversation?messageId=unknown',
        { message: "Ce message n'existe pas" },
        404,
      );

      expect(page.querySelector('[role=alert]')?.textContent).toBe("Ce message n'existe pas");
    });
  });

  test.each([204, 401])('logs out (the API answers %i)', async (status) => {
    await openWall({ messages: [], next: null });
    await click('Se déconnecter');
    await answer('/api/logout', null, status);

    expect(path()).toBe('/connexion');
    expect(page.querySelector('header')?.textContent).not.toContain('Alice');
  });
});
