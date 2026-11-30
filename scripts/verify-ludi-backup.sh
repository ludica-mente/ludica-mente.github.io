#!/usr/bin/env bash
# Verify ciphertext, then restore into a NEW disposable local PostgreSQL database only.
set -euo pipefail
umask 077
[[ $# == 2 && "$2" =~ ^ludi_restore_test_[a-zA-Z0-9_]+$ ]]
[[ "${PGHOST:-localhost}" == localhost || "${PGHOST:-localhost}" == 127.0.0.1 ]]
[[ -z "${PGSERVICE:-}" ]]
export PGHOST=127.0.0.1
(cd "$1" && sha256sum -c SHA256SUMS)
# Create must succeed; never overwrite an existing database.
createdb "$2"
psql -d "$2" -v ON_ERROR_STOP=1 -c 'create schema auth; create table auth.users(id uuid primary key);'
# Restore schema-only application data requires matching Auth fixture and roles.
# Inspect archive first; never execute untrusted backups.
gpg --batch --decrypt "$1/schema.dump.gpg" | pg_restore --list
printf '%s\n' "Integridade e índice verificados. Restauração integral requer Auth e roles correspondentes em ambiente isolado; não restaura produção."
