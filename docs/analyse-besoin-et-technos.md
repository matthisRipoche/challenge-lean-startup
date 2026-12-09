# Analyse du besoin et choix techniques du MVP

> **Basé sur la v0.2 du cahier des charges (08/12/2026)** : les identifiants EF-xx et RG-xx cités ici renvoient à l'ancienne version. Le périmètre a changé le 09/12 (prototype Lucidd, voir [AGENTS.md](../AGENTS.md) et la [roadmap](roadmap.md)) : à mettre à jour.

> Base : le Lean Canvas du groupe (source de vérité), le `AGENTS.md` et [rgpd-inventaire.md](rgpd-inventaire.md). Délai : 1 semaine. Contrainte posée : PWA avec Next.js.

## 1. Analyse du besoin

### Acteurs

| Acteur | Ce qu'il veut | Contrainte forte |
|---|---|---|
| Joueur (cible principale) | Voir sa progression (% de réussite par mois), suivre son mental et comprendre son lien avec ses performances, en moins de 30 s par jour | Rien de demandé sans son consentement, rien de partagé sans son accord |
| Coach | Des stats d'équipe adaptées à sa façon de jouer, savoir comment va son équipe, moins de temps à revoir la vidéo | Peu de temps, pas expert en préparation mentale |
| Parent (joueur mineur) | Donner ou refuser son accord | Accord requis sous 18 ans |
| Personnes filmées | Que leur image ne soit pas réutilisée | N'utilisent pas l'appli |
| Équipe cyber (et la CNIL) | Données mentales protégées, consentement et choix de partage prouvés | Consentement explicite, HDS avant le pilote |

### Récits utilisateurs du MVP

**Joueur**
- Je crée mon compte. Si j'ai moins de 18 ans, je renseigne l'e-mail d'un parent.
- Je rejoins l'équipe de mon coach avec un code. Sans équipe, je n'ai que le suivi mental.
- Je vois les stats que mon coach a tirées de la vidéo, par match, et ma progression par mois.
- J'accepte ou non le suivi mental. Si j'accepte, je choisis ce que mon coach peut voir : mon ressenti, mon avis sur mes matchs, mes commentaires.
- Avant une séance, je fais mon check-in en 30 s. Après un match, je donne mon avis en moins d'une minute.
- Je vois l'évolution de mon mental, et pour chaque match, mon état mental, mon avis et mes stats côte à côte.
- Je change mon partage quand je veux, je retire mon consentement, j'exporte mes données ou je supprime mon compte.

**Coach**
- Je crée mon équipe et j'invite mes joueurs.
- Je choisis le sport de mon équipe et je pars de son modèle de stats, puis je crée mes propres types (nom, code court, compteur ou réussite).
- Je crée les matchs et les entraînements. Je saisis les actions de chaque joueur, en regardant la vidéo importée ou directement sans vidéo. Je suis le seul à saisir les stats.
- Je vois les stats de l'équipe et des joueurs, le moral moyen de l'équipe, et le suivi mental de ceux qui le partagent.

### Exigences non fonctionnelles

| Exigence | Traduction concrète |
|---|---|
| Rapidité d'usage | Check-in ≤ 30 s, avis de match ≤ 1 min, prise en main ≤ 5 min (tuto au premier lancement) |
| Saisie vidéo efficace | Codes courts, boutons gros, raccourcis clavier sur ordinateur, retour de 5 s en arrière |
| Vidéos lourdes | Envoi direct du téléphone vers le stockage, reprise possible, pas de passage par le serveur |
| Installation sans store | PWA installable (Android et iOS) |
| Confidentialité | Filtrage côté serveur par catégorie de partage, données mentales dans un schéma séparé et pseudonymisé, vidéos privées |
| Droit à l'image | Écran d'information avant l'import, vidéo supprimée après l'analyse |
| Portabilité de l'hébergement | Passer d'un hébergement de démo à un hébergeur HDS sans réécrire l'appli |
| Délai | 1 semaine : uniquement des briques connues et fiables |

### Règles de calcul (propositions à valider)

