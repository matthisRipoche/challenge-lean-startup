#!/usr/bin/env bash
# Préparation et sécurisation du VPS OVH (Debian) pour la démo. Issue #8.
#
# À lancer SUR le VPS, avec l'utilisateur qui s'y connecte en SSH par clé :
#   sudo ./setup.sh
#
# Le script est relançable : chaque étape vérifie ce qui est déjà fait.
# Il demande une confirmation avant les deux étapes qui peuvent couper un accès
# (SSH par clé uniquement, pare-feu).
#
# Variables facultatives :
#   EXTRA_PORTS="8090 5000"  ports TCP supplémentaires à laisser ouverts (autres projets du VPS)
#   APP_DIR=/opt/mdsu         dossier de déploiement de l'appli
#   ASSUME_YES=1              ne pose pas de question (à éviter la première fois)

set -euo pipefail

APP_DIR="${APP_DIR:-/opt/mdsu}"
EXTRA_PORTS="${EXTRA_PORTS:-}"
ASSUME_YES="${ASSUME_YES:-0}"
TARGET_USER="${SUDO_USER:-$(id -un)}"

step() { printf '\n==> %s\n' "$*"; }
info() { printf '    %s\n' "$*"; }
confirm() {
  [ "$ASSUME_YES" = 1 ] && return 0
  read -r -p "    $1 [o/N] " answer
  [[ "$answer" =~ ^[oOyY]$ ]]
}

if [ "$(id -u)" -ne 0 ]; then
  echo "À lancer avec sudo : sudo $0" >&2
  exit 1
fi

if ! grep -qi debian /etc/os-release; then
  echo "Ce script est prévu pour Debian." >&2
  exit 1
fi

step "1. Mises à jour du système"
apt-get update -q
DEBIAN_FRONTEND=noninteractive apt-get upgrade -y -q
DEBIAN_FRONTEND=noninteractive apt-get install -y -q ca-certificates curl gnupg ufw unattended-upgrades

step "2. Mises à jour de sécurité automatiques"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
EOF
systemctl enable --now unattended-upgrades >/dev/null
info "unattended-upgrades actif."

step "3. Docker et Docker Compose"
if command -v docker >/dev/null && docker compose version >/dev/null 2>&1; then
  info "Déjà installés : $(docker --version), $(docker compose version --short)."
else
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  . /etc/os-release
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/debian ${VERSION_CODENAME} stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -q
  DEBIAN_FRONTEND=noninteractive apt-get install -y -q docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
  info "Installés : $(docker --version)."
fi
systemctl enable --now docker >/dev/null
if ! id -nG "$TARGET_USER" | grep -qw docker; then
  usermod -aG docker "$TARGET_USER"
  info "$TARGET_USER ajouté au groupe docker (effectif à la prochaine connexion)."
fi

step "4. Dossier de l'appli"
install -d -o "$TARGET_USER" -g "$TARGET_USER" -m 0750 "$APP_DIR"
info "$APP_DIR prêt (propriétaire : $TARGET_USER)."

step "5. SSH : connexion par clé uniquement"
KEYS_FILE="$(getent passwd "$TARGET_USER" | cut -d: -f6)/.ssh/authorized_keys"
HARDENING=/etc/ssh/sshd_config.d/10-mdsu-hardening.conf
if [ -f "$HARDENING" ]; then
  info "Déjà appliqué ($HARDENING)."
elif [ ! -s "$KEYS_FILE" ]; then
  info "ATTENTION : aucune clé dans $KEYS_FILE. Étape ignorée pour ne pas te bloquer dehors."
  info "Ajoute ta clé publique (ssh-copy-id depuis ton poste), puis relance le script."
else
  info "Clés autorisées pour $TARGET_USER : $(grep -c . "$KEYS_FILE")."
  info "Vérifie que tu es bien connecté AVEC UNE CLÉ dans cette session avant de continuer."
  if confirm "Désactiver la connexion SSH par mot de passe et la connexion root ?"; then
    cat > "$HARDENING" <<'EOF'
# Ajouté par deploy/vps/setup.sh (issue #8)
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
EOF
    if sshd -t; then
      systemctl reload ssh
      info "Appliqué. Garde cette session ouverte et teste une NOUVELLE connexion avant de fermer."
    else
      rm -f "$HARDENING"
      info "Configuration SSH invalide : changement annulé."
    fi
  else
    info "Étape ignorée."
  fi
fi

step "6. Pare-feu (ufw)"
info "Ports actuellement en écoute sur le VPS :"
ss -ltnH | awk '{print $4}' | sed 's/.*://' | sort -un | tr '\n' ' ' | sed 's/^/    /'
echo
SSH_PORTS="$(sshd -T | awk '$1 == "port" { print $2 }' | tr '\n' ' ')"
[ -n "$SSH_PORTS" ] || { echo "Port SSH introuvable : pare-feu non modifié." >&2; exit 1; }
info "Seront ouverts : ${SSH_PORTS}(SSH), 80 et 443 (HTTP/HTTPS)${EXTRA_PORTS:+, et $EXTRA_PORTS}."
info "Si un autre projet du VPS utilise un autre port, relance avec EXTRA_PORTS=\"…\"."
info "Note : les ports publiés par Docker contournent ufw. Ne publie jamais le port de la base."
if confirm "Activer le pare-feu avec ces règles ?"; then
  ufw default deny incoming >/dev/null
  ufw default allow outgoing >/dev/null
  for port in $SSH_PORTS; do ufw allow "$port/tcp" >/dev/null; done
  ufw allow 80/tcp >/dev/null
  ufw allow 443/tcp >/dev/null
  for port in $EXTRA_PORTS; do ufw allow "$port/tcp" >/dev/null; done
  ufw --force enable >/dev/null
  ufw status verbose | sed 's/^/    /'
else
  info "Étape ignorée."
fi

step "Terminé"
info "Déconnecte-toi puis reconnecte-toi (groupe docker), et vérifie : docker ps"
info "Pense à pointer ton nom de domaine vers ce VPS (enregistrement A)."
