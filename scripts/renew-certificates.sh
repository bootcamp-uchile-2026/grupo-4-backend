#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
dc() { docker compose -f compose.prod.yaml -f compose.https.yaml "$@"; }

# Compartir el bloqueo del despliegue para no reiniciar durante una actualización.
exec 9>>.operacion.lock
flock -w 300 9
dc config --quiet
test -n "$(dc ps -q acme)" || { echo 'ACME no está disponible.' >&2; exit 1; }

# Certbot crea la marca solo tras una renovación. Si falla la recarga, queda para reintentar.
dc run --rm --no-deps -T certbot renew --quiet \
  --deploy-hook 'touch /etc/letsencrypt/.recargar-api'
pendiente=$(dc run --rm --no-deps -T --entrypoint sh certbot -ec '
  if test -f /etc/letsencrypt/.recargar-api; then echo si; else echo no; fi')
if [[ "$pendiente" == no ]]; then exit 0; fi
[[ "$pendiente" == si ]]
sh scripts/preparar-permisos.sh --solo-certificados
dominio=$(dc exec -T api printenv TLS_DOMAIN)
dc restart api
for intento in {1..30}; do
  if curl --noproxy '*' --resolve "$dominio:443:127.0.0.1" -fsS --max-time 4 \
    "https://$dominio/categorias" -o /dev/null 2>/dev/null; then
    dc run --rm --no-deps -T --entrypoint sh certbot -ec 'rm -f /etc/letsencrypt/.recargar-api'
    exit 0
  fi
  sleep 2
done
echo 'No se pudo confirmar HTTPS después de renovar.' >&2
exit 1
