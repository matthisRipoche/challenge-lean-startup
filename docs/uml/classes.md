# Diagramme de classes

> **Mis à jour le 09/12 pour le prototype Lucidd** (voir [AGENTS.md](../../AGENTS.md) et la [roadmap](../roadmap.md)) : le texte et le source PlantUML suivent le schéma Prisma. L'image `classes.png` est à régénérer avec la commande ci-dessous (non refaite : elle envoie le diagramme à un service externe).

![Diagramme de classes](classes.png)

Source : [classes.puml](classes.puml) (PlantUML). Pour régénérer l'image :

```bash
curl -s -X POST https://kroki.io/plantuml/png -H "Content-Type: text/plain" --data-binary "@classes.puml" -o classes.png
```

| Classe | Rôle | Exigences |
|---|---|---|
| Utilisateur | Joueur ou coach (prénom, nom, e-mail, date de naissance, poids, métier, sexe) | EF-01 à EF-04 |
| AccordParental | Accord d'un parent pour un utilisateur de moins de 18 ans | EF-03, RG-10 |
| Equipe | Équipe d'un coach : sport, club, niveau, catégorie, code d'invitation | EF-10 à EF-13 |
| TypeDeStat | Type de stat de l'équipe, copié du modèle du sport puis personnalisé | EF-20 à EF-25, RG-08, RG-11 |
| Seance | Match ou entraînement | EF-30 à EF-32 |
| Video | Vidéo d'un match, supprimée après l'analyse | EF-40 à EF-48 |
| Action | Geste de jeu saisi par le coach, sur la vidéo ou sans (pas de temps de vidéo dans ce cas) | EF-44 à EF-46, EF-49, RG-01, RG-02, RG-15 |
| Consentement | Accord du joueur au suivi mental | EF-60, EF-65, RG-03 |
| Partage | Ce que le joueur montre à son coach, par catégorie | EF-62 à EF-64, RG-04 |
| Ressenti | Ressenti d'un joueur avant ou après une séance (5 critères, commentaire, note vocale, phase du cycle) | EF-50 à EF-56 |
| RéglageRessenti | Suivi du cycle activé ou non | EF-54 |
| Presence | Réponse présent ou absent à une séance (pas de ligne = pas de réponse) | EF-10 à EF-12, RG-21 |
| Convocation | Joueur retenu ou non pour un match, avec justification | EF-20 à EF-22, RG-22, RG-23 |
| MessageEquipe | Message du coach au groupe | EF-63 |
| SystemeDeJeu | Fichier de système de jeu de l'équipe | EF-64 |
| AvisCoachMatch | Avis du coach sur un match, visible de lui seul | EF-57 |

**Deux blocs séparés** : les données mentales (Ressenti, RéglageRessenti) sont des données de santé. Elles sont stockées dans un schéma à part, reliées à l'utilisateur uniquement par un identifiant pseudonyme. Le consentement et le choix de partage restent dans le bloc « Compte et jeu » : ce ne sont pas des données de santé, et le serveur en a besoin pour filtrer ce que voit le coach.

**Équipe et utilisateur** : un coach crée 0 à plusieurs équipes (`coach de`). Un joueur appartient à 0 ou 1 équipe (`joueur de`, la table `membership` en base).

**À trancher** : `poids`, `metier`, `sexe`, `club`, `niveau` et `categorie` viennent de la première conception du groupe. Aucune exigence EF-xx ne les utilise, et la règle de minimisation (RG RGPD, AGENTS.md) demande qu'un champ serve une fonction du MVP. Le poids et le sexe sont de plus proches de données de santé. À garder seulement si le groupe leur trouve un usage, sinon à retirer du diagramme.

Simplifications par rapport au modèle de données de l'analyse technique : le formulaire de retours n'est pas représenté.
