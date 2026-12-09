# Mettre en production (issue #9)

> Démo uniquement, avec des **données fictives** : le VPS n'est pas couvert par la certification HDS.

## Où sont les secrets

Dans GitHub : **Settings → Environments → production**. Seule la branche `main` peut les utiliser.

| Nom | Type | Contenu |
|---|---|---|
| `DOMAIN` | variable | `lucidd.matthisripoche.com` |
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
   ./deploy/github-secrets.sh lucidd.matthisripoche.com
   ssh-copy-id -i ~/.ssh/mdsu_deploy.pub vpsperso
   ```

## Déployer

Le déploiement part tout seul à chaque push sur `main`, une fois la CI réussie. Pour relancer à la main : GitHub → **Actions → Déployer → Run workflow** sur `main` (ou `gh workflow run deploy.yml`).

Le workflow construit les images, les publie sur GitHub Container Registry, copie la configuration sur le VPS, applique les migrations, rejoue le seed des données de démo, démarre l'appli et vérifie `https://<domaine>/api/health`.

### Le seed est rejoué à chaque déploiement

L'image `migrate` lance `prisma migrate deploy` puis `tsx prisma/seed.ts`. Le seed remplace les comptes `@demo.lucidd.test` et l'équipe « Volley Club Démo » (séances, stats, ressentis) par des données fictives recalculées à la date du jour. Les autres comptes ne sont jamais touchés. Conséquence : tout ce qu'un testeur saisit dans la démo est écrasé au déploiement suivant. **Règle d'équipe : plus aucun push sur `main` pendant une séance de test.**

En local : `npm run db:seed` (rejouable).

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
