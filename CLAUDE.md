# Appli stats et prévention des blessures pour sportifs amateurs

PWA **multisport** pour sportifs amateurs en club ou en association (sports collectifs, volley en priorité). Le coach importe la vidéo des matchs et en tire les stats de chaque joueur. Le joueur suit sa progression et sa condition physique et mentale, pour éviter les surcharges et les blessures. Le coach (et plus tard un kiné ou un médecin du sport) accède à ce que le joueur choisit de partager sur sa santé.

Langue de l'interface et des contenus : français.

**Source de vérité produit** : le Lean Canvas du groupe (« Lean_Canvas_projet_sport », Google Slides). En cas de contradiction avec ce fichier ou avec les docs, le canvas l'emporte : signaler l'écart plutôt que de trancher seul.

**Spécifications détaillées** : [docs/cahier-des-charges-fonctionnel.md](docs/cahier-des-charges-fonctionnel.md) (exigences EF-xx, règles de gestion RG-xx). S'y référer par leur ID dans le code et les commits.

## Stack

- **Next.js** (App Router) + TypeScript, en **PWA** : installable, mobile d'abord.
- Détail et justification : [docs/analyse-besoin-et-technos.md](docs/analyse-besoin-et-technos.md).

## Rôles

- **Joueur** (cible principale) : consulte ses stats et sa progression, fait son check-in et gère son partage. Il ne saisit pas de stats et n'importe pas de vidéo. Sans équipe, il n'a accès qu'au suivi de sa forme : ses stats apparaissent quand il rejoint une équipe.
- **Coach** : crée une équipe, invite des joueurs par code, définit les types de stats, importe les vidéos et **fait seul l'analyse vidéo**.
- **Kiné, médecin du sport** : accès choisi par le joueur. Hors MVP.

## Contrainte : MVP en 1 semaine

Toujours choisir la solution la plus simple qui marche. Pas d'abstraction anticipée, pas de fonctionnalité hors du périmètre ci-dessous sans le demander.

### Dans le MVP

1. **Comptes** : inscription avec date de naissance. Moins de 18 ans : accord parental requis (voir RGPD).
2. **Équipe** : le coach crée l'équipe, choisit son sport et invite par code.
3. **Types de stats personnalisés** : à la création de l'équipe, le coach part du modèle de son sport (ou d'aucun modèle). Il crée ensuite, renomme, réordonne et archive librement les types de stats de son équipe.
4. **Matchs et vidéo** (coach) : créer un match (date, adversaire, domicile ou extérieur), importer la vidéo, puis la regarder dans l'appli en saisissant les actions horodatées de chaque joueur.
5. **Stats** : totaux et pourcentage de réussite par type, par match et par mois, avec la progression visible. Le joueur voit les siennes, le coach celles de toute l'équipe.
6. **Ressenti** : check-in de 30 s (volets physique et mental), effort ressenti après chaque séance ou match, charge, alerte de surcharge.
7. **Partage avec le coach**, consentements, filet de sécurité minimal, droits RGPD dans les paramètres.
8. **Tuto au premier lancement** (prise en main en moins de 5 min), **guide pour filmer un match**, **formulaire de retours** dans l'appli.

### Hors MVP (plus tard)

Accès kiné et médecin, rappels (notifications push), montres et capteurs (impossibles à lire depuis une PWA : il faudra une appli native ou les API des fabricants), exercices mentaux audio, paiement et abonnements, analyse en direct (exclue par le canvas), analyse automatique de la vidéo.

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
- **Les types de stats décrivent des actions de jeu, jamais un état de santé** (pas de « douleur », « blessure », « fatigue »). Les données de santé passent uniquement par le check-in, qui a ses consentements. Afficher ce rappel dans l'écran de création.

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

## Vidéo

