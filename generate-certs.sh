#!/bin/bash
set -e

# Accept domain as argument, or read from .env, or default to localhost
if [ -n "$1" ]; then
  TARGET_HOST="$1"
elif [ -f .env ]; then
  TARGET_HOST=$(grep -E '^ASTERISK_SERVER_HOST=' .env | head -n1 \
                | sed -E 's/^ASTERISK_SERVER_HOST=//; s/^"//; s/"$//')
  TARGET_HOST=${TARGET_HOST:-localhost}
else
  TARGET_HOST="localhost"
fi

if ! command -v openssl >/dev/null 2>&1; then
  echo "❌ Error: 'openssl' is required but not found in PATH."
  exit 1
fi

echo "🔒 Generating self-signed TLS certificate for: ${TARGET_HOST}..."

mkdir -p asterisk-conf/keys

# Build SAN: include DNS:host always; if host is an IP, also add IP:host
if echo "$TARGET_HOST" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$'; then
  SAN="subjectAltName=DNS:${TARGET_HOST},IP:${TARGET_HOST}"
else
  SAN="subjectAltName=DNS:${TARGET_HOST}"
fi

openssl req -x509 -nodes -days 1000 -newkey rsa:2048 \
  -keyout asterisk-conf/keys/privkey.pem \
  -out asterisk-conf/keys/cert.pem \
  -subj "/C=US/ST=Local/L=Local/O=AeroDial/CN=${TARGET_HOST}" \
  -addext "$SAN"

chmod 644 asterisk-conf/keys/cert.pem
chmod 600 asterisk-conf/keys/privkey.pem

echo "✅ Certificate generated successfully"
echo "   CN:  ${TARGET_HOST}"
echo "   SAN: ${SAN}"
echo "   Valid for: 1000 days"