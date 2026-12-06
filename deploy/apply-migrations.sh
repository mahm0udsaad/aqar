#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${1:-$(pwd)}"
MIGRATIONS_DIR="$APP_DIR/db/migrations"

if [[ ! -d "$MIGRATIONS_DIR" ]]; then
  echo "Migration directory not found: $MIGRATIONS_DIR" >&2
  exit 1
fi

psql -v ON_ERROR_STOP=1 -f "$MIGRATIONS_DIR/000_migration_tracking.sql"

for file in "$MIGRATIONS_DIR"/[0-9][0-9][0-9]_*.sql; do
  [[ -f "$file" ]] || continue
  filename="$(basename "$file")"
  [[ "$filename" == "000_migration_tracking.sql" ]] && continue
  checksum="$(sha256sum "$file" | awk '{print $1}')"
  existing="$(psql -v ON_ERROR_STOP=1 -Atc "SELECT checksum FROM schema_migrations WHERE filename = '$filename'")"
  if [[ -n "$existing" ]]; then
    if [[ "$existing" != "$checksum" ]]; then
      echo "Checksum mismatch for already-applied migration: $filename" >&2
      exit 1
    fi
    echo "Already applied: $filename"
    continue
  fi
  echo "Applying: $filename"
  psql -v ON_ERROR_STOP=1 -f "$file"
  psql -v ON_ERROR_STOP=1 -c "INSERT INTO schema_migrations (filename, checksum) VALUES ('$filename', '$checksum')"
done