- Import depuis le téléphone, envoi **direct** vers un stockage d'objets dans l'UE (URL signée), jamais en passant par le serveur Next.
- Saisie : pendant la lecture, choisir le joueur, le type de stat et le résultat (pour le mode `reussite`). L'action est enregistrée avec le temps de la vidéo.
- **Seul le coach** importe, regarde et analyse la vidéo. Les stats arrivent « quelques jours après le match », au rythme de sa saisie manuelle. Le joueur ne voit que les stats qui en sortent.
- **Droit à l'image** : avant l'import, un écran rappelle d'informer les équipes et l'arbitre. La vidéo n'est visible que par le coach qui l'a importée. Elle est **supprimée après l'analyse** (bouton « analyse terminée », ou automatiquement après une durée à fixer) : seules les stats restent.
- Une vidéo de mauvaise qualité donne des stats fausses : la correction manuelle d'une action saisie doit rester possible.

## Volets de données

| Volet | Données | Consentement | Par défaut |
|---|---|---|---|
| Jeu | Matchs, présence, actions saisies, stats | CGU (pas de donnée de santé) | Actif |
| Vidéo | Vidéos de match (images de personnes) | Information et engagement avant l'import | Actif à l'import |
| Santé physique | Fatigue, douleur et zone, effort ressenti, charge | Consentement explicite dédié | Désactivé |
| Santé mentale | Humeur, stress, confiance, sommeil | Consentement explicite dédié | Désactivé |

- Sans aucun volet de santé, le joueur garde les matchs, la vidéo et ses stats.
- **Charge** = durée de la séance (ou du match) × effort ressenti (1 à 10). L'alerte de surcharge et la forme du jour se calculent à partir des volets activés.

## Règles produit (non négociables)

- **Le joueur choisit ce que voit son coach** pour la santé, à trois niveaux : rien / « disponible ou à surveiller » / détail. Modifiable à tout moment. Le filtrage se fait **côté serveur**.
- **Le coach voit toujours** le volet jeu de son équipe. **Ce qui suit le niveau de partage** : la charge, l'alerte de surcharge, le statut « disponible ou à surveiller » et le détail des check-ins.
- **Données absentes ≠ zéro** : le coach voit « non partagé », jamais une charge ou un score à zéro.
- **Moral de l'équipe uniquement en moyenne**, sur les joueurs qui ont activé le volet mental, à partir de 5 réponses.
- **Filet de sécurité** (volet mental) : si les réponses restent très basses plusieurs jours, ou si le joueur l'indique, afficher un message bienveillant et des ressources : 3114, médecin traitant, Mon soutien psy. Le coach n'est pas prévenu. Les ressources restent accessibles à tous depuis les paramètres.
- **Aucun diagnostic**, aucun mot médical. En cas de douleur, conseiller de consulter un professionnel de santé. Les conseils santé seront validés par un kiné ou un médecin du sport.
- **Ton** : celui de l'entraînement. Phrases courtes, tutoiement.

## Données (RGPD)

Référence complète, rédigée par l'équipe cyber : [docs/rgpd-inventaire.md](docs/rgpd-inventaire.md). La lire avant d'ajouter un champ, un écran de consentement ou un partage de données.

Règles à appliquer dans le code du MVP :

- **Minimisation** : chaque champ collecté sert une fonction du MVP.
- **Consentement séparé par volet de santé** : un écran dédié, distinct des CGU, sans case précochée, avec la preuve conservée (date, version du texte).
- **Retrait aussi simple que l'accord**, depuis les paramètres. Il supprime les données du volet concerné.
- **Droits dans les paramètres** : voir ses données, les exporter et supprimer son compte.
- **Mineurs** : accord parental pour les moins de 18 ans (choix du canvas, plus strict que le seuil légal de 15 ans cité par le document cyber). Pour le MVP : saisie de l'e-mail d'un parent et accord enregistré. La vérification réelle de l'identité du parent est à prévoir avant le pilote.
- **Statut « à surveiller » = profilage** : expliquer au joueur comment il est calculé. Jamais de décision automatique.
- **Sécurité** : mots de passe hachés, HTTPS, données de santé dans un schéma séparé et liées par un identifiant pseudonyme, pas de données de santé dans les logs ni les URL, vidéos dans un stockage privé (accès par URL signée de courte durée).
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

- **Modèles de stats** : faire valider le contenu de chaque modèle par un coach du sport.
- **Durée de conservation** des vidéos avant suppression automatique.
