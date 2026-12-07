# Analyse du besoin et choix techniques du MVP

> Base : le Lean Canvas du groupe (source de vérité), le `CLAUDE.md` et [rgpd-inventaire.md](rgpd-inventaire.md). Délai : 1 semaine. Contrainte posée : PWA avec Next.js.

## 1. Analyse du besoin

### Acteurs

| Acteur | Ce qu'il veut | Contrainte forte |
|---|---|---|
| Joueur (cible principale) | Voir sa progression (% de réussite par mois), éviter les surcharges, en moins de 30 s par jour | Garder le contrôle sur ce qu'il partage |
| Coach | Des stats d'équipe adaptées à sa façon de jouer, savoir qui est disponible, moins de temps à revoir la vidéo | Peu de temps, pas expert en santé |
| Parent (joueur mineur) | Donner ou refuser son accord | Accord requis sous 18 ans |
| Personnes filmées | Que leur image ne soit pas réutilisée | N'utilisent pas l'appli |
| Équipe cyber (et la CNIL) | Données de santé protégées, consentements prouvés | Consentement par volet, HDS avant le pilote |

### Récits utilisateurs du MVP

**Joueur**
- Je crée mon compte. Si j'ai moins de 18 ans, je renseigne l'e-mail d'un parent.
- Je rejoins l'équipe de mon coach avec un code. Sans équipe, je n'ai que le suivi de ma forme.
- Je vois les stats que mon coach a tirées de la vidéo, par match, et ma progression par mois.
- J'active ou non les volets physique et mental. Je fais mon check-in en 30 s et je note mon effort après chaque séance.
- Je suis prévenu en cas de surcharge, et je choisis ce que voit mon coach.
- J'exporte mes données ou je supprime mon compte.

**Coach**
- Je crée mon équipe et j'invite mes joueurs.
- Je choisis le sport de mon équipe et je pars de son modèle de stats, puis je crée mes propres types (nom, code court, compteur ou réussite).
- Je crée les matchs et les entraînements, j'importe la vidéo et je saisis les actions de chaque joueur. Je suis le seul à faire l'analyse vidéo.
- Je vois les stats de l'équipe et des joueurs, et l'état de forme de ceux qui le partagent.

### Exigences non fonctionnelles

| Exigence | Traduction concrète |
|---|---|
| Rapidité d'usage | Check-in ≤ 30 s, prise en main ≤ 5 min (tuto au premier lancement) |
| Saisie vidéo efficace | Codes courts, boutons gros, raccourcis clavier sur ordinateur, retour de 5 s en arrière |
| Vidéos lourdes | Envoi direct du téléphone vers le stockage, reprise possible, pas de passage par le serveur |
| Installation sans store | PWA installable (Android et iOS) |
| Confidentialité | Filtrage côté serveur, données de santé dans un schéma séparé et pseudonymisé, vidéos privées |
| Droit à l'image | Écran d'information avant l'import, vidéo supprimée après l'analyse |
| Portabilité de l'hébergement | Passer d'un hébergement de démo à un hébergeur HDS sans réécrire l'appli |
| Délai | 1 semaine : uniquement des briques connues et fiables |

### Règles de calcul (propositions à valider)

- **Stat en mode `compteur`** : nombre d'actions par match et par mois.
- **Stat en mode `reussite`** : réussies ÷ (réussies + ratées), par match et par mois. Afficher aussi le nombre de tentatives, sinon un 100 % sur 1 tentative fausse la lecture.
- **Charge d'une séance** = durée (ou durée du match) × effort ressenti (1 à 10).
- **Surcharge** : charge des 7 derniers jours > 1,5 × moyenne hebdomadaire des 4 semaines précédentes. Pas d'alerte avant 2 semaines d'historique.
- **« À surveiller »** si douleur ≥ 3, fatigue ≥ 4, surcharge, ou (volet mental) moyenne humeur, stress et confiance basse. Le joueur voit la raison.

### Modèle de données (esquisse)

