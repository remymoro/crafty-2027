# Nx dans Crafty

Ce fichier explique ce qu'est Nx, ce qui a déjà été fait, ce qui reste à faire et l'architecture visée.

Version utilisée : Nx 24.2.1. Dernière mise à jour : 30 décembre 2026.

## 1. Pourquoi Nx ici

Crafty a déjà deux applications, l'API et le terminal. Un site Angular va s'ajouter. Les garder dans un seul dépôt permet de modifier l'API et le site dans la même pull request.

Un dépôt qui contient plusieurs projets s'appelle un **monorepo**. Nx aide à le gérer de trois façons :

| Problème | Réponse de Nx |
|---|---|
| Qui dépend de qui ? | le **graphe des projets** |
| Faut-il relancer tous les tests à chaque fois ? | le **cache** et **affected** |
| Comment empêcher un mauvais import ? | les **règles de dépendances** |

Nx ne remplace ni npm, ni Vitest, ni NestJS. Il lance ces outils au bon moment, sur les bons projets.

## 2. Comment marche Nx

### Le projet

Un projet est un dossier qui contient un `package.json`. Crafty en a huit :

| Dossier | Nom | Rôle |
|---|---|---|
| `libs/core` | `@crafty/core` | règles métier, cas d'usage, ports |
| `libs/infra` | `@crafty/infra` | adapters : Prisma, fichier, mémoire |
| `libs/shared` | `@crafty/shared` | ce que l'API et le terminal partagent |
| `apps/api` | `@crafty/api` | l'API NestJS |
| `apps/cli` | `@crafty/cli` | le terminal |
| `apps/web` | `@crafty/web` | le site Angular |
| `apps/web-e2e` | `@crafty/web-e2e` | tests du site dans un vrai navigateur |
| `tests` | `@crafty/tests` | tests des cas d'usage |

`apps` contient ce qu'on démarre. `libs` contient ce qu'on importe.

### Le lien entre les projets

C'est npm qui relie les projets, grâce à `workspaces` dans le `package.json` principal. `npm ci` crée des liens dans `node_modules/@crafty/`. On peut alors écrire :

```ts
import { Message } from '@crafty/core/domain/messaging/message.js';
```

Dans un même projet, on garde un import relatif (`./message.js`).

### Le graphe des projets

Nx lit les imports et les `package.json`, puis en déduit qui dépend de qui. Il n'y a rien à dessiner à la main.

```bash
npx nx graph
```

