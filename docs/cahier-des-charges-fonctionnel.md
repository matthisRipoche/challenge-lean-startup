# Cahier des charges fonctionnel

**Projet** : appli stats et prévention des blessures pour sportifs amateurs (nom à définir)
**Version** : 0.1, 07/12/2026, brouillon à valider par le groupe
**Références** : Lean Canvas du groupe (source de vérité produit), [inventaire RGPD](rgpd-inventaire.md), [analyse du besoin et des technos](analyse-besoin-et-technos.md)

---

## 1. Contexte et objectifs

Les sportifs amateurs en club ou en association n'ont ni analyste vidéo, ni préparateur physique. Les coachs passent du temps à revoir les matchs, et les joueurs se blessent souvent au même endroit, faute de suivre leur charge et leur état de forme.

L'application est **multisport** (sports collectifs, volley en priorité) : chaque sport se distingue uniquement par son modèle de types de stats (annexe A).

L'application doit :

| Objectif | Indicateur (canvas) |
|---|---|
| Donner des stats de match fiables à chaque joueur | Stats disponibles quelques jours après le match, sur l'appli |
| Rendre la progression visible | % de réussite en attaque, réception, service, par mois |
| Réduire les blessures répétées | Moins de blessures répétées au même endroit (objectif chiffré sur une saison) |
| Faire gagner du temps | Moins de temps passé à revoir la vidéo |

## 2. Périmètre

### Inclus dans le MVP (1 semaine)

- Comptes, équipes, invitation par code, accord parental sous 18 ans
- Types de stats personnalisés par le coach
- Séances (matchs et entraînements), import vidéo et analyse manuelle par le coach
- Stats par joueur, par match et par mois
- Ressenti physique et mental, effort, charge, alerte de surcharge
- Partage avec le coach choisi par le joueur, filet de sécurité
- Droits RGPD dans les paramètres
- Tuto au premier lancement, guide de tournage, formulaire de retours

### Exclus

| Exclu | Raison |
|---|---|
| Diagnostic médical | Exclu par le canvas, risque réglementaire (dispositif médical) |
| Analyse en direct | Exclue par le canvas |
| Analyse automatique de la vidéo | Hors délai, risque biométrique |
| Accès kiné et médecin du sport | Plus tard |
| Rappels (notifications push) | Plus tard |
| Montres et capteurs | Plus tard (demande une appli native ou les API des fabricants) |
| Paiement et abonnements | Plus tard |

## 3. Acteurs et droits

### Acteurs

| Acteur | Description |
|---|---|
| **Joueur** | Sportif amateur, cible principale. Consulte ses stats, suit sa forme, gère son partage |
| **Coach** | Entraîneur d'une équipe. Crée l'équipe, les types de stats et les séances, fait seul l'analyse vidéo |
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
| Faire son check-in, noter son effort | ✔ | — |
| Voir la forme et la charge d'un joueur | Les siennes | Selon le partage du joueur |
| Voir le moral moyen de l'équipe | — | ✔ (à partir de 5 réponses) |
| Régler son partage, ses consentements, exporter ou supprimer ses données | ✔ | ✔ (ses propres données) |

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
| EF-13 | Un joueur sans équipe accède au suivi de sa forme | P1 | Les écrans de stats indiquent qu'il faut rejoindre une équipe |

### 4.3 Types de stats personnalisés

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-20 | Proposer le modèle de stats du sport choisi à la création de l'équipe | P1 | Le coach voit la liste des types du modèle avant de valider. Il peut la prendre telle quelle, décocher des types ou partir de zéro. Les types retenus sont copiés dans l'équipe (RG-12) |
| EF-25 | Ajouter un type depuis le modèle d'un sport après la création | P2 | Le coach retrouve un type du modèle qu'il avait décoché et l'ajoute en 1 tap |
| EF-21 | Créer un type : nom, code court, mode (compteur ou réussite) | P1 | Le nom et le code sont uniques dans l'équipe. Code de 2 à 4 caractères |
| EF-22 | Renommer un type, changer son code ou son ordre | P1 | Les stats passées affichent le nouveau nom |
| EF-23 | Archiver un type | P1 | Un type archivé n'est plus proposé à la saisie, mais reste dans l'historique. Un type déjà utilisé ne peut pas être supprimé, ni changer de mode |
| EF-24 | Rappel santé à la création d'un type | P1 | L'écran rappelle qu'un type décrit une action de jeu, jamais un état de santé |

