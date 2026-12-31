import 'reflect-metadata';
import { PasswordHasher } from '@nestjs/authentication';
import { FastifyAdapter } from '@nestjs/platform-fastify';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { Session } from '@crafty/core/domain/authentication/session.js';
import { PrismaClient } from '@crafty/infra/prisma/generated/client.js';
import { PrismaSessionRepository } from '@crafty/infra/prisma/session.prisma.repository.js';
import { StubDateProvider } from '@crafty/infra/stub-date-provider.js';
import { startTestDatabase } from '@crafty/infra/tests/test-database.js';
import type { TestDatabase } from '@crafty/infra/tests/test-database.js';
import { ApiModule } from '../api.module.js';
import { DATE_PROVIDER, PASSWORD_HASHER } from '@crafty/shared/crafty.module.js';

// La vraie empreinte, mais avec un calcul court pour les tests.
const passwordHasher = new PasswordHasher({ logN: 10 });
const now = new Date('2023-02-14T19:00:00.000Z');

let database: TestDatabase;
let app: NestFastifyApplication;
let sessions: PrismaSessionRepository;

beforeAll(async () => {
  database = await startTestDatabase();
  sessions = new PrismaSessionRepository(database.prisma);
  const dateProvider = new StubDateProvider();
  dateProvider.now = now;

  // La vraie application. On remplace seulement la base et l'heure.
  const testingModule = await Test.createTestingModule({ imports: [ApiModule] })
    .overrideProvider(PrismaClient)
    .useValue(database.prisma)
    .overrideProvider(DATE_PROVIDER)
    .useValue(dateProvider)
    .overrideProvider(PASSWORD_HASHER)
    .useValue(passwordHasher)
    .compile();
  app = testingModule.createNestApplication<NestFastifyApplication>(new FastifyAdapter(), {
    logger: false,
  });
  await app.init();
});

beforeEach(async () => {
  await database.clear();
  await database.givenUsers('Alice', 'Bob');
});

afterAll(async () => {
  await app?.close();
  await database?.stop();
});

const post = (url: string, payload: object) => app.inject({ method: 'POST', url, payload });
const get = (url: string) => app.inject({ method: 'GET', url });

// Une vraie session, sans repasser par le mot de passe à chaque test.
const headersOf = async (name: string) => {
  const token = `token-of-${name}`;
  if (!(await sessions.getByToken(token))) {
    await sessions.save(token, Session.start(name, now));
  }
  return { authorization: `Bearer ${token}` };
};

const postAs = async (name: string, url: string, payload: object) =>
  app.inject({ method: 'POST', url, payload, headers: await headersOf(name) });
const getAs = async (name: string, url: string) =>
  app.inject({ method: 'GET', url, headers: await headersOf(name) });

const givenMessage = (id: string, authorId: string, text: string) =>
  database.prisma.message.create({
    data: { id, authorId, text, publishedAt: now },
  });