![Le graphe affiché par Nx, avant l'ajout de web-e2e](images/graphe-nx.png)

Comment le lire :

- `api`, `cli` et `tests` sont en haut : personne ne dépend d'eux.
- `core` est en bas : les autres projets du serveur dépendent de lui, et lui de personne.
- `web` n'a aucune flèche, et c'est voulu. Une flèche veut dire « importe du code ». Le site n'importe rien du serveur : il parle à l'API par HTTP.

Conséquence de ce dernier point :

- **L'avantage** : modifier `core` ne touche pas `web`. Nx ne reteste pas le site pour rien.
- **La limite** : si l'API change la forme d'une réponse, Nx ne dit pas que le site peut casser. Ce sont les tests de `apps/web-e2e` qui le voient, avec le vrai site et la vraie API.

Pour voir en couleur les projets touchés par une branche :

```bash
npx nx graph --affected
```

### La tâche

Une tâche, c'est une commande lancée sur un projet. `@crafty/cli:test` veut dire « les tests du terminal ». Aujourd'hui, tous les projets ont une tâche `test`, sauf `web-e2e`, qui a une tâche `e2e`.

```bash
npx nx test @crafty/cli    # un seul projet
npx nx run-many -t test    # tous les projets
```

### Le cache

Avant de lancer une tâche, Nx calcule une empreinte de tout ce qui peut changer son résultat, ses **entrées** (`inputs`) :

- les fichiers du projet ;
- les fichiers des projets dont il dépend ;
- `package-lock.json`, `tsconfig.json` et `vitest.config.mts`.

Si l'empreinte est déjà connue, Nx redonne le résultat enregistré sans relancer la tâche. Sinon, il la lance.

Ces entrées sont décrites dans `nx.json`. `^default` y désigne les fichiers des dépendances. Une entrée oubliée est dangereuse : Nx pourrait redonner un ancien résultat.

Pour cette raison, les tests avec PostgreSQL ne passent pas par le cache : leur résultat dépend aussi d'une vraie base.

```bash
npx nx run-many -t test --skip-nx-cache    # tout relancer
npx nx reset                               # vider le cache
```

### Affected : seulement ce qui est touché

`affected` demande à Git les fichiers modifiés par rapport à `main`, puis choisit les tâches concernées.

```bash
npx nx affected -t test              # lancer
npx nx affected -t test --explain    # dire pourquoi, sans lancer
```

Résultats obtenus sur ce dépôt à l'étape 1, quand il y avait trois tâches `test` :

| Fichier modifié | Tâches `test` concernées |
|---|---|
| `apps/cli/src/create-program.ts` | 1 sur 3 : `cli` |
| `libs/core/src/domain/message.ts` | 3 sur 3, car tout dépend de `core` |
| `README.md` | aucune |

**Cache ou affected ?** `affected` choisit quoi lancer. Le cache évite de refaire ce qui a déjà été fait.

## 3. Branches et commits

Le numéro d'un commit change quand GitHub fait « Rebase and merge ». Ceux du tableau sont donc notés après la fusion dans `main`.

| Étape | Branche | Pull request | Commits | État |
|---|---|---|---|---|
| Départ | `main` | n° 17 | `7b49bbb` règle 8c | fusionné |
| 1. Déplacer | `nx-1-deplacer` | n° 18 | `61a2bd0` déplacer le code, `197b5dc` expliquer Nx | fusionné |
| 1 bis. Documenter | `docs-nx-avant-apres` | n° 19 | `a14eab4` schémas avant et après | fusionné |
| 2. Règles | `nx-2-regles` | n° 20 | `6c870e1` imposer les règles de dépendances | fusionné |
| 3a. Cookie | `nx-3a-cookie` | n° 21 | `1b00c55` se connecter avec un cookie | fusionné |
| 3b. Site Angular | `nx-3b-angular` | n° 22 | `a239724` s'inscrire, se connecter et lire son mur | fusionné |
| Rangement | `ranger-par-theme-2` | n° 26 | `3d667b0` par thème, `979123c` petits tests à côté de leur fichier | fusionné |
| Session du site | `site-session-hexagonale` | n° 27 | `f482ca8` application, infrastructure et présentation | fusionné |
| Tests du site | `site-playwright` | n° 28 | `b429eaa` tests dans un vrai navigateur avec Playwright | fusionné |
| 4a. Chercher et suivre | `site-chercher-suivre` | n° 29 | `498815c` une session plus simple, `09a26f4` chercher quelqu'un et le suivre | fusionné |
| 4b. Écrire | `site-messages` | n° 30 | `96606a6` publier, répondre, modifier et supprimer | fusionné |
| 4c. Conversation | `site-conversation` | à venir | « Site : voir une conversation » | en cours |

## 4. Avant et après l'étape 1

Une flèche veut dire « importe ». Bleu : le cœur métier. Vert : les adapters et le code partagé. Jaune : les applications. Gris : les tests.

### Avant : un seul projet

```mermaid
flowchart TD
  tests["src/tests"]
  api["src/apps/api"]
  cli["src/apps/cli"]
  communs["src/apps/*.ts<br/>code commun"]
  infra["src/infra"]
  application["src/application"]
  domain["src/domain"]
  tests --> communs & infra & application & domain
  api --> communs & infra & application & domain
  cli --> communs & infra & application & domain
  communs --> infra & application & domain
  infra --> application & domain
  application --> domain
  infra == "boucle" ==> tests
  linkStyle 18 stroke:#dc2626,stroke-width:3px
  classDef core fill:#dbeafe,stroke:#1b365d,color:#1b365d
  classDef adapt fill:#dcfce7,stroke:#166534,color:#14532d
  classDef app fill:#fef3c7,stroke:#92400e,color:#78350f
  classDef test fill:#f1f5f9,stroke:#475569,color:#1f2937
  class application,domain core
  class infra,communs adapt
  class api,cli app
  class tests test
```

Tout était dans `src`. `infra` et `tests` s'importaient l'un l'autre (flèche rouge), à cause de `message.builder.ts`, rangé dans `src/tests`.

### Après : six projets

```mermaid
flowchart TD
  subgraph apps["apps/"]
    api["@crafty/api"]
    cli["@crafty/cli"]
  end
  tests["@crafty/tests"]
  subgraph libs["libs/"]
    shared["@crafty/shared"]
    infra["@crafty/infra"]
    core["@crafty/core<br/>domain + application"]
  end
  api --> shared & infra & core
  cli --> shared & infra & core
  tests --> shared & infra & core
  shared --> infra & core
  infra --> core
  classDef core fill:#dbeafe,stroke:#1b365d,color:#1b365d
  classDef adapt fill:#dcfce7,stroke:#166534,color:#14532d
  classDef app fill:#fef3c7,stroke:#92400e,color:#78350f
  classDef test fill:#f1f5f9,stroke:#475569,color:#1f2937
  class core core
  class infra,shared adapt
  class api,cli app
  class tests test
```

Toutes les flèches descendent vers `core` et la boucle a disparu : `message.builder.ts` est maintenant dans `core`. C'est le même graphe que celui affiché par `npx nx graph`.

### Ce qui change

| | Avant | Après |
|---|---|---|
| Projets | 1 | 6 |
| Boucle entre dossiers | `infra` ↔ `tests` | aucune |
| Voir les liens | lire les imports | `npx nx graph` |
| Relancer les tests rapides | tous | seulement les projets touchés, avec Nx |
| Règles d'import | par habitude | par habitude, puis vérifiées depuis l'étape 2 |
| Tests | 133 rapides, 99 avec base | les mêmes |

### Où est passé chaque dossier

| Avant | Après |
|---|---|
| `src/domain`, `src/application` | `libs/core/src/` |
| `src/infra` | `libs/infra/src/` |
| `src/apps/*.ts` | `libs/shared/src/` |
| `src/apps/api` | `apps/api/src/` |
| `src/apps/cli` | `apps/cli/src/` |
| `src/apps/tests` | `apps/api/src/tests/` et `apps/cli/src/tests/` |
| `src/tests` | `tests/src/` |
| `src/tests/message.builder.ts` | `libs/core/src/testing/` |

Dans le code déplacé, seules les lignes `import` ont changé. Les 133 tests rapides sont les mêmes avant et après, et les 99 tests avec base passent aussi. `npm test`, `npm run test:db`, `npm run crafty` et `npm run start:api` restent identiques.

## 5. Architecture cible

```mermaid
flowchart TD
  web["apps/web<br/>site Angular"]
  api["apps/api<br/>API NestJS"]
  cli["apps/cli<br/>terminal"]
  shared["libs/shared<br/>assemblage et affichage"]
  infra["libs/infra<br/>Prisma, fichier, mémoire"]
  core["libs/core<br/>domain et application"]
  db[("PostgreSQL")]

  web -. "HTTP" .-> api
  api --> shared
  cli --> shared
  shared --> infra
  infra --> core
  infra -.-> db
```

Une flèche pleine est un import, une flèche en pointillés est un appel réseau. Pour rester lisible, le schéma ne montre pas les imports directs de `api`, `cli` et `shared` vers les couches plus basses, ni le projet `tests`.

```text
crafty-2027/
├── apps/
│   ├── api/        API NestJS
│   ├── cli/        terminal
│   └── web/        site Angular
├── libs/
│   ├── core/       domain + application
│   ├── infra/      adapters
│   └── shared/     commun à l'API et au terminal
├── tests/          tests des cas d'usage
├── docs/nx.md      ce fichier
├── nx.json         réglages de Nx
└── package.json    dépendances et workspaces
```

### Lien avec l'architecture hexagonale

Nx ne crée pas l'architecture hexagonale, il la rend visible et vérifiable. L'hexagone est `libs/core`. Les adapters sont dans `libs/infra` et `apps`.

Règles, vérifiées par `npm run lint` :

| Projet | Peut importer |
|---|---|
| `core` | rien d'autre : ni projet, ni paquet npm, ni module de Node |
| `infra` | `core` |
| `shared` | `core`, `infra` |
| `api`, `cli` | `core`, `infra`, `shared` |
| `web` | aucun projet du serveur : il parle à l'API par HTTP |
| `tests` | `core`, `infra`, `shared` |

Dans `core`, `domain` ne peut pas non plus importer `application`.

### L'intérieur de `core` : un dossier par thème

```text
libs/core/src/
├── domain/
│   ├── users/            user
│   ├── authentication/   password, session
│   └── messaging/        message, conversation, timeline
├── application/
│   ├── users/            chercher un utilisateur
│   ├── authentication/   s'inscrire, se connecter, se déconnecter
│   ├── following/        suivre, ne plus suivre, voir qui on suit
│   ├── messaging/        publier, répondre, modifier, supprimer, lire
│   ├── date-provider.ts  commun à plusieurs thèmes
│   └── result.ts         commun à plusieurs thèmes
└── testing/              ce qui aide à écrire les tests
```

Chaque thème garde ensemble ses cas d'usage, ses ports et ses erreurs. Il n'y a pas de boucle entre les thèmes :

| Thème | Peut utiliser |
|---|---|
| `users` | aucun autre thème |
| `authentication` | `users` |
| `following` | `users` |
| `messaging` | `users`, `following` (le mur a besoin de savoir qui on suit) |

L'inscription est dans `authentication`, car elle demande un mot de passe. Dans `users`, elle créerait une boucle. `npm run lint` vérifie ce tableau.

`web` peut seulement utiliser les paquets Angular et `rxjs`.

### L'intérieur du site : un dossier par sujet

```text
apps/web/src/app/
├── session/   session.ts (le service), les deux pages, le formulaire, la garde
├── people/    la page « Trouver quelqu'un »
└── wall/      le mur, la conversation, un message et son formulaire
```

Pas de couches hexagonales ici : les règles métier sont dans `core`, le site affiche et envoie. Une page appelle l'API elle-même. Un service n'existe que si plusieurs pages partagent les mêmes données, comme `session.ts`.

La pull request n° 27 avait rangé la session en `application`, `infrastructure` et `presentation`. C'était un bon exercice, mais trop de fichiers pour ce que fait le site.

### Où ranger un test

| Le test vérifie… | Place |
|---|---|
| une seule classe ou fonction | à côté du fichier, par exemple `password.spec.ts` |
| un cas d'usage, avec sa fixture | `tests/src/<thème>/` |
| la lecture ou l'écriture dans un fichier ou une base | `libs/infra/src/tests/` |
| toute l'API ou tout le terminal | `apps/<projet>/src/tests/` |
| le site, l'API et la base ensemble, dans un navigateur | `apps/web-e2e/src/` |

Les tests des cas d'usage ne sont pas dans `core` : ils utilisent les faux dépôts d'`infra`, et `core` ne peut pas importer `infra`.

### Les tests dans un vrai navigateur

`npm run test:site` démarre une base neuve dans Docker, l'API et le site, puis Playwright clique comme un utilisateur. Les ports sont 3300 et 4300 : la base de travail n'est jamais touchée.

Ces tests ne passent pas par le cache de Nx, comme les tests avec PostgreSQL. `implicitDependencies` dit à Nx que `web-e2e` dépend du site et de l'API, car il n'y a pas d'import pour le deviner.

## 6. Ce que l'on va faire

### Étape 2 : imposer les règles (faite)

Chaque projet a une étiquette (`tag`) dans son `package.json` :

```json
"nx": { "tags": ["type:core"] }
```

`eslint.config.mjs` dit ce que chaque étiquette peut importer :

```js
{
  sourceTag: 'type:core',
  onlyDependOnLibsWithTags: ['type:core'],
  allowedExternalImports: [], // aucun paquet npm
}
```

Exemple : si on importe NestJS dans `core`, la commande échoue avec ce message.

```text
A project tagged with "type:core" is not allowed to import "@nestjs/common"
```

ESLint ne vérifie que les imports, pas le style du code.

**À savoir** : toujours lancer `npm run lint`, pas `npx eslint .`. La règle a besoin du graphe de Nx. Sans graphe, ESLint l'ignore et répond que tout va bien. `npm run lint` passe par Nx, qui calcule le graphe d'abord.

### Étape 3 : le site Angular

**3a. Le cookie, côté API (fait)**

- `POST /web/login` met le jeton dans un cookie `HttpOnly`, que le JavaScript de la page ne peut pas lire.
- Le navigateur envoie ce cookie tout seul, même si la demande vient d'un autre site. L'API regarde donc d'où vient chaque écriture et refuse les autres sites (protection CSRF).
- Le terminal et les autres programmes gardent `POST /login` et l'en-tête `Authorization`.

**3b. Le site (fait)**

- `apps/web` est un projet Angular 22 classique (Node 24.15 ou plus). Nx lance ses tâches `build`, `test` et `lint`, avec le cache.
- Trois pages : s'inscrire, se connecter, voir son mur.
- Le site ne connaît pas le jeton. Pour savoir qui est connecté, il demande `GET /me` à l'API.
- `npm test` ne lance pas les tests du site : c'est `npm run test:web`.

**Terminé quand** : on peut s'inscrire, se connecter et lire son mur dans le navigateur.

### Étape 4 : les actions du site

**4a. Chercher et suivre (fait)** : la page « Trouver quelqu'un ». L'API dit qui on suit déjà avec `GET /followees`.

**4b. Écrire (fait)** : publier, répondre, modifier et supprimer, depuis le mur. Le même formulaire, `message-form.ts`, sert partout. La page « Conversation » montre un message et ses réponses.

**Terminé quand** : ces actions marchent dans le navigateur et sont testées.

### Ensuite

Image Docker, limite d'essais sur `/login`, HTTPS, mise en ligne sur le VPS et sauvegardes.

À chaque étape : une branche, des tests, une pull request, une CI verte, puis « Rebase and merge ».

## 7. Commandes utiles

| Commande | Effet |
|---|---|
| `npx nx show projects` | liste les projets |
| `npx nx graph` | ouvre le graphe dans le navigateur |
| `npx nx run-many -t test` | teste tous les projets |
| `npx nx affected -t test` | teste ce que la branche a touché |
| `npx nx affected -t test --explain` | explique ce choix |
| `npm run lint` | vérifie les règles de dépendances |
| `npm run start:web` | démarre le site sur http://localhost:4200 |
| `npm run test:web` | teste le site, avec une fausse API |
| `npm run test:site` | teste le site dans un navigateur, avec la vraie API |
| `npm run build:web` | prépare le site pour la mise en ligne |
| `npx nx reset` | vide le cache |

La CI lance `npm run lint`, `npm run test:web`, `npm run build:web`, `npm run test:coverage` et `npm run test:db` : elle vérifie tout à chaque fois. On pourra passer à `affected` si elle devient lente.

## 8. Documentation officielle

- [Le modèle mental de Nx](https://nx.dev/docs/concepts/mental-model)
- [Le cache](https://nx.dev/docs/features/cache-task-results)
- [Affected](https://nx.dev/docs/features/ci-features/affected)
- [Les règles de dépendances](https://nx.dev/docs/features/enforce-module-boundaries)
- [Interdire des paquets npm](https://nx.dev/docs/guides/enforce-module-boundaries/ban-external-imports)
