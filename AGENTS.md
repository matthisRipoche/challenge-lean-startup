# Appli stats et suivi mental pour sportifs amateurs

> Fichier de contexte unique du projet, lu par tous les agents de code (Claude Code via `CLAUDE.md`, Codex, Cursor…).
> Les blocs entre les marqueurs `nextjs-agent-*` en fin de fichier sont gérés par `next dev` : ne pas les modifier à la main.

**Problématique** : « Comment aider les sportifs amateurs à entraîner leur mental et à comprendre son impact sur leurs performances ? »

PWA **multisport** pour sportifs amateurs en club ou en association (sports collectifs, volley en priorité). Le coach saisit les stats de chaque joueur, en regardant la vidéo du match ou sans vidéo. Le joueur suit son état mental et donne son avis sur ses matchs, avec son consentement. Il voit le lien entre son mental et ses performances. Il choisit ce qu'il partage avec son coach.

Langue de l'interface et des contenus : français.

**Source de vérité produit** : le Lean Canvas du groupe (« Lean_Canvas_projet_sport », Google Slides). Exception : depuis le 08/12/2026, le **suivi mental remplace la gestion des blessures** (décision du groupe, à reporter dans le canvas). Pour le reste, en cas de contradiction avec ce fichier ou avec les docs, le canvas l'emporte : signaler l'écart plutôt que de trancher seul.

**Spécifications détaillées** : [docs/cahier-des-charges-fonctionnel.md](docs/cahier-des-charges-fonctionnel.md) (exigences EF-xx, règles de gestion RG-xx). S'y référer par leur ID dans le code et les commits.

## Stack

- **Next.js** (App Router) + TypeScript, en **PWA** : installable, mobile d'abord.
- **Prisma** + PostgreSQL, **Better Auth**, vidéos sur **OVHcloud Object Storage** (S3).
- **Hébergement de la démo** : VPS OVHcloud de l'équipe, en Docker Compose (appli, PostgreSQL), derrière le Traefik déjà en place sur ce VPS. Données fictives uniquement : le VPS n'est pas couvert par la certification HDS d'OVHcloud.
- **Administration de la base, en local uniquement** : Prisma Studio (`npx prisma studio`) au quotidien, Adminer pour le SQL (service Docker Compose du profil `dev`, attaché à `127.0.0.1:8080`). **Ne jamais exposer Adminer ni Prisma Studio sur le VPS** : pour consulter la base du VPS, passer par un tunnel SSH (`ssh -L 5432:localhost:5432 …`), jamais par un port ouvert.
- Détail et justification : [docs/analyse-besoin-et-technos.md](docs/analyse-besoin-et-technos.md) et [docs/justification-stack.md](docs/justification-stack.md).

## Rôles

- **Joueur** (cible principale) : consulte ses stats, fait son check-in mental, donne son avis sur ses matchs et gère son consentement et son partage. Il ne saisit pas de stats et n'importe pas de vidéo. Sans équipe, il n'a accès qu'au suivi mental : ses stats apparaissent quand il rejoint une équipe.
- **Coach** : crée une équipe, invite des joueurs par code, définit les types de stats et **est le seul à saisir les stats**, avec ou sans vidéo. Il ne voit le suivi mental d'un joueur que si celui-ci l'a partagé.

## Contrainte : MVP en 1 semaine

Toujours choisir la solution la plus simple qui marche. Pas d'abstraction anticipée, pas de fonctionnalité hors du périmètre ci-dessous sans le demander.

### Dans le MVP

