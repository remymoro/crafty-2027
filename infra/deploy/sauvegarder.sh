#!/usr/bin/env bash
# Sauvegarde la base de Crafty dans backups/. Lancé chaque nuit.
set -euo pipefail
source "$(dirname "$(readlink -f "$0")")/commun.sh"
sauvegarder
