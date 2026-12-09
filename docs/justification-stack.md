# Justification des choix techniques

> **Basé sur la v0.2 du cahier des charges (08/12/2026)** : les identifiants EF-xx et RG-xx cités ici renvoient à l'ancienne version. Le périmètre a changé le 09/12 (prototype Lucidd, voir [AGENTS.md](../AGENTS.md) et la [roadmap](roadmap.md)) : à mettre à jour.

**Projet** : appli stats et suivi mental pour sportifs amateurs
**Version** : 1.0, 08/12/2026
**Références** : [cahier des charges fonctionnel](cahier-des-charges-fonctionnel.md), [analyse du besoin et des technos](analyse-besoin-et-technos.md), [inventaire RGPD](rgpd-inventaire.md)

---

## 1. Les contraintes qui guident les choix

Chaque choix technique répond à au moins une de ces contraintes. Elles viennent du cahier des charges, du Lean Canvas et du cadre du challenge.

| # | Contrainte | Conséquence technique |
|---|---|---|
| C1 | **Délai : 1 semaine, 1 développeur** | Un seul langage, un seul projet, des briques connues et bien documentées. Rien à construire soi-même si une brique fiable existe |
| C2 | **Usage mobile, sans passer par les stores** | Une appli installable depuis le navigateur, qui marche sur Android et iPhone |
| C3 | **Données de santé** (suivi mental) | Consentement, données séparées et pseudonymisées, contrôle d'accès côté serveur, hébergeur certifié HDS avant toute donnée réelle |
| C4 | **Vidéos de match lourdes** (centaines de Mo) | Envoi direct du téléphone vers un stockage, sans passer par le serveur |
| C5 | **Hébergement en France ou dans l'UE** | Tous les services choisis doivent pouvoir tourner chez un hébergeur européen |
| C6 | **Portabilité** | Démo cette semaine sur un hébergement simple, puis passage chez un hébergeur HDS sans réécrire l'appli |
| C7 | **Budget étudiant** | Offres gratuites ou très peu chères pour la démo |

## 2. La stack retenue en un coup d'œil

| Besoin | Choix | Contraintes couvertes |
|---|---|---|
| Type d'application | **PWA** (application web installable) | C1, C2 |
| Framework | **Next.js** (App Router) + **TypeScript** | C1, C3 |
| Interface | **Tailwind CSS** + **shadcn/ui** + **Recharts** | C1, C2 |
| Base de données | **PostgreSQL** | C3, C5, C6 |
| Accès à la base | **Prisma** + **Zod** | C1, C3 |
| Authentification | **Better Auth** | C3, C5 |
| Stockage des vidéos | **OVHcloud Object Storage** (compatible S3, en France) | C4, C5, C6 |
| Hébergement de la démo | **VPS OVHcloud** de l'équipe (Docker Compose), données fictives | C1, C5, C7 |
| Hébergement réel | **Produits OVHcloud couverts par la certification HDS** | C3, C5 |
| Tests | **Vitest** sur les règles critiques | C3 |

## 3. Justification choix par choix

### 3.1 Une PWA plutôt qu'une application native

| Critère | PWA (Next.js) | Appli native (React Native, Flutter) |
|---|---|---|
| Nombre de projets à développer | 1 (web) | 1 mais avec les outils mobiles (Xcode, Android Studio) |
| Publication | Aucune : un lien suffit | Validation par l'App Store et Google Play (plusieurs jours) |
| Installation sur le téléphone | Oui, « Ajouter à l'écran d'accueil » | Oui, depuis le store |
| Accès aux capteurs et à Apple Santé | Non | Oui |
| Notifications | Oui sur Android ; sur iPhone seulement une fois installée | Oui |
| Faisable en 1 semaine par 1 dev | Oui | Risqué |

**Pourquoi la PWA** : impossible de publier dans les stores en une semaine, et l'appli n'a plus besoin des capteurs depuis l'abandon du suivi des blessures. Le suivi mental et la saisie des stats ne demandent qu'une interface et un serveur. La PWA est donc suffisante et beaucoup plus rapide.

**Limite acceptée** : les notifications sur iPhone ne marchent qu'une fois l'appli installée. Les rappels sont hors MVP, et un petit guide d'installation est prévu (EF-133).