```
Schéma public (pas de santé)
  user             id, email, mot_de_passe_hache, prenom, date_naissance, pseudo_id
  parental_consent user_id, email_parent, accorde_le, version_texte
  team             id, nom, sport (clé du modèle ou "autre"), code_invitation
  membership       user_id, team_id, role (coach | joueur), niveau_partage (rien | statut | detail)
  stat_type        id, team_id, nom, code, mode (compteur | reussite), ordre, archive
  session          id, team_id, type (entrainement | match), date, duree_min, adversaire, domicile
  video            id, session_id, cle_stockage, importee_par, importee_le, supprimee_le
  stat_event       id, session_id, player_id, stat_type_id, resultat (reussi | rate | null), temps_video_s, saisi_par
  consent          user_id, volet (physique | mental), version_texte, accorde_le, retire_le
  feedback         id, user_id, message, cree_le

Schéma sante (lié par pseudo_id uniquement)
  checkin_physique pseudo_id, date, fatigue, douleur, zone_douleur
  checkin_mental   pseudo_id, date, humeur, stress, confiance, sommeil
  effort           pseudo_id, session_id, rpe
```

Les stats ne sont pas stockées : elles se calculent à partir de `stat_event`. On peut donc corriger une action sans rien recalculer à la main.

Les **modèles de stats par sport** ne sont pas en base : ils vivent dans un fichier de configuration typé (`lib/stat-templates.ts`), validé par Zod au démarrage des tests. À la création d'une équipe, les types retenus sont copiés dans `stat_type`. Le code ne contient aucun `if (sport === ...)` : ajouter un sport = ajouter une entrée dans ce fichier.

## 2. Choix techniques

### Stack recommandée

| Besoin | Choix | Pourquoi | Alternative écartée |
|---|---|---|---|
| Framework | **Next.js** (App Router, Server Actions) + **TypeScript** | Imposé. Front et back dans un seul projet | — |
| PWA | **`app/manifest.ts`** natif + **Serwist** | Installable, interface mise en cache | `next-pwa` : plus maintenu |
| UI | **Tailwind CSS** + **shadcn/ui** | Composants accessibles, mobiles, rapides à assembler | Une librairie de composants lourde (MUI) |
| Graphiques | **Recharts** (via les composants chart de shadcn/ui) | Progression mensuelle, charge | — |
| Base de données | **PostgreSQL** | Standard, disponible chez les hébergeurs HDS, schémas séparés | NoSQL : se prête mal aux relations |
| ORM | **Drizzle ORM** | Proche du SQL, gère plusieurs schémas, migrations simples | Prisma : plus lourd en multi-schémas |
| Authentification | **Better Auth** (e-mail + mot de passe) | Auto-hébergée dans notre base | Clerk, Auth0 (données aux États-Unis), Supabase Auth (dépendance) |
| Stockage vidéo | **Stockage d'objets compatible S3** dans l'UE (ex. **Scaleway Object Storage**, Paris) + **AWS SDK S3** pour les URL signées | Envoi direct depuis le téléphone, accès privé, portable | Vercel Blob : lié à Vercel ; envoi via le serveur : limite de taille des requêtes |
| Envoi des vidéos | **Upload multipart** côté navigateur (URL signées par morceau) | Fichiers de plusieurs centaines de Mo, reprise en cas de coupure | Un envoi en une seule requête |
| Lecteur vidéo | Balise **`<video>`** native | `currentTime` donne le temps de l'action, aucune dépendance | Un lecteur tiers |
| Validation | **Zod** | Chaque entrée validée côté serveur | — |
| Accès aux données | **Couche d'accès** (`lib/dal/`) en `server-only` | Seul endroit qui lit le schéma santé et applique le partage | Des requêtes dispersées |
| Tests | **Vitest** sur les règles critiques | Partage, calcul des stats, charge, seuil de 5, filet de sécurité | Tests de bout en bout : hors délai |

### Hébergement : démo maintenant, HDS pour le pilote

| Phase | Hébergement | Pourquoi |
|---|---|---|
| **Démo (cette semaine)** | **Vercel** (région UE) + **Neon** Postgres (UE) + **Scaleway Object Storage** (Paris) | Déploiement rapide, offres gratuites ou peu chères. Acceptable avec des données fictives |
| **Pilote club et production** | Hébergeur **certifié HDS** en France (ex. **Scaleway** ou **OVHcloud**) : conteneur + Postgres managé + stockage d'objets | Obligatoire pour de vraies données de santé. Vérifier la certification et le périmètre des produits sur la liste de l'ANS |

