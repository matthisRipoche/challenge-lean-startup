#!/usr/bin/env bash
# Lancé SUR LE VPS par le workflow « Déployer », depuis /opt/mdsu.
# Attend à côté de lui docker-compose.new.yml et .env.new, et le jeton du registre sur l'entrée standard.
# Usage : bash deployer.sh <utilisateur-registre> <dépôt-d-images>
#
# Sauvegarde la base, démarre la nouvelle version et, si elle ne répond pas, relance la précédente.
# Les logs des conteneurs ne sont jamais affichés : ceux de GitHub Actions sont publics.

set -euo pipefail
cd "$(dirname "$0")"
umask 077

UTILISATEUR="${1:?utilisateur du registre manquant}"
DEPOT="${2:?dépôt des images manquant}"
SAUVEGARDES_GARDEES=5

DOCKER_CONFIG="$(mktemp -d)"
export DOCKER_CONFIG
trap 'rm -rf "$DOCKER_CONFIG" .env.new docker-compose.new.yml backups/*.partiel' EXIT
docker login ghcr.io -u "$UTILISATEUR" --password-stdin

nouveau() { docker compose -f docker-compose.new.yml --env-file .env.new "$@"; }
actuel() { docker compose -f docker-compose.prod.yml "$@"; }

# L'appli répond-elle, base comprise ? Jusqu'à une minute d'essais.
en_bonne_sante() {
  for _ in $(seq 30); do
    actuel exec -T app node -e \
      'fetch("http://127.0.0.1:3000/api/health").then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))' \
      >/dev/null 2>&1 && return 0
    sleep 2
  done
  return 1
}

# Supprime les images des anciens déploiements de cette appli, et d'elle seule (le VPS est partagé).
# Sans -f, celles de la version en ligne restent : le retour arrière les utilise.
docker image ls --filter "reference=$DEPOT/*" --format '{{.Repository}}:{{.Tag}}' \
  | xargs -r -n1 docker image rm >/dev/null 2>&1 || true

# Tout est téléchargé avant de toucher à la version en ligne.
nouveau pull

# Sauvegarde avant les migrations. Elle contient des données de santé : lisible par le seul
# utilisateur SSH, 5 au plus et 7 jours au plus. Si elle échoue, le déploiement s'arrête.
mkdir -p backups
if [ -n "$(nouveau ps --status running -q db)" ]; then
  fichier="backups/$(date -u +%Y%m%dT%H%M%SZ).dump"
  nouveau exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' >"$fichier.partiel"
  mv "$fichier.partiel" "$fichier"
  echo "Base sauvegardée : $fichier"
else
  echo "Base pas encore démarrée : pas de sauvegarde."
fi
find backups -name '*.dump' -mtime +6 -delete
find backups -name '*.dump' | sort -r | tail -n "+$((SAUVEGARDES_GARDEES + 1))" | xargs -r rm -f

precedent=non
if [ -f .env ] && [ -f docker-compose.prod.yml ]; then
  cp -p .env .env.previous
  cp -p docker-compose.prod.yml docker-compose.previous.yml
  precedent=oui
fi
mv .env.new .env
mv docker-compose.new.yml docker-compose.prod.yml

if actuel up -d --remove-orphans && en_bonne_sante; then
  echo "Nouvelle version en ligne."
  exit 0
fi

echo "::error::La nouvelle version ne démarre pas. Logs sur le VPS : docker compose -f docker-compose.prod.yml logs migrate app"
if [ "$precedent" = non ]; then
  echo "::error::Aucune version précédente à relancer."
  exit 1
fi

cp -p .env.previous .env
cp -p docker-compose.previous.yml docker-compose.prod.yml
# --no-deps : sans rejouer les migrations. La base n'est pas restaurée automatiquement.
if actuel up -d --no-deps db app && en_bonne_sante; then
  echo "::warning::Version précédente relancée. La base garde les migrations déjà appliquées."
else
  echo "::error::La version précédente ne répond pas non plus : intervention sur le VPS."
fi
exit 1
