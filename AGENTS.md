# Lucidd : suivi mental et stats pour les sportifs amateurs

> Fichier de contexte unique du projet, lu par tous les agents de code (Claude Code via `CLAUDE.md`, Codex, Cursor…).
> Les blocs entre les marqueurs `nextjs-agent-*` en fin de fichier sont gérés par `next dev` : ne pas les modifier à la main.

**Problématique** : « Comment aider les sportifs amateurs à entraîner leur mental et à comprendre son impact sur leurs performances ? »

**Lucidd** est une PWA pour les équipes amateurs de sports collectifs, en club ou en association. Le joueur dit comment il se sent chaque jour, consulte ses stats, répond aux convocations et trouve des conseils adaptés à son ressenti. Le coach saisit les stats, gère les convocations et les présences, partage ses systèmes de jeu et voit la forme de son équipe, limitée à ce que chaque joueur accepte de partager.

Langue de l'interface et des contenus : français.

**Source de vérité produit** : le document de l'équipe « Fonctionnalités et roadmap de Lucidd » (09/12/2026), copié dans [docs/roadmap.md](docs/roadmap.md). Il remplace le Lean Canvas pour la liste des fonctionnalités. En cas de contradiction entre ce document, ce fichier ou les autres docs : signaler l'écart plutôt que de trancher seul.

**Spécifications détaillées** : [docs/cahier-des-charges-fonctionnel.md](docs/cahier-des-charges-fonctionnel.md) (exigences EF-xx, règles de gestion RG-xx). S'y référer par leur ID dans le code et les commits.

## Où on en est : le prototype du challenge (7 au 11 décembre 2026)

Le livrable de la semaine est un **prototype cliquable**, testé **jeudi après-midi** par au moins 5 testeurs (3 joueurs, 2 coachs). Il tourne sur **une équipe fictive de 12 joueurs**, avec **4 semaines** de stats, ressentis et présences déjà remplies. Il n'y a **pas de vrais comptes**.

Planning : mercredi, maquettes Figma, structure et données fictives ; **jeudi matin, prototype complet** ; jeudi après-midi, tests ; vendredi, résultats.

Toujours choisir **la solution la plus simple qui marche** d'ici jeudi matin. Pas d'abstraction anticipée, pas de fonctionnalité hors de la liste ci-dessous sans le demander. Ce qui sert au pilote mais pas au test de jeudi attend.

Les tests de jeudi mesurent : le **temps pour donner son ressenti** du jour, la **compréhension des pictogrammes sans lecture**, la part des testeurs qui **finissent chaque parcours sans aide**, et si le **coach nomme le joueur en difficulté en moins de 5 secondes**. Chaque écran doit servir ces mesures.

### À faire absolument

| Qui | Fonctionnalité | Cette semaine |
|---|---|---|
| Joueur | **Mes stats** | Stats pré-remplies, saisies par le coach. Vidéo jointe au match, sans analyse automatique |
| Joueur | **Ressenti du jour** | Voir « Ressenti ». 5 émojis, un champ texte, une note vocale sans transcription. Privé par défaut |
| Joueur | **Stats et retour collectifs** | Stats de l'équipe et message du coach au groupe |
| Joueur | **Présences** | Présent ou absent aux matchs et entraînements |
| Joueur | **Convocation** | Convoqué ou non au match, avec la justification du coach |
| Coach | **Saisie rapide des stats** | Par boutons, au bord du terrain ou depuis la feuille de match. Import de la vidéo du match. Ressenti d'après-match du coach |
| Coach | **Convocations** | Cases à cocher, justification pour les non-retenus |
| Coach | **Systèmes de jeu** | Schémas en image ou PDF, mis à disposition de l'équipe |
| Coach | **Santé de l'équipe** | Forme de chaque joueur, limitée à ce qu'il partage |
| Tous | **Calendrier des présences** | Matchs et entraînements de la semaine, avec les réponses |
| Tous | **Base de connaissances** | 10 à 15 fiches écrites par l'équipe, proposées selon le ressenti, dont nutrition et cycle menstruel |

### Si on a le temps

