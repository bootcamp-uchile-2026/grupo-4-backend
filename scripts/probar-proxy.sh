#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${FRONT_IMAGE:?Exporta FRONT_IMAGE}"
export DOMAIN=ejemplo.test
export DB_PASSWORD=prueba DB_ROOT_PASSWORD=prueba JWT_SECRET=prueba ADMIN_EMAILS=prueba@example.org
export CORS_ORIGINS=http://localhost:5173 DOCKER_IMAGE=local/api:prueba
dc=(docker compose --env-file /dev/null -p "validacion$$" -f compose.prod.yaml -f compose.https.yaml -f compose.proxy.yaml)
"${dc[@]}" config --format json | python3 -c '
import sys,json
s=json.load(sys.stdin)["services"]
assert s["api"]["networks"]["enlace_api"]["ipv4_address"]=="172.30.244.3"
assert s["proxy"]["networks"]["enlace_api"]["ipv4_address"]=="172.30.244.2"
assert not s["api"].get("ports") and not s["web"].get("ports")
assert s["api"]["environment"]["TRUSTED_PROXY_IP"]==s["proxy"]["networks"]["enlace_api"]["ipv4_address"]
assert not s["api"]["environment"].get("TLS_DOMAIN")
assert "https://www.ejemplo.test" in s["api"]["environment"]["CORS_ORIGINS"].split(",")
assert not set(s["db"]["networks"]).intersection(s["web"]["networks"])
assert all(v["target"]!="/etc/letsencrypt" for v in s["api"]["volumes"])
print("Compose validado")'
tmp=$(mktemp -d)
red=prueba-nginx-$$
limpiar() {
  docker rm -f "$red-proxy" "$red-api" "$red-web" >/dev/null 2>&1 || true
  docker network rm "$red" >/dev/null 2>&1 || true
  rm -rf -- "$tmp"
}
trap limpiar EXIT
openssl req -x509 -nodes -newkey rsa:2048 -days 1 -keyout "$tmp/api.key" -out "$tmp/api.crt" -subj /CN=ejemplo.test -addext 'subjectAltName=DNS:ejemplo.test,DNS:www.ejemplo.test' 2>/dev/null
cp "$tmp/api.crt" "$tmp/web.crt"
cp "$tmp/api.key" "$tmp/web.key"
# Solo son claves desechables, el directorio temporal del host es privado.
chmod 644 "$tmp/"*
docker network create --subnet 172.30.244.0/28 "$red" >/dev/null
base=(docker run -d --network "$red" --read-only --cap-drop ALL --security-opt no-new-privileges --tmpfs /tmp:mode=1777,size=32m)
"${base[@]}" --user 1000:1000 --ip 172.30.244.4 --network-alias web --name "$red-web" -v "$PWD/nginx/sitio.conf:/etc/nginx/sitio.conf:ro" --entrypoint nginx "$FRONT_IMAGE" -c /etc/nginx/sitio.conf -g 'daemon off;' >/dev/null
"${base[@]}" --user node --ip 172.30.244.3 --network-alias api --name "$red-api" node:24-alpine node -e 'require("http").createServer((r,s)=>s.end([r.url,r.headers["x-forwarded-proto"],r.headers["x-forwarded-for"]].join(" "))).listen(3000)' >/dev/null
"${base[@]}" --user "$(id -u):$(id -g)" --ip 172.30.244.2 --name "$red-proxy" -p 127.0.0.1::8443 -e DOMAIN -v "$PWD/nginx:/cfg:ro" -v "$tmp:/tls:ro" --entrypoint /bin/sh nginx:stable-alpine /cfg/iniciar.sh >/dev/null
trap 'for c in proxy web api; do docker logs --tail 10 "$red-$c" || true; done' ERR
puerto=$(docker port "$red-proxy" 8443/tcp | head -1 | cut -d: -f2)
test -n "$puerto"
pedir() {
  curl --noproxy '*' --retry 4 --retry-delay 1 --retry-connrefused --max-time 8 --cacert "$tmp/api.crt" --resolve "$1:$puerto:127.0.0.1" -fsS -H "X-Forwarded-For: 192.0.2.100" "https://$1:$puerto$2"
}
r=$(pedir ejemplo.test '/productos?pagina=1')
[[ $r == '/productos?pagina=1 https '* && $r != *192.0.2.100* ]]
pedir www.ejemplo.test / > "$tmp/inicio"
grep -qi '<html' "$tmp/inicio"
pedir www.ejemplo.test /catalogo > "$tmp/catalogo"
cmp "$tmp/inicio" "$tmp/catalogo"
echo 'OK. Web, recarga de rutas, HTTPS, selección por dominio, parámetros e IP verificados.'
