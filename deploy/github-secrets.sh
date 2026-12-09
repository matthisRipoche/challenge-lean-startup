#!/usr/bin/env bash
# Crée l'environnement GitHub « production » et y range les secrets de déploiement. Issue #9.
#
# À lancer sur TON POSTE, depuis le dépôt, avec gh connecté (droits admin) :
#   ./deploy/github-secrets.sh demo.mondomaine.fr [alias-ssh]    (alias par défaut : vpsperso)
#
# Le script ne se connecte pas au VPS. Il est relançable : le mot de passe de la base
# et la clé de déploiement existants sont conservés.

set -euo pipefail

DOMAIN="${1:?Usage : $0 domaine [alias-ssh]}"
ALIAS="${2:-vpsperso}"
ENVIRONNEMENT=production
KEY="$HOME/.ssh/mdsu_deploy"
REPO="$(gh repo view --json nameWithOwner -q .nameWithOwner)"

config() { ssh -G "$ALIAS" | awk -v cle="$1" '$1 == cle { print $2; exit }'; }
HOST="$(config hostname)"
SSH_LOGIN="$(config user)"
PORT="$(config port)"

# Empreinte déjà vérifiée par tes connexions précédentes
HOSTKEY_ALIAS="$(config hostkeyalias)"
# known_hosts note un port autre que 22 sous la forme [hôte]:port
NOM="$HOST"
[ "$PORT" = 22 ] || NOM="[$HOST]:$PORT"
empreintes() { ssh-keygen -F "$1" | awk -v nom="$NOM" '!/^[#@]/ { $1 = nom; print }'; }
# Comme ssh : à défaut d'entrée avec le port, celle de l'hôte seul
KNOWN_HOSTS="$(empreintes "${HOSTKEY_ALIAS:-$NOM}" || true)"
[ -n "$KNOWN_HOSTS" ] || KNOWN_HOSTS="$(empreintes "${HOSTKEY_ALIAS:-$HOST}" || true)"
[ -n "$KNOWN_HOSTS" ] || { echo "$NOM absent de ~/.ssh/known_hosts : connecte-toi une fois (ssh $ALIAS)." >&2; exit 1; }

echo "Dépôt : $REPO — VPS : $SSH_LOGIN@$HOST (port $PORT) — domaine : $DOMAIN"
read -r -p "Écrire ces secrets dans GitHub ? [o/N] " reponse
[[ "$reponse" =~ ^[oOyY]$ ]] || exit 0

# Seule la branche main peut utiliser les secrets
gh api -X PUT "repos/$REPO/environments/$ENVIRONNEMENT" --input - >/dev/null <<JSON
{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}
JSON
gh api -X POST "repos/$REPO/environments/$ENVIRONNEMENT/deployment-branch-policies" -f name=main >/dev/null

[ -f "$KEY" ] || ssh-keygen -q -t ed25519 -N "" -C mdsu-deploy -f "$KEY"

gh variable set DOMAIN --env "$ENVIRONNEMENT" --body "$DOMAIN"
printf '%s' "$HOST" | gh secret set SSH_HOST --env "$ENVIRONNEMENT"
printf '%s' "$SSH_LOGIN" | gh secret set SSH_USER --env "$ENVIRONNEMENT"
printf '%s' "$PORT" | gh secret set SSH_PORT --env "$ENVIRONNEMENT"
printf '%s\n' "$KNOWN_HOSTS" | gh secret set SSH_KNOWN_HOSTS --env "$ENVIRONNEMENT"
gh secret set SSH_PRIVATE_KEY --env "$ENVIRONNEMENT" < "$KEY"

# Jamais remplacé : la base garde le mot de passe de sa création
SECRETS="$(gh secret list --env "$ENVIRONNEMENT" --json name -q '.[].name')"
if grep -qx POSTGRES_PASSWORD <<<"$SECRETS"; then
  echo "POSTGRES_PASSWORD déjà présent : conservé."
else
  openssl rand -hex 32 | tr -d '\n' | gh secret set POSTGRES_PASSWORD --env "$ENVIRONNEMENT"
fi

# Jamais remplacé non plus : changer le secret déconnecte tout le monde
if grep -qx BETTER_AUTH_SECRET <<<"$SECRETS"; then
  echo "BETTER_AUTH_SECRET déjà présent : conservé."
else
  openssl rand -hex 32 | tr -d '\n' | gh secret set BETTER_AUTH_SECRET --env "$ENVIRONNEMENT"
fi

echo
echo "Reste à autoriser la clé de déploiement sur le VPS :"
echo "  ssh-copy-id -i $KEY.pub $ALIAS"