Graphique qui relie le ressenti et les stats d'un joueur ; transcription des notes vocales ; rappels avant les séances ; landing page avec inscription sur liste d'attente.

### Pas cette semaine

Vrais comptes, notifications, interface parent, analyse des gestes façon Kinovea, capteurs et montres, analyse vidéo automatique, vue club, et le reste de la [roadmap](docs/roadmap.md) : montrés dans la roadmap, pas dans le prototype.

## Stack

- **Next.js** (App Router) + TypeScript, en **PWA** : installable, mobile d'abord.
- **Prisma** + PostgreSQL. **Cette semaine**, l'équipe fictive est chargée par un **seed Prisma**. C'est un choix technique : le document d'équipe prévoyait un prototype sans base de données.
- **Démo en ligne : vrais comptes** (Better Auth), sans mode prototype ni équipe fictive (décision du 09/12/2026 au soir). Le **sélecteur de profil** et le seed ne servent qu'en local. Les sections de ce fichier qui parlent de profils et de données fictives sur la démo ne valent plus pour le VPS.
- Fichiers (vidéos, systèmes de jeu, notes vocales) sur **OVHcloud Object Storage** (S3), privé, accès par URL signée de courte durée.
- **Hébergement de la démo** : VPS OVHcloud de l'équipe, en Docker Compose (appli, PostgreSQL), derrière le Traefik déjà en place sur ce VPS. Données fictives uniquement : le VPS n'est pas couvert par la certification HDS d'OVHcloud.
- **Déploiement automatique** : un push sur `main` lance le déploiement de la démo sur le VPS. Ne pousser sur `main` que du code qui passe lint, types, tests et build.
- **Administration de la base, en local uniquement** : Prisma Studio (`npx prisma studio`) au quotidien, Adminer pour le SQL (service Docker Compose du profil `dev`, attaché à `127.0.0.1:8080`). **Ne jamais exposer Adminer ni Prisma Studio sur le VPS** : pour consulter la base du VPS, passer par un tunnel SSH (`ssh -L 5432:localhost:5432 …`), jamais par un port ouvert.
- Détail et justification : [docs/analyse-besoin-et-technos.md](docs/analyse-besoin-et-technos.md) et [docs/justification-stack.md](docs/justification-stack.md).

## Rôles

- **Joueur** : donne son ressenti, consulte ses stats et celles de l'équipe, répond présent ou absent, voit ses convocations, lit les systèmes de jeu et les fiches conseils. Il choisit ce qu'il partage avec son coach. Il ne saisit pas de stats.
- **Coach** : saisit les stats, importe la vidéo, gère les convocations, écrit au groupe, partage ses systèmes de jeu, donne son propre ressenti d'après-match. Il voit la forme de chaque joueur **uniquement pour ce que le joueur partage**.

## Ressenti

**Le ressenti est journalier** (décision du 09/12/2026, qui s'écarte du document d'équipe) : un seul par jour et par joueur, avec ou sans séance. Il remplace le ressenti avant et après la séance.

### Ce qu'on demande au joueur

| Moment | Contenu | Format |
|---|---|---|
| **Une fois par jour** | Fatigue, douleur, stress, motivation, sommeil | Une échelle de 5 émojis par critère, moins de 30 s |
| À chaque ressenti, en option | Un commentaire | Un champ texte court ou une note vocale (sans transcription cette semaine) |
| En option, pour les joueuses qui l'activent | Phase du cycle menstruel | Choix simple, **toujours privé par défaut** |

Le choix exact des émojis et l'enchaînement des écrans sont fixés par les maquettes Figma. Les pictogrammes doivent se comprendre **sans lire** (indicateur des tests).

### Partage avec le coach

**Par défaut, rien n'est partagé.** C'est une décision du 09/12/2026, qui s'écarte du document d'équipe (« par défaut une humeur globale ») : à reporter dans ce document. Le joueur active lui-même chaque catégorie :

| Catégorie | Ce que le coach voit si le joueur l'active |
|---|---|
| Humeur globale | Un résumé de son ressenti (un émoji), sans détail |
| Détail du ressenti | Fatigue, douleur, stress, motivation, sommeil |
| Commentaires | Les textes et les notes vocales |
| Cycle menstruel | La phase déclarée |

