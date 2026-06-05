#!/bin/sh
set -e

echo "🔧 Substituting environment variables in env-config.js..."

# Escape values destined for JS double-quoted string literals. Without this,
# any " \ </script> or newline in an env var corrupts env-config.js (or worse,
# enables XSS for anyone who controls .env).
escape_js() {
  printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' -e 's|</|<\\/|g' | tr -d '\r\n'
}

export ASTERISK_SERVER_HOST="$(escape_js "${ASTERISK_SERVER_HOST:-}")"
export ASTERISK_WS_PORT="$(escape_js "${ASTERISK_WS_PORT:-8089}")"
export SIP_PASSWORD="$(escape_js "${SIP_PASSWORD:-}")"
export TELEMETRY_URL="$(escape_js "${TELEMETRY_URL:-}")"
export PSTN_GATEWAY_DOMAIN="$(escape_js "${PSTN_GATEWAY_DOMAIN:-}")"
export PSTN_TRANSPORT="$(escape_js "${PSTN_TRANSPORT:-tls}")"

envsubst '${ASTERISK_SERVER_HOST} ${ASTERISK_WS_PORT} ${SIP_PASSWORD} ${TELEMETRY_URL} ${PSTN_GATEWAY_DOMAIN} ${PSTN_TRANSPORT}' \
  < /usr/share/nginx/html/env-config.template.js \
  > /usr/share/nginx/html/env-config.js

echo "✅ Frontend configuration ready"

# Start nginx
exec nginx -g 'daemon off;'
