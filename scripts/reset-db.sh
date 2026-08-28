#!/usr/bin/env bash
# Reset the database to a clean, COMPLETE state.
#
# IMPORTANT: the repo's consolidated migration (supabase/migrations/0001_consolidated.sql)
# is INCOMPLETE - it lost the base tables (workspaces, profiles, plans, ...).
# So before resetting, this script regenerates a complete single migration from
# the LINKED remote project via `supabase db dump`. This also FIXES the repo file.
#
# Usage:
#   ./scripts/reset-db.sh local     # reset LOCAL dev DB (requires `supabase start`)
#   ./scripts/reset-db.sh remote    # CLEARS the linked remote DB and rebuilds (DATA LOSS!)
#
# Env:
#   SUPABASE_DB_PASSWORD  required (Project Settings > Database). Needed to dump/rebuild.
#   SUPABASE_PROJECT_REF  default bstyvhjvnywixwaufujf
#   FORCE_REGEN=1         force regenerating the baseline even if it looks complete
#   SKIP_REGEN=1          use existing baseline file without dumping (NOT recommended)
set -euo pipefail

PROJECT_REF="${SUPABASE_PROJECT_REF:-bstyvhjvnywixwaufujf}"
MIG_DIR="supabase/migrations"
BASE="$MIG_DIR/0001_consolidated.sql"
TARGET="${1:-local}"

regenerate_baseline() {
  echo ">> Regenerating complete baseline from linked remote ($PROJECT_REF)..."
  : "${SUPABASE_DB_PASSWORD:?SUPABASE_DB_PASSWORD is required to dump the remote DB (Supabase > Project Settings > Database)}"
  supabase db dump --linked --schema public --password "$SUPABASE_DB_PASSWORD" -f "$BASE"
  echo ">> Baseline written to $BASE"
}

# Regenerate if missing or obviously incomplete (no base 'workspaces' table).
if [ "${SKIP_REGEN:-0}" = "1" ]; then
  echo ">> SKIP_REGEN=1: using existing baseline without dumping."
elif [ ! -s "$BASE" ] || ! grep -qi "create table.*workspaces" "$BASE" || [ "${FORCE_REGEN:-0}" = "1" ]; then
  regenerate_baseline
else
  echo ">> Baseline already looks complete; using it. (FORCE_REGEN=1 to refresh)"
fi

case "$TARGET" in
  local)
    echo ">> Resetting LOCAL database (supabase db reset)..."
    supabase db reset
    ;;
  remote)
    echo ">> WARNING: this DROPS ALL DATA in the remote project ($PROJECT_REF)."
    if [ "${FORCE:-0}" != "1" ]; then
      read -r -p "Type the project ref to confirm destruction: " confirm
      [ "$confirm" = "$PROJECT_REF" ] || { echo "Aborted."; exit 1; }
    fi
    : "${SUPABASE_DB_PASSWORD:?SUPABASE_DB_PASSWORD required}"
    URL="postgresql://postgres:${SUPABASE_DB_PASSWORD}@db.${PROJECT_REF}.supabase.co:5432/postgres"
    echo ">> Dropping public schema on remote..."
    if command -v psql >/dev/null 2>&1; then
      psql "$URL" -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public; GRANT ALL ON SCHEMA public TO postgres; GRANT ALL ON SCHEMA public TO public;"
      echo ">> Reapplying complete baseline..."
      psql "$URL" -v ON_ERROR_STOP=1 -f "$BASE"
    else
      docker run --rm -i -v "$PWD/$BASE":/base.sql postgres:16-alpine \
        psql "$URL" -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public; GRANT ALL ON SCHEMA public TO postgres; GRANT ALL ON SCHEMA public TO public;" \
        -c "SET ON_ERROR_STOP=1" -f /base.sql
    fi
    ;;
  *)
    echo "Usage: $0 [local|remote]" >&2
    exit 1
    ;;
esac

echo "Done."