1. **Comptes** : inscription avec date de naissance. Moins de 18 ans : accord parental requis (voir RGPD).
2. **Équipe** : le coach crée l'équipe, choisit son sport et invite par code.
3. **Types de stats personnalisés** : à la création de l'équipe, le coach part du modèle de son sport (ou d'aucun modèle). Il crée ensuite, renomme, réordonne et archive librement les types de stats de son équipe.
4. **Séances et saisie des stats** : le coach crée les matchs (date, adversaire, domicile ou extérieur) et les entraînements (date). Pour un match, il saisit les actions de chaque joueur, de deux façons : en regardant la vidéo importée dans l'appli, ou directement sans vidéo.
5. **Stats** : totaux et pourcentage de réussite par type, par match et par mois, avec la progression visible. Le joueur voit les siennes, le coach celles de toute l'équipe.
6. **Consentement au suivi mental**, puis **choix du partage avec le coach** (voir « Suivi mental »).
7. **Check-in mental** de 30 s, proposé avant chaque séance.
8. **Avis sur mon match** : après chaque match, le joueur note sa performance et dit comment il s'est senti.
9. **Suivi** : évolution du mental dans le temps, et pour chaque match, l'état mental, l'avis du joueur et les stats côte à côte.
10. **Vue coach** : stats de l'équipe, suivi mental des joueurs qui le partagent, moral moyen anonyme de l'équipe.
11. **Filet de sécurité**, droits RGPD dans les paramètres.
12. **Tuto au premier lancement** (prise en main en moins de 5 min), **guide pour filmer un match**, **formulaire de retours** dans l'appli.

### Hors MVP (plus tard)

Exercices mentaux audio, partage avec un préparateur mental ou un psychologue du sport, rappels (notifications push), paiement et abonnements, analyse en direct (exclue par le canvas), analyse automatique de la vidéo. Suivi des blessures, de la charge et de la condition physique : abandonnés.

## Types de stats personnalisés

Chaque type de stat appartient à une équipe et a :

- un **nom** (ex. « Attaque ») et un **code court** pour la saisie rapide (ex. « ATT ») ;
- un **mode de mesure** :
  - `compteur` : on compte les occurrences (ex. fautes de filet) ;
  - `reussite` : chaque action est réussie ou ratée, ce qui donne un pourcentage de réussite (ex. attaque, réception, service) ;
- un **ordre d'affichage** et un état **actif ou archivé**.

Règles :

- Un type déjà utilisé ne se supprime pas : il s'archive, pour garder l'historique. On peut le renommer, mais pas changer son mode.
- Les stats relèvent du **volet jeu** : ce ne sont pas des données de santé, et le coach de l'équipe les voit.
- **Les types de stats décrivent des actions de jeu, jamais un état mental ou de santé** (pas de « stress », « confiance », « blessure »). Ces données passent uniquement par le suivi mental, qui a son consentement. Afficher ce rappel dans l'écran de création.

### Modèles par sport

L'appli est multisport : rien dans le code ne doit dépendre d'un sport précis. Les sports ne diffèrent que par leur modèle de types de stats.

- Les modèles sont définis **dans le code** (un fichier de configuration), pas en base.
- À la création de l'équipe, les types du modèle choisi sont **copiés** dans l'équipe. Ils deviennent des types ordinaires que le coach modifie librement. Changer un modèle plus tard ne touche pas les équipes existantes.
- Ajouter un sport = ajouter un modèle dans la configuration, sans autre changement de code.
- Option « Autre sport » : aucun modèle, le coach crée ses types lui-même.

Modèles du MVP (propositions à valider par des coachs de chaque sport) :

| Sport | Types (mode) |
|---|---|
| Volley | Attaque (réussite), Réception (réussite), Service (réussite), Bloc (compteur), Faute (compteur) |
| Football | Tir cadré (réussite), Passe (réussite), Duel (réussite), But (compteur), Passe décisive (compteur), Récupération (compteur) |
| Basket | Tir à 2 pts (réussite), Tir à 3 pts (réussite), Lancer franc (réussite), Rebond (compteur), Passe décisive (compteur), Balle perdue (compteur) |
| Handball | Tir (réussite), Passe décisive (compteur), Arrêt (compteur), Perte de balle (compteur), Exclusion 2 min (compteur) |
| Rugby | Plaquage (réussite), Touche (réussite), Essai (compteur), Franchissement (compteur), Pénalité concédée (compteur) |

## Saisie des stats et vidéo

