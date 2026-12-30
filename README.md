# Crafty 2027

[![CI](https://github.com/remymoro/crafty-2027/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/remymoro/crafty-2027/actions/workflows/ci.yml)
![Node.js 24](https://img.shields.io/badge/Node.js-24-5FA04E?logo=nodedotjs&logoColor=white)
![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Vitest 5](https://img.shields.io/badge/Vitest-5-6E9F18?logo=vitest&logoColor=white)

Un mini réseau social en ligne de commande, pour apprendre l'**architecture hexagonale** et le **TDD**.

Version personnelle, avec des outils récents, du projet Crafty du cours Udemy « Implémentation d'une architecture hexagonale de A à Z, TypeScript et Node.js ».

## Lancer le projet

```bash
npm ci
npm run crafty -- post Alice "Bonjour"
npm run crafty -- view Alice
npm run crafty -- follow Alice Bob
npm run crafty -- wall Alice
npm run crafty -- edit Alice <id-du-message> "Nouveau texte"   # l'id est dans message.json
```

Les messages sont enregistrés dans `message.json` et les abonnements dans `followees.json`, dans le dossier courant.

## Base de données (leçon 48)

Les repositories Prisma existent, mais la ligne de commande utilise encore les fichiers. Pour créer la base en local, avec Docker :

```bash
cp .env.example .env
npm run db:up        # démarre PostgreSQL et attend qu'il soit prêt
npm run db:migrate   # crée les tables
npm run db:down      # arrête la base, les données sont gardées
```

## Vérifier

```bash
npm test                # les tests
npm run test:db         # les tests avec une vraie base (Docker doit être lancé)
npm run typecheck       # les types
npm run test:coverage   # la couverture de tests
```

La CI vérifie les types et lance les tests à chaque push sur `main` et sur chaque pull request.

## Organisation

| Dossier | Rôle |
|---|---|
| `src/domain` | les règles métier : `Message`, `MessageText`, `Timeline`, temps écoulé |
| `src/application` | les cas d'usage (`usecases`) et les contrats dont ils ont besoin (ports) |
| `src/infra` | les outils concrets : fichier, mémoire, horloge (adapters) |
| `src/tests` | les tests, la fixture et le builder |
| `src/index.ts` | la ligne de commande, qui assemble le tout |

Les dépendances vont vers l'intérieur : `infra` → `application` → `domain`.

## Avancement

Un commit par leçon. Leçons **28 à 49** terminées.
