# Préparer le VPS OVH (issue #8)

Guide à suivre **par un membre de l'équipe**, sur son poste puis sur le VPS. Le script [setup.sh](setup.sh) fait tout le travail ; il est relançable sans risque.

> Rappel : le VPS sert **uniquement à la démo, avec des données fictives**. Il n'est pas couvert par la certification HDS d'OVHcloud.

## Ce que fait le script

| Étape | Effet |
|---|---|
| 1. Mises à jour | `apt upgrade` et installation des outils de base |
| 2. Mises à jour automatiques | Correctifs de sécurité installés chaque jour (`unattended-upgrades`) |
| 3. Docker | Docker et Docker Compose depuis le dépôt officiel, utilisateur ajouté au groupe `docker` |
| 4. Dossier de l'appli | `/opt/mdsu`, appartenant à l'utilisateur SSH |
| 5. SSH par clé uniquement | Désactive le mot de passe et la connexion root, **seulement si une clé est déjà installée**, après confirmation, et en annulant si la configuration est invalide |
| 6. Pare-feu | `ufw` : ports SSH (détecté), 80 et 443 ouverts, le reste fermé, **après confirmation** et en affichant d'abord les ports déjà utilisés |

## Avant de commencer

1. **Vérifier que la connexion par clé marche** depuis ton poste :

   ```bash
   ssh vpsperso
   ```

   Si on te demande un mot de passe, installe d'abord ta clé :

   ```bash
   ssh-copy-id vpsperso
   ```

2. **Repérer les autres projets du VPS.** Si d'autres sites ou conteneurs y tournent sur d'autres ports que celui de SSH, 80 et 443, note ces ports : il faudra les garder ouverts avec `EXTRA_PORTS`.

## Lancer le script

Depuis ton poste, à la racine du dépôt :

```bash
scp deploy/vps/setup.sh vpsperso:~
```

Puis sur le VPS :

```bash
ssh vpsperso
chmod +x setup.sh
sudo ./setup.sh
```

Avec des ports supplémentaires à garder ouverts (exemple) :

```bash
sudo EXTRA_PORTS="8090 5000" ./setup.sh
```

Le script s'arrête et demande confirmation avant l'étape SSH et avant le pare-feu.

**Important pour l'étape SSH** : garde ta session ouverte, et ouvre une **deuxième** connexion `ssh vpsperso` depuis ton poste pour vérifier que tu peux toujours entrer. Ne ferme la première session qu'une fois la deuxième réussie.

## Vérifier

Déconnecte-toi, reconnecte-toi, puis :

```bash
docker ps                 # fonctionne sans sudo
sudo ufw status           # port SSH, 80, 443 (et tes ports supplémentaires) en ALLOW
sudo sshd -T | grep -E "passwordauthentication|permitrootlogin"   # no / no
systemctl is-active unattended-upgrades                           # active
```

Depuis ton poste, une connexion par mot de passe doit être refusée :

```bash
ssh -o PubkeyAuthentication=no vpsperso   # doit échouer : Permission denied (publickey)
```

## Nom de domaine

Pour le HTTPS (issue #9), crée un enregistrement **A** de ton domaine ou sous-domaine vers l'adresse IP du VPS. Traefik obtiendra le certificat automatiquement au premier lancement.

## Bon à savoir

- **Docker et le pare-feu** : un port publié par Docker (`ports:` dans un fichier Compose) est accessible depuis Internet **même si ufw le bloque**. En production, seul Traefik publie les ports 80 et 443 ; l'appli et la base n'en publient aucun.
- **Annuler le durcissement SSH** si besoin (depuis la console de secours OVH) : supprimer `/etc/ssh/sshd_config.d/10-mdsu-hardening.conf` puis `sudo systemctl reload ssh`.
