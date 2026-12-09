# Diagrammes de séquence

> **Basé sur la v0.2 du cahier des charges (08/12/2026)** : les identifiants EF-xx et RG-xx cités ici renvoient à l'ancienne version. Le périmètre a changé le 09/12 (prototype Lucidd, voir [AGENTS.md](../../AGENTS.md) et la [roadmap](../roadmap.md)) : à mettre à jour.

Pour régénérer une image depuis sa source PlantUML :

```bash
curl -s -X POST https://kroki.io/plantuml/png -H "Content-Type: text/plain" --data-binary "@sequence-consentement.puml" -o sequence-consentement.png
```

## Consentement, partage et consultation par le coach

![Séquence consentement](sequence-consentement.png)

Source : [sequence-consentement.puml](sequence-consentement.puml). Exigences : EF-60 à EF-63, EF-70, EF-100, RG-03, RG-04, RG-07.

- Le serveur refuse tout check-in sans consentement valide (RG-03).
- Quand le coach consulte un joueur, le **serveur** filtre selon le partage avant de répondre. L'appli du coach ne reçoit jamais une donnée non partagée.

## Saisie des stats d'un match

![Séquence saisie des stats](sequence-analyse-video.png)

Source : [sequence-analyse-video.puml](sequence-analyse-video.puml). Exigences : EF-40 à EF-49, EF-50, RG-01, RG-02, RG-09, RG-15.

- La vidéo est facultative : les blocs « opt » ne s'exécutent que s'il y a une vidéo. Sans vidéo, le coach saisit les actions directement, et elles n'ont pas de temps de vidéo.

- La vidéo part **directement** du téléphone vers le stockage, avec une adresse signée valable quelques minutes. Elle ne passe pas par le serveur.
- À la clôture, la vidéo est supprimée et les stats sont publiées.
- Les stats ne sont pas stockées : le serveur les calcule à partir des actions quand le joueur les consulte.