### 3.2 Next.js et TypeScript

- **Un seul projet pour l'interface et le serveur** : les pages et le code serveur (Server Actions) vivent ensemble. Pas d'API séparée à écrire, ce qui fait gagner un temps précieux (C1).
- **Le code sensible reste côté serveur** : les règles de partage avec le coach sont appliquées dans du code qui ne part jamais dans le navigateur (`server-only`). C'est l'exigence principale du suivi mental (C3, RG-04).
- **TypeScript** évite toute une catégorie de bugs (champ oublié, mauvais type) sans écrire de tests en plus.
- **Écosystème** : c'est le framework React le plus utilisé et le mieux documenté, donc les réponses aux problèmes se trouvent vite.

**Alternatives écartées** : un front React + une API Express (deux projets à maintenir), Laravel (autre langage, moins adapté à une PWA mobile).

### 3.3 PostgreSQL plutôt que MariaDB

La veille de l'équipe hésitait entre plusieurs bases. Comparaison sur nos besoins :

| Critère | PostgreSQL | MariaDB | Base NoSQL (MongoDB, Firebase) |
|---|---|---|---|
| Relations équipe → séances → actions → joueurs | Oui | Oui | Mal adapté |
| Séparer les données mentales dans un **schéma** à part, dans la même base | Oui | Non : il faut une seconde base | Non |
| Offre managée chez les hébergeurs HDS français | Oui | Oui | Rare |
| Support par Prisma et Better Auth | Oui | Oui | Partiel |

**Pourquoi PostgreSQL** : il permet de ranger les données mentales (check-ins, avis) dans un schéma séparé, avec ses propres droits d'accès, tout en restant dans la même base. C'est la façon la plus simple de respecter la séparation demandée par le RGPD (C3). MariaDB ferait l'affaire, mais demanderait une seconde base de données à gérer. Les bases NoSQL se prêtent mal aux nombreuses relations de notre modèle.

### 3.4 Prisma et Zod

- **Prisma** décrit les tables dans un fichier de schéma lisible, génère les migrations et un client entièrement typé en TypeScript. C'est l'ORM le plus utilisé de l'écosystème Node.js, celui que le développeur maîtrise : c'est le critère décisif en une semaine (C1).
- **Prisma Studio** permet de consulter et corriger les données de démo sans écrire de requête.
- **Plusieurs schémas PostgreSQL** : Prisma sait répartir les tables entre le schéma public et le schéma des données mentales (option `multiSchema`, à activer selon la version utilisée) (C3).
- **Better Auth** fournit un adaptateur Prisma : les comptes utilisent le même outil que le reste.
- **Zod** valide chaque donnée reçue par le serveur : une note de check-in doit être entre 1 et 5, un commentaire ne doit pas dépasser 280 caractères. Aucune donnée n'est enregistrée sans être vérifiée.

**Alternative écartée** : Drizzle, plus léger et plus proche du SQL, mais moins connu du développeur. Le gain de légèreté ne compense pas le temps d'apprentissage sur une semaine.

### 3.5 Better Auth pour l'authentification

| Critère | Better Auth | Clerk, Auth0 | Supabase Auth |
|---|---|---|---|
| Où sont stockés les comptes | Dans **notre** base | Chez le prestataire (États-Unis) | Chez Supabase |
| Compatible avec un hébergeur HDS français | Oui | Non | Difficile |
| Coût | Gratuit | Payant au-delà d'un seuil | Lié à Supabase |

**Pourquoi Better Auth** : les comptes de joueurs, dont des mineurs, restent dans notre propre base, en Europe. Aucun prestataire américain ne voit qui utilise l'appli (C3, C5). Les mots de passe sont hachés automatiquement.

### 3.6 Stockage des vidéos compatible S3

- **Envoi direct** : le serveur donne au téléphone une adresse d'envoi valable quelques minutes, et la vidéo part directement vers le stockage. Le serveur ne reçoit jamais le fichier : il n'a ni à le stocker, ni à absorber des envois de plusieurs centaines de Mo (C4).
- **Accès privé** : les vidéos ne sont lisibles qu'avec une adresse signée de courte durée, réservée au coach.
- **Standard S3** : le même code marche chez OVHcloud ou tout autre fournisseur compatible. Changer d'hébergeur revient à changer une adresse dans la configuration (C6).
- La vidéo est **facultative** (EF-49) : l'appli marche aussi sans.

