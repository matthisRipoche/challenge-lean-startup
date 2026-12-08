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
[ "$PORT" = 22 ] || { echo "Le port SSH $PORT n'est pas géré par le workflow (22 attendu)." >&2; exit 1; }

# Empreinte déjà vérifiée par tes connexions précédentes
HOSTKEY_ALIAS="$(config hostkeyalias)"
KNOWN_HOSTS="$(ssh-keygen -F "${HOSTKEY_ALIAS:-$HOST}" | grep -v '^#' || true)"
[ -n "$KNOWN_HOSTS" ] || { echo "$HOST absent de ~/.ssh/known_hosts : connecte-toi une fois (ssh $ALIAS)." >&2; exit 1; }

echo "Dépôt : $REPO — VPS : $SSH_LOGIN@$HOST — domaine : $DOMAIN"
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
printf '%s\n' "$KNOWN_HOSTS" | gh secret set SSH_KNOWN_HOSTS --env "$ENVIRONNEMENT"
gh secret set SSH_PRIVATE_KEY --env "$ENVIRONNEMENT" < "$KEY"

# Jamais remplacé : la base garde le mot de passe de sa création
SECRETS="$(gh secret list --env "$ENVIRONNEMENT" --json name -q '.[].name')"
if grep -qx POSTGRES_PASSWORD <<<"$SECRETS"; then
  echo "POSTGRES_PASSWORD déjà présent : conservé."
else
  openssl rand -hex 32 | tr -d '\n' | gh secret set POSTGRES_PASSWORD --env "$ENVIRONNEMENT"
fi

echo
echo "Reste à autoriser la clé de déploiement sur le VPS :"
echo "  ssh-copy-id -i $KEY.pub $ALIAS"
