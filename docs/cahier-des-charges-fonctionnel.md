# Cahier des charges fonctionnel

**Projet** : appli stats et suivi mental pour sportifs amateurs (nom à définir)
**Version** : 0.2, 08/12/2026, brouillon à valider par le groupe. Le suivi mental remplace la gestion des blessures.
**Références** : Lean Canvas du groupe (source de vérité produit, à mettre à jour pour le suivi mental), [inventaire RGPD](rgpd-inventaire.md), [analyse du besoin et des technos](analyse-besoin-et-technos.md)

---

## 1. Contexte et objectifs

**Problématique** : « Comment aider les sportifs amateurs à entraîner leur mental et à comprendre son impact sur leurs performances ? »

Les sportifs amateurs en club ou en association n'ont ni analyste vidéo, ni préparateur mental. Les coachs passent du temps à revoir les matchs, et savent rarement comment leurs joueurs vivent les matchs. Les joueurs, eux, ne voient pas le lien entre leur état mental et leurs performances.

L'application est **multisport** (sports collectifs, volley en priorité) : chaque sport se distingue uniquement par son modèle de types de stats (annexe A).

L'application doit :

| Objectif | Indicateur |
|---|---|
| Donner des stats de match fiables à chaque joueur | Stats disponibles quelques jours après le match, sur l'appli |
| Rendre la progression visible | % de réussite par type de stat, par mois |
| Installer un suivi mental régulier | Part des joueurs qui font au moins un check-in par semaine et donnent leur avis après chaque match |
| Faire comprendre le lien entre mental et performance | Le joueur voit, pour chaque match, son état mental, son avis et ses stats côte à côte |
| Aider le coach à savoir comment va son équipe | Moral moyen de l'équipe et suivi des joueurs qui le partagent |
| Faire gagner du temps | Moins de temps passé à revoir la vidéo |

## 2. Périmètre

### Inclus dans le MVP (1 semaine)

- Comptes, équipes, invitation par code, accord parental sous 18 ans
- Types de stats personnalisés par le coach, modèles par sport
- Séances (matchs et entraînements), saisie des stats par le coach, avec ou sans vidéo
- Stats par joueur, par match et par mois
- Consentement au suivi mental et choix du partage avec le coach
- Check-in mental, avis du joueur sur ses matchs, suivi dans le temps et lien avec les stats
- Vue coach, filet de sécurité, droits RGPD dans les paramètres
- Tuto au premier lancement, guide de tournage, formulaire de retours

### Exclus

| Exclu | Raison |
|---|---|
| Diagnostic ou suivi psychologique | L'appli n'est pas un outil de soin (risque réglementaire : dispositif médical) |
| Suivi des blessures, de la charge, de la condition physique | Abandonné au profit du suivi mental (décision du groupe, 08/12/2026) |
| Analyse en direct | Exclue par le canvas |
| Analyse automatique de la vidéo | Hors délai, risque biométrique |
| Exercices mentaux audio | Plus tard |
| Partage avec un préparateur mental ou un psychologue du sport | Plus tard |
| Rappels (notifications push) | Plus tard |
| Paiement et abonnements | Plus tard |

## 3. Acteurs et droits

### Acteurs

| Acteur | Description |
|---|---|
| **Joueur** | Sportif amateur, cible principale. Consulte ses stats, fait son suivi mental, choisit ce qu'il partage |
| **Coach** | Entraîneur d'une équipe. Crée l'équipe, les types de stats et les séances, est le seul à saisir les stats (avec ou sans vidéo) |
| **Parent** | Donne son accord pour un joueur de moins de 18 ans. N'a pas de compte dans le MVP |
| **Personnes filmées** | Adversaires, arbitre, public. N'utilisent pas l'appli, mais sont concernées par le droit à l'image |

### Matrice des droits

