# Mettre en production (issue #9)

> Démo uniquement, avec des **données fictives** : le VPS n'est pas couvert par la certification HDS.

## Où sont les secrets

Dans GitHub : **Settings → Environments → production**. Seule la branche `main` peut les utiliser.

| Nom | Type | Contenu |
|---|---|---|
| `DOMAIN` | variable | `app.lucidd.matthisripoche.com` (la racine `lucidd.matthisripoche.com` sert la landing page) |
| `POSTGRES_PASSWORD` | secret | Généré par le script |
| `BETTER_AUTH_SECRET` | secret | Secret de Better Auth (sessions), généré par le script. Le changer déconnecte tout le monde |
| `SSH_HOST`, `SSH_USER`, `SSH_PORT` | secret | Adresse, utilisateur et port SSH du VPS |
| `SSH_PRIVATE_KEY` | secret | Clé dédiée au déploiement (`~/.ssh/mdsu_deploy`) |
| `SSH_KNOWN_HOSTS` | secret | Empreinte du VPS |

GitHub ne permet pas de relire un secret. À chaque déploiement, le workflow écrit `/opt/mdsu/.env` sur le VPS (lisible par le seul utilisateur SSH) : ne pas le modifier à la main.

La clé de déploiement donne un accès Docker au VPS, donc à tout le serveur. Toute personne qui peut pousser sur `main` peut l'utiliser.

## Une seule fois

1. Sur le VPS, créer le dossier de l'appli : `sudo install -d -o "$USER" -g "$USER" -m 750 /opt/mdsu`. Docker, Traefik et le réseau `frontend` sont déjà en place. Le [script de préparation](vps/README.md) sert à un VPS neuf : sur celui-ci, ses mises à jour système peuvent redémarrer les autres services.
2. Créer l'enregistrement DNS **A** du domaine vers l'IP du VPS.
3. Sur ton poste :

   ```bash
   ./deploy/github-secrets.sh app.lucidd.matthisripoche.com
   ssh-copy-id -i ~/.ssh/mdsu_deploy.pub vpsperso
   ```

## Déployer

Le déploiement part tout seul à chaque push sur `main`, une fois la CI réussie. Pour relancer à la main : GitHub → **Actions → Déployer → Run workflow** sur `main` (ou `gh workflow run deploy.yml`).

Le workflow construit les images, les publie sur GitHub Container Registry, copie la configuration sur le VPS, applique les migrations, démarre l'appli et vérifie `https://<domaine>/api/health`.

### Pas de seed en production

À chaque déploiement, les images des déploiements précédents de l'appli sont supprimées du VPS avant le téléchargement (les autres projets du VPS ne sont pas touchés).

L'image `migrate` lance uniquement `prisma migrate deploy`. L'équipe fictive n'est jamais chargée en production. En local : `npm run db:seed` (rejouable). Si des comptes `@demo.lucidd.test` ou l'équipe « Volley Club Démo » existent déjà en production (anciens déploiements), ils restent en base : il faut les supprimer à la main.

## Fichiers

Les systèmes de jeu (et plus tard les notes vocales et les vidéos) sont des fichiers, envoyés directement du navigateur vers le stockage par URL signée de 5 minutes.

1. **Tant que les `S3_*` sont vides**, les fichiers vivent dans le volume Docker `files` du VPS (pilote « local »). Ils sont perdus si le volume est supprimé : acceptable, ce sont des données fictives.
2. **Pour passer à OVHcloud Object Storage** : créer un bucket privé dans une région de l'UE et un utilisateur S3 avec des droits sur ce bucket seulement. Renseigner `S3_ENDPOINT` (`https://s3.<région>.io.cloud.ovh.net`), `S3_REGION` (minuscules, ex. `gra`) et `S3_BUCKET` en variables, `S3_ACCESS_KEY` et `S3_SECRET_KEY` en secrets de l'environnement `production` (`gh secret set S3_ACCESS_KEY --env production`), puis relancer le déploiement. Aucun changement de code.
3. **CORS du bucket**, obligatoire car le navigateur envoie directement : origines `https://<DOMAIN>` et `http://localhost:3000`, méthodes `PUT` et `GET`, en-têtes autorisés `Content-Type`, `MaxAgeSeconds` 3000. À appliquer avec `aws s3api put-bucket-cors --endpoint-url <S3_ENDPOINT> --bucket <bucket> --cors-configuration file://cors.json`.
4. **Essai à la main** : envoyer un PNG depuis `/systemes/nouveau`, vérifier qu'il s'affiche, vérifier que l'URL brute du bucket sans signature répond 403, vérifier qu'une URL signée expire après 5 minutes.

## En cas de problème

Sur le VPS :

```bash
cd /opt/mdsu
docker compose -f docker-compose.prod.yml ps -a
docker compose -f docker-compose.prod.yml logs --tail 50 migrate app
docker logs --tail 50 traefik-traefik-1
```

## Changer le mot de passe de la base

Modifier le secret ne suffit pas, la base garde l'ancien. Le changer aussi dans PostgreSQL (`ALTER USER mdsu PASSWORD '…';`), puis mettre à jour le secret et redéployer.
