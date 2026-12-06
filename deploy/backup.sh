#!/usr/bin/env bash
set -euo pipefail

BACKUP_ROOT="${AQAR_BACKUP_DIR:?Set AQAR_BACKUP_DIR to a dedicated backup directory}"
UPLOADS_ROOT="${UPLOADS_DIR:?Set UPLOADS_DIR to the uploads directory}"
RETENTION_DAYS="${AQAR_BACKUP_RETENTION_DAYS:-14}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
TARGET="$BACKUP_ROOT/$STAMP"

mkdir -p "$TARGET"
chmod 700 "$BACKUP_ROOT" "$TARGET"

pg_dump -Fc -f "$TARGET/database.dump"
tar -C "$(dirname "$UPLOADS_ROOT")" -czf "$TARGET/uploads.tar.gz" "$(basename "$UPLOADS_ROOT")"
sha256sum "$TARGET/database.dump" "$TARGET/uploads.tar.gz" > "$TARGET/SHA256SUMS"

find "$BACKUP_ROOT" -mindepth 1 -maxdepth 1 -type d -mtime "+$RETENTION_DAYS" -exec rm -rf -- {} +
echo "Backup completed: $TARGET"