### 3.7 Hébergement en deux temps

| Phase | Hébergement | Pourquoi |
|---|---|---|
| **Démo (cette semaine)** | **VPS OVHcloud** de l'équipe : Docker Compose avec l'appli et PostgreSQL, derrière le Traefik du VPS (HTTPS automatique), + OVHcloud Object Storage | Déjà disponible, en France, sans coût en plus (C5, C7). Acceptable car **uniquement des données fictives** |
| **Pilote club et production** | **OVHcloud, produits couverts par la certification HDS** : instance Public Cloud, PostgreSQL managé, Object Storage | Obligatoire dès qu'il y a de vraies données de santé (C3) |

**Pourquoi un hébergeur HDS** : l'humeur, le stress et la confiance sont des données de santé mentale. Dès qu'un vrai joueur les saisit, elles doivent être hébergées chez un prestataire certifié HDS. Ce n'est pas à nous d'être certifiés, mais à notre hébergeur. OVHcloud est certifié HDS, mais **produit par produit** et sous conditions : option HDS à activer, support Business ou Enterprise, avenant santé au contrat. **Le VPS ne fait pas partie des produits couverts** : il sert uniquement à la démo. Pour le pilote, on passe sur les produits couverts (instances Public Cloud, base de données managée, Object Storage). Il faut aussi vérifier la certification sur la liste officielle de l'ANS.

**Comment on garantit le passage sans réécriture (C6)** :
- l'appli est empaquetée dans un conteneur Docker (sortie `standalone` de Next.js) ;
- la base est du PostgreSQL standard, configuré par une seule variable (`DATABASE_URL`) ;
- le stockage utilise l'API S3 standard ;
- aucun service propre à une plateforme n'est utilisé.

Le passage du VPS au pilote revient donc à relancer la même image Docker sur une instance Public Cloud, et à changer les adresses de la base et du stockage.

### 3.8 Vitest pour les tests

Pas le temps de tout tester en une semaine. Les tests se concentrent sur ce qui ne doit **jamais** casser :
- le coach ne voit que ce que le joueur partage (RG-04, RG-07) ;
- aucune donnée mentale n'est enregistrée sans consentement (RG-03) ;
- le moral de l'équipe n'apparaît qu'à partir de 5 réponses (RG-05) ;
- le calcul des stats (RG-01, RG-02) et le déclenchement du filet de sécurité (RG-06).

## 4. Ce qu'on a volontairement écarté

| Solution | Raison |
|---|---|
| Application native (React Native, Flutter) | Publication dans les stores impossible en une semaine, capteurs plus nécessaires |
| Supabase, Firebase | Rapides à démarrer, mais lient l'appli à leur plateforme et compliquent le passage vers un hébergeur HDS |
| Clerk, Auth0 | Comptes stockés chez un prestataire américain |
| MongoDB | Mal adapté aux relations du modèle de données |
| Outils de mesure d'audience (Google Analytics…) | Interdits par nos règles RGPD : pas de traçage des joueurs |
| Analyse automatique de la vidéo (IA) | Hors délai, et risque de traitement biométrique |

## 5. Risques techniques et parades

| Risque | Parade |
|---|---|
| Le développeur ne connaît pas une brique | Chaque brique a une alternative plus connue qui ne change rien au reste (Auth.js au lieu de Better Auth) |
| Le planning déborde | Ordre de coupe défini : formulaire de retours, constats mental et performance, graphiques, puis vidéo (la saisie sans vidéo suffit pour la démo) |
| Vidéo d'iPhone illisible sur Android | Le guide de tournage conseille le format le plus compatible |
| Coût de l'hébergement HDS pour le pilote | À chiffrer avant le pilote : instances Public Cloud, base managée et support Business chez OVHcloud |
| Le VPS est administré par l'équipe | Mises à jour de sécurité, pare-feu, SSH par clé, sauvegarde quotidienne de la base |