### 4.4 Séances

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-30 | Le coach crée un match : date, adversaire, domicile ou extérieur, durée | P1 | Le match apparaît dans le calendrier de l'équipe |
| EF-31 | Le coach crée un entraînement : date, durée | P1 | L'entraînement apparaît dans le calendrier de l'équipe |
| EF-32 | Le coach modifie ou supprime une séance | P2 | La suppression d'un match supprime aussi sa vidéo et ses actions, après confirmation |

### 4.5 Vidéo et analyse (coach)

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-40 | Écran d'information sur le droit à l'image avant l'import | P1 | Le coach confirme avoir informé les équipes et l'arbitre. La confirmation est enregistrée |
| EF-41 | Importer la vidéo d'un match depuis le téléphone ou l'ordinateur | P1 | Formats MP4 et MOV. Barre de progression. L'envoi va directement vers le stockage, sans passer par le serveur de l'appli |
| EF-42 | Reprendre un envoi interrompu | P2 | Après une coupure, l'envoi repart du dernier morceau reçu |
| EF-43 | Lire la vidéo dans l'appli | P1 | Lecture, pause, retour de 5 s, vitesse ×0,5 à ×2 |
| EF-44 | Saisir une action pendant la lecture : joueur, type de stat, résultat (réussi ou raté pour le mode réussite) | P1 | L'action est enregistrée avec le temps de la vidéo. La saisie est possible sans mettre en pause. 3 taps au maximum par action |
| EF-45 | Voir la liste des actions saisies et revenir au moment d'une action | P1 | Un tap sur une action place la vidéo à son temps |
| EF-46 | Corriger ou supprimer une action | P1 | Les stats sont recalculées immédiatement |
| EF-47 | Marquer l'analyse comme terminée | P1 | Les stats du match sont publiées aux joueurs. La vidéo est supprimée du stockage, après confirmation |
| EF-48 | Suppression automatique des vidéos non clôturées | P2 | Après une durée à fixer (proposition : 30 jours) |

### 4.6 Stats et progression

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-50 | Le joueur voit ses stats par match | P1 | Pour chaque type : total (compteur) ou % de réussite avec le nombre de tentatives (réussite) |
| EF-51 | Le joueur voit sa progression par mois | P1 | Évolution mensuelle de chaque type |
| EF-52 | Le coach voit les stats de l'équipe par match et par joueur | P1 | Tableau joueurs × types de stats |
| EF-53 | Graphiques de progression | P2 | Courbes mensuelles. À défaut, un tableau suffit |

### 4.7 Ressenti, charge et forme

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-60 | Écran de consentement par volet (physique, mental) | P1 | Écran distinct des CGU, sans case précochée. Les deux volets sont désactivés par défaut. Date et version du texte enregistrées |
| EF-61 | Check-in physique : fatigue et douleur (1 à 5), zone si douleur | P1 | Saisie en moins de 30 s. Disponible si le volet physique est actif |
| EF-62 | Check-in mental : humeur, stress, confiance, sommeil (1 à 5) | P1 | Saisie en moins de 30 s avec le volet physique. Disponible si le volet mental est actif |
| EF-63 | Noter son effort après une séance (1 à 10) | P1 | 1 tap. Proposé pour chaque séance de l'équipe qui vient de se terminer |
| EF-64 | Calculer la charge et alerter en cas de surcharge | P1 | Voir RG-03 et RG-04. Le joueur voit l'alerte et sa raison |
| EF-65 | Afficher la forme du jour | P1 | Trois niveaux (en forme, correct, à ménager) avec la raison principale |
| EF-66 | Conseil en cas de douleur | P1 | Une douleur ≥ 3 affiche le conseil de consulter un professionnel de santé |