Un coach comme un joueur peut avoir **plusieurs équipes** (EF-05, EF-06). Le partage se choisit **équipe par équipe** : rejoindre une équipe ne partage rien avec son coach, et le ressenti du jour est visible du coach de chaque équipe à laquelle le joueur le partage.

Le joueur modifie ces choix à tout moment, avec un effet immédiat. Les données fictives doivent contenir des joueurs qui partagent, pour que le test du coach (« nommer le joueur en difficulté ») ait un sens.

### Conseils (base de connaissances)

- 10 à 15 fiches écrites par l'équipe : récupération, sommeil, stress, motivation, nutrition, cycle menstruel…
- Proposées selon le ressenti (ex. sommeil bas → fiche sommeil). La règle de choix est simple et visible : pas d'algorithme opaque.
- Des **conseils d'entraînement, jamais un avis médical**. Pour la douleur : conseiller d'en parler à un médecin ou un kiné si elle dure.
- Avant le pilote, les fiches sont relues par un psychologue du sport, un nutritionniste et une spécialiste du sport féminin.

## Stats

- Le coach saisit les stats **par boutons**, pendant ou après le match (feuille de match), sans revoir toute la vidéo. La vidéo du match est jointe au match, sans analyse automatique.
- Chaque type de stat a un **nom**, un **code court** et un **mode de mesure** :
  - `compteur` : on compte les occurrences (ex. bloc, faute) ;
  - `reussite` : chaque action est réussie ou ratée, ce qui donne un pourcentage de réussite (ex. attaque, réception, service).
- **Les types de stats décrivent des actions de jeu, jamais un état mental ou de santé.** Le ressenti a son propre parcours et ses propres règles de partage.
- Rien dans le code ne dépend d'un sport : les sports ne diffèrent que par leur **modèle de types de stats**, défini dans un fichier de configuration. L'équipe fictive utilise le modèle volley. La personnalisation des types par le coach attend le pilote.

| Sport | Types (mode) |
|---|---|
| Volley | Attaque (réussite), Réception (réussite), Service (réussite), Bloc (compteur), Faute (compteur) |
| Football | Tir cadré (réussite), Passe (réussite), Duel (réussite), But (compteur), Passe décisive (compteur), Récupération (compteur) |
| Basket | Tir à 2 pts (réussite), Tir à 3 pts (réussite), Lancer franc (réussite), Rebond (compteur), Passe décisive (compteur), Balle perdue (compteur) |
| Handball | Tir (réussite), Passe décisive (compteur), Arrêt (compteur), Perte de balle (compteur), Exclusion 2 min (compteur) |
| Rugby | Plaquage (réussite), Touche (réussite), Essai (compteur), Franchissement (compteur), Pénalité concédée (compteur) |

## Vidéo et fichiers

- La vidéo est **facultative** et réservée au coach. Envoi **direct** du navigateur vers le stockage (URL signée), jamais à travers le serveur Next.
- **Droit à l'image** : avant l'import, un écran rappelle d'informer les équipes et l'arbitre.
- Systèmes de jeu (image ou PDF) : visibles par toute l'équipe.
- Notes vocales : visibles par le joueur, et par le coach seulement si la catégorie « Commentaires » est partagée.

## Volets de données

| Volet | Données | Statut | Par défaut |
|---|---|---|---|
| Équipe | Calendrier, présences, convocations et justifications, message du coach, systèmes de jeu | Donnée personnelle | Visible dans l'équipe |
| Jeu | Stats saisies par le coach | Donnée personnelle (pas de santé) | Visible du joueur et du coach |
| Vidéo | Vidéos de match (images de personnes) | Donnée personnelle (image) | Coach uniquement |
| Ressenti | Fatigue, douleur, stress, motivation, sommeil, commentaires, notes vocales, cycle menstruel | **Donnée de santé** (le cycle menstruel est très sensible) | Privé |

## Règles produit (non négociables)

