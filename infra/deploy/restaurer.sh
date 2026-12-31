#!/usr/bin/env bash
# Remet la base dans l'état d'une sauvegarde. L'état actuel est sauvegardé avant.
# Usage : sudo bash deploy/restaurer.sh backups/crafty-….dump
set -euo pipefail
[ -s "${1:-}" ] || { echo "Usage : sudo bash deploy/restaurer.sh backups/crafty-….dump"; exit 1; }
sauvegarde=$(readlink -f "$1")
source "$(dirname "$(readlink -f "$0")")/commun.sh"

# Copiée d'abord : la rotation ne doit pas effacer le fichier demandé.
copie=$(mktemp); sql=$(mktemp)
trap 'rm -f "$copie" "$sql"; docker compose start api > /dev/null 2>&1' EXIT
cp "$sauvegarde" "$copie"
sauvegarder
docker compose stop api > /dev/null 2>&1
# Tout enlever, y compris une table ajoutée après la sauvegarde.
echo 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;' > "$sql"
base pg_restore -f - < "$copie" >> "$sql"
# En une seule fois : si une étape échoue, rien ne change.
base psql -U crafty -d crafty -q -o /dev/null --single-transaction -v ON_ERROR_STOP=1 < "$sql"
echo "Base restaurée."
