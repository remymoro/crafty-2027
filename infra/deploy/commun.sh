# Lu par les autres scripts.
cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/.."
[ "$(id -u)" = 0 ] || { echo "À lancer avec sudo."; exit 1; }
umask 077

# Le mot de passe de la base est créé une seule fois, et jamais affiché.
[ -e .env ] || printf 'VERSION=\nDB_PASSWORD=%s\n' "$(openssl rand -hex 32)" > .env
chmod 600 .env

base() { docker compose exec -T postgres "$@"; }

# Écrit une sauvegarde, la vérifie, puis ne garde que les 14 dernières.
sauvegarder() {
  mkdir -p backups
  local fichier
  fichier="backups/crafty-$(date +%Y%m%d-%H%M%S).dump"
  if ! base pg_dump -U crafty -d crafty --format=custom > "$fichier.partiel" ||
    ! base pg_restore --list < "$fichier.partiel" | grep 'TABLE DATA public Message' > /dev/null; then
    rm -f "$fichier.partiel"
    echo "Sauvegarde ratée."
    return 1
  fi
  mv "$fichier.partiel" "$fichier"
  find backups -name 'crafty-*.dump' | sort -r | tail -n +15 | xargs -r rm --
  echo "Sauvegarde : $fichier"
}
