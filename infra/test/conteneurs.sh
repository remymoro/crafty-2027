#!/usr/bin/env bash
# Construit les images et installe Crafty comme sur le VPS, puis vérifie les accès,
# la sauvegarde, la restauration et le retour à la version précédente.
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(git rev-parse HEAD)
site=http://127.0.0.1:18580
lancer() { sudo SANS_PULL=1 bash "$@"; }
compose() { sudo docker compose "$@"; }
sql() { compose exec -T postgres psql -U crafty -d crafty -tAc "$1"; }
statut() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
verifie() { [ "$2" = "$3" ] || { echo "ÉCHEC, $1 : « $2 » au lieu de « $3 »"; exit 1; }; echo "OK : $1"; }

for chemin in .env backups; do
  [ ! -e "$chemin" ] || { echo "$chemin existe déjà : test refusé"; exit 1; }
done
fin() {
  code=$?
  [ "$code" = 0 ] || compose --profile outils logs --tail 60 || true
  compose --profile outils down -v > /dev/null 2>&1 || true
  sudo rm -rf .env backups
  exit "$code"
}
trap fin EXIT

ports=$(VERSION=test DB_PASSWORD=test docker compose --profile outils config --format json |
  jq -c '[.services | to_entries[] | select(.value.ports) | [.key, (.value.ports[] | .host_ip, .published)]]')
verifie "un seul port ouvert" "$ports" '[["web","127.0.0.1","18580"]]'

for service in api web; do
  docker build -q -t "ghcr.io/remymoro/crafty-$service:$version" --target "$service" -f Dockerfile ..
done

lancer deploy/mettre-a-jour.sh "$version"
verifie "version enregistrée" "$(sudo sed -n 's/^VERSION=//p' .env)" "$version"
verifie "réglages lisibles par root seulement" "$(sudo stat -c %a:%U .env)" 600:root
verifie "l'API et la base n'ont pas Internet" "$(docker network inspect crafty_interne --format '{{.Internal}}')" true
verifie "une page du site s'ouvre directement" "$(statut $site/trouver)" 200

# Un vrai parcours : s'inscrire, se connecter avec le cookie, publier.
json='content-type: application/json'
alice='{"user":"Alice","password":"a long enough password"}'
verifie "inscription" "$(statut -H "$json" -d "$alice" $site/api/register)" 201
verifie "connexion refusée depuis un autre site" \
  "$(statut -H "$json" -H 'origin: https://ailleurs.test' -d "$alice" $site/api/web/login)" 403
cookie=$(curl -s -D - -o /dev/null -H "$json" -H "origin: $site" -d "$alice" $site/api/web/login |
  sed -n 's/^set-cookie: \([^;]*\).*/\1/ip' | tr -d '\r')
publier() { statut -H "$json" -H "origin: $site" -H "cookie: $cookie" -d "{\"message\":\"$1\"}" $site/api/post; }
textes() { sql "SELECT string_agg(text, ',' ORDER BY text) FROM \"Message\""; }
verifie "message publié" "$(publier Bonjour)" 201

# Sauvegarde, perte, restauration. Deux fois : une base restaurée doit pouvoir l'être encore.
for essai in 1 2; do
  sleep 1
  lancer deploy/sauvegarder.sh
  sauvegarde=$(sudo find backups -name '*.dump' | sort | tail -1)
  sql 'DELETE FROM "Message"; CREATE TABLE ajoutee_apres (id int)' > /dev/null
  sleep 1
  lancer deploy/restaurer.sh "$sauvegarde"
  verifie "message retrouvé ($essai)" "$(textes)" "Bonjour"
  verifie "table ajoutée après la sauvegarde retirée ($essai)" "$(sql "SELECT to_regclass('ajoutee_apres') IS NULL")" t
done
verifie "sauvegarde lisible par root seulement" "$(sudo stat -c %a:%U "$sauvegarde")" 600:root
compose up -d --wait > /dev/null 2>&1
verifie "toujours connecté après la restauration" "$(publier Encore)" 201

# Une version qui ne démarre pas : la précédente est relancée, les données restent.
cassee=$(printf '0%.0s' {1..40})
docker tag "ghcr.io/remymoro/crafty-api:$version" "ghcr.io/remymoro/crafty-api:$cassee"
printf 'FROM ghcr.io/remymoro/crafty-web:%s\nCMD ["false"]\n' "$version" |
  docker build -q -t "ghcr.io/remymoro/crafty-web:$cassee" - > /dev/null
if lancer deploy/mettre-a-jour.sh "$cassee"; then echo "ÉCHEC : version cassée acceptée"; exit 1; fi
verifie "version précédente gardée" "$(sudo sed -n 's/^VERSION=//p' .env)" "$version"
verifie "site relancé" "$(statut $site/)" 200
verifie "données intactes" "$(textes)" "Bonjour,Encore"
