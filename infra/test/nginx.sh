#!/usr/bin/env bash
# Installe le bloc Nginx sur la même version de Debian que le VPS, puis vérifie
# le mot de passe et la limite d'essais avec un vrai Nginx.
set -euo pipefail
docker run --rm -v "$(dirname "$(readlink -f "$0")")/..:/infra:ro" debian:trixie-slim bash -euc '
  apt-get update -qq >/dev/null && apt-get install -y -qq nginx openssl curl >/dev/null 2>&1
  bash /infra/test/nginx-dans-debian.sh'
