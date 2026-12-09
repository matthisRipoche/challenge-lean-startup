# Recette du prototype, jeudi 10/12

À dérouler **jeudi matin, sur la démo, avec un téléphone**, puis les tests avec 5 testeurs l'après-midi.
Adresse : <https://app.lucidd.matthisripoche.com>

## 0. Bloquant : à régler avant tout

Constat du mercredi 09/12 au soir : la démo est en mode « vrais comptes ».

- [ ] Choisir un profil doit ouvrir l'accueil. Aujourd'hui, ça renvoie à `/connexion` (`AUTH_MODE: better-auth` dans `deploy/docker-compose.prod.yml`).
- [ ] L'équipe fictive doit être rechargée au déploiement. Aujourd'hui, seules les migrations tournent (`deploy/Dockerfile`) : les profils affichés viennent d'un ancien chargement.

**Ne pas commencer la recette tant que ces deux points ne sont pas réglés.**

## 1. Avant de commencer

- [ ] Dernier déploiement vert (GitHub → Actions → Déployer).
- [ ] Les dates sont à jour : des séances à venir cette semaine, la dernière séance passée date de moins d'une semaine.
- [ ] Un iPhone et un Android si possible.
- [ ] L'appli s'installe sur l'écran d'accueil et s'ouvre en plein écran.
- [ ] **Plus aucun push sur `main` après jeudi 12 h** : un déploiement remet les données à zéro.

**Données fictives uniquement.** La voix d'un testeur et une vraie vidéo sont des données réelles :

- note vocale : lire une phrase inventée, sans nom, puis la **supprimer avec la corbeille et valider** (recharger les données n'efface pas le fichier) ;
- vidéo : utiliser un clip court sans personne à l'image.

## 2. Parcours joueur

Profil **Lucas** (ressenti « après » encore à donner).

| ✔ | Étape | Attendu |
|---|---|---|
| [ ] | Accueil → « Comment tu te sens ? » | 5 visages par critère, validation en **moins de 30 s** |
| [ ] | Accueil → « Comment c'était ? » | Idem, puis écran de remerciement |
| [ ] | « Écrire un mot » | Le texte est gardé |
| [ ] | « Note vocale » : enregistrer, réécouter, valider, rouvrir | Le micro est demandé, la note se réécoute (**à vérifier en priorité sur iPhone**) |
| [ ] | Corbeille puis « Valider » | La note a disparu |
| [ ] | Réglages → partage | Chaque catégorie s'active et se coupe, avec effet immédiat côté coach |
| [ ] | Calendrier → présent / absent | La réponse est enregistrée |
| [ ] | Match à venir | La convocation s'affiche une fois publiée par le coach |
| [ ] | Stats | Mes stats et celles de l'équipe |
| [ ] | Accueil → message du coach, systèmes de jeu | Le message et les 3 schémas s'ouvrent |
| [ ] | Aide | 3114, médecin traitant, Mon soutien psy |

Profil **Emma** : « Mon cycle » apparaît dans le ressenti.

Profil **Inès** (ne partage rien) : après un ressenti bas, le message bienveillant s'affiche. Rien n'apparaît côté coach.

## 3. Parcours coach (Marc)

**À faire avant les parcours joueur** : un nouveau ressenti de Lucas changerait la réponse de la première ligne.

| ✔ | Étape | Attendu |
|---|---|---|
| [ ] | Santé de l'équipe, chronométré | Le coach nomme le joueur en difficulté (**Lucas ou Théo**) en **moins de 5 s** |
| [ ] | Même écran | Inès est « non partagé », jamais une note |
| [ ] | Fiche de Lucas | Détail, commentaires et note vocale de démo (un simple son) |
| [ ] | Calendrier → match à venir → « Convoquer les joueurs » | Cases à cocher, justification pour les non-retenus |
| [ ] | Calendrier → semaine précédente → match → « Saisir les stats » | Un tap ajoute une action, l'annulation la retire |
| [ ] | Avis d'après-match | Enregistré |
| [ ] | Dernier match joué → « Vidéo du match » | Le clip de démo se lit, pause, retour de 5 s |
| [ ] | Un match plus ancien → « Vidéo du match » | Rappel du droit à l'image, puis import d'un clip court avec progression |
| [ ] | Accueil → « Écrire au groupe » | Le message s'affiche chez un joueur |
| [ ] | Systèmes → ajouter une image ou un PDF | Visible chez un joueur |

## 4. Pendant les tests (3 joueurs, 2 coachs)

Les 2 coachs passent **en premier**. Donner à chaque joueur un profil différent : Lucas, Léa, puis un troisième.

| Mesure | Comment | Testeur 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| Temps du ressenti « avant » (s) | Chronomètre | | | | | |
| Temps du ressenti « après » (s) | Chronomètre | | | | | |
| Pictogrammes compris sans lire | « Que veut dire ce visage ? Cette icône ? » | | | | | |
| Parcours fini sans aide | Oui / non | | | | | |
| Joueur en difficulté nommé (s) | Coachs seulement | | | | | |

Ne pas aider, noter où la personne hésite et ses mots exacts.

## 5. Limites connues

- Une vidéo importée ne se supprime pas depuis l'appli.
- Un gros fichier peut être coupé à l'envoi (non vérifié au-delà de quelques Ko).
- Un MOV d'iPhone peut ne pas se lire sur Android ou dans Chrome : préférer un MP4.
- Pour repartir de zéro entre deux testeurs : GitHub → Actions → Déployer → Run workflow (environ 3 min), **une fois le point 0 réglé**.
