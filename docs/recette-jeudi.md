# Recette du prototype, jeudi 10/12

À dérouler **jeudi matin, sur la démo, avec un téléphone**, puis les tests avec 5 testeurs l'après-midi.
Adresse : <https://app.lucidd.matthisripoche.com>

La démo fonctionne avec de **vrais comptes**, sans équipe fictive (décision du 09/12).

## 0. Ce qui ne peut pas être testé aujourd'hui

- [ ] **Séances et matchs** : aucun écran ne permet d'en créer. Sans eux : pas de présences, de convocations, de saisie de stats ni de vidéo.
- [ ] **Ressenti** : un compte inscrit n'a pas le consentement qui permet de l'enregistrer (seul le chargement local en crée un).

Tant que ces deux points restent ouverts, **les mesures des tests (temps du ressenti, joueur en difficulté) sont impossibles**.

## 1. Avant de commencer

- [ ] Dernier déploiement vert (GitHub → Actions → Déployer).
- [ ] Un iPhone et un Android si possible.
- [ ] L'appli s'installe sur l'écran d'accueil et s'ouvre en plein écran.

**Aucune donnée réelle** (le serveur n'est pas certifié HDS) : s'inscrire avec un prénom, un nom, une date de naissance et une adresse inventés.

## 2. Parcours possibles

| ✔ | Qui | Étape | Attendu |
|---|---|---|---|
| [ ] | Coach | S'inscrire, créer une équipe | Un code d'invitation s'affiche |
| [ ] | Joueur | S'inscrire, rejoindre avec le code | Il apparaît dans l'effectif |
| [ ] | Les deux | Se déconnecter, se reconnecter | Retour sur l'accueil |
| [ ] | Coach | Créer une 2e équipe depuis « Mon profil » | Les deux équipes sont listées |
| [ ] | Joueur | Rejoindre la 2e équipe | Rien n'y est partagé par défaut |
| [ ] | Les deux | Rouvrir l'appli dans un navigateur neuf | L'écran « Quelle équipe ? » s'affiche |
| [ ] | Coach | Types de stats : ajouter, renommer, archiver | La liste suit |
| [ ] | Coach | « Écrire au groupe » | Le message s'affiche chez le joueur |
| [ ] | Coach | Systèmes → ajouter une image ou un PDF | Visible chez le joueur |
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