### 4.8 Partage et vue coach

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-70 | Le joueur choisit son niveau de partage : rien, statut, détail | P1 | Modifiable à tout moment, effet immédiat |
| EF-71 | Le coach voit l'état de forme de l'effectif | P1 | Pour chaque joueur, selon son partage : rien (« non partagé »), « disponible » ou « à surveiller », ou le détail |
| EF-72 | Le coach voit la charge et l'alerte de surcharge | P1 | Uniquement pour les joueurs qui partagent au moins le statut |
| EF-73 | Le coach voit le moral moyen de l'équipe | P1 | Voir RG-06 |

### 4.9 Filet de sécurité

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-80 | Détecter un mal-être durable ou déclaré | P1 | Voir RG-07 |
| EF-81 | Afficher un message bienveillant et des ressources | P1 | 3114, médecin traitant, Mon soutien psy. Aucun mot médical. Le coach n'est jamais prévenu |
| EF-82 | Ressources accessibles à tous | P1 | Une page des paramètres, accessible sans volet activé |

### 4.10 Paramètres et droits RGPD

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-90 | Activer ou retirer chaque volet de santé | P1 | Le retrait supprime les données du volet après confirmation |
| EF-91 | Voir et exporter ses données | P1 | Export en fichier lisible (JSON ou CSV) : compte, stats, check-ins, consentements |
| EF-92 | Supprimer son compte | P1 | Toutes les données personnelles sont supprimées. Les actions de jeu saisies par le coach sont supprimées ou anonymisées |
| EF-93 | Expliquer le calcul de la forme et du statut | P1 | Une page simple explique les règles RG-03 à RG-05 |

### 4.11 Accompagnement

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-100 | Tuto au premier lancement, adapté au rôle | P1 | 3 à 5 écrans, passable, revisitable depuis les paramètres |
| EF-101 | Guide pour filmer un match | P1 | Angle, position, lumière, format compatible. Accessible depuis l'écran d'import |
| EF-102 | Formulaire de retours | P2 | Message libre envoyé à l'équipe projet |
| EF-103 | Guide d'installation de la PWA sur iOS | P2 | Affiché sur iPhone si l'appli n'est pas installée |

## 5. Règles de gestion

| ID | Règle |
|---|---|
| RG-01 | **Stat en mode compteur** = nombre d'actions du type, sur le match ou le mois |
| RG-02 | **Stat en mode réussite** = réussies ÷ (réussies + ratées), toujours affichée avec le nombre de tentatives |
| RG-03 | **Charge d'une séance** = durée de la séance (min) × effort ressenti (1 à 10) |
| RG-04 | **Surcharge** : charge des 7 derniers jours > 1,5 × moyenne hebdomadaire des 4 semaines précédentes. Pas d'alerte avant 2 semaines d'historique |
| RG-05 | **« À surveiller »** si douleur ≥ 3, ou fatigue ≥ 4, ou surcharge, ou (volet mental) moyenne humeur, stress (inversé) et confiance ≤ 2. Sinon « disponible » |
| RG-06 | **Moral moyen de l'équipe** : calculé seulement sur les joueurs qui ont activé le volet mental et répondu dans les 7 derniers jours. Affiché à partir de 5 réponses, sinon rien |
| RG-07 | **Filet de sécurité** : 3 check-ins mentaux de suite avec une moyenne ≤ 2, ou le joueur indique explicitement que ça ne va pas |
| RG-08 | **Données absentes** : une donnée non partagée, non collectée ou retirée s'affiche « non partagé » côté coach, jamais 0 |
| RG-09 | **Type de stat utilisé** : archivable, renommable, mais ni supprimable ni modifiable dans son mode |
| RG-10 | **Publication des stats** : les joueurs voient les stats d'un match quand le coach a marqué l'analyse comme terminée |
| RG-11 | **Âge** : calculé à partir de la date de naissance. Moins de 18 ans → accord parental obligatoire |
| RG-12 | **Modèles de stats** : définis dans la configuration de l'appli. À la création d'une équipe, les types retenus sont copiés et deviennent des types ordinaires de l'équipe. Modifier un modèle ne change jamais les équipes existantes. Ajouter un sport ne demande qu'un nouveau modèle |

