# Appli de suivi de forme pour clubs amateurs

PWA qui aide les équipes amateurs (sports collectifs) à prévenir les blessures en suivant la forme physique et mentale des joueurs. Deux rôles : **joueur** et **entraîneur**.

Langue de l'interface et des contenus : français.

## Stack

- **Next.js** (App Router) + TypeScript, en **PWA** : installable, mobile d'abord, utilisable d'une main en quelques secondes.
- Pas de capteur ni d'intégration montre dans le MVP.

## Contrainte : MVP en 1 semaine

Toujours choisir la solution la plus simple qui marche. Pas d'abstraction anticipée, pas de fonctionnalité hors du périmètre ci-dessous sans le demander.

### Dans le MVP

1. **Comptes et équipe** : un coach crée une équipe et invite ses joueurs (lien ou code).
2. **Check-in de 30 s** : humeur, stress, confiance, sommeil, fatigue, douleur, notés de 1 à 5 (zone du corps si douleur).
3. **Effort ressenti** après la séance ou le match : 1 tap, de 1 à 10.
4. **Charge** = durée (ou minutes jouées) × effort ressenti. Alerte en cas de pic sur la semaine.
5. **Matchs** : le coach crée un match (date, adversaire, domicile ou extérieur), saisit le temps de jeu par joueur et le statut titulaire ou remplaçant. Stats simples optionnelles (buts, passes décisives, cartons).
6. **Forme du jour** côté joueur, avec une explication simple.
7. **Exercices mentaux audio** : quelques exercices de 3 à 5 min (respiration, recentrage d'avant-match, visualisation). L'appli en propose un selon le check-in.
8. **Vue coach** : joueurs « disponible » ou « à surveiller », moral moyen anonyme de l'équipe, charge et minutes par joueur.
9. **Réglages de partage** et **filet de sécurité** (voir les règles).

### Hors MVP (plus tard)

Journal privé, mode blessure complet, routine d'avant-match personnalisée, mini-guides coach, capteurs (FC, HRV), espace préparateur mental, stats avancées.

## Règles produit (non négociables)

- **Le joueur choisit ce que voit son coach**, à trois niveaux : rien / « disponible ou à surveiller » / détail physique et mental. Modifiable à tout moment. Le filtrage se fait **côté serveur**, jamais seulement dans l'UI.
- **Moral de l'équipe uniquement en moyenne**, affiché à partir de 5 réponses, sinon rien.
- **Le coach ne voit jamais** les réponses détaillées non partagées, ni les alertes de mal-être.
- Les stats sportives (minutes, buts…) sont visibles par le coach. Les données mentales suivent les réglages de partage.
- **Filet de sécurité** : si les réponses restent très basses plusieurs jours, ou si le joueur l'indique, afficher un message bienveillant et des ressources : 3114 (prévention du suicide, gratuit, 24 h/24), médecin traitant, Mon soutien psy. Le coach n'est pas prévenu.
- **Aucun diagnostic**, aucun mot médical (« dépression », « trouble », « pathologie »). En cas de blessure ou de douleur, conseiller de consulter un professionnel de santé.
- **Ton** : celui de l'entraînement, pas du soin. « Travailler son mental, ce n'est pas se soigner, c'est s'entraîner. » Phrases courtes, tutoiement.

## Données (RGPD)

Référence complète, rédigée par l'équipe cyber : [docs/rgpd-inventaire.md](docs/rgpd-inventaire.md). La lire avant d'ajouter un champ, un écran de consentement ou un partage de données. Elle couvre aussi des fonctions hors MVP (vidéo, capteurs, IA, paiement, localisation) : ne pas les implémenter pour autant.

Règles à appliquer dans le code du MVP :

- **Minimisation** : chaque champ collecté sert une fonction du MVP. Sinon, on ne le crée pas.
- **Données de santé** : check-in (humeur, stress, confiance, sommeil, fatigue), douleurs et effort ressenti. Les données mentales sont les plus sensibles.
- **Consentement séparé par finalité** : un écran dédié pour la santé physique et un pour la santé mentale, distincts des CGU. Pas de case précochée. Conserver la preuve (date, version du texte).
- **Refuser sans perdre l'appli** : un joueur qui refuse le volet santé garde l'équipe, les matchs et ses stats de jeu.
- **Retrait aussi simple que l'accord**, depuis les paramètres. Il entraîne la suppression des données de santé concernées.
- **Volet santé mentale désactivé par défaut** : le joueur l'active lui-même.
- **Droits dans les paramètres** : voir ses données, les exporter et supprimer son compte.
- **Statut « à surveiller » = profilage** : expliquer simplement au joueur comment il est calculé. Il reste une indication pour le coach, jamais une décision automatique (pas de « ne joue pas ce week-end »).
- **Sécurité** : mots de passe hachés, HTTPS, données de santé dans des tables séparées et liées par un identifiant pseudonyme, et pas de données de santé dans les logs ni dans les URL.
- **Pas de réutilisation** des données (entraînement d'IA, analyse, revente) ni d'outil de mesure d'audience tiers.
- **Joueurs majeurs uniquement** pour le MVP : vérifier la date de naissance à l'inscription.
- **Hébergement** : un hébergeur certifié HDS dans l'UE avant une mise en production réelle. Pour le MVP de test, utiliser des données de test et le signaler.
