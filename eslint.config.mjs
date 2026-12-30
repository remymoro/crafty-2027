import { builtinModules } from 'node:module';
import nx from '@nx/eslint-plugin';
import tseslint from 'typescript-eslint';

const sansNode = {
  regex: `^(node:.*|${builtinModules.join('|')})$`,
  message: "core n'utilise pas Node directement : passer par un port.",
};
const sansApplication = {
  group: ['**/application/**'],
  message: 'domain ne doit pas dépendre de application.',
};

// Les thèmes de core, et ceux qu'ils ont le droit d'utiliser. Il n'y a pas de boucle.
const THEMES = {
  users: [],
  authentication: ['users'],
  following: ['users'],
  messaging: ['users', 'following'],
};
const sansAutreTheme = (theme) => ({
  group: Object.keys(THEMES)
    .filter((other) => other !== theme && !THEMES[theme].includes(other))
    .map((other) => `**/${other}/**`),
  message: `${theme} peut seulement utiliser : ${THEMES[theme].join(', ') || 'aucun autre thème'}.`,
});

// ESLint ne vérifie ici qu'une chose : qui a le droit d'importer quoi.
// Les étiquettes (type:core, type:app…) sont dans le package.json de chaque projet.
export default [
  { ignores: ['**/node_modules', '**/generated', 'coverage', '**/dist', '**/.angular', '**/playwright-report', '**/test-results', '.nx'] },
  {
    files: ['**/*.ts'],
    languageOptions: { parser: tseslint.parser },
    plugins: { '@nx': nx },
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          allow: [],
          depConstraints: [
            {
              sourceTag: 'type:core',
              onlyDependOnLibsWithTags: ['type:core'],
              allowedExternalImports: [], // aucun paquet npm dans le cœur métier
            },
            {
              sourceTag: 'type:infra',
              onlyDependOnLibsWithTags: ['type:core', 'type:infra'],
              bannedExternalImports: ['@nestjs/*', 'fastify', 'commander'],
            },
            {
              sourceTag: 'type:shared',
              onlyDependOnLibsWithTags: ['type:core', 'type:infra', 'type:shared'],
              bannedExternalImports: ['@prisma/*', 'pg'],
            },
            {
              sourceTag: 'type:app',
              onlyDependOnLibsWithTags: ['type:core', 'type:infra', 'type:shared'],
              bannedExternalImports: ['@prisma/*', 'pg'],
            },
            {
              // Le site parle à l'API par HTTP : il n'importe rien du serveur.
              sourceTag: 'type:web',
              onlyDependOnLibsWithTags: ['type:web'],
              allowedExternalImports: ['@angular/*', 'rxjs'],
            },
            {
              sourceTag: 'type:test',
              onlyDependOnLibsWithTags: ['type:core', 'type:infra', 'type:shared'],
            },
          ],
        },
      ],
    },
  },
  {
    // Dans le site aussi, les cas d'usage ne connaissent ni Angular, ni HTTP.
    files: ['apps/web/src/app/*/application/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@angular/**', 'rxjs', '**/infrastructure/**', '**/presentation/**', '**/testing/**'],
              message: 'application ne connaît que ses ports.',
            },
          ],
        },
      ],
    },
  },
  // Nx voit les projets et les paquets npm, mais pas les modules de Node ni les dossiers.
  {
    files: ['libs/core/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [sansNode] }] },
  },
  {
    files: ['libs/core/src/domain/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [sansNode, sansApplication] }] },
  },
  ...Object.keys(THEMES).flatMap((theme) => [
    {
      files: [`libs/core/src/domain/${theme}/**/*.ts`],
      rules: {
        'no-restricted-imports': [
          'error',
          { patterns: [sansNode, sansApplication, sansAutreTheme(theme)] },
        ],
      },
    },
    {
      files: [`libs/core/src/application/${theme}/**/*.ts`],
      rules: {
        'no-restricted-imports': ['error', { patterns: [sansNode, sansAutreTheme(theme)] }],
      },
    },
  ]),
];