Les seuils de RG-04, RG-05 et RG-07 sont des propositions, à valider par un kiné ou un médecin du sport.

## 6. Exigences non fonctionnelles

| ID | Exigence |
|---|---|
| ENF-01 | PWA installable sur Android et iOS, conçue d'abord pour le mobile. L'analyse vidéo est aussi utilisable sur ordinateur |
| ENF-02 | Check-in ≤ 30 s, prise en main ≤ 5 min |
| ENF-03 | Interface en français, tutoiement, ton de l'entraînement, aucun vocabulaire médical |
| ENF-04 | Accessibilité : contrastes suffisants, cibles tactiles de 44 px minimum, lisible en plein soleil |
| ENF-05 | Sécurité : HTTPS, mots de passe hachés, contrôle des droits côté serveur, données de santé dans un schéma séparé et pseudonymisé, vidéos dans un stockage privé avec des URL signées de courte durée |
| ENF-06 | Aucune donnée de santé dans les logs ni dans les URL, aucun outil de mesure d'audience tiers |
| ENF-07 | Hébergement dans l'UE. Hébergeur certifié HDS avant toute donnée réelle (pilote club) |
| ENF-08 | Portabilité : l'appli doit pouvoir changer d'hébergeur sans réécriture |

## 7. Contraintes

- **RGPD et données de santé** : consentement explicite par volet, minimisation, droits des personnes, AIPD avant le pilote. Détail dans [rgpd-inventaire.md](rgpd-inventaire.md).
- **Droit à l'image** : information des personnes filmées, vidéo réservée au coach, supprimée après analyse.
- **Mineurs** : accord parental sous 18 ans.
- **Délai** : MVP en 1 semaine. La démo utilise des données fictives.
- **Responsabilité** : l'appli ne diagnostique pas et ne décide pas à la place du coach ou du joueur. Les alertes sont des indications.

## 8. Points ouverts

| Sujet | Question |
|---|---|
| Joueur sans équipe | La cible principale reste-t-elle intéressée par l'appli si ses stats dépendent d'un coach ? |
| Accord parental | Comment vérifier réellement l'accord du parent avant le pilote (e-mail de confirmation, autre) ? |
| Durée de conservation | Combien de temps garder une vidéo non clôturée, un compte inactif ? |
| Seuils | Validation de RG-04, RG-05 et RG-07 par un professionnel de santé |
| Modèles de stats | Faire valider le contenu de chaque modèle (annexe A) par un coach du sport. Quels sports ajouter ensuite ? |

## 9. Glossaire

| Terme | Définition |
|---|---|
| Action | Un geste de jeu saisi par le coach sur la vidéo : joueur, type de stat, résultat, temps |
| Charge | Mesure de l'effort d'une séance : durée × effort ressenti |
| Check-in | Questionnaire de 30 s sur la forme physique et mentale |
| Effort ressenti | Note de 1 à 10 que le joueur donne à la dureté de la séance |
| HDS | Hébergeur de données de santé, certification obligatoire en France pour héberger des données de santé pour le compte d'un tiers |
| PWA | Application web installable sur le téléphone comme une appli |
| Séance | Un match ou un entraînement |
| Modèle de stats | Liste de types de stats proposée pour un sport, copiée dans l'équipe à sa création |
| Type de stat | Catégorie d'action définie par le coach (ex. Attaque), en mode compteur ou réussite |
| Volet | Groupe de données avec son propre consentement : jeu, vidéo, santé physique, santé mentale |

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
