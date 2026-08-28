#!/usr/bin/env bash
# Apply the new tables the project needs (fcm_tokens) to an existing database.
# Idempotent and SAFE to run on the live/remote DB (does not drop anything).
#
# Usage:
#   ./scripts/add-new-tables.sh local     # local Supabase dev DB (supabase start)
#   ./scripts/add-new-tables.sh remote    # linked remote project (DATA SAFE - additive only)
#
# Env:
#   SUPABASE_DB_PASSWORD  required for remote (Project Settings > Database)
#   SUPABASE_PROJECT_REF  default bstyvhjvnywixwaufujf
set -euo pipefail

PROJECT_REF="${SUPABASE_PROJECT_REF:-bstyvhjvnywixwaufujf}"
SQL_FILE="$(dirname "$0")/add-new-tables.sql"
TARGET="${1:-local}"

psql_run() {
  # $1 = db url, rest = psql args
  local url="$1"; shift
  if command -v psql >/dev/null 2>&1; then
    psql "$url" -v ON_ERROR_STOP=1 -f "$SQL_FILE" "$@"
  else
    echo "psql not found, falling back to docker (postgres:16-alpine)..."
    docker run --rm -i -v "$PWD/$SQL_FILE":/sql.sql postgres:16-alpine \
      psql "$url" -v ON_ERROR_STOP=1 -f /sql.sql
  fi
}

case "$TARGET" in
  local)
    URL="postgresql://postgres:postgres@localhost:54322/postgres"
    echo "Applying new tables to LOCAL DB..."
    psql_run "$URL"
    ;;
  remote)
    : "${SUPABASE_DB_PASSWORD:?SUPABASE_DB_PASSWORD is required for remote (Supabase > Project Settings > Database)}"
    URL="postgresql://postgres:${SUPABASE_DB_PASSWORD}@db.${PROJECT_REF}.supabase.co:5432/postgres"
    echo "Applying new tables to REMOTE DB (${PROJECT_REF})..."
    psql_run "$URL"
    ;;
  *)
    echo "Usage: $0 [local|remote]" >&2
    exit 1
    ;;
esac

echo "Done. New tables are in place (idempotent - safe to re-run)."
