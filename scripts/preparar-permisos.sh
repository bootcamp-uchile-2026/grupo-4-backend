#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
dc() { docker compose -f compose.prod.yaml -f compose.https.yaml "$@"; }
dc config --quiet
# Usa los volúmenes del mismo proyecto Compose. No reinicia la API ni toca MySQL.
if [ "${1:-}" != "--solo-certificados" ]; then
  dc run --rm --no-deps -T --user root --entrypoint sh api -ec '
    test -d /app/uploads
    chown -R node:node /app/uploads
  '
fi
# El montaje de la API es de solo lectura. Certbot monta el mismo volumen en escritura.
gid=$(dc run --rm --no-deps -T --entrypoint id api -g node)
domain=$(dc run --rm --no-deps -T --entrypoint printenv api TLS_DOMAIN)
case "$gid" in ""|0|*[!0-9]*) echo "Grupo node no válido" >&2; exit 1;; esac
case "$domain" in ""|.*|*[!A-Za-z0-9.-]*) echo "Dominio no válido" >&2; exit 1;; esac
dc run --rm --no-deps -T --entrypoint sh certbot -ec '
  cd /etc/letsencrypt
  test -s "live/$2/privkey.pem"
  test -s "live/$2/fullchain.pem"
  for dir in live archive "live/$2" "archive/$2"; do
    chgrp "$1" "$dir"
    chmod g+x "$dir"
  done
  for file in privkey.pem fullchain.pem; do
    path=$(readlink -f "live/$2/$file")
    case "$path" in "/etc/letsencrypt/archive/$2/"*) ;; *) exit 1;; esac
    chgrp "$1" "$path"
    chmod 640 "$path"
  done
' sh "$gid" "$domain"
dc run --rm --no-deps -T --user node --entrypoint sh api -ec '
  test -w /app/uploads
  test -w /app/logs
  test -r "/etc/letsencrypt/live/$TLS_DOMAIN/privkey.pem"
  test -r "/etc/letsencrypt/live/$TLS_DOMAIN/fullchain.pem"
'
echo "El usuario node puede leer los certificados y escribir en uploads."
