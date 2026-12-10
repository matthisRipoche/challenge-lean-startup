# Cahier des charges fonctionnel

**Projet** : Lucidd, suivi mental et stats pour les sportifs amateurs
**Version** : 0.3, 09/12/2026. Réécrite pour le prototype du challenge, d'après le document d'équipe « Fonctionnalités et roadmap de Lucidd ». Les identifiants de la v0.2 ne sont plus valables (historique git).
**Références** : [roadmap](roadmap.md) (source de vérité produit), [AGENTS.md](../AGENTS.md), [inventaire RGPD](rgpd-inventaire.md)

---

## 1. Contexte et objectifs

**Problématique** : « Comment aider les sportifs amateurs à entraîner leur mental et à comprendre son impact sur leurs performances ? »

Les équipes amateurs n'ont ni analyste, ni préparateur mental. Le coach sait rarement comment ses joueurs arrivent à l'entraînement ou vivent un match. Le joueur ne voit pas le lien entre son état et ses performances, et reçoit peu de retours.

Le livrable de la semaine du 7 au 11 décembre 2026 est un **prototype cliquable**, testé le **jeudi 10 après-midi** par au moins 5 testeurs (3 joueurs, 2 coachs), sur une équipe fictive. Il doit permettre de mesurer :

| Indicateur des tests | Ce que le prototype doit rendre possible |
|---|---|
| Temps pour donner son ressenti avant et après la séance | Un ressenti complet en moins de 30 s |
| Compréhension des pictogrammes sans lecture | Émojis et icônes compréhensibles sans texte |
| Part des testeurs qui finissent chaque parcours sans aide | Parcours courts, sans impasse |
| Le coach nomme le joueur en difficulté en moins de 5 s | La santé de l'équipe met en avant les ressentis bas (partagés) |

Le MVP pilote en clubs (étape 1 de la roadmap) vient après le challenge. Ses exigences supplémentaires sont listées en section 7.

## 2. Périmètre du prototype

### Inclus

Stats du joueur et de l'équipe, saisie rapide des stats par le coach, vidéo jointe au match, ressenti avant et après la séance avec partage au choix, message du coach au groupe, présences, convocations, calendrier, systèmes de jeu, santé de l'équipe, base de connaissances, filet de sécurité.

### Exclus

| Exclu | Raison |
|---|---|
| Vrais comptes, inscription, mot de passe | Prototype sur données fictives. Un sélecteur de profil remplace la connexion |
| Notifications et rappels | « Si on a le temps » pour les rappels, sinon V2 |
| Interface parent, vue club, messagerie | V2 |
| Analyse vidéo automatique, analyse des gestes, capteurs et montres | V2 et vision 2028 |
| Diagnostic ou suivi médical | Lucidd n'est pas un outil de soin (risque réglementaire : dispositif médical) |
| Personnalisation des types de stats par le coach | Pilote. Le prototype utilise le modèle volley |

## 3. Acteurs et droits

| Acteur | Description |
|---|---|
| **Joueur** | Membre de l'équipe. Donne son ressenti, consulte ses stats, répond aux présences et aux convocations, choisit ce qu'il partage |
| **Coach** | Entraîneur de l'équipe. Saisit les stats, gère convocations et séances, écrit au groupe, partage ses systèmes de jeu |

| Action | Joueur | Coach |
|---|---|---|
| Voir ses stats | ✔ | — |
| Voir les stats de l'équipe | ✔ | ✔ |
| Saisir ou corriger une stat, importer la vidéo | — | ✔ |
| Voir la vidéo d'un match | — | ✔ |
| Donner son ressenti | ✔ | ✔ (après-match, le sien) |
| Voir le ressenti d'un joueur | Le sien | Uniquement les catégories partagées |
| Répondre présent ou absent | ✔ | — |
| Voir les présences de la semaine | ✔ | ✔ |
| Convoquer, justifier une non-sélection | — | ✔ |
| Voir sa convocation et sa justification | ✔ (la sienne uniquement) | ✔ (toutes) |
| Écrire au groupe, partager un système de jeu | — | ✔ |
| Lire les messages, les systèmes de jeu, les fiches conseils | ✔ | ✔ |

Toutes ces règles sont contrôlées côté serveur, même dans le prototype.

## 4. Exigences fonctionnelles

Priorité : **P1** = à faire absolument cette semaine, **P2** = si on a le temps.

