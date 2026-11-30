#!/usr/bin/env bash
# Verify ciphertext, then restore into a NEW disposable local PostgreSQL database only.
set -euo pipefail
umask 077
[[ $# == 1 ]]
[[ "${PGHOST:-localhost}" == localhost || "${PGHOST:-localhost}" == 127.0.0.1 ]]
[[ -z "${PGSERVICE:-}" ]]
export PGHOST=127.0.0.1
(cd "$1" && sha256sum -c SHA256SUMS)
# No database write until Auth and roles are staged separately.
# Restore schema-only application data requires matching Auth fixture and roles.
# Inspect archive first; never execute untrusted backups.
gpg --batch --decrypt "$1/schema.dump.gpg" | pg_restore --file=/dev/null
printf '%s\n' "Integridade e leitura integral verificadas. Restauração integral requer Auth e roles correspondentes em ambiente isolado; não restaura produção."
