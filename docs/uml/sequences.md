# Diagrammes de séquence

Pour régénérer une image depuis sa source PlantUML :

```bash
curl -s -X POST https://kroki.io/plantuml/png -H "Content-Type: text/plain" --data-binary "@sequence-consentement.puml" -o sequence-consentement.png
```

## Consentement, partage et consultation par le coach

![Séquence consentement](sequence-consentement.png)

Source : [sequence-consentement.puml](sequence-consentement.puml). Exigences : EF-60 à EF-63, EF-70, EF-100, RG-03, RG-04, RG-07.

- Le serveur refuse tout check-in sans consentement valide (RG-03).
- Quand le coach consulte un joueur, le **serveur** filtre selon le partage avant de répondre. L'appli du coach ne reçoit jamais une donnée non partagée.

## Analyse vidéo d'un match

![Séquence analyse vidéo](sequence-analyse-video.png)

Source : [sequence-analyse-video.puml](sequence-analyse-video.puml). Exigences : EF-40 à EF-47, EF-50, RG-01, RG-02, RG-09.

- La vidéo part **directement** du téléphone vers le stockage, avec une adresse signée valable quelques minutes. Elle ne passe pas par le serveur.
- À la clôture, la vidéo est supprimée et les stats sont publiées.
- Les stats ne sont pas stockées : le serveur les calcule à partir des actions quand le joueur les consulte.