### 4.1 Accès au prototype

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-01 | Choisir son profil : le coach ou l'un des 12 joueurs | P1 | Pas de mot de passe. Le profil choisi est gardé jusqu'au changement. On change de profil en 2 taps maximum (utile pendant les tests) |
| EF-02 | Données fictives chargées en base | P1 | Un seed Prisma crée l'équipe de 12 joueurs et 1 coach, avec 4 semaines de séances, stats, ressentis, présences et convocations (RG-20). Relançable pour remettre la démo à zéro |
| EF-03 | Accueil adapté au profil | P1 | Le joueur voit son ressenti à donner, sa dernière réussite en match, son sommeil des 7 derniers jours (pour lui seul), la prochaine séance, sa convocation et le message du coach. Le ressenti n'a pas d'onglet dans la barre du bas : il se donne depuis l'accueil ou la fiche de la séance. L'accueil du coach est la santé de son équipe (EF-60), suivie du message au groupe, de la prochaine séance et de ses présences, de l'effectif et des types de stats |
| EF-07 | Mettre une photo de profil | P2 | Facultative, ajoutée ou retirée dans « Mon profil ». Recadrée et réduite sur le téléphone (les données cachées de la photo sont retirées). Visible par la personne et ses équipes seulement. Sans photo : l'initiale |
| EF-05 | Choisir son équipe quand on en a plusieurs | P1 | Coach comme joueur. Sans choix mémorisé, écran de sélection. Avec une seule équipe, pas d'écran |
| EF-06 | Changer d'équipe depuis son profil | P1 | La pastille ouvre « Mon profil » : mes équipes, créer ou rejoindre une équipe. Le nom de l'équipe affichée est en haut de chaque écran, à côté de la pastille. On en change seulement dans « Mon profil » |

### 4.2 Calendrier et présences

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-10 | Voir les matchs et entraînements de la semaine | P1 | Date, heure, type (match ou entraînement), adversaire pour un match. Les séances de toutes mes équipes, avec un filtre par équipe (« Toutes » par défaut). Joueur : vue mois (maquette), un point par séance, détail du jour choisi. Coach : la semaine en cartes, avec l’état de la convocation et les réponses (maquette) |
| EF-11 | Le joueur répond présent ou absent à une séance | P1 | 1 tap. Modifiable jusqu'au début de la séance |
| EF-12 | Voir les réponses de l'équipe pour chaque séance | P1 | Nombre de présents, d'absents et de sans réponse, et la liste des joueurs |
| EF-14 | Le coach crée un match ou un entraînement | P1 | Date et heure de Paris, de 30 jours dans le passé à un an. Match : adversaire, domicile ou extérieur. Ajouté à l'équipe affichée |
| EF-15 | Gymnase d'une séance et score d'un match | P2 | Gymnase facultatif à la création. Le coach note le score « local » et « visiteur » sur la page du match (Stats) ; il s'affiche à l'équipe avec « Gagné », « Perdu » ou « Nul ». Sans score : rien, jamais 0 – 0 |
| EF-16 | Télécharger et supprimer ses données | P1 | Dans « Mon profil ». Téléchargement : un fichier JSON avec les seules données de la personne. Suppression : après confirmation écrite, compte, ressentis et fichiers effacés ; le seul coach d'une équipe la supprime aussi, après avertissement |

### 4.3 Convocations

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-20 | Le coach convoque les joueurs d'un match | P1 | Liste de l'effectif avec cases à cocher. Les réponses de présence sont affichées à côté de chaque joueur. Ouvrir un match côté coach (agenda) affiche directement cette liste ; elle est en lecture seule après le coup d'envoi |
| EF-21 | Le coach justifie chaque non-sélection | P1 | Un champ texte court par joueur non retenu. Obligatoire avant de publier les convocations |
| EF-22 | Le joueur voit s'il est convoqué | P1 | « Convoqué » ou « Non retenu », avec la justification s'il n'est pas retenu (RG-23) |

### 4.4 Stats

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-30 | Le coach saisit les stats d'un match par boutons | P1 | Choisir le joueur, puis des compteurs « réussis » et « ratés » avec « + » et « − » (maquette), enregistrés à chaque appui. Utilisable sur téléphone, au bord du terrain ou depuis la feuille de match |
| EF-31 | Le coach corrige une stat saisie | P1 | Les totaux sont recalculés immédiatement |
| EF-32 | Le joueur voit ses stats par match | P1 | Pour chaque type : % de réussite avec le nombre de tentatives (RG-02) |
| EF-33 | Le joueur voit son évolution sur les 4 semaines | P1 | Tableau ou courbe simple par type de stat |
| EF-34 | Voir les stats de l'équipe | P1 | % de réussite de l'équipe par match, et classement des joueurs par type. Le coach voit tous les matchs créés et en ouvre un (stats, saisie, vidéo) une fois la convocation envoyée |