- **Stat en mode `compteur`** : nombre d'actions par match et par mois.
- **Stat en mode `reussite`** : réussies ÷ (réussies + ratées), par match et par mois. Afficher aussi le nombre de tentatives, sinon un 100 % sur 1 tentative fausse la lecture.
- **Tendance** d'une réponse du check-in : moyenne des 7 derniers jours comparée aux 7 précédents. Écart ≥ 0,5 → en hausse ou en baisse, sinon stable.
- **Constats mental et performance** : à partir de 5 matchs avec check-in et stats, comparer la moyenne d'une stat selon qu'une réponse du check-in est haute (≥ 4) ou basse (≤ 2). Ce sont des constats, jamais une cause.
- **Moral moyen de l'équipe** : à partir de 5 réponses dans les 7 derniers jours.
- **Filet de sécurité** : 3 check-ins de suite avec une moyenne ≤ 2 (stress inversé), ou une réponse explicite « ça ne va pas ».

Détail dans les règles RG-xx du cahier des charges.

### Modèle de données (esquisse)

```
Schéma public (pas de santé)
  user             id, email, mot_de_passe_hache, prenom, date_naissance, pseudo_id
  parental_consent user_id, email_parent, accorde_le, version_texte
  team             id, nom, sport (clé du modèle ou "autre"), code_invitation
  membership       user_id, team_id, role (coach | joueur)
  stat_type        id, team_id, nom, code, mode (compteur | reussite), ordre, archive
  session          id, team_id, type (entrainement | match), debut, adversaire, domicile
  video            id, session_id, cle_stockage, importee_par, importee_le, supprimee_le
  stat_event       id, session_id, player_id, stat_type_id, resultat (reussi | rate | null), temps_video_s (null sans vidéo), saisi_par
  consent          user_id, version_texte, accorde_le, retire_le
  sharing          user_id, partage_ressenti, partage_avis, partage_commentaires (bool), modifie_le
  feedback         id, user_id, message, cree_le

Schéma mental (lié par pseudo_id uniquement)
  checkin          pseudo_id, date, humeur, stress, confiance, motivation, sommeil
  match_review     pseudo_id, session_id, note_perf, pression, concentration,
                   bien_marche, moins_bien_marche, masque_coach (bool)
```

Le choix de partage (`sharing`) est dans le schéma public : ce n'est pas une donnée mentale, et la couche d'accès en a besoin pour filtrer.

Les stats ne sont pas stockées : elles se calculent à partir de `stat_event`. On peut donc corriger une action sans rien recalculer à la main.

Les **modèles de stats par sport** ne sont pas en base : ils vivent dans un fichier de configuration typé (`lib/stat-templates.ts`), validé par Zod au démarrage des tests. À la création d'une équipe, les types retenus sont copiés dans `stat_type`. Le code ne contient aucun `if (sport === ...)` : ajouter un sport = ajouter une entrée dans ce fichier.

## 2. Choix techniques

### Stack recommandée

| Besoin | Choix | Pourquoi | Alternative écartée |
|---|---|---|---|
| Framework | **Next.js** (App Router, Server Actions) + **TypeScript** | Imposé. Front et back dans un seul projet | — |
| PWA | **`app/manifest.ts`** natif + **Serwist** | Installable, interface mise en cache | `next-pwa` : plus maintenu |
| UI | **Tailwind CSS** + **shadcn/ui** | Composants accessibles, mobiles, rapides à assembler | Une librairie de composants lourde (MUI) |
| Graphiques | **Recharts** (via les composants chart de shadcn/ui) | Progression mensuelle, évolution du mental | — |
| Base de données | **PostgreSQL** | Standard, disponible chez les hébergeurs HDS, schémas séparés | NoSQL : se prête mal aux relations |
| ORM | **Prisma** | Maîtrisé par le développeur, client typé, migrations, Prisma Studio, gère plusieurs schémas (`multiSchema`), adaptateur Better Auth | Drizzle : plus léger mais moins connu de l'équipe |
| Authentification | **Better Auth** (e-mail + mot de passe) | Auto-hébergée dans notre base | Clerk, Auth0 (données aux États-Unis), Supabase Auth (dépendance) |
| Stockage vidéo | **OVHcloud Object Storage** (compatible S3, en France) + **AWS SDK S3** pour les URL signées | Envoi direct depuis le téléphone, accès privé, portable | Vercel Blob : lié à Vercel ; envoi via le serveur : limite de taille des requêtes |
| Envoi des vidéos | **Upload multipart** côté navigateur (URL signées par morceau) | Fichiers de plusieurs centaines de Mo, reprise en cas de coupure | Un envoi en une seule requête |
| Lecteur vidéo | Balise **`<video>`** native | `currentTime` donne le temps de l'action, aucune dépendance | Un lecteur tiers |
| Validation | **Zod** | Chaque entrée validée côté serveur | — |
| Accès aux données | **Couche d'accès** (`lib/dal/`) en `server-only` | Seul endroit qui lit le schéma mental et applique le partage | Des requêtes dispersées |
| Tests | **Vitest** sur les règles critiques | Consentement, partage par catégorie, avis masqué, calcul des stats, tendance, seuil de 5, filet de sécurité | Tests de bout en bout : hors délai |

