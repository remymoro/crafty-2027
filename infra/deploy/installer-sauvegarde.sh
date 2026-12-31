#!/usr/bin/env bash
# Programme la sauvegarde de chaque nuit.
set -euo pipefail
source "$(dirname "$(readlink -f "$0")")/commun.sh"
install -m 644 systemd/crafty-sauvegarde.service systemd/crafty-sauvegarde.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now crafty-sauvegarde.timer
systemctl start crafty-sauvegarde.service
echo "Sauvegarde faite, puis chaque nuit à 3 h 50."
