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

La CI construit les images et les publie sur GitHub Container Registry (depuis `main` seulement). Le workflow « Déployer » copie ensuite la configuration sur le VPS et y lance [`deployer.sh`](deployer.sh) :

1. télécharge les nouvelles images ;
2. sauvegarde la base dans `/opt/mdsu/backups/` ;
3. applique les migrations et démarre l'appli ;
4. si `/api/health` ne répond pas en une minute, relance la version précédente et marque le déploiement en échec.

Enfin, il vérifie `https://<domaine>/api/health` depuis l'extérieur. Cette dernière vérification ne déclenche pas de retour arrière (elle teste surtout le DNS, le certificat et Traefik).

Relancer « Déployer » à la main suppose que la CI de ce commit a publié ses images.

### Retour arrière et sauvegardes

Le retour automatique remet l'ancienne version de l'appli, **pas l'ancienne base** : les migrations appliquées restent. Écrire des migrations que la version précédente supporte (ajouter d'abord, supprimer au déploiement suivant). Après une migration en échec, la débloquer avant de redéployer (`prisma migrate resolve`).

Les sauvegardes contiennent des données de santé : elles restent sur le VPS, lisibles par le seul utilisateur SSH, 5 au plus et 7 jours au plus (le ménage se fait à chaque déploiement). Un compte supprimé y figure donc jusqu'à leur rotation. Pour restaurer, sur le VPS :

```bash
cd /opt/mdsu
docker compose -f docker-compose.prod.yml stop app
docker compose -f docker-compose.prod.yml exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --single-transaction' < backups/<fichier>.dump
docker compose -f docker-compose.prod.yml up -d --no-deps app
```

### Pas de seed en production

À chaque déploiement, les anciennes images de l'appli sont supprimées du VPS avant le téléchargement, sauf celles de la version en ligne (les autres projets du VPS ne sont pas touchés).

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