### 4.5 Vidéo

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-40 | Rappel du droit à l'image avant l'import | P1 | Le coach confirme avoir informé les équipes et l'arbitre |
| EF-41 | Le coach importe la vidéo d'un match | P1 | MP4 ou MOV. Envoi direct vers le stockage (URL signée), barre de progression |
| EF-42 | Le coach regarde la vidéo jointe au match | P1 | Lecture, pause, retour de 5 s. Aucune analyse automatique |

### 4.6 Ressenti

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-49 | Consentement au suivi du ressenti | P1 | Écran dédié, case non précochée, preuve (date, version). Retrait dans Réglages : ressentis et notes vocales effacés |
| EF-50 | Le joueur donne son ressenti du jour | P1 | Fatigue, douleur, stress, motivation, sommeil, chacun sur 5 émojis (RG-10). Moins de 30 s. Un seul ressenti par jour, avec ou sans séance ; un second envoi le même jour le remplace. Proposé sur l'accueil et sur la fiche d'une séance du jour (décision du 09/12/2026) |
| EF-51 | ~~Ressenti après une séance~~ | — | Remplacé par le ressenti journalier (EF-50), décision du 09/12/2026 |
| EF-52 | Ajouter un commentaire écrit | P1 | Facultatif, 280 caractères maximum |
| EF-53 | Ajouter une note vocale | P1 | Facultative, 1 minute maximum, sans transcription. Le joueur peut la réécouter et la supprimer |
| EF-54 | Indiquer la phase de son cycle menstruel | P1 | Proposé uniquement aux joueuses qui l'activent dans leurs réglages. Facultatif. Toujours privé par défaut |
| EF-55 | Choisir ce qu'on partage avec le coach | P1 | Un interrupteur par catégorie (RG-11). Tout est désactivé par défaut. Effet immédiat sur la vue coach. Réglages accessibles depuis « Mon profil » |
| EF-56 | Voir l'historique de son ressenti | P1 | Les ressentis des 4 dernières semaines, jour par jour. Les 7 derniers jours sont dans « Mes stats », onglet « Ma semaine » ; l'historique complet est accessible de là et depuis « Mon profil » |
| EF-57 | Le coach donne son ressenti d'après-match | P1 | Note globale sur 5 émojis et commentaire facultatif. Visible par le coach seulement |
| EF-58 | Graphique qui relie le ressenti et les stats | P2 | Pour chaque match : ressenti d'avant-match et stats côte à côte. Des constats, jamais d'interprétation (RG-18) |
| EF-59 | Transcription des notes vocales | P2 | Le texte transcrit est affiché sous la note. Même règle de partage que la note |

### 4.7 Vue coach et équipe

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-60 | Santé de l'équipe | P1 | Sur l'accueil du coach : humeur moyenne, comptes « en forme », « à surveiller » et « non partagé », puis une ligne par joueur avec ce qu'il partage, sinon « non partagé » (RG-12). Les ressentis bas partagés sont mis en avant en haut de la liste (RG-13). Le coach repère un joueur en difficulté en moins de 5 s |
| EF-61 | Fiche d'un joueur | P1 | Ses stats, ses présences, et son ressenti pour les catégories partagées |
| EF-62 | Tendance anonyme de l'équipe | P2 | Voir RG-15 |
| EF-63 | Le coach écrit un message au groupe | P1 | Texte court, affiché sur l'accueil des joueurs avec sa date. Le dernier message reste en haut |
| EF-64 | Le coach partage un système de jeu | P1 | Image (PNG, JPG) ou PDF, avec un titre. Visible par toute l'équipe |
| EF-65 | Le joueur consulte les systèmes de jeu | P1 | Liste avec titre et aperçu (onglet « Équipe » du joueur, « Jeu » du coach), ouverture en plein écran |

### 4.8 Base de connaissances

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-70 | Consulter les fiches conseils | P1 | Fiches écrites par l'équipe (sans conseils de nutrition), classées par thème (sommeil, stress, motivation, récupération, mental, cycle menstruel…). Accessibles depuis « Mon profil » |
| EF-71 | Fiches proposées selon le ressenti | P1 | Après un ressenti, 1 à 3 fiches liées aux critères les plus bas (RG-16) |
| EF-72 | Fiches sans avis médical | P1 | Conseils d'entraînement uniquement. Les fiches sur la douleur renvoient vers un médecin ou un kiné si elle dure |

