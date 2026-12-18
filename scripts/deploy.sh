#!/usr/bin/env bash
set -euo pipefail

SSH_TARGET="${SSH_TARGET:-root@136.234.89.53}"
SSH_KEY="${SSH_KEY:-$HOME/.ssh/id_ed25519}"
REMOTE_DIR="${REMOTE_DIR:-/opt/localhand}"
IMAGE_TAG="${IMAGE_TAG:-latest}"
SSH_CTL_DIR="$(mktemp -d)"
SSH_CTL="$SSH_CTL_DIR/control"

cleanup() {
  ssh -i "$SSH_KEY" -o ControlPath="$SSH_CTL" -O exit "$SSH_TARGET" >/dev/null 2>&1 || true
  rm -rf "$SSH_CTL_DIR"
}
trap cleanup EXIT

SSH_OPTS=(
  -i "$SSH_KEY"
  -o BatchMode=yes
  -o ConnectTimeout=10
  -o StrictHostKeyChecking=accept-new
  -o ControlMaster=auto
  -o ControlPath="$SSH_CTL"
  -o ControlPersist=120
)

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

docker build -f deploy/api.Dockerfile -t "localhand-api:${IMAGE_TAG}" .
docker build -f deploy/web.Dockerfile -t "localhand-web:${IMAGE_TAG}" .

ssh "${SSH_OPTS[@]}" "$SSH_TARGET" \
  "mkdir -p '$REMOTE_DIR/deploy' && test -f '$REMOTE_DIR/.env' || { echo 'missing $REMOTE_DIR/.env'; exit 1; }"
scp "${SSH_OPTS[@]}" docker-compose.prod.yml "$SSH_TARGET:$REMOTE_DIR/docker-compose.prod.yml"
scp "${SSH_OPTS[@]}" deploy/Caddyfile "$SSH_TARGET:$REMOTE_DIR/deploy/Caddyfile"

docker save "localhand-api:${IMAGE_TAG}" "localhand-web:${IMAGE_TAG}" \
  | gzip -1 \
  | ssh "${SSH_OPTS[@]}" "$SSH_TARGET" 'gunzip | docker load'

ssh "${SSH_OPTS[@]}" "$SSH_TARGET" \
  "cd '$REMOTE_DIR' && IMAGE_TAG='$IMAGE_TAG' docker compose -f docker-compose.prod.yml up -d --remove-orphans"