Pour rester portable dès le premier jour :
- `output: "standalone"` et un `Dockerfile` ;
- du Postgres standard via `DATABASE_URL` ;
- du stockage via l'API S3 standard (point d'accès dans une variable d'environnement) ;
- pas d'API propre à Vercel (KV, Blob, Edge Config, Analytics).

### Ce qu'on ne prend pas

- **Analyse automatique de la vidéo** (vision par ordinateur) : hors délai, et elle pose la question de la biométrie.
- **Transcodage vidéo** : on lit le fichier tel quel. Risque : certaines vidéos d'iPhone (HEVC) ne se lisent pas sur tous les navigateurs Android. Parade pour le MVP : conseiller le format « le plus compatible » dans le guide de tournage.
- **Montres et capteurs** : une PWA ne lit ni Apple Santé ni les données de santé Android. Plus tard : appli native ou API des fabricants (Garmin, Polar).
- **Notifications push** (rappels du canvas) : sur iOS, elles ne marchent qu'une fois la PWA installée, et elles demandent un serveur d'envoi. Juste après le MVP.
- **Paiement** : hors MVP.
- **Supabase, Firebase** : ils lient l'appli à leur plateforme et compliquent le passage vers un hébergeur HDS.

## 3. Points de vigilance techniques

- **Filtrage côté serveur** : les vues coach passent toutes par la couche d'accès, qui renvoie « non partagé » pour chaque donnée de santé masquée.
- **Droits sur les stats et la vidéo** : seul le coach de l'équipe importe une vidéo, la lit, crée des types de stats et saisit ou corrige des actions. Le joueur lit uniquement ses propres stats. Contrôle côté serveur sur chaque action, pas seulement en masquant des boutons.
- **Types de stats** : un type déjà utilisé s'archive au lieu d'être supprimé, et son mode ne change plus.
- **Vidéo** : bucket privé, URL signées de quelques minutes, clé de stockage non devinable. Supprimer l'objet dans le stockage et pas seulement la ligne en base.
- **Retrait du consentement** : supprime les lignes du schéma santé pour ce `pseudo_id` et ce volet, dans une transaction.
- **Logs** : jamais de contenu de check-in, jamais de données de santé dans les URL.
- **Données fictives** : un script de seed crée une équipe de volley de démo (1 coach, 12 joueurs, modèle volley, 3 semaines de séances, actions saisies et check-ins), une deuxième équipe d'un autre sport pour montrer le multisport, et une courte vidéo de test.

## 4. Planning indicatif sur 5 jours de développement

| Jour | Contenu |
|---|---|
| J1 | Mise en place : Next, Tailwind, shadcn, Drizzle et Neon, Better Auth, schémas et migrations, seed, déploiement Vercel, manifeste PWA. Inscription avec date de naissance et accord parental |
| J2 | Équipe et choix du sport, invitation par code, rôles coach et joueur, modèles de stats par sport, types personnalisés, création des séances |
| J3 | Import vidéo direct vers le stockage, lecteur, saisie des actions horodatées, correction d'une action, suppression de la vidéo |
| J4 | Calcul et affichage des stats (par match, par mois, progression), consentements par volet, check-in, effort, charge, alerte de surcharge |
| J5 | Vue coach avec filtrage du partage, filet de sécurité, paramètres (partage, retrait, export, suppression), tuto, guide de tournage, formulaire de retours, tests Vitest |

Les 2 jours restants servent de marge et de recette sur téléphone. Le planning est serré : la vidéo (J3) est le plus gros risque.

## 5. Risques

| Risque | Parade |
|---|---|
| Le planning déborde | Couper dans cet ordre : graphiques (garder des tableaux), volet mental (garder le physique), upload multipart (limiter la taille pour la démo), formulaire de retours |
| Vidéo de mauvaise qualité ou illisible | Guide de tournage (angle, lumière, format compatible), correction manuelle des actions |
| Saisie trop longue pour le coach | Codes courts, boutons gros, saisie sans mettre la vidéo en pause |
| Fuite de données de santé ou de vidéos | Tests Vitest du partage d'abord, bucket privé, URL signées courtes |
| Type de stat utilisé pour des données de santé | Rappel dans l'écran de création. Les données de santé passent uniquement par le check-in |
| Accord parental non vérifié | Acceptable en démo avec des données fictives, à vérifier pour de vrai avant le pilote |