### 4.9 Filet de sécurité

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-80 | Repérer un ressenti durablement bas ou déclaré | P1 | Voir RG-17 |
| EF-81 | Afficher un message bienveillant et des ressources | P1 | 3114, médecin traitant, Mon soutien psy. Aucun mot médical. Le coach n'est jamais prévenu |
| EF-82 | Ressources accessibles à tous | P1 | Une page accessible depuis le menu, quel que soit le profil |

### 4.10 Hors prototype

| ID | Exigence | Prio | Critères d'acceptation |
|---|---|---|---|
| EF-90 | Rappels avant les matchs et entraînements | P2 | Rappel affiché dans l'appli la veille de la séance (sans notification push) |
| EF-91 | Landing page avec liste d'attente | P2 | Présentation de Lucidd et formulaire e-mail. Consentement à l'envoi d'e-mails, sans case précochée. Aucune mesure d'audience tierce |

## 5. Règles de gestion

| ID | Règle |
|---|---|
| RG-01 | ~~Stat en mode compteur~~ : supprimée, chaque action est réussie ou ratée (décision du 09/12/2026) |
| RG-02 | **Stat** = réussies ÷ (réussies + ratées), toujours affichée avec le nombre de tentatives |
| RG-03 | **Types de stats** : définis par sport dans un fichier de configuration (annexe A). Ils décrivent des actions de jeu, jamais un état mental ou de santé |
| RG-10 | **Échelle du ressenti** : 5 émojis, codés de 1 (très bas) à 5 (très bien). Pour la fatigue, la douleur et le stress, l'échelle est orientée pour que 5 reste toujours « ça va bien » (ex. 5 = pas de douleur) |
| RG-11 | **Catégories de partage** : humeur globale, détail du ressenti, commentaires (texte et vocal), cycle menstruel. **Rien n'est partagé par défaut** (décision du 09/12/2026). Les choix se font **équipe par équipe** : le ressenti du jour est visible du coach de chaque équipe à laquelle le joueur le partage |
| RG-12 | **Données absentes** : une donnée non partagée ou non saisie s'affiche « non partagé » ou « pas de réponse » côté coach, jamais 0 |
| RG-13 | **Ressenti bas** : moyenne des critères ≤ 2 sur le dernier ressenti. Sert à mettre un joueur en avant dans la santé de l'équipe, seulement pour les catégories qu'il partage |
| RG-14 | **Humeur globale** : moyenne des 5 critères du ressenti, arrondie, affichée en un émoji |
| RG-15 | **Tendance anonyme de l'équipe** : moyenne de l'humeur globale sur les ressentis des 7 derniers jours, partagés ou non. Affichée à partir de 5 joueurs ayant répondu, sinon rien |
| RG-16 | **Choix des fiches** : chaque fiche est liée à un ou plusieurs critères. On propose les fiches des critères notés 1 ou 2, au plus 3 fiches. Si aucun critère n'est bas, pas de suggestion |
| RG-17 | **Filet de sécurité** : 3 ressentis de suite avec une humeur globale ≤ 2, ou le joueur indique explicitement que ça ne va pas |
| RG-18 | **Constats ressenti et stats** : uniquement des comparaisons simples (« quand ta fatigue était à 4 ou plus, ta réception était à 68 % en moyenne »), à partir de 5 matchs. Un lien constaté n'est pas une cause |
| RG-20 | **Données fictives** : 12 joueurs (dont des joueuses, certaines avec le cycle activé), 1 coach, modèle volley, 4 semaines avec 2 entraînements et 1 match par semaine. Plusieurs joueurs partagent tout ou partie de leur ressenti, au moins un a un ressenti bas partagé, au moins un ne partage rien |
| RG-21 | **Présence** : réponse « présent », « absent » ou aucune réponse. Modifiable jusqu'au début de la séance |
| RG-22 | **Convocation** : publiée par le coach pour un match. Tout joueur non retenu a une justification |
| RG-23 | **Confidentialité des convocations** : la justification d'un joueur n'est visible que par ce joueur et le coach |

Les critères du ressenti et les seuils de RG-13, RG-16 et RG-17 sont des propositions, à valider par un psychologue du sport avant le pilote.

## 6. Exigences non fonctionnelles