### Hébergement : démo maintenant, HDS pour le pilote

| Phase | Hébergement | Pourquoi |
|---|---|---|
| **Démo (cette semaine)** | **VPS OVHcloud de l'équipe** avec Docker Compose : l'appli Next.js et PostgreSQL, derrière le Traefik du VPS (HTTPS automatique) + **OVHcloud Object Storage** pour les vidéos | Déjà disponible, en France, sans coût en plus. Acceptable avec des données fictives |
| **Pilote club et production** | **OVHcloud, produits couverts par la certification HDS** : instance Public Cloud (même image Docker), base PostgreSQL managée (Managed Relational Database), Object Storage. Option HDS activée, support Business ou Enterprise, avenant santé signé | Obligatoire pour de vraies données de santé. Le VPS n'est **pas** dans la liste des produits HDS d'OVHcloud |

Pour rester portable dès le premier jour :
- `output: "standalone"` et un `Dockerfile` ;
- du Postgres standard via `DATABASE_URL` ;
- du stockage via l'API S3 standard (point d'accès dans une variable d'environnement) ;
- pas de service propre à une plateforme (pas de Vercel KV, Blob ou Analytics par exemple).

Sur le VPS, prévoir aussi : mises à jour de sécurité du système, pare-feu (seuls les ports 22, 80 et 443 ouverts), connexion SSH par clé uniquement, sauvegarde quotidienne de la base (`pg_dump`).

### Administration de la base (local uniquement)

PostgreSQL n'a pas de phpMyAdmin. Deux outils le remplacent, **uniquement sur le poste du développeur** :

| Outil | Usage | Mise en place |
|---|---|---|
| **Prisma Studio** | Consulter et corriger les données au quotidien | Fourni avec Prisma : `npx prisma studio` |
| **Adminer** | Requêtes SQL, structure des tables, export (le plus proche de phpMyAdmin) | Service du Docker Compose, profil `dev`, port attaché à `127.0.0.1` |

```yaml
  adminer:
    image: adminer:4.8.1
    ports:
      - "127.0.0.1:8080:8080"
    profiles: ["dev"]
```

Lancement : `npm run db:adminer` (fichier `deploy/docker-compose.dev.yml`), puis `http://localhost:8080`. Le profil `dev` n'est jamais activé sur le VPS.

**Règle** : aucune interface d'administration de la base n'est exposée sur le VPS. Elle donnerait accès à toutes les données, y compris les données mentales. Pour consulter la base du VPS, ouvrir un tunnel SSH depuis son poste (`ssh -L 5432:localhost:5432 utilisateur@vps`), puis utiliser Prisma Studio ou Adminer en local.

### Ce qu'on ne prend pas

- **Analyse automatique de la vidéo** (vision par ordinateur) : hors délai, et elle pose la question de la biométrie.
- **Transcodage vidéo** : on lit le fichier tel quel. Risque : certaines vidéos d'iPhone (HEVC) ne se lisent pas sur tous les navigateurs Android. Parade pour le MVP : conseiller le format « le plus compatible » dans le guide de tournage.
- **Notifications push** (rappels du canvas) : sur iOS, elles ne marchent qu'une fois la PWA installée, et elles demandent un serveur d'envoi. Juste après le MVP.
- **Paiement** : hors MVP.
- **Supabase, Firebase** : ils lient l'appli à leur plateforme et compliquent le passage vers un hébergeur HDS.

