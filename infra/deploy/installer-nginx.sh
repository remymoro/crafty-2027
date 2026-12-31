#!/usr/bin/env bash
# Installe le bloc Nginx de Crafty sans toucher aux autres sites. Si la vérification
# échoue, l'état précédent est remis et Nginx n'est pas rechargé.
set -euo pipefail
source="$(dirname "$(readlink -f "$0")")/../nginx/crafty.conf"
cible=/etc/nginx/conf.d/crafty.conf
certificat=/etc/letsencrypt/live/crafty.remymoro.com/fullchain.pem
[ "$(id -u)" = 0 ] || { echo "À lancer avec sudo."; exit 1; }

nginx -t 2>/dev/null || { echo "Nginx a déjà une erreur : rien n'est modifié."; exit 1; }

nouveau=$(mktemp); ancien=$(mktemp)
trap 'rm -f "$nouveau" "$ancien"' EXIT
if [ -e "$certificat" ]; then
  # Sans ce fichier, Nginx répondrait une erreur à tout le monde.
  if grep -q '^ *auth_basic ' "$source" && [ ! -s /etc/nginx/crafty.htpasswd ]; then
    echo "Il manque /etc/nginx/crafty.htpasswd : voir docs/mise-en-ligne.md."
    exit 1
  fi
  cp "$source" "$nouveau"
  etape="site complet en https"
else
  # Pas encore de certificat : seulement le port 80, pour pouvoir le demander.
  sed '/^# --- https ---$/,$d' "$source" > "$nouveau"
  etape="port 80 seulement, en attendant le certificat"
fi

existait=non
[ -e "$cible" ] && { existait=oui; cp "$cible" "$ancien"; }
install -o root -g root -m 644 "$nouveau" "$cible"
if ! nginx -t; then
  if [ "$existait" = oui ]; then install -o root -g root -m 644 "$ancien" "$cible"; else rm -f "$cible"; fi
  echo "Configuration refusée : état précédent remis, Nginx non rechargé."
  exit 1
fi
systemctl reload nginx
echo "Nginx rechargé : $etape."
