# Crafty 2027

[![CI](https://github.com/remymoro/crafty-2027/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/remymoro/crafty-2027/actions/workflows/ci.yml)
[![Couverture](https://codecov.io/gh/remymoro/crafty-2027/graph/badge.svg)](https://codecov.io/gh/remymoro/crafty-2027)
![Node.js 24](https://img.shields.io/badge/Node.js-24-5FA04E?logo=nodedotjs&logoColor=white)
![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![NestJS 12](https://img.shields.io/badge/NestJS-12-E0234E?logo=nestjs&logoColor=white)
![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)
![Nx 24](https://img.shields.io/badge/Nx-24-143055?logo=nx&logoColor=white)
![Vitest 5](https://img.shields.io/badge/Vitest-5-6E9F18?logo=vitest&logoColor=white)

Un mini réseau social, dans le terminal et avec une API, pour apprendre l'**architecture hexagonale** et le **TDD**.

Version personnelle, avec des outils récents, du projet Crafty du cours Udemy « Implémentation d'une architecture hexagonale de A à Z, TypeScript et Node.js ».

## Installer

Il faut Node.js 24 et Docker, qui fait tourner PostgreSQL.

```bash
npm ci
cp .env.example .env
npm run db:up        # démarre PostgreSQL et attend qu'il soit prêt
npm run db:migrate   # crée les tables
```

`npm run db:down` arrête la base, les données sont gardées.

## Dans le terminal

```bash
npm run crafty -- register Alice   # d'abord s'inscrire
npm run crafty -- set-password Alice   # demande le mot de passe, sans l'afficher
npm run crafty -- search al        # les noms qui commencent par « al »
npm run crafty -- post Alice "Bonjour"
npm run crafty -- view Alice
npm run crafty -- follow Alice Bob
npm run crafty -- unfollow Alice Bob
npm run crafty -- wall Alice       # 20 messages, puis la commande pour lire la suite
npm run crafty -- reply Bob <id-du-message> "Salut Alice"
npm run crafty -- conversation <id-du-message>
npm run crafty -- edit Alice <id-du-message> "Nouveau texte"
npm run crafty -- delete Alice <id-du-message>
```

## Avec l'API

`npm run start:api` démarre l'API sur http://localhost:3000.

| Requête | Données |
|---|---|
| `POST /register` | `{ "user": "Alice", "password": "..." }`, 15 caractères minimum |
| `POST /post` | `{ "message": "Bonjour" }` |
| `POST /reply` | `{ "messageId": "...", "message": "Salut Alice" }` |
| `GET /conversation?messageId=...` | le message (`null` s'il est supprimé) et ses réponses |
| `POST /edit` | `{ "messageId": "...", "message": "Nouveau texte" }` |
| `POST /delete` | `{ "messageId": "..." }` |
| `POST /follow` | `{ "followee": "Bob" }` |
| `POST /unfollow` | `{ "followee": "Bob" }` |
| `POST /login` | `{ "user": "Alice", "password": "..." }`, renvoie `{ token, expiresAt }` |
| `POST /web/login` | même demande, pour le site : le jeton part dans un cookie que la page ne peut pas lire |
| `POST /logout` | ferme la session, avec l'en-tête `Authorization: Bearer <jeton>` ou le cookie |
| `GET /me` | qui est connecté, avec le même en-tête |
| `GET /users?search=al` | les noms qui commencent par « al » |
| `GET /followees` | les noms des personnes que tu suis |
| `GET /view?user=Alice` | les messages d'Alice |
| `GET /wall?user=Alice` | ses messages et ceux des personnes suivies, par 20 : `{ messages, next }` |
| `GET /wall?user=Alice&before=...` | la suite, avec la valeur de `next` |

Pour publier, répondre, modifier, supprimer, suivre, chercher ou voir qui tu suis, il faut le jeton donné par `/login`, dans l'en-tête `Authorization: Bearer <jeton>`, ou le cookie donné par `/web/login`. Lire et s'inscrire restent publics.

Avec le cookie, l'API refuse (403) toute écriture demandée par un autre site.

Réponses : `400` si le message est vide ou trop long, ou si on veut se suivre soi-même, `403` si on veut modifier ou supprimer le message d'un autre, `404` si le message ou le compte n'existe pas, `409` si le nom est déjà pris, `401` si on n'est pas connecté ou si le mot de passe est faux.

## Vérifier

```bash
npm test                # les tests
npm run test:db         # intégration et bout en bout, avec une vraie base (Docker doit être lancé)
npm run typecheck       # les types
npm run test:coverage   # la couverture de tests
```

La CI vérifie les types et lance les tests à chaque push sur `main` et sur chaque pull request.

## Le site

```bash
npm run start:api   # dans un premier terminal
npm run start:web   # dans un second, puis ouvrir http://localhost:4200
```

Le site appelle l'API avec des adresses qui commencent par `/api`. En développement, `apps/web/proxy.conf.mjs` les envoie vers le port 3000.

Pour tester le site dans un vrai navigateur, avec la vraie API et une base neuve (Docker doit être démarré) :

```bash
npx playwright install --with-deps chromium   # une seule fois
npm run test:site
```

## La mise en ligne

Deux images Docker, l'API et le site, derrière le Nginx du VPS : [docs/mise-en-ligne.md](docs/mise-en-ligne.md).

## Organisation

Un seul dépôt, plusieurs projets, reliés par npm et gérés avec [Nx](https://nx.dev).

| Projet | Rôle |
|---|---|
| `libs/core` | `domain` : les règles métier (`Message`, `Timeline`, `Conversation`, `User`, `Password`, `Session`) ; `application` : les cas d'usage et les ports |
| `libs/infra` | les outils concrets : Prisma, fichier, mémoire, horloge, jetons (adapters) |
| `libs/shared` | ce que le terminal et l'API partagent : `crafty.module.ts`, les textes d'erreur, l'affichage de la timeline |
| `apps/api` | l'API NestJS |
| `apps/cli` | le terminal |
| `apps/web` | le site Angular : s'inscrire, se connecter, lire son mur, publier, répondre, modifier, supprimer, chercher et suivre quelqu'un |
| `apps/web-e2e` | les tests du site dans un vrai navigateur (Playwright) |
| `tests` | les tests des cas d'usage, avec leurs fixtures ; les petits tests sont à côté de leur fichier |

Les dépendances vont vers l'intérieur : `apps` → `shared` → `infra` → `core`. `core` ne dépend d'aucun autre projet. `npm run lint` le vérifie, aussi dans la CI.

`core` et `tests` sont rangés par thème : `users`, `authentication`, `following` et `messaging`.

Pour comprendre Nx, le plan et l'architecture cible : [docs/nx.md](docs/nx.md).

```bash
npx nx graph              # voir les projets et leurs liens
npx nx run-many -t test   # les tests rapides, projet par projet, avec un cache
npx nx affected -t test   # seulement ceux que la branche peut avoir touchés
```

## Avancement

Un commit par leçon. Leçons **28 à 54** terminées. Ensuite, nos propres règles métier, une par une.
