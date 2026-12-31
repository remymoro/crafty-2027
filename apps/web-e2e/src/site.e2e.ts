import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';
import { API_PORT } from './ports.js';

const password = 'a long enough password';
// Un nom neuf à chaque fois : on peut relancer le test sur la même base.
const newName = (name: string) => `${name}-${randomUUID().slice(0, 8)}`;

// Prépare la situation par l'API, comme le ferait un autre programme.
const apiAs = (request: APIRequestContext, user: string) => {
  const post = async (path: string, data: object, headers = {}) => {
    const response = await request.post(`http://localhost:${API_PORT}${path}`, { data, headers });
    expect(response.ok(), `${path} : ${response.status()}`).toBe(true);
    return response;
  };
  let token: string | undefined; // une seule connexion par utilisateur
  const connected = async (path: string, data: object) => {
    token ??= (await (await post('/login', { user, password })).json()).token;
    await post(path, data, { authorization: `Bearer ${token}` });
  };
  return {
    register: () => post('/register', { user, password }),
    post: (message: string) => connected('/post', { message }),
  };
};

test('a new user registers, follows somebody, reads the wall, then logs out', async ({ page, request }) => {
  const alice = newName('Alice');
  const bob = newName('Bob');
  const bobApi = apiAs(request, bob);
  await bobApi.register();
  await bobApi.post("Bonjour, c'est Bob");

  await test.step('a visitor is sent to the login page', async () => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Se connecter' })).toBeVisible();
  });

  await test.step('registering opens an empty wall', async () => {
    await page.getByRole('link', { name: "S'inscrire" }).click();
    await page.getByLabel('Nom').fill(alice);
    await page.getByLabel('Mot de passe').fill(password);
    await page.getByRole('button', { name: "S'inscrire" }).click();

    await expect(page.getByRole('heading', { name: 'Mon mur' })).toBeVisible();
    await expect(page.getByText('Ton mur est vide')).toBeVisible();
  });

  await test.step('the page cannot read the token', async () => {
    expect(await page.evaluate('document.cookie')).toBe('');
  });

  await test.step('she finds Bob and follows him', async () => {
    await page.getByRole('link', { name: "Trouver quelqu'un" }).click();
    await page.getByLabel('Début du nom').fill(bob.toLowerCase());
    await page.getByRole('button', { name: 'Chercher' }).click();
    await page.getByRole('button', { name: `Suivre ${bob}`, exact: true }).click();
    await expect(page.getByRole('button', { name: `Ne plus suivre ${bob}` })).toBeVisible();
  });

  await test.step('after a reload, she is still connected and reads Bob', async () => {
    await page.reload();
    await page.getByRole('link', { name: 'Mon mur' }).click();

    await expect(page.getByRole('banner')).toContainText(alice);
    const message = page.getByRole('listitem');
    await expect(message).toHaveCount(1);
    await expect(message).toContainText(bob);
    await expect(message).toContainText("Bonjour, c'est Bob");
    await expect(message).toContainText("à l'instant");
  });

  await test.step('when she stops following Bob, his message leaves the wall', async () => {
    await page.getByRole('link', { name: "Trouver quelqu'un" }).click();
    await page.getByLabel('Début du nom').fill(bob);
    await page.getByRole('button', { name: 'Chercher' }).click();
    await page.getByRole('button', { name: `Ne plus suivre ${bob}` }).click();
    await expect(page.getByRole('button', { name: `Suivre ${bob}`, exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Mon mur' }).click();
    await expect(page.getByText('Ton mur est vide')).toBeVisible();
  });

  await test.step('after logging out, the wall is closed', async () => {
    await page.getByRole('button', { name: 'Se déconnecter' }).click();
    await expect(page.getByRole('heading', { name: 'Se connecter' })).toBeVisible();

    await page.goto('/mur');
    await expect(page.getByRole('heading', { name: 'Se connecter' })).toBeVisible();
  });
});

test('a wrong password is refused, the right one opens the wall', async ({ page, request }) => {
  const alice = newName('Alice');
  await apiAs(request, alice).register();

  await page.goto('/connexion');
  await page.getByLabel('Nom').fill(alice.toLowerCase());
  await page.getByLabel('Mot de passe').fill('another good password');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('alert')).toHaveText('Nom ou mot de passe incorrect');

  await page.getByLabel('Mot de passe').fill(password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('banner')).toContainText(alice);
});

test('reads a long wall page after page', async ({ page, request }) => {
  const alice = newName('Alice');
  const api = apiAs(request, alice);
  await api.register();
  for (let number = 1; number <= 21; number++) {
    await api.post(`Message ${number}`);
  }

  await page.goto('/connexion');
  await page.getByLabel('Nom').fill(alice);
  await page.getByLabel('Mot de passe').fill(password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('listitem')).toHaveCount(20);

  await page.getByRole('button', { name: 'Voir les messages plus anciens' }).click();
  await expect(page.getByRole('listitem')).toHaveCount(21);
  await expect(page.getByText('Message 1', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Voir les messages plus anciens' })).toBeHidden();
});

test('publishes, edits, replies, then deletes', async ({ page, request }) => {
  const alice = newName('Alice');
  await apiAs(request, alice).register();
  await page.goto('/connexion');
  await page.getByLabel('Nom').fill(alice);
  await page.getByLabel('Mot de passe').fill(password);
  await page.getByRole('button', { name: 'Se connecter' }).click();

  const messages = page.getByRole('listitem');

  await test.step('a message of more than 280 characters is refused, and kept', async () => {
    await page.getByLabel('Ton message').fill('a'.repeat(281));
    await page.getByRole('button', { name: 'Publier' }).click();
    await expect(page.getByRole('alert')).toHaveText('Le message dépasse 280 caractères');
    await expect(page.getByLabel('Ton message')).toHaveValue('a'.repeat(281));
  });

  await test.step('publish', async () => {
    await page.getByLabel('Ton message').fill('Bonjuor');
    await page.getByRole('button', { name: 'Publier' }).click();
    await expect(messages).toHaveCount(1);
    await expect(messages).toContainText('Bonjuor');
  });

  await test.step('edit', async () => {
    await page.getByRole('button', { name: 'Modifier' }).click();
    await page.getByLabel('Nouveau texte').fill('Bonjour');
    await page.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(page.getByText('Bonjour', { exact: true })).toBeVisible();
  });

  await test.step('reply', async () => {
    await page.getByRole('button', { name: 'Répondre' }).click();
    await page.getByLabel(`Ta réponse à ${alice}`).fill('Bien dit');
    await page.getByRole('button', { name: 'Envoyer' }).click();
    await expect(messages).toHaveCount(2);
    await expect(messages.first()).toContainText('Bien dit');
    await expect(messages.first()).toContainText('en réponse à un message');
  });

  await test.step('from the reply, go back to the original message', async () => {
    await page.getByRole('link', { name: 'en réponse à un message' }).click();
    await expect(page.getByRole('heading', { name: 'Conversation' })).toBeVisible();
    await expect(page.getByText('Bonjour', { exact: true })).toBeVisible();
    await expect(messages).toHaveCount(1); // la seule réponse
    await expect(messages).toContainText('Bien dit');
    await page.getByRole('link', { name: 'Mon mur' }).click();
    await expect(messages).toHaveCount(2);
  });

  await test.step('delete, and the changes are still there after a reload', async () => {
    await messages.first().getByRole('button', { name: 'Supprimer' }).click();
    await page.getByRole('button', { name: 'Oui, supprimer' }).click();
    await expect(messages).toHaveCount(1);
    await page.reload();
    await expect(messages).toHaveCount(1);
    await expect(messages).toContainText('Bonjour');
  });
});
