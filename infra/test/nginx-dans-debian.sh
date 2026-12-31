#!/usr/bin/env bash
# Lancé par nginx.sh dans un conteneur jetable : il écrit dans /etc.
set -euo pipefail
printf '#!/bin/sh\necho "$@" >> /tmp/systemctl\n' > /usr/local/bin/systemctl; chmod +x /usr/local/bin/systemctl
conf=/etc/nginx/conf.d/crafty.conf; installer=$(dirname "$(readlink -f "$0")")/../deploy/installer-nginx.sh
echec() { echo "ÉCHEC : $1"; exit 1; }

bash "$installer" | grep "port 80 seulement" > /dev/null || echec "première installation"
! grep 443 $conf > /dev/null || echec "https sans certificat"

live=/etc/letsencrypt/live/crafty.remymoro.com; mkdir -p $live
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=test -keyout $live/privkey.pem -out $live/fullchain.pem 2>/dev/null
! bash "$installer" > /dev/null 2>&1 || echec "accepté sans mot de passe"
printf 'remy:%s\n' "$(openssl passwd -apr1 essai)" > /etc/nginx/crafty.htpasswd
bash "$installer" | grep "site complet" > /dev/null || echec "installation complète"

# Clé abîmée : ancien état gardé, pas de rechargement.
avant=$(sha256sum < $conf); rechargements=$(wc -l < /tmp/systemctl); cp $live/privkey.pem /tmp/cle
echo abime > $live/privkey.pem
! bash "$installer" > /dev/null 2>&1 || echec "clé abîmée acceptée"
[ "$avant" = "$(sha256sum < $conf)" ] || echec "configuration changée"
[ "$rechargements" = "$(wc -l < /tmp/systemctl)" ] || echec "Nginx rechargé"
cp /tmp/cle $live/privkey.pem

# Un faux site, qui répond 401 si le mot de passe de Nginx arrive jusqu’à lui.
cat > /etc/nginx/conf.d/faux-site.conf <<'CONF'
server { listen 127.0.0.1:18580; location / { if ($http_authorization) { return 401; } return 200; } }
CONF
nginx
statut() {
  curl -sk -o /dev/null -w '%{http_code}\n' --resolve crafty.remymoro.com:443:127.0.0.1 "$@"
}
adresse=https://crafty.remymoro.com
[ "$(statut $adresse/)" = 401 ] || echec "site ouvert sans mot de passe"
[ "$(statut -u remy:essai $adresse/)" = 200 ] || echec "bon mot de passe refusé"
essais=$(for _ in 1 2 3 4 5 6 7; do statut -u remy:essai -X POST $adresse/api/web/login; done | sort | uniq -c | xargs)
[ "$essais" = "5 200 2 429" ] || echec "limite d'essais : $essais"
[ "$(statut -u remy:essai $adresse/api/wall)" = 200 ] || echec "la limite touche le reste du site"
nginx -s stop
echo "Nginx : OK"
