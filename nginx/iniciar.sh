#!/bin/sh
set -eu
case "$DOMAIN" in ""|.*|*[!a-zA-Z0-9.-]*) exit 1;; esac
sed "s/__HOST__/$DOMAIN/g" /cfg/proxy.conf > /tmp/nginx.conf
nginx -t -c /tmp/nginx.conf
if [ "${1:-}" = "--check" ]; then exit 0; fi
exec nginx -c /tmp/nginx.conf -g 'daemon off;'
