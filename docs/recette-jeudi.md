# Recette du prototype, jeudi 10/12

À dérouler **jeudi matin, sur la démo, avec un téléphone**, puis les tests avec 5 testeurs l'après-midi.
Adresse : <https://app.lucidd.matthisripoche.com>

La démo fonctionne avec de **vrais comptes**, sans équipe fictive (décision du 09/12).

## 0. Préparer l'équipe de test (jeudi matin)

La démo part vide. Avant l'arrivée des testeurs :

- [ ] Un coach s'inscrit, crée une équipe et ajoute **un entraînement la veille** et **un match à venir**.
- [ ] Au moins 5 joueurs inventés rejoignent l'équipe et acceptent le suivi.
- [ ] Chacun donne un ressenti « après » et partage son humeur. **Un seul** note tout très bas : c'est le joueur que les coachs doivent repérer.

## 1. Avant de commencer

- [ ] Dernier déploiement vert (GitHub → Actions → Déployer).
- [ ] Un iPhone et un Android si possible.
- [ ] L'appli s'installe sur l'écran d'accueil et s'ouvre en plein écran.

Une séance créée par erreur ne peut pas être supprimée depuis l'appli.

**Aucune donnée réelle** (le serveur n'est pas certifié HDS) : s'inscrire avec un prénom, un nom, une date de naissance et une adresse inventés.

## 2. Parcours possibles

| ✔ | Qui | Étape | Attendu |
|---|---|---|---|
| [ ] | Coach | S'inscrire, créer une équipe | Un code d'invitation s'affiche |
| [ ] | Joueur | S'inscrire, rejoindre avec le code | Il apparaît dans l'effectif |
| [ ] | Les deux | Se déconnecter, se reconnecter | Retour sur l'accueil |
| [ ] | Coach | Calendrier → « Ajouter une séance » (entraînement puis match) | La séance apparaît dans le calendrier |
| [ ] | Joueur | Ressenti → écran d'accord | Case non précochée, puis le suivi s'ouvre |
| [ ] | Joueur | Ressenti avant puis après, avec note vocale | En **moins de 30 s** chacun (**micro à vérifier sur iPhone**) |
| [ ] | Joueur | Calendrier → présent / absent | La réponse est enregistrée |
| [ ] | Coach | Convocations, saisie des stats, avis d'après-match | Convocations et stats visibles chez le joueur |
| [ ] | Coach | Santé de l'équipe, chronométré | Le joueur en difficulté est nommé en **moins de 5 s** |
| [ ] | Coach | Vidéo d'un match passé : droit à l'image, import d'un clip court | Lecture, pause, retour de 5 s |
| [ ] | Joueur | Réglages → « Retirer et effacer » (sur un compte d'essai) | Ressentis effacés, coach : « non partagé » |
| [ ] | Coach | Créer une 2e équipe depuis « Mon profil » | Les deux équipes sont listées |
| [ ] | Joueur | Rejoindre la 2e équipe | Rien n'y est partagé par défaut |
| [ ] | Les deux | Rouvrir l'appli dans un navigateur neuf | L'écran « Quelle équipe ? » s'affiche |
| [ ] | Coach | Types de stats : ajouter, renommer, archiver | La liste suit |
| [ ] | Coach | « Écrire au groupe » | Le message s'affiche chez le joueur |
| [ ] | Coach | Calendrier → un match → ajouter un système (image ou PDF) | Visible chez le joueur |
| [ ] | Joueur | Réglages → partage | Les interrupteurs répondent |
| [ ] | Joueur | Aide | 3114, médecin traitant, Mon soutien psy |

## 4. Pendant les tests (3 joueurs, 2 coachs)

Chaque testeur utilise un compte inventé.

| Mesure | Comment | Testeur 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| Temps du ressenti « avant » (s) | Chronomètre | | | | | |
| Temps du ressenti « après » (s) | Chronomètre | | | | | |
| Pictogrammes compris sans lire | « Que veut dire ce visage ? Cette icône ? » | | | | | |
| Parcours fini sans aide | Oui / non | | | | | |
| Joueur en difficulté nommé (s) | Coachs seulement | | | | | |

Ne pas aider, noter où la personne hésite et ses mots exacts.