describe('API (de bout en bout)', () => {
  test('POST /register adds the user, without storing the password itself', async () => {
    const password = 'a long enough password';

    const response = await post('/register', { user: 'Charlie', password });

    expect(response.statusCode).toBe(201);
    expect(response.body).toBe('');
    const stored = await database.prisma.password.findUniqueOrThrow({
      where: { userName: 'Charlie' },
    });
    expect(stored.hash).not.toContain(password);
    expect(await passwordHasher.verify(password, stored.hash)).toBe(true);
    expect(await passwordHasher.verify('another long password', stored.hash)).toBe(false);
  });

  test.each([{ user: 'Charlie' }, { user: 'Charlie', password: 'too short' }])(
    'POST /register answers 400 without a good password',
    async (body) => {
      const response = await post('/register', body);

      expect(response.statusCode).toBe(400);
      expect(await database.prisma.user.count({ where: { name: 'Charlie' } })).toBe(0);
    },
  );

  test('POST /login, GET /me, then POST /logout', async () => {
    const password = 'a long enough password';
    await post('/register', { user: 'Charlie', password });

    const login = await post('/login', { user: 'charlie', password });
    const headers = { authorization: `Bearer ${login.json().token}` };
    const me = await app.inject({ method: 'GET', url: '/me', headers });
    const logout = await app.inject({ method: 'POST', url: '/logout', headers });
    const after = await app.inject({ method: 'GET', url: '/me', headers });

    expect(login.statusCode).toBe(200);
    expect(login.headers['cache-control']).toBe('no-store');
    expect(login.json().expiresAt).toBe('2023-02-21T19:00:00.000Z');
    expect(me.json()).toEqual({ user: 'Charlie' });
    expect(logout.statusCode).toBe(204);
    expect(after.statusCode).toBe(401);
  });

  describe('with a cookie, for the web site', () => {
    const sameOrigin = { 'sec-fetch-site': 'same-origin' };
    const crossSite = { 'sec-fetch-site': 'cross-site' };
    const credentials = { user: 'Charlie', password: 'a long enough password' };
    const send = (method: 'GET' | 'POST', url: string, headers: object, payload?: object) =>
      app.inject({ method, url, headers: { ...headers }, ...(payload && { payload }) });
    const cookieOf = async (name: string) => {
      const { authorization } = await headersOf(name);
      return { cookie: `__Host-crafty=${authorization.replace('Bearer ', '')}` };
    };

    test('logs in, stays connected, then logs out', async () => {
      await post('/register', credentials);

      const login = await send('POST', '/web/login', sameOrigin, credentials);
      const setCookie = String(login.headers['set-cookie']);
      const headers = { ...sameOrigin, cookie: setCookie.split(';')[0]! };
      const me = await send('GET', '/me', headers);
      const logout = await send('POST', '/logout', headers);
      const after = await send('GET', '/me', headers);

      expect(login.statusCode).toBe(204);
      expect(login.body).toBe(''); // le jeton n'est que dans le cookie
      expect(login.headers['cache-control']).toBe('no-store');
      expect(setCookie).toContain('HttpOnly; Secure; SameSite=Lax');
      expect(setCookie).toContain('Expires=Tue, 21 Feb 2023 19:00:00 GMT');
      expect(me.json()).toEqual({ user: 'Charlie' });
      expect(logout.statusCode).toBe(204);
      expect(String(logout.headers['set-cookie'])).toContain('Expires=Thu, 01 Jan 1970');
      expect(after.statusCode).toBe(401);
    });

    test('answers 401 without a cookie for a wrong password', async () => {
      await post('/register', credentials);

      const response = await send('POST', '/web/login', sameOrigin, {
        ...credentials,
        password: 'another good password',
      });

      expect(response.statusCode).toBe(401);
      expect(response.headers['set-cookie']).toBeUndefined();
    });

    test('another site cannot log somebody in', async () => {
      await post('/register', credentials);

      const response = await send('POST', '/web/login', crossSite, credentials);

      expect(response.statusCode).toBe(403);
      expect(response.headers['set-cookie']).toBeUndefined();
    });

    test('posts a message from our site only', async () => {
      const cookie = await cookieOf('Alice');

      const refused = await send('POST', '/post', { ...cookie, ...crossSite }, { message: 'Piège' });
      const unknown = await send('POST', '/post', cookie, { message: 'Piège' });
      const accepted = await send('POST', '/post', { ...cookie, ...sameOrigin }, { message: 'Bonjour' });

      expect([refused.statusCode, unknown.statusCode]).toEqual([403, 403]);
      expect(accepted.statusCode).toBe(201);
      const messages = await database.prisma.message.findMany();
      expect(messages.map(({ authorId, text }) => [authorId, text])).toEqual([['Alice', 'Bonjour']]);
    });

    test('an old cookie does not close the public pages', async () => {
      const old = { ...sameOrigin, cookie: '__Host-crafty=forgotten' };

      const wall = await send('GET', '/wall?user=Alice', old);
      const register = await send('POST', '/register', old, credentials);
      const login = await send('POST', '/web/login', old, credentials);
      const me = await send('GET', '/me', old);

      expect([wall.statusCode, register.statusCode, login.statusCode]).toEqual([200, 201, 204]);
      expect(me.statusCode).toBe(401);
    });

    test('the Authorization header wins over the cookie', async () => {
      const response = await send('GET', '/me', {
        ...(await cookieOf('Alice')),
        ...(await headersOf('Bob')),
      });

      expect(response.json()).toEqual({ user: 'Bob' });
    });
  });

  test('POST /login gives the same answer for a wrong password and an unknown user', async () => {
    await post('/register', { user: 'Charlie', password: 'a long enough password' });

    const wrong = await post('/login', { user: 'Charlie', password: 'another good password' });
    const unknown = await post('/login', { user: 'Zorro', password: 'another good password' });

    expect(wrong.statusCode).toBe(401);
    expect(wrong.json()).toEqual(unknown.json());
  });

  test.each([undefined, 'Bearer', 'Bearer invented', 'Basic abc'])(
    'GET /me answers 401 with the header "%s"',
    async (authorization) => {
      const headers = authorization === undefined ? {} : { authorization };

      const response = await app.inject({ method: 'GET', url: '/me', headers });

      expect(response.statusCode).toBe(401);
    },
  );

  test('POST /register answers 409 when the name is taken', async () => {
    const response = await post('/register', { user: 'ALICE', password: 'a long enough password' });

    expect(response.statusCode).toBe(409);
  });

  test('GET /users returns the names found', async () => {
    const response = await getAs('Alice', '/users?search=al');

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(['Alice']);
  });

  test('GET /followees returns the people followed by the connected user', async () => {
    await postAs('Alice', '/follow', { followee: 'bob' });

    const alice = await getAs('Alice', '/followees');
    const bob = await getAs('Bob', '/followees');

    expect(alice.statusCode).toBe(200);
    expect(alice.json()).toEqual(['Bob']);
    expect(bob.json()).toEqual([]);
  });

  test("Bob cannot post in Alice's name", async () => {
    const response = await postAs('Bob', '/post', { user: 'Alice', message: 'I am Alice' });

    expect(response.statusCode).toBe(201);
    expect(await database.prisma.message.findMany()).toMatchObject([{ authorId: 'Bob' }]);
  });

  test.each([
    ['POST', '/post', { message: 'Hello' }],
    ['POST', '/reply', { messageId: 'm1', message: 'Hello' }],
    ['POST', '/edit', { messageId: 'm1', message: 'Edited' }],
    ['POST', '/delete', { messageId: 'm1' }],
    ['POST', '/follow', { followee: 'Bob' }],
    ['POST', '/unfollow', { followee: 'Bob' }],
    ['POST', '/logout', undefined],
    ['GET', '/me', undefined],
    ['GET', '/users?search=al', undefined],
    ['GET', '/followees', undefined],
  ] as const)('%s %s answers 401 without a token, and changes nothing', async (method, url, payload) => {
    await givenMessage('m1', 'Alice', 'Hello');

    const response = await app.inject({ method, url, payload });

    expect(response.statusCode).toBe(401);
    expect(response.headers['www-authenticate']).toBe('Bearer');
    expect(await database.prisma.message.findMany()).toMatchObject([{ id: 'm1', text: 'Hello' }]);
  });

  test('An expired token answers 401', async () => {
    const token = 'expired-token';
    await sessions.save(token, new Session('Alice', now));

    const response = await app.inject({
      method: 'POST',
      url: '/post',
      headers: { authorization: `Bearer ${token}` },
      payload: { message: 'Hello' },
    });

    expect(response.statusCode).toBe(401);
    expect(await database.prisma.message.count()).toBe(0);
  });

  test.each(['/view', '/wall'])('GET %s answers 404 when the user is not registered', async (url) => {
    const response = await get(`${url}?user=Zorro`);

    expect(response.statusCode).toBe(404);
  });

  test('POST /post saves the message', async () => {
    const response = await postAs('Alice', '/post', { message: 'Hello' });

    expect(response.statusCode).toBe(201);
    expect(await database.prisma.message.findMany()).toEqual([
      { id: expect.any(String), authorId: 'Alice', text: 'Hello', publishedAt: now, replyToId: null },
    ]);
  });

  test('POST /post answers 400 to an empty message and saves nothing', async () => {
    const response = await postAs('Alice', '/post', { message: '' });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ message: 'Le message est vide' });
    expect(await database.prisma.message.count()).toBe(0);
  });

  test('POST /post answers 400 when a field is missing', async () => {
    const response = await postAs('Alice', '/post', {});

    expect(response.statusCode).toBe(400);
  });

  test('POST /edit changes the text', async () => {
    await givenMessage('m1', 'Alice', 'Hello');

    const response = await postAs('Alice', '/edit', { messageId: 'm1', message: 'Edited' });

    expect(response.statusCode).toBe(200);
    expect(await database.prisma.message.findMany()).toMatchObject([{ id: 'm1', text: 'Edited' }]);
  });

  test('POST /edit answers 403 to another user and changes nothing', async () => {
    await givenMessage('m1', 'Alice', 'Hello');

    const response = await postAs('Bob', '/edit', { messageId: 'm1', message: 'Hacked' });

    expect(response.statusCode).toBe(403);
    expect(await database.prisma.message.findMany()).toMatchObject([{ id: 'm1', text: 'Hello' }]);
  });

  test('POST /edit answers 404 when the message does not exist', async () => {
    const response = await postAs('Alice', '/edit', {
      messageId: 'unknown',
      message: 'Edited',
    });

    expect(response.statusCode).toBe(404);
  });

  test('POST /reply then GET /conversation, even when the message is deleted', async () => {
    await givenMessage('m1', 'Alice', 'Hello');

    const reply = await postAs('Bob', '/reply', { messageId: 'm1', message: 'Hi Alice' });
    const before = await get('/conversation?messageId=m1');
    await postAs('Alice', '/delete', { messageId: 'm1' });
    const after = await get('/conversation?messageId=m1');

    expect(reply.statusCode).toBe(201);
    expect(before.json()).toMatchObject({
      message: { id: 'm1', text: 'Hello' },
      replies: [{ author: 'Bob', text: 'Hi Alice', replyTo: 'm1' }],
    });
    expect(after.json()).toMatchObject({ message: null, replies: [{ author: 'Bob' }] });
  });

  test('GET /conversation answers 404 for an unknown message', async () => {
    const response = await get('/conversation?messageId=unknown');

    expect(response.statusCode).toBe(404);
  });

  test('POST /delete removes the message', async () => {
    await givenMessage('m1', 'Alice', 'Hello');

    const response = await postAs('Alice', '/delete', { messageId: 'm1' });

    expect(response.statusCode).toBe(200);
    expect(await database.prisma.message.count()).toBe(0);
  });

  test('POST /delete answers 403 to another user and keeps the message', async () => {
    await givenMessage('m1', 'Alice', 'Hello');

    const response = await postAs('Bob', '/delete', { messageId: 'm1' });

    expect(response.statusCode).toBe(403);
    expect(await database.prisma.message.count()).toBe(1);
  });

  test('GET /view returns the messages as raw JSON', async () => {
    await givenMessage('m1', 'Alice', 'Hello');

    const response = await get('/view?user=Alice');

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([
      { id: 'm1', author: 'Alice', text: 'Hello', publishedAt: now.toISOString() },
    ]);
  });

  test('POST /follow answers 400 when a user follows himself', async () => {
    const response = await postAs('Alice', '/follow', { followee: 'Alice' });

    expect(response.statusCode).toBe(400);
    expect((await get('/wall?user=Alice')).json()).toEqual({ messages: [], next: null });
  });

  test('POST /unfollow removes the messages from the wall but keeps them', async () => {
    await givenMessage('m1', 'Bob', 'Hi, it is Bob');
    await postAs('Alice', '/follow', { followee: 'Bob' });

    const response = await postAs('Alice', '/unfollow', { followee: 'Bob' });

    expect(response.statusCode).toBe(200);
    expect((await get('/wall?user=Alice')).json()).toEqual({ messages: [], next: null });
    expect((await get('/view?user=Bob')).json()).toMatchObject([{ id: 'm1' }]);
  });

  test('GET /wall gives the position of the next page', async () => {
    for (let number = 1; number <= 21; number += 1) {
      await givenMessage(`m${number}`, 'Alice', `Message ${number}`);
    }

    const first = (await get('/wall?user=Alice')).json();
    const second = (await get(`/wall?user=Alice&before=${first.next}`)).json();

    expect(first.messages).toHaveLength(20);
    expect(second.messages).toHaveLength(1);
    expect(second.next).toBeNull();
    expect(first.messages).not.toContainEqual(second.messages[0]);
  });

  test('GET /wall answers 400 when the position cannot be read', async () => {
    const response = await get('/wall?user=Alice&before=hello');

    expect(response.statusCode).toBe(400);
  });

  test('POST /follow then GET /wall shows the messages of the followee', async () => {
    await givenMessage('m1', 'Bob', 'Hi, it is Bob');

    const followResponse = await postAs('Alice', '/follow', { followee: 'Bob' });
    const wallResponse = await get('/wall?user=Alice');

    expect(followResponse.statusCode).toBe(201);
    expect(wallResponse.statusCode).toBe(200);
    expect(wallResponse.json()).toMatchObject({ messages: [{ id: 'm1', author: 'Bob' }] });
  });
});