- **La vidéo est facultative.** Sans vidéo, le coach saisit les stats sur une grille joueurs × types de stats, pendant ou après le match : un tap sur « + » (compteur) ou sur « réussi / raté » (réussite) crée une action, sans temps de vidéo. Les stats calculées sont les mêmes qu'avec la vidéo.
- Avec la vidéo : import depuis le téléphone, envoi **direct** vers un stockage d'objets dans l'UE (URL signée), jamais en passant par le serveur Next.
- Saisie : pendant la lecture, choisir le joueur, le type de stat et le résultat (pour le mode `reussite`). L'action est enregistrée avec le temps de la vidéo.
- **Seul le coach** saisit les stats et importe, regarde et analyse la vidéo. Le joueur ne voit que les stats qui en sortent, une fois que le coach a marqué la saisie comme terminée.
- **Droit à l'image** : avant l'import, un écran rappelle d'informer les équipes et l'arbitre. La vidéo n'est visible que par le coach qui l'a importée. Elle est **supprimée après l'analyse** (bouton « saisie terminée », ou automatiquement après une durée à fixer) : seules les stats restent.
- Une vidéo de mauvaise qualité donne des stats fausses : la correction manuelle d'une action saisie doit rester possible.

## Suivi mental

### Ce qu'on demande au joueur

| Moment | Questions | Format |
|---|---|---|
| **Check-in** (avant chaque séance, 1 fois par jour au maximum) | Humeur, stress, confiance, motivation, sommeil | Échelles de 1 à 5, moins de 30 s |
| **Avis sur mon match** (après chaque match) | Note de ma performance ; comment je me suis senti pendant le match (pression, concentration) ; ce qui a bien marché ; ce qui a moins bien marché | Note de 1 à 5, échelles de 1 à 5, 2 champs de texte courts et facultatifs |

Le check-in peut aussi être fait sans séance prévue, depuis l'accueil.

### Consentement, puis partage

1. **Consentement** : avant la première question, un écran dédié explique ce qui est collecté, pourquoi, qui peut le voir et combien de temps c'est gardé. Le joueur l'accepte par une action positive (pas de case précochée). Sans ce consentement, aucune question n'est posée : le joueur garde ses stats.
2. **Partage avec le coach** : juste après, le joueur choisit pour chaque catégorie si son coach peut la voir. Par défaut, rien n'est partagé.

| Catégorie | Contenu partagé si le joueur accepte |
|---|---|
| Mon ressenti (check-in) | Les réponses aux check-ins et leur évolution |
| Mon avis sur mes matchs | La note de performance et le ressenti pendant le match |
| Mes commentaires écrits | Les textes « ce qui a bien marché / moins bien marché » |

Le joueur peut modifier ces choix à tout moment dans les paramètres, avec un effet immédiat. Il peut aussi masquer un avis précis au coach.

### Ce que le joueur voit

