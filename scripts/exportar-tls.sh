#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
docker compose -f compose.prod.yaml -f compose.https.yaml -f compose.proxy.yaml run --rm --no-deps -T --entrypoint sh certbot -ec '
  umask 077
  for par in "api:$1" "web:www.$1"; do
    prefijo=${par%%:*}
    ruta=/etc/letsencrypt/live/${par#*:}
    test -s "$ruta/fullchain.pem"
    test -s "$ruta/privkey.pem"
    cp "$ruta/fullchain.pem" "/tls/$prefijo.crt.tmp"
    cp "$ruta/privkey.pem" "/tls/$prefijo.key.tmp"
    chown 1000:1000 "/tls/$prefijo.crt.tmp" "/tls/$prefijo.key.tmp"
    chmod 400 "/tls/$prefijo.crt.tmp" "/tls/$prefijo.key.tmp"
  done
  for f in api.key api.crt web.key web.crt; do mv "/tls/$f.tmp" "/tls/$f"; done
' sh "${1:?Indica el dominio de la API}"
