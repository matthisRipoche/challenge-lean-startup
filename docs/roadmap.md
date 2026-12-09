# Fonctionnalités et roadmap de Lucidd

> Document de l'équipe, reçu le 09/12/2026. C'est la référence produit : [AGENTS.md](../AGENTS.md) et le [cahier des charges](cahier-des-charges-fonctionnel.md) en découlent.
> Version visuelle (FigJam, 12 sprints) : [Lucidd – Roadmap 12 sprints](https://www.figma.com/board/N5s3d5ZRker9P0YC0eGnBO/Lucidd-%E2%80%93-Roadmap-12-sprints---fonctionnalit%C3%A9s--indicateurs-et-sc%C3%A9narios?node-id=0-1&t=wV2pOUZKSjt9BgzZ-1)

Lucidd avance en trois étapes sur 2 ans : un MVP testé dans des clubs pilotes, une V2 lancée en France, puis une ouverture à d'autres sports et à l'international. On passe à l'étape suivante seulement si l'indicateur du point de décision est atteint. Les dates et les seuils sont des hypothèses à valider en équipe.

## MVP de la semaine du challenge (7 au 11 décembre)

Le MVP de cette semaine est un prototype cliquable à tester jeudi : une équipe fictive, sans vrais comptes. Il couvre la liste choisie par l'équipe : stats, ressenti d'après-match, présences, convocations, systèmes de jeu, santé de l'équipe et conseils. Le MVP pilote en clubs (étape 1) vient après le challenge.

### À faire absolument

- **Joueur · Mes stats** : stats rentrées par le coach depuis la feuille de match ou depuis la vidéo importée (cette semaine : stats pré-remplies, vidéo jointe au match sans analyse automatique).
- **Joueur · Ressenti avant et après la séance ou le match** : fatigue, douleur, stress, motivation, sommeil, et pour les joueuses qui le souhaitent la phase du cycle menstruel (privée par défaut), en note vocale, écrit ou émoji (cette semaine : 5 émojis, un champ texte, vocal sans transcription ; privé par défaut, le joueur choisit ce qu'il partage au coach).
- **Joueur · Stats et retour collectifs** : stats de l'équipe et message du coach au groupe.
- **Joueur · Présences** : présent ou absent aux matchs et entraînements, comme sur SportEasy.
- **Joueur · Convocation** : convoqué ou non au match, avec la justification du coach.
- **Coach · Saisie rapide des stats** par boutons, au bord du terrain ou depuis la feuille de match, sans revoir toute la vidéo, import de la vidéo, ressenti d'après-match du coach.
- **Coach · Convocations** : cases à cocher et justification pour les non-retenus.
- **Coach · Systèmes de jeu** : le coach met ses systèmes de jeu à disposition de l'équipe (cette semaine : schémas en image ou PDF).
- **Coach · Santé de l'équipe** : forme mentale et physique de chaque joueur, limitée à ce que le joueur accepte de partager (par défaut une humeur globale, sans détail).
- **Tous · Calendrier des présences** : matchs et entraînements de la semaine avec les réponses.
- **Tous · Base de connaissances** : conseils proposés selon le ressenti, dont nutrition et cycle menstruel (cette semaine : 10 à 15 fiches écrites par l'équipe).

Les données sont fictives et déjà remplies : une équipe de 12 joueurs avec 4 semaines de stats, ressentis et présences.

### Si on a le temps

- Graphique qui relie le ressenti et les stats d'un joueur
- Transcription des notes vocales
- Rappels avant les matchs et entraînements
- Landing page avec inscription sur liste d'attente

### Pas cette semaine

Vrais comptes et base de données, notifications, interface parent (V2), analyse des angles façon Kinovea, capteurs et montres, analyse vidéo automatique, vue club et le reste de la roadmap : on les montre dans la roadmap, pas dans le prototype.

### Planning proposé

| Quand | Quoi |
|---|---|
| Mercredi | Maquettes Figma des écrans joueur et coach (dev et chef de projet) ; structure et données fictives (dev) + intégration de la landing |
| Jeudi matin | Intégration du prototype de l'app cliquable complet (dev) |
| Jeudi après-midi | Tests utilisateurs avec au moins 5 testeurs, 3 joueurs et 2 coachs (toute l'équipe) |
| Vendredi | Résultats des tests dans le dossier (Carla) |

**Indicateurs des tests** : temps pour donner son ressenti avant et après la séance, compréhension des pictogrammes sans lecture, part des testeurs qui finissent chaque parcours sans aide, coach qui nomme le joueur en difficulté en moins de 5 secondes.

## Étape 1 : MVP pilote en clubs, sports collectifs (déc. 2026 à juin 2027)

Objectif : prouver qu'un entraîneur amateur utilise Lucidd chaque semaine et que ses joueurs font leur check-in. 3 à 5 clubs pilotes, sports collectifs uniquement (foot, basket, hand, rugby, volley).

**Vue joueur**

- Check-in mental en 30 secondes : humeur, stress, fatigue, sommeil, motivation
- Mes stats de match et d'entraînement
- Graphique qui croise le check-in et les stats (lien mental et performance)
- Conseils selon le check-in
- Convocations et confirmation de présence
- Justification de non-sélection reçue du coach

**Vue entraîneur**

- Dashboard équipe : forme mentale et stats de l'effectif
- Planning des séances et des matchs
- Convocations
- Présences
- Justification de non-sélection envoyée au joueur
- Saisie rapide des stats au bord du terrain (proposition)
- Alertes de forme quand un joueur a plusieurs check-in bas (proposition)

**Socle commun**

- Création du club et invitation des joueurs par code (proposition)
- Accord parental pour les mineurs
- Consentement : le joueur choisit ce que le coach voit (proposition)
- Lien vers le 3114 si le check-in est très bas (proposition)

## Étape 2 : V2, lancement public (juil. à déc. 2027)

Objectif : lancement ouvert en France à la rentrée de septembre, le club entier entre dans l'appli.

- Vue club : un dirigeant suit toutes les équipes
- Bilan de saison automatique, export PDF
- Messagerie d'équipe
- Sondages rapides : disponibilités, covoiturage
- Objectifs individuels coach et joueur
- Séries de check-in et badges
- Version web du dashboard coach
- Interface parent : convocations, présences et calendrier de l'enfant
- Petits exercices de respiration et de concentration avant d'entrer en jeu (demande issue des entretiens)
- Nutrition : journal des repas et de l'hydratation, conseils avant et après le match
- Cycle menstruel : suivi des phases et lien avec l'énergie et la fatigue, conseils d'entraînement et de récupération adaptés, données privées par défaut
- Analyse des gestes façon Kinovea : angles des actions des joueurs (saut, appui, tir) sur la vidéo importée
- Connexion aux montres et ceintures connectées du commerce : sommeil, stress, rythme cardiaque
- Import de la vidéo du match avec repères manuels
- À trancher : mode blessure, accès staff (kiné, préparateur mental)

## Étape 3 : vision à 2 ans (2028)

Objectif : devenir l'outil de référence du suivi mental dans le sport amateur, au-delà des sports collectifs et de la France.

- Vidéo IA : temps forts automatiques, stats depuis la vidéo, clips envoyés aux joueurs
- Assistant du coach et alerte prédictive de baisse de forme
- Capteurs pour fiabiliser les stats : capteur Lucidd (rythme cardiaque, hauteur de saut, sprints), suivi de l'hydratation et de la nutrition, kit club
- Ouverture aux sports individuels et aux clubs omnisports
- Réseau de préparateurs mentaux et psys
- Programmes de prévention avec fédérations et ligues
- International : Belgique, Suisse, Québec

## Chantiers hors appli

| Chantier | MVP | V2 | 2028 |
|---|---|---|---|
| Clubs | Contact avec 15 clubs et 5 clubs pilotes sous convention | Campagne de rentrée et coachs ambassadeurs | Grands comptes et clubs à l'étranger |
| Partenariats | Comités et districts | Ligues régionales | Fédérations hand, volley, basket |
| Juridique et données | Statuts, marque Lucidd, registre RGPD, analyse d'impact CNIL | Conditions d'utilisation | AI Act, certification CE du capteur |
| Santé et éthique | Avis d'un psychologue du sport sur le check-in, d'un nutritionniste et d'une spécialiste du sport féminin sur les conseils | | Comité éthique |
| Financement | Aides Bpifrance, prêts d'honneur, incubateur | Choix du modèle économique | Levée de fonds |
| Équipe | | Alternant commercial | Recrutement data et IA |

**Communication** : témoignages des coachs pilotes, presse locale, salons de start-up, bilan d'impact RSE.

## Indicateurs et points de décision

| Étape | Indicateurs |
|---|---|
| MVP | 60 % des joueurs font au moins un check-in par semaine (point de décision 1, fin juin 2027) ; 70 % des coachs encore actifs après 3 mois |
| V2 | 150 clubs actifs (point de décision 2, fin décembre 2027) ; 3 000 joueurs actifs par mois |
| Vision | 1 000 clubs actifs fin 2028 ; 25 000 joueurs actifs par mois ; 1 pays hors de France |

## Scénarios pour fin 2028

- **Prudent** : 300 clubs, adoption lente, on reste sur les sports collectifs en France.
- **Central** : 1 000 clubs, la roadmap se déroule comme prévu.
- **Ambitieux** : 2 500 clubs grâce à un partenariat fédération ou ligue.

## Pivots prévus

| Si… | Alors… |
|---|---|
| Moins de 30 % de check-in | Check-in en un geste dans la réponse à la convocation, ou noté par le coach |
| Les coachs n'adoptent pas l'appli | Appli pensée pour le joueur seul |
| Les coachs utilisent surtout planning et convocations | Outil de gestion d'équipe d'abord |
| Les clubs n'ont pas de budget | Comités, ligues ou collectivités financent |
| Les joueurs refusent que le coach voie leur mental | Données privées par défaut, tendance d'équipe anonyme |
| Moins de 150 clubs fin 2027 | On reste en France sur les sports collectifs, capteur et international repoussés |

## Banque d'idées

- **Capteur** : borne de check-in au vestiaire, stress mesuré par variabilité cardiaque, écran du vestiaire
- **Vidéo et IA** : gestes à risque de blessure, caméra Lucidd qui suit le jeu, mental et vidéo croisés, résumé automatique du lundi
- **Bien-être** : check-in vocal, journal d'après-match, baromètre d'ambiance, charge de vie, bilan mental mensuel
- **Coach et club** : aide à la composition, bibliothèque de séances, feuille de match numérique, covoiturage, suivi des jeunes
- **Communauté** : vue parent, défis entre clubs, profil sportif partageable, récompenses partenaires
- **Nouveaux publics** : sport scolaire et universitaire, handisport, sport en entreprise, esport
- **Écosystème** : export pour médecin ou kiné, tableau de bord fédération, mutuelles et assureurs, équipementiers, villes

## Points encore ouverts

- Cible principale : joueurs ou entraîneurs (fini demain)
- Mode blessure : V2 ou plus tard
- Cible 3 : préparateurs mentaux et psys
