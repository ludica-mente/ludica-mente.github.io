#!/usr/bin/env bash
# Operator-only restore rehearsal of the application schema into an empty local
# test database with matching Auth users/roles already prepared. Never hosted.
set -euo pipefail
umask 077
[[ $# == 2 && "$2" =~ ^ludi_restore_test_[a-zA-Z0-9_]+$ ]]
[[ "${PGHOST:-127.0.0.1}" == 127.0.0.1 || "${PGHOST:-127.0.0.1}" == localhost ]]
[[ -z "${PGHOSTADDR:-}" && -z "${PGSERVICE:-}" && -z "${PGSERVICEFILE:-}" && -z "${PGOPTIONS:-}" ]]
export PGHOST=127.0.0.1 PGDATABASE="$2"
[[ "${LUDI_RESTORE_LOCAL_ONLY:-}" == true ]]
root="$(cd "$1" && pwd)"
python3 "$(dirname "$0")/verify-ludi-project.py" "$root"
[[ "$(psql -XAt -v ON_ERROR_STOP=1 -c "select current_database()")" == "$2" ]]
[[ "$(psql -XAt -v ON_ERROR_STOP=1 -c "select count(*) from pg_namespace where nspname='ludi_v085'")" == 0 ]]
# Scope restricted to private application schema. No --clean, no hosted credentials.
gpg --batch --decrypt "$root/database.dump.gpg" | pg_restore --exit-on-error --single-transaction --no-owner --no-privileges --schema=ludi_v085 --dbname="$2"
psql -X -v ON_ERROR_STOP=1 -c 'select count(*) as admin_records from ludi_v085.admin_records; select count(*) as private_files from ludi_v085.private_files;'
printf '%s\n' 'Ensaio local do schema concluído. Auth, Storage, grants e RPC público precisam da restauração/homologação do stack Supabase correspondente.'