## 3. Points de vigilance techniques

- **Consentement** : la couche d'accès refuse toute écriture dans le schéma mental sans consentement en cours de validité.
- **Filtrage côté serveur** : les vues coach passent toutes par la couche d'accès, qui lit `sharing` et `masque_coach` et renvoie « non partagé » pour chaque donnée non partagée. Le composant client ne reçoit jamais la donnée masquée.
- **Droits sur les stats et la vidéo** : seul le coach de l'équipe importe une vidéo, la lit, crée des types de stats et saisit ou corrige des actions. Le joueur lit uniquement ses propres stats. Contrôle côté serveur sur chaque action, pas seulement en masquant des boutons.
- **Types de stats** : un type déjà utilisé s'archive au lieu d'être supprimé, et son mode ne change plus.
- **Vidéo** : bucket privé, URL signées de quelques minutes, clé de stockage non devinable. Supprimer l'objet dans le stockage et pas seulement la ligne en base.
- **Retrait du consentement** : supprime toutes les lignes du schéma mental pour ce `pseudo_id`, dans une transaction, et enregistre `retire_le`.
- **Logs** : jamais de contenu de check-in ni d'avis, jamais de données mentales dans les URL.
- **Données fictives** : un script de seed crée une équipe de volley de démo (1 coach, 12 joueurs aux choix de partage variés, modèle volley, 4 semaines de séances, actions saisies, check-ins et avis), une deuxième équipe d'un autre sport pour montrer le multisport, et une courte vidéo de test. Les données mentales du seed sont construites pour que les constats mental et performance (RG-13) aient quelque chose à montrer en démo.

## 4. Planning indicatif sur 5 jours de développement

| Jour | Contenu |
|---|---|
| J1 | Mise en place : Next, Tailwind, shadcn, Prisma et PostgreSQL, Better Auth, schémas et migrations, seed, déploiement sur le VPS (Docker Compose + Traefik), manifeste PWA. Inscription avec date de naissance et accord parental |
| J2 | Équipe et choix du sport, invitation par code, rôles coach et joueur, modèles de stats par sport, types personnalisés, création des séances |
| J3 | Saisie sans vidéo (grille joueurs × types), puis import vidéo direct vers le stockage, lecteur, saisie des actions horodatées, correction d'une action, suppression de la vidéo |
| J4 | Calcul et affichage des stats (par match, par mois, progression), consentement au suivi mental et choix du partage, check-in, avis sur le match |
| J5 | Suivi (évolution, fiche de match, constats), vue coach avec filtrage du partage, moral moyen, filet de sécurité, paramètres (partage, retrait, export, suppression), tuto, guide de tournage, tests Vitest |

Les 2 jours restants servent de marge et de recette sur téléphone. Le planning est serré : la vidéo (J3) est le plus gros risque.

## 5. Risques

| Risque | Parade |
|---|---|
| Le planning déborde | Couper dans cet ordre : formulaire de retours, constats mental et performance (garder la fiche de match), graphiques (garder des tableaux), upload multipart (limiter la taille pour la démo). En dernier recours, garder seulement la saisie sans vidéo |
| Vidéo de mauvaise qualité ou illisible | Guide de tournage (angle, lumière, format compatible), correction manuelle des actions |
| Saisie trop longue pour le coach | Codes courts, boutons gros, saisie sans mettre la vidéo en pause |
| Fuite de données mentales ou de vidéos | Tests Vitest du partage d'abord, bucket privé, URL signées courtes |
| Type de stat utilisé pour des données mentales | Rappel dans l'écran de création. Les données mentales passent uniquement par le suivi mental |
| Constats mal compris (« ton stress cause tes erreurs ») | Formulation en constats, seuils minimums (RG-13), page d'explication |
| Accord parental non vérifié | Acceptable en démo avec des données fictives, à vérifier pour de vrai avant le pilote |