- Son évolution mentale dans le temps.
- Pour chaque match : son check-in d'avant-match, son avis et les stats saisies par le coach, côte à côte.
- Le lien entre mental et performance, présenté simplement (ex. « tes 3 meilleurs matchs en réception, ta confiance d'avant-match était à 4 ou plus »). Uniquement des constats, jamais d'interprétation psychologique.

## Volets de données

| Volet | Données | Base | Par défaut |
|---|---|---|---|
| Jeu | Équipe, séances, actions saisies, stats | CGU (pas de donnée de santé) | Actif |
| Vidéo | Vidéos de match (images de personnes) | Information et engagement avant l'import | Actif à l'import |
| Mental | Check-ins, avis sur les matchs, commentaires | Consentement explicite dédié (donnée de santé) | Désactivé |

## Règles produit (non négociables)

- **Rien n'est demandé sans consentement**, et **rien n'est partagé avec le coach sans l'accord du joueur**, catégorie par catégorie. Le filtrage se fait **côté serveur**.
- **Le coach voit toujours** le volet jeu de son équipe. Il ne voit le volet mental que pour les catégories partagées.
- **Données absentes ≠ zéro** : le coach voit « non partagé », jamais une note à zéro.
- **Moral de l'équipe uniquement en moyenne**, sur les joueurs qui ont consenti au suivi mental, à partir de 5 réponses. L'écran de consentement mentionne cet usage anonyme.
- **Filet de sécurité** : si les réponses restent très basses plusieurs jours, ou si le joueur l'indique, afficher un message bienveillant et des ressources : 3114, médecin traitant, Mon soutien psy. Le coach n'est pas prévenu, même si le joueur partage ses check-ins. Les ressources restent accessibles à tous depuis les paramètres.
- **Aucun diagnostic**, aucun mot médical (« dépression », « trouble », « anxiété »). L'appli constate, elle n'interprète pas.
- **Ton** : celui de l'entraînement, pas du soin. « Travailler son mental, ce n'est pas se soigner, c'est s'entraîner. » Phrases courtes, tutoiement.

## Données (RGPD)

Référence complète, rédigée par l'équipe cyber : [docs/rgpd-inventaire.md](docs/rgpd-inventaire.md). La lire avant d'ajouter un champ, un écran de consentement ou un partage de données.

Règles à appliquer dans le code du MVP :

- **Minimisation** : chaque champ collecté sert une fonction du MVP.
- **Le volet mental est une donnée de santé** : consentement explicite sur un écran dédié, distinct des CGU, avec la preuve conservée (date, version du texte). Le choix de partage avec le coach est enregistré à part, avec sa date.
- **Retrait aussi simple que l'accord**, depuis les paramètres. Il supprime toutes les données du volet mental.
- **Droits dans les paramètres** : voir ses données, les exporter et supprimer son compte.
- **Mineurs** : accord parental pour les moins de 18 ans (choix du canvas, plus strict que le seuil légal de 15 ans cité par le document cyber). Pour le MVP : saisie de l'e-mail d'un parent et accord enregistré. La vérification réelle de l'identité du parent est à prévoir avant le pilote.
- **Sécurité** : mots de passe hachés, HTTPS, données mentales dans un schéma séparé et liées par un identifiant pseudonyme, pas de données mentales dans les logs ni les URL, vidéos dans un stockage privé (accès par URL signée de courte durée).
- **Pas de réutilisation** des données ni des vidéos (entraînement d'IA, revente), pas d'outil de mesure d'audience tiers.
- **Données réelles** : la semaine de MVP sert de démo avec des données fictives. Le **pilote club** prévu par le canvas utilisera de vraies données : il demande un hébergeur certifié HDS dans l'UE et l'AIPD terminée.

## Règles git

Pour chaque fonctionnalité, correctif ou refacto :

1. **Créer une branche** depuis `main` à jour, nommée `type/nom-de-la-branche` en kebab-case :
   - `feat/` nouvelle fonctionnalité (ex. `feat/types-de-stats`)
   - `fix/` correction de bug
   - `refacto/` refactorisation sans changement de comportement
   - `docs/` documentation, `chore/` configuration, dépendances, outillage
2. **Faire les modifications** sur cette branche, jamais directement sur `main`.
3. **Commiter** avec un message `type : description courte`, au présent (ex. `feat : création des types de stats (EF-21)`). Citer l'ID de l'exigence ou de la règle quand il y en a une.
4. **Rebaser sur `main`** : `git fetch` puis `git rebase origin/main` (ou `git rebase main` sans dépôt distant). Résoudre les conflits pendant le rebase.
5. **Merger la branche dans `main`** : `git checkout main` puis `git merge --ff-only type/nom-de-la-branche`. Grâce au rebase, l'historique reste linéaire. Supprimer ensuite la branche.

## Points ouverts

- **Canvas** : y reporter le passage de la prévention des blessures au suivi mental.
- **Questions du suivi mental** : faire valider les questions et leur formulation par un préparateur mental ou un psychologue du sport.
- **Modèles de stats** : faire valider le contenu de chaque modèle par un coach du sport.
- **Durée de conservation** des vidéos avant suppression automatique, et des données mentales.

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
