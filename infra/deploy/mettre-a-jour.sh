#!/usr/bin/env bash
# Installe une version de Crafty : téléchargement, sauvegarde, tables, lancement, contrôle.
# En cas d'échec, la version précédente est relancée.
# Usage : sudo bash deploy/mettre-a-jour.sh <identifiant complet du commit de main>
set -euo pipefail
nouvelle="${1:-}"
[[ "$nouvelle" =~ ^[0-9a-f]{40}$ ]] || { echo "L'identifiant complet du commit est attendu (40 caractères)."; exit 1; }
source "$(dirname "$(readlink -f "$0")")/commun.sh"
ancienne=$(sed -n 's/^VERSION=//p' .env)

export VERSION="$nouvelle"
# Les tests utilisent des images construites sur place.
[ -n "${SANS_PULL:-}" ] || docker --config "$PWD/.docker" compose --profile outils pull --quiet

docker compose up -d --wait postgres
if base psql -U crafty -d crafty -tAc "SELECT to_regclass('\"Message\"')" | grep Message > /dev/null; then
  sauvegarder
fi
# Si les tables ne peuvent pas être modifiées, on s'arrête là : le site n'a pas changé.
docker compose run --rm migrations

statut() { curl -s -o /dev/null -w '%{http_code}' --max-time 10 "http://127.0.0.1:18580$1" || true; }
# 404 : l'API a cherché ce compte dans la base et ne l'a pas trouvé. Tout répond.
if docker compose up -d --wait --wait-timeout 120 && [ "$(statut /)" = 200 ] &&
  [ "$(statut /api/me)" = 401 ] && [ "$(statut '/api/conversation?messageId=-')" = 404 ]; then
  sed -i "s/^VERSION=.*/VERSION=$nouvelle/" .env
  echo "Crafty est à jour : $nouvelle"
  exit 0
fi

echo "La nouvelle version ne répond pas bien."
if [ -n "$ancienne" ]; then
  if VERSION="$ancienne" docker compose up -d --wait; then
    echo "Version précédente relancée : $ancienne"
  else
    echo "La version précédente ne repart pas non plus : voir « docker compose logs »."
  fi
fi
exit 1
