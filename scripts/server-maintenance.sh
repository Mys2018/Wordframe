#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${WORDFRAME_DIR:-/opt/wordframe}"
BACKUP_DIR="${APP_DIR}/backups"
KEEP_BACKUPS="${KEEP_BACKUPS:-7}"
ENV_FILE="${APP_DIR}/.env.prod"

echo "=== Wordframe Server Maintenance ==="
echo "--- Disk before ---"
df -h /

if [ -d "$BACKUP_DIR" ]; then
  echo "--- Rotating backups (keeping latest ${KEEP_BACKUPS}) ---"
  ls -1t "$BACKUP_DIR"/*.dump 2>/dev/null | tail -n +$((KEEP_BACKUPS + 1)) | xargs -r rm -f
fi

if command -v docker >/dev/null 2>&1; then
  echo "--- Pruning Docker build cache and unused images ---"
  docker builder prune -af || true
  docker image prune -af || true

  if [ -f "$ENV_FILE" ] && [ -f "$APP_DIR/docker-compose.yml" ]; then
    echo "--- Cleaning expired sessions and vacuuming Postgres ---"
    docker compose --env-file "$ENV_FILE" -f "$APP_DIR/docker-compose.yml" -f "$APP_DIR/docker-compose.prod.yml" \
      exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "DELETE FROM sessions WHERE expires < (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT; VACUUM (ANALYZE);"' || true
  fi
fi

if command -v journalctl >/dev/null 2>&1; then
  echo "--- Vacuuming systemd journal to 80M ---"
  journalctl --vacuum-size=80M 2>/dev/null || true
fi

if command -v apt-get >/dev/null 2>&1; then
  apt-get clean 2>/dev/null || true
fi

echo "--- Disk after ---"
df -h /

USAGE=$(df -P / | awk 'NR==2 {gsub("%",""); print $5}')
if [ -n "${USAGE:-}" ] && [ "$USAGE" -ge 85 ]; then
  echo "WARNING: Root disk usage is ${USAGE}% (>= 85%). Consider switching deploys to GHCR prebuilt images (docker-compose.ghcr.yml)." >&2
  exit 1
fi
