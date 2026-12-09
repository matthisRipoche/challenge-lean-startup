# Diagramme de cas d'utilisation

> **Basé sur la v0.2 du cahier des charges (08/12/2026)** : les identifiants EF-xx et RG-xx cités ici renvoient à l'ancienne version. Le périmètre a changé le 09/12 (prototype Lucidd, voir [AGENTS.md](../../AGENTS.md) et la [roadmap](../roadmap.md)) : à mettre à jour.

![Cas d'utilisation](cas-utilisation.png)

Source : [cas-utilisation.puml](cas-utilisation.puml) (PlantUML). Pour régénérer l'image :

```bash
curl -s -X POST https://kroki.io/plantuml/png -H "Content-Type: text/plain" --data-binary "@cas-utilisation.puml" -o cas-utilisation.png
```

| Cas d'utilisation | Acteur | Exigences |
|---|---|---|
| S'inscrire | Joueur, Coach | EF-01 à EF-04 |
| Donner l'accord parental | Parent (joueur de moins de 18 ans) | EF-03 |
| Accepter le suivi mental et choisir ce que voit le coach | Joueur | EF-60 à EF-65 |
| Faire son check-in | Joueur | EF-70 à EF-72 |
| Donner son avis sur un match | Joueur | EF-80 à EF-82 |
| Consulter ses stats et son suivi | Joueur | EF-50, EF-51, EF-90 à EF-93 |
| Créer l'équipe et les types de stats | Coach | EF-10, EF-20 à EF-25 |
| Saisir les stats d'un match (avec ou sans vidéo) | Coach | EF-40 à EF-49 |
| Consulter les stats et le suivi partagé | Coach | EF-52, EF-100 à EF-102 |

Le coach n'a aucun lien avec le check-in ni avec l'avis du joueur : il ne voit que le suivi que le joueur a choisi de partager.
