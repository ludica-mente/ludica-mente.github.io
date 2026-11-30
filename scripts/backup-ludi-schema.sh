#!/usr/bin/env bash
# Operator-only logical application schema backup. Not a complete Supabase project backup.
set -euo pipefail
umask 077
: "${LUDI_PROJECT_REF:?Dedicated project reference required}"
: "${PGHOST:?Configure libpq connection outside the repository}"
: "${LUDI_BACKUP_RECIPIENT:?GPG recipient fingerprint required}"
[[ "$LUDI_PROJECT_REF" =~ ^[a-z0-9]+$ && "$LUDI_PROJECT_REF" != zgxurtuoqjzsuogmwrkg ]]
[[ "$PGHOST" == "db.$LUDI_PROJECT_REF.supabase.co" ]]
[[ "$LUDI_BACKUP_RECIPIENT" =~ ^[0-9A-Fa-f]{40}$ ]]
[[ $# == 1 && ! -e "$1" ]]
mkdir -m 700 -- "$1"
out="$(cd "$1" && pwd)"
# Pipe the archive directly to encryption. No plaintext dump in Git or public UI.
pg_dump --no-owner --no-privileges --schema=ludi_v085 --format=custom | gpg --batch --encrypt --recipient "$LUDI_BACKUP_RECIPIENT" --output "$out/schema.dump.gpg"
(cd "$out" && sha256sum schema.dump.gpg > SHA256SUMS)
printf '%s\n' "Backup parcial criptografado. Auth, Storage, RPC público e segredos de implantação exigem cópias separadas."