| Action | Joueur | Coach |
|---|---|---|
| Créer une équipe, inviter des joueurs | — | ✔ |
| Rejoindre une équipe avec un code | ✔ | — |
| Créer, modifier, archiver un type de stat | — | ✔ |
| Créer une séance (match ou entraînement) | — | ✔ |
| Importer, lire, supprimer une vidéo | — | ✔ |
| Saisir ou corriger une action | — | ✔ |
| Voir ses propres stats | ✔ | — |
| Voir les stats de toute l'équipe | — | ✔ |
| Faire son check-in, donner son avis sur un match | ✔ (après consentement) | — |
| Voir le suivi mental d'un joueur | Le sien | Uniquement les catégories que le joueur partage |
| Voir le moral moyen de l'équipe | — | ✔ (à partir de 5 réponses) |
| Gérer son consentement, son partage, exporter ou supprimer ses données | ✔ | ✔ (ses propres données) |

Toutes ces règles sont contrôlées côté serveur.

## 4. Exigences fonctionnelles

Priorité : **P1** = indispensable au MVP, **P2** = à faire si le temps le permet.

### 4.1 Comptes et accès

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-01 | Créer un compte avec prénom, e-mail, mot de passe, date de naissance et rôle (joueur ou coach) | P1 | Le compte est créé. Le mot de passe n'est jamais stocké en clair |
| EF-02 | Accepter les CGU et la politique de confidentialité à l'inscription | P1 | Impossible de finir l'inscription sans les accepter. La date et la version acceptées sont enregistrées |
| EF-03 | Accord parental pour les moins de 18 ans | P1 | Si l'âge calculé est inférieur à 18 ans, l'e-mail d'un parent et son accord sont demandés avant d'accéder à l'appli. L'accord est enregistré avec la date et la version du texte |
| EF-04 | Se connecter et se déconnecter | P1 | Un mauvais mot de passe affiche un message sans dire si l'e-mail existe |
| EF-05 | Réinitialiser son mot de passe | P2 | Demande l'envoi d'e-mails (service à choisir dans l'UE) |

### 4.2 Équipe

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-10 | Le coach crée une équipe : nom et sport (liste des modèles + « Autre sport ») | P1 | Un code d'invitation unique est généré |
| EF-11 | Le joueur rejoint une équipe avec le code | P1 | Le joueur apparaît dans l'effectif du coach |
| EF-12 | Le coach régénère le code ou retire un joueur | P2 | L'ancien code ne marche plus. Un joueur retiré ne voit plus l'équipe, mais garde ses propres données |
| EF-13 | Un joueur sans équipe accède au suivi mental | P1 | Les écrans de stats indiquent qu'il faut rejoindre une équipe |

### 4.3 Types de stats personnalisés

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-20 | Proposer le modèle de stats du sport choisi à la création de l'équipe | P1 | Le coach voit la liste des types du modèle avant de valider. Il peut la prendre telle quelle, décocher des types ou partir de zéro. Les types retenus sont copiés dans l'équipe (RG-11) |
| EF-21 | Créer un type : nom, code court, mode (compteur ou réussite) | P1 | Le nom et le code sont uniques dans l'équipe. Code de 2 à 4 caractères |
| EF-22 | Renommer un type, changer son code ou son ordre | P1 | Les stats passées affichent le nouveau nom |
| EF-23 | Archiver un type | P1 | Un type archivé n'est plus proposé à la saisie, mais reste dans l'historique. Un type déjà utilisé ne peut pas être supprimé, ni changer de mode |
| EF-24 | Rappel à la création d'un type | P1 | L'écran rappelle qu'un type décrit une action de jeu, jamais un état mental ou de santé |
| EF-25 | Ajouter un type depuis le modèle d'un sport après la création | P2 | Le coach retrouve un type du modèle qu'il avait décoché et l'ajoute en 1 tap |

### 4.4 Séances

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-30 | Le coach crée un match : date et heure, adversaire, domicile ou extérieur | P1 | Le match apparaît dans le calendrier de l'équipe |
| EF-31 | Le coach crée un entraînement : date et heure | P1 | L'entraînement apparaît dans le calendrier de l'équipe |
| EF-32 | Le coach modifie ou supprime une séance | P2 | La suppression d'un match supprime aussi sa vidéo et ses actions, après confirmation |

### 4.5 Saisie des stats et vidéo (coach)

La vidéo est facultative : le coach peut saisir les stats avec la vidéo (EF-41 à EF-45) ou sans (EF-49). Les deux modes créent les mêmes actions et donnent les mêmes stats.

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-40 | Écran d'information sur le droit à l'image avant l'import | P1 | Le coach confirme avoir informé les équipes et l'arbitre. La confirmation est enregistrée |
| EF-41 | Importer la vidéo d'un match depuis le téléphone ou l'ordinateur | P1 | Formats MP4 et MOV. Barre de progression. L'envoi va directement vers le stockage, sans passer par le serveur de l'appli |
| EF-42 | Reprendre un envoi interrompu | P2 | Après une coupure, l'envoi repart du dernier morceau reçu |
| EF-43 | Lire la vidéo dans l'appli | P1 | Lecture, pause, retour de 5 s, vitesse ×0,5 à ×2 |
| EF-44 | Saisir une action pendant la lecture : joueur, type de stat, résultat (réussi ou raté pour le mode réussite) | P1 | L'action est enregistrée avec le temps de la vidéo. La saisie est possible sans mettre en pause. 3 taps au maximum par action |
| EF-45 | Voir la liste des actions saisies et revenir au moment d'une action | P1 | Un tap sur une action place la vidéo à son temps |
| EF-46 | Corriger ou supprimer une action | P1 | Les stats sont recalculées immédiatement |
| EF-47 | Marquer la saisie comme terminée | P1 | Les stats du match sont publiées aux joueurs. S'il y a une vidéo, elle est supprimée du stockage, après confirmation |
| EF-48 | Suppression automatique des vidéos non clôturées | P2 | Après une durée à fixer (proposition : 30 jours) |
| EF-49 | Saisir les stats sans vidéo | P1 | Grille joueurs × types de stats. Un tap sur « + » (compteur) ou sur « réussi » / « raté » (réussite) crée une action, sans temps de vidéo. Le dernier tap peut être annulé. Utilisable pendant ou après le match, sur téléphone |

### 4.6 Stats et progression

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-50 | Le joueur voit ses stats par match | P1 | Pour chaque type : total (compteur) ou % de réussite avec le nombre de tentatives (réussite) |
| EF-51 | Le joueur voit sa progression par mois | P1 | Évolution mensuelle de chaque type |
| EF-52 | Le coach voit les stats de l'équipe par match et par joueur | P1 | Tableau joueurs × types de stats |
| EF-53 | Graphiques de progression | P2 | Courbes mensuelles. À défaut, un tableau suffit |

### 4.7 Consentement et partage du suivi mental

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-60 | Écran de consentement au suivi mental | P1 | Écran distinct des CGU. Il explique ce qui est collecté, pourquoi, qui peut le voir (y compris le moral moyen anonyme de l'équipe) et combien de temps c'est gardé. Accord par une action positive, sans case précochée. Date et version du texte enregistrées |
| EF-61 | Aucune question sans consentement | P1 | Tant que le joueur n'a pas consenti, aucun check-in ni avis n'est proposé. Un encart explique ce que le suivi apporte, sans insister |
| EF-62 | Choix du partage avec le coach, juste après le consentement | P1 | Pour chaque catégorie (ressenti, avis sur les matchs, commentaires écrits), le joueur choisit « partager avec mon coach » ou non. Tout est non partagé par défaut. Le choix est enregistré avec sa date |
| EF-63 | Modifier son partage à tout moment | P1 | Depuis les paramètres, effet immédiat sur la vue coach |
| EF-64 | Masquer un avis précis au coach | P2 | Sur un avis de match, une option « ne pas montrer à mon coach », même si la catégorie est partagée |
| EF-65 | Retirer son consentement | P1 | Depuis les paramètres, après confirmation. Toutes les données mentales du joueur sont supprimées, et le coach voit « non partagé » |

### 4.8 Check-in mental

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-70 | Faire un check-in : humeur, stress, confiance, motivation, sommeil (1 à 5) | P1 | Saisie en moins de 30 s. 1 check-in par jour au maximum, modifiable dans la journée |
| EF-71 | Proposer le check-in avant chaque séance | P1 | Le jour d'une séance, l'accueil met le check-in en avant s'il n'est pas fait |
| EF-72 | Faire un check-in sans séance prévue | P1 | Accessible depuis l'accueil à tout moment |

### 4.9 Avis sur mon match

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-80 | Donner son avis après un match | P1 | Proposé après l'heure du match. Note de sa performance (1 à 5), pression ressentie (1 à 5), concentration (1 à 5). Moins de 1 minute |
| EF-81 | Ajouter des commentaires écrits | P1 | Deux champs facultatifs : « ce qui a bien marché », « ce qui a moins bien marché ». 280 caractères maximum chacun |
| EF-82 | Modifier son avis | P2 | Possible pendant 7 jours après le match |

### 4.10 Suivi et lien entre mental et performance

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-90 | Voir l'évolution de son mental | P1 | Courbe ou tableau de chaque réponse du check-in sur les 4 dernières semaines, avec la tendance (RG-12) |
| EF-91 | Voir la fiche d'un match | P1 | Check-in du jour du match, avis du joueur et stats du coach, côte à côte |
| EF-92 | Voir des constats simples entre mental et performance | P2 | Voir RG-13. Uniquement des constats (« quand ta confiance était à 4 ou plus, ta réception était à 68 % en moyenne »), jamais d'interprétation psychologique |
| EF-93 | Comprendre ce que montre l'appli | P1 | Une page explique comment sont calculées la tendance et les constats, et rappelle qu'un lien constaté n'est pas une cause |

### 4.11 Vue coach

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-100 | Voir l'effectif avec le suivi mental partagé | P1 | Pour chaque joueur et chaque catégorie : les données si partagées, sinon « non partagé » (RG-07) |
| EF-101 | Voir la fiche d'un joueur | P1 | Ses stats, et son suivi mental pour les catégories partagées |
| EF-102 | Voir le moral moyen de l'équipe | P1 | Voir RG-05 |

### 4.12 Filet de sécurité

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-110 | Détecter un mal-être durable ou déclaré | P1 | Voir RG-06 |
| EF-111 | Afficher un message bienveillant et des ressources | P1 | 3114, médecin traitant, Mon soutien psy. Aucun mot médical. Le coach n'est jamais prévenu, même si le joueur partage ses check-ins |
| EF-112 | Ressources accessibles à tous | P1 | Une page des paramètres, accessible sans consentement au suivi mental |

### 4.13 Paramètres et droits RGPD

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-120 | Voir et exporter ses données | P1 | Export en fichier lisible (JSON ou CSV) : compte, stats, check-ins, avis, consentements, choix de partage |
| EF-121 | Supprimer son compte | P1 | Toutes les données personnelles sont supprimées. Les actions de jeu saisies par le coach sont supprimées ou anonymisées |

### 4.14 Accompagnement

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-130 | Tuto au premier lancement, adapté au rôle | P1 | 3 à 5 écrans, passable, revisitable depuis les paramètres |
| EF-131 | Guide pour filmer un match | P1 | Angle, position, lumière, format compatible. Accessible depuis l'écran d'import |
| EF-132 | Formulaire de retours | P2 | Message libre envoyé à l'équipe projet |
| EF-133 | Guide d'installation de la PWA sur iOS | P2 | Affiché sur iPhone si l'appli n'est pas installée |

## 5. Règles de gestion

| ID | Règle |
|---|---|
| RG-01 | **Stat en mode compteur** = nombre d'actions du type, sur le match ou le mois |
| RG-02 | **Stat en mode réussite** = réussies ÷ (réussies + ratées), toujours affichée avec le nombre de tentatives |
| RG-03 | **Consentement préalable** : aucune donnée mentale n'est demandée ni enregistrée sans consentement en cours de validité |
| RG-04 | **Partage par catégorie** : ressenti, avis sur les matchs, commentaires écrits. Non partagé par défaut. Un avis masqué (EF-64) n'est jamais montré au coach |
| RG-05 | **Moral moyen de l'équipe** : moyenne de l'humeur, sur les joueurs qui ont consenti au suivi mental et fait un check-in dans les 7 derniers jours. Affiché à partir de 5 réponses, sinon rien. Inclut les joueurs qui ne partagent pas leur ressenti, sans jamais permettre de les identifier |
| RG-06 | **Filet de sécurité** : 3 check-ins de suite avec une moyenne ≤ 2 (le stress est inversé), ou le joueur indique explicitement que ça ne va pas |
| RG-07 | **Données absentes** : une donnée non partagée, non collectée ou supprimée s'affiche « non partagé » côté coach, jamais 0 |
| RG-08 | **Type de stat utilisé** : archivable, renommable, mais ni supprimable ni modifiable dans son mode |
| RG-09 | **Publication des stats** : les joueurs voient les stats d'un match quand le coach a marqué la saisie comme terminée |
| RG-15 | **Saisie sans vidéo** : une action saisie sans vidéo n'a pas de temps de vidéo. Elle compte exactement comme une action saisie sur la vidéo. Un même match peut mélanger les deux modes |
| RG-10 | **Âge** : calculé à partir de la date de naissance. Moins de 18 ans → accord parental obligatoire |
| RG-11 | **Modèles de stats** : définis dans la configuration de l'appli. À la création d'une équipe, les types retenus sont copiés et deviennent des types ordinaires de l'équipe. Modifier un modèle ne change jamais les équipes existantes. Ajouter un sport ne demande qu'un nouveau modèle |
| RG-12 | **Tendance** d'une réponse du check-in : moyenne des 7 derniers jours comparée aux 7 jours précédents. Écart ≥ 0,5 → « en hausse » ou « en baisse », sinon « stable ». Il faut au moins 3 check-ins sur chaque période |
| RG-13 | **Constats mental et performance** : calculés seulement à partir de 5 matchs avec un check-in du jour et des stats publiées. Comparaison simple de la moyenne d'une stat selon qu'une réponse du check-in est haute (≥ 4) ou basse (≤ 2). Affiché seulement si chaque groupe compte au moins 2 matchs |
| RG-14 | **Check-in du jour du match** : le check-in fait le jour du match est rattaché à ce match |

Les questions du suivi mental et les seuils de RG-06, RG-12 et RG-13 sont des propositions, à valider par un préparateur mental ou un psychologue du sport.

## 6. Exigences non fonctionnelles

| ID | Exigence |
|---|---|
| ENF-01 | PWA installable sur Android et iOS, conçue d'abord pour le mobile. La saisie sur vidéo est aussi utilisable sur ordinateur |
| ENF-02 | Check-in ≤ 30 s, avis de match ≤ 1 min, prise en main ≤ 5 min |
| ENF-03 | Interface en français, tutoiement, ton de l'entraînement, aucun vocabulaire médical |
| ENF-04 | Accessibilité : contrastes suffisants, cibles tactiles de 44 px minimum |
| ENF-05 | Sécurité : HTTPS, mots de passe hachés, contrôle des droits côté serveur, données mentales dans un schéma séparé et pseudonymisé, vidéos dans un stockage privé avec des URL signées de courte durée |
| ENF-06 | Aucune donnée mentale dans les logs ni dans les URL, aucun outil de mesure d'audience tiers |
| ENF-07 | Hébergement dans l'UE. Hébergeur certifié HDS avant toute donnée réelle (pilote club) |
| ENF-08 | Portabilité : l'appli doit pouvoir changer d'hébergeur sans réécriture |

## 7. Contraintes

- **RGPD et données de santé** : les données du suivi mental sont des données de santé. Consentement explicite, minimisation, droits des personnes, AIPD avant le pilote. Détail dans [rgpd-inventaire.md](rgpd-inventaire.md).
- **Droit à l'image** : information des personnes filmées, vidéo réservée au coach, supprimée après analyse.
- **Mineurs** : accord parental sous 18 ans.
- **Délai** : MVP en 1 semaine. La démo utilise des données fictives.
- **Responsabilité** : l'appli ne diagnostique pas, n'interprète pas et ne remplace pas un professionnel. Le filet de sécurité oriente vers de l'aide.

## 8. Points ouverts

| Sujet | Question |
|---|---|
| Canvas | Le mettre à jour : le suivi mental remplace la prévention des blessures |
| Questions du suivi mental | Validation des questions, de leur formulation et des seuils par un préparateur mental ou un psychologue du sport |
| Joueur sans équipe | La cible principale reste-t-elle intéressée si ses stats dépendent d'un coach ? |
| Accord parental | Comment vérifier réellement l'accord du parent avant le pilote ? |
| Durée de conservation | Combien de temps garder une vidéo non clôturée, les données mentales, un compte inactif ? |
| Modèles de stats | Faire valider le contenu de chaque modèle (annexe A) par un coach du sport. Quels sports ajouter ensuite ? |

## 9. Glossaire

| Terme | Définition |
|---|---|
| Action | Un geste de jeu saisi par le coach, sur la vidéo ou sans : joueur, type de stat, résultat, temps de vidéo s'il y en a une |
| Avis sur mon match | Ce que le joueur dit de son match : note de sa performance, pression, concentration, commentaires |
| Catégorie de partage | Partie du suivi mental que le joueur choisit de montrer ou non à son coach : ressenti, avis, commentaires |
| Check-in | Questionnaire de 30 s sur l'état mental : humeur, stress, confiance, motivation, sommeil |
| HDS | Hébergeur de données de santé, certification obligatoire en France pour héberger des données de santé pour le compte d'un tiers |
| Modèle de stats | Liste de types de stats proposée pour un sport, copiée dans l'équipe à sa création |
| PWA | Application web installable sur le téléphone comme une appli |
| Séance | Un match ou un entraînement |
| Suivi mental | Ensemble des check-ins et des avis sur les matchs, soumis au consentement du joueur |
| Type de stat | Catégorie d'action définie par le coach (ex. Attaque), en mode compteur ou réussite |
| Volet | Groupe de données avec ses règles : jeu, vidéo, mental |

## Annexe A. Modèles de stats du MVP

Propositions à valider par un coach de chaque sport. Mode « réussite » = chaque action est réussie ou ratée (% de réussite). Mode « compteur » = on compte les actions.

| Sport | Type de stat | Code | Mode |
|---|---|---|---|
| Volley | Attaque | ATT | réussite |
| | Réception | REC | réussite |
| | Service | SER | réussite |
| | Bloc | BLO | compteur |
| | Faute | FAU | compteur |
| Football | Tir cadré | TIR | réussite |
| | Passe | PAS | réussite |
| | Duel | DUE | réussite |
| | But | BUT | compteur |
| | Passe décisive | PD | compteur |
| | Récupération | REC | compteur |
| Basket | Tir à 2 pts | T2 | réussite |
| | Tir à 3 pts | T3 | réussite |
| | Lancer franc | LF | réussite |
| | Rebond | REB | compteur |
| | Passe décisive | PD | compteur |
| | Balle perdue | BP | compteur |
| Handball | Tir | TIR | réussite |
| | Passe décisive | PD | compteur |
| | Arrêt | ARR | compteur |
| | Perte de balle | PB | compteur |
| | Exclusion 2 min | EXC | compteur |
| Rugby | Plaquage | PLA | réussite |
| | Touche | TOU | réussite |
| | Essai | ESS | compteur |
| | Franchissement | FRA | compteur |
| | Pénalité concédée | PEN | compteur |
| Autre sport | Aucun type : le coach crée les siens | — | — |