- **Rien n'est partagé avec le coach sans l'accord du joueur**, catégorie par catégorie. Le filtrage se fait **côté serveur**, même dans le prototype.
- **Données absentes ≠ zéro** : le coach voit « non partagé », jamais une note à zéro.
- **Moyenne d'équipe anonyme** : une tendance de l'équipe n'est affichée qu'à partir de 5 réponses, sans permettre d'identifier un joueur qui ne partage pas.
- **Filet de sécurité** : si le ressenti reste très bas plusieurs jours, ou si le joueur l'indique, afficher un message bienveillant et des ressources : 3114, médecin traitant, Mon soutien psy. Le coach n'est pas prévenu. Les ressources restent accessibles à tous.
- **Aucun diagnostic**, aucun mot médical (« dépression », « trouble », « anxiété », « blessure grave »…). L'appli constate, elle n'interprète pas.
- **Ton** : celui de l'entraînement, pas du soin. « Travailler son mental, ce n'est pas se soigner, c'est s'entraîner. » Phrases courtes, tutoiement.

## Données (RGPD)

Référence complète, rédigée par l'équipe cyber : [docs/rgpd-inventaire.md](docs/rgpd-inventaire.md). La lire avant d'ajouter un champ, un écran de consentement ou un partage de données.

- **Cette semaine, données fictives uniquement.** Aucune donnée réelle, même pendant les tests de jeudi : les testeurs utilisent les profils fictifs.
- **Minimisation** : chaque champ sert une fonction de la liste ci-dessus.
- **Le ressenti est une donnée de santé** (mentale et physique ; le cycle menstruel en est une très sensible) : stocké dans le schéma PostgreSQL `mental`, séparé et lié par un identifiant pseudonyme. Jamais dans les logs ni dans les URL.
- **Pour le pilote** (après le challenge) : consentement explicite sur un écran dédié avec preuve (date, version du texte), retrait aussi simple que l'accord, droits dans les paramètres (voir, exporter, supprimer), accord parental pour les moins de 18 ans, hébergeur certifié HDS dans l'UE, AIPD terminée.
- **Pas de réutilisation** des données ni des vidéos (entraînement d'IA, revente), pas d'outil de mesure d'audience tiers, à une exception : Umami Cloud (sans cookie), décidée le 09/12/2026. Aucune donnée de ressenti ne doit apparaître dans les URL.

## Règles git

Pour chaque fonctionnalité, correctif ou refacto :

1. **Créer une branche** depuis `main` à jour, nommée `type/nom-de-la-branche` en kebab-case :
   - `feat/` nouvelle fonctionnalité (ex. `feat/convocations`)
   - `fix/` correction de bug
   - `refacto/` refactorisation sans changement de comportement
   - `docs/` documentation, `chore/` configuration, dépendances, outillage
2. **Faire les modifications** sur cette branche, jamais directement sur `main`.
3. **Commiter** avec un message `type : description courte`, au présent (ex. `feat : convocations du coach (EF-30)`). Citer l'ID de l'exigence ou de la règle quand il y en a une.
4. **Rebaser sur `main`** : `git fetch` puis `git rebase origin/main` (ou `git rebase main` sans dépôt distant). Résoudre les conflits pendant le rebase.
5. **Merger la branche dans `main`** : `git checkout main` puis `git merge --ff-only type/nom-de-la-branche`. Grâce au rebase, l'historique reste linéaire. Supprimer ensuite la branche.

## Points ouverts

- **Cible principale** : joueurs ou entraîneurs (décision de l'équipe attendue le 10/12).
- **Partage par défaut** : le document d'équipe dit « humeur globale », la décision du 09/12 dit « rien ». À reporter dans le document d'équipe.
- **Base de données** : le document d'équipe prévoit un prototype sans base, le choix technique du 09/12 est un seed PostgreSQL.
- **Douleur** : réintroduite dans le ressenti alors que le suivi des blessures avait été abandonné le 08/12. Le mode blessure reste à trancher (V2 ou plus tard).
- **Validation des contenus** : questions du ressenti par un psychologue du sport, fiches nutrition et cycle menstruel par des spécialistes, modèles de stats par un coach de chaque sport.
- **Durée de conservation** des vidéos, des notes vocales et du ressenti, à fixer avant le pilote.
- **Cible 3** : préparateurs mentaux et psys.

## Consignes Next.js (gérées par `next dev`)

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