| ID | Exigence |
|---|---|
| ENF-01 | PWA installable, conçue d'abord pour le mobile |
| ENF-02 | Ressenti ≤ 30 s, chaque parcours faisable sans aide |
| ENF-03 | Pictogrammes compréhensibles sans lire. Interface en français, tutoiement, ton de l'entraînement, aucun vocabulaire médical |
| ENF-04 | Accessibilité : contrastes suffisants, cibles tactiles de 44 px minimum, chaque émoji a un libellé pour les lecteurs d'écran |
| ENF-05 | Sécurité : HTTPS, contrôle des droits côté serveur, ressenti dans le schéma `mental` séparé et pseudonymisé, fichiers dans un stockage privé avec des URL signées de courte durée |
| ENF-06 | Aucune donnée de ressenti dans les logs ni dans les URL, aucun outil de mesure d'audience tiers |
| ENF-07 | Données fictives uniquement sur le VPS de démo (non certifié HDS) |

## 7. Pour le pilote en clubs (après le challenge)

À ajouter avant de passer aux vraies données (voir la [roadmap](roadmap.md), étape 1) :

- Vrais comptes (Better Auth), création du club et invitation des joueurs par code
- Accord parental pour les moins de 15 ans
- Écran de consentement dédié au ressenti, avec preuve (date, version du texte), et retrait aussi simple que l'accord, qui supprime les données
- Droits dans les paramètres : voir, exporter et supprimer ses données
- Planning des séances créé par le coach, personnalisation des types de stats
- Alertes de forme quand un joueur a plusieurs ressentis bas (à concilier avec le filet de sécurité : le coach n'est pas prévenu d'un mal-être)
- Hébergeur certifié HDS dans l'UE, AIPD terminée, registre RGPD

## 8. Points ouverts

| Sujet | Question |
|---|---|
| Cible principale | Joueurs ou entraîneurs ? Décision de l'équipe attendue le 10/12 |
| Partage par défaut | Le document d'équipe dit « humeur globale », la décision du 09/12 dit « rien » : à reporter dans le document |
| Base de données | Le document d'équipe prévoit un prototype sans base ; choix technique du 09/12 : seed PostgreSQL |
| Douleur | Réintroduite dans le ressenti alors que le suivi des blessures avait été abandonné le 08/12. Mode blessure : V2 ou plus tard ? |
| Validation des contenus | Critères du ressenti (psychologue du sport), fiches cycle menstruel (spécialiste), modèles de stats (coachs) |
| Durée de conservation | Vidéos, notes vocales, ressentis : à fixer avant le pilote |
| Cible 3 | Préparateurs mentaux et psys |

## 9. Glossaire

| Terme | Définition |
|---|---|
| Catégorie de partage | Partie du ressenti que le joueur choisit de montrer ou non à son coach (RG-11) |
| Convocation | Liste des joueurs retenus pour un match, avec la justification des non-retenus |
| Fiche conseil | Texte court de la base de connaissances, lié à un ou plusieurs critères du ressenti |
| HDS | Hébergeur de données de santé, certification obligatoire en France pour héberger des données de santé pour le compte d'un tiers |
| Humeur globale | Résumé du ressenti en un émoji (RG-14) |
| Présence | Réponse d'un joueur à une séance : présent, absent ou pas de réponse |
| PWA | Application web installable sur le téléphone comme une appli |
| Ressenti | Ce que le joueur déclare avant ou après une séance : fatigue, douleur, stress, motivation, sommeil, et en option commentaire, note vocale, phase du cycle |
| Séance | Un match ou un entraînement |
| Système de jeu | Schéma tactique partagé par le coach, en image ou en PDF |
| Type de stat | Catégorie d'action de jeu (ex. Attaque) |

## Annexe A. Modèles de stats

Propositions à valider par un coach de chaque sport. Le prototype utilise le modèle volley.

| Sport | Type de stat | Code | Mode |
|---|---|---|---|
| Volley | Attaque | ATT | réussite |
| | Réception | REC | réussite |
| | Service | SER | réussite |
| | Bloc | BLO | réussite |
| Football | Tir cadré | TIR | réussite |
| | Passe | PAS | réussite |
| | Duel | DUE | réussite |
| | But | BUT | réussite |
| | Passe décisive | PD | réussite |
| | Récupération | REC | réussite |
| Basket | Tir à 2 pts | T2 | réussite |
| | Tir à 3 pts | T3 | réussite |
| | Lancer franc | LF | réussite |
| | Rebond | REB | réussite |
| | Passe décisive | PD | réussite |
| Handball | Tir | TIR | réussite |
| | Passe décisive | PD | réussite |
| | Arrêt | ARR | réussite |
| Rugby | Plaquage | PLA | réussite |
| | Touche | TOU | réussite |
| | Essai | ESS | réussite |
| | Franchissement | FRA | réussite |
