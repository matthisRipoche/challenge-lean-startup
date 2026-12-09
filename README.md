# Lucidd

[![CI](https://github.com/matthisRipoche/challenge-lean-startup/actions/workflows/ci.yml/badge.svg)](https://github.com/matthisRipoche/challenge-lean-startup/actions/workflows/ci.yml)

PWA de suivi mental et de stats pour les équipes amateurs de sports collectifs : le joueur donne son ressenti avant et après chaque séance et choisit ce qu'il partage, le coach saisit les stats, gère convocations et présences et voit la forme de son équipe. Cette semaine : un prototype cliquable sur une équipe fictive. Projet du Challenge Lean Startup (My Digital School, décembre 2026).

Contexte complet du projet (produit, MVP, RGPD, stack, règles git) : [AGENTS.md](AGENTS.md).

## Prérequis

- **Node.js** 20 ou plus récent (testé avec Node 24) et **npm**
- **Docker** avec Docker Compose (pour PostgreSQL en local)

## Installation

```bash
git clone https://github.com/matthisRipoche/challenge-lean-startup.git
cd challenge-lean-startup
cp .env.example .env
npm install
```

`npm install` génère aussi le client Prisma (`prisma generate`).

## Lancer le projet

1. **Démarrer la base PostgreSQL** :

   ```bash
   npm run db:up
   ```

   Elle écoute sur `127.0.0.1:5433`, pour ne pas gêner un autre PostgreSQL local sur le 5432. Le port se change avec `DB_PORT` dans `.env` (et dans `DATABASE_URL`).

2. **Appliquer les migrations** :

   ```bash
   npm run db:migrate
   ```

3. **Lancer l'appli** :

   ```bash
   npm run dev
   ```

4. Ouvrir [http://localhost:3000](http://localhost:3000) : la page doit afficher **« Base connectée »**. La route [/api/health](http://localhost:3000/api/health) répond `200` si la base répond, `503` sinon.

## Commandes utiles

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production (sortie `standalone`) |
| `npm run lint` | ESLint |
| `npm run typecheck` | Génère les types des routes puis vérifie TypeScript |
| `npm test` | Tests Vitest |
| `npm run db:migrate` | Crée et applique une migration Prisma |
| `npm run db:studio` | Ouvre Prisma Studio |
| `npm run db:up` | Démarre la base PostgreSQL (Docker) |
| `npm run db:down` | Arrête la base (les données sont gardées dans un volume) |
| `npm run db:adminer` | Démarre Adminer sur le port 8080 |

## Consulter la base (en local uniquement)

- **Prisma Studio**, pour consulter et corriger les données : `npm run db:studio`.
- **Adminer**, pour le SQL (équivalent de phpMyAdmin) :

  ```bash
  npm run db:adminer
  ```

  puis [http://localhost:8080](http://localhost:8080) : système **PostgreSQL**, serveur **db**, identifiants de `.env`.

**Ne jamais exposer ces outils sur le VPS.** Pour consulter la base du VPS, passer par un tunnel SSH (`ssh -L 5432:localhost:5432 utilisateur@vps`) et utiliser les outils en local.

## Image de production (Docker)

Tous les fichiers Docker et de déploiement sont dans [deploy/](deploy/). Le [Dockerfile](deploy/Dockerfile) a deux cibles, à construire depuis la racine du dépôt :

```bash
# L'appli (sortie standalone de Next.js, utilisateur non root)
docker build -f deploy/Dockerfile -t mdsu-app .
# Les migrations Prisma, à lancer avant l'appli à chaque déploiement
docker build -f deploy/Dockerfile --target migrate -t mdsu-migrate .
```

```bash
docker run --rm -e DATABASE_URL=... mdsu-migrate
docker run -p 3000:3000 -e DATABASE_URL=... mdsu-app
```

Les secrets (`DATABASE_URL`…) sont passés au démarrage du conteneur, jamais copiés dans l'image (voir [deploy/Dockerfile.dockerignore](deploy/Dockerfile.dockerignore)).

## Organisation du code

```
prisma/
  schema.prisma        Modèle de données (schémas "public" et "mental")
  migrations/          Migrations SQL
src/
  app/                 Pages et routes (App Router)
  components/ui/       Composants shadcn/ui
  lib/db.ts            Client Prisma partagé (serveur uniquement)
  generated/prisma/    Client Prisma généré (non versionné)
deploy/                Docker (image, Compose de dev) et préparation du VPS
docs/                  Cahier des charges, analyse technique, RGPD, UML
```

Les données de santé (suivi mental) vont dans le schéma PostgreSQL `mental`, séparé du reste. Voir [docs/uml/classes.md](docs/uml/classes.md).

## Documentation

- [Fonctionnalités et roadmap](docs/roadmap.md) : référence produit
- [Cahier des charges fonctionnel](docs/cahier-des-charges-fonctionnel.md) : exigences EF-xx et règles RG-xx
- [Analyse du besoin et des technos](docs/analyse-besoin-et-technos.md)
- [Justification de la stack](docs/justification-stack.md)
- [Préparer le VPS OVH](deploy/vps/README.md)
- [Mettre en production](deploy/README.md)
- [Inventaire RGPD](docs/rgpd-inventaire.md)
- [Diagrammes UML](docs/uml/)

## Développer avec Claude Code

Le dépôt fournit un workflow de sous-agents, lancé avec `/feature <EF-xx, issue ou description>` :

1. **planner** (`.claude/agents/planner.md`) : lit le cahier des charges et le code, écrit un plan dans `docs/plans/`. On valide le plan avant la suite.
2. **dev** (`.claude/agents/dev.md`) : implémente le plan, sans écrire les tests ni commiter.
3. **testeur** (`.claude/agents/testeur.md`) : écrit les tests Vitest, lance lint, types, tests et build, vérifie les règles RGPD et renvoie les bugs au dev (3 allers-retours au plus).

Chaque agent charge ses skills, installés dans `.claude/skills/` et figés dans `skills-lock.json` :

| Agent | Skills |
|---|---|
| planner | `writing-plans` |
| dev | `vercel-react-best-practices`, `prisma-client-api`, `prisma-cli`, `better-auth-best-practices`, `shadcn`, `systematic-debugging` |
| testeur | `tdd`, `vitest`, `verification-before-completion` |

Mettre les skills à jour : `npx skills update -p`, puis relire le diff avant de commiter.

## Contribuer

Les tâches sont dans les [issues GitHub](https://github.com/matthisRipoche/challenge-lean-startup/issues), regroupées par milestone (installation, CI/CD, maquettage, développement).

Pour chaque tâche (détail dans [AGENTS.md](AGENTS.md#règles-git)) :

1. Créer une branche depuis `main` à jour : `feat/…`, `fix/…`, `refacto/…`, `docs/…` ou `chore/…`
2. Faire les modifications sur cette branche
3. Commiter avec un message `type : description courte`, en citant l'issue (ex. `feat : saisie des stats sans vidéo (#27)`)
4. Rebaser sur `main` : `git fetch` puis `git rebase origin/main`
5. Merger dans `main` en avance rapide : `git checkout main` puis `git merge --ff-only <branche>`

La CI (GitHub Actions) vérifie chaque push et chaque pull request : lint, types, tests, migrations sur une base vide et build.

**Données** : uniquement des données fictives tant que l'hébergement n'est pas certifié HDS.
