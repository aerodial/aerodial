#!/bin/bash
set -e

echo "🚀 AeroDial Setup Script"
echo "========================"
echo ""


if [ -f ".env" ]; then
  echo "⚠️  .env file already exists."
  echo "   Setup appears to be complete."
  echo ""
  echo "   To reconfigure:"
  echo "   - Delete .env"
  echo "   - Delete asterisk-conf/keys/*.pem"
  echo "   - Run ./setup.sh again"
  echo ""
  exit 0
fi


# Ask about deployment type
echo "🌐 Deployment Type:"
echo "   [1] Local development (default)"
echo "       App runs at http://localhost:5173 + wss://localhost:8089 (self-signed)."
echo ""
echo "   [2] Cloud, public IP only (self-signed via Caddy)"
echo "       Quick test on EC2 / DigitalOcean / any cloud VM with no domain."
echo "       Adds a Caddy proxy (started via --profile tls). Browsers will show"
echo "       a one-time security warning per origin — accept and the mic works."
echo ""
echo "   [3] Cloud, TLS terminated upstream (ALB / CloudFront / Cloudflare / nginx)"
echo "       Your existing load-balancer or CDN handles HTTPS in front of"
echo "       Aerodial. No Caddy here. Browser trusts the upstream cert."
echo ""
read -p "Select [1-3] (default: 1): " DEPLOY_TYPE
DEPLOY_TYPE=${DEPLOY_TYPE:-1}
echo ""

# ─────────────────────────────────────────────────────────────────────────────
# Mode 2 — Cloud, public IP, Caddy self-signed
# ─────────────────────────────────────────────────────────────────────────────
if [ "$DEPLOY_TYPE" = "2" ]; then
  echo "📖 Public IP of this server (numeric IPv4)"
  echo "   Used as the URL host and inside SIP/SDP messages so external clients"
  echo "   know where to send RTP audio."
  echo ""
  read -p "Public IP: " PUBLIC_IP
  PUBLIC_IP=$(echo "$PUBLIC_IP" | tr -d '"|')
  if [ -z "$PUBLIC_IP" ]; then
    echo "❌ Public IP is required"
    exit 1
  fi
  if ! echo "$PUBLIC_IP" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$'; then
    echo "❌ Mode 2 requires a numeric IPv4. If you have a domain, use Mode 3."
    exit 1
  fi
  CERT_DOMAIN="$PUBLIC_IP"
  ASTERISK_WS_PORT_VAL="8443"

  echo ""
  echo "📖 LOCAL_SUBNETS = networks that can reach this server's PRIVATE IP directly."
  echo "   127.0.0.1/8 (localhost) and 172.16.0.0/12 (Docker bridge) are always included."
  echo ""
  read -p "Enter your VPC/private network CIDR (e.g. 172.31.0.0/16): " VPC_CIDR
  VPC_CIDR=$(echo "$VPC_CIDR" | tr -d '"|')
  if [ -z "$VPC_CIDR" ]; then
    echo "❌ VPC/private network CIDR is required for cloud deployment"
    exit 1
  fi

  read -p "Additional local subnets (VPN, office, etc.), comma-separated, no-space [blank to skip]: " EXTRA_SUBNETS
  EXTRA_SUBNETS=$(echo "$EXTRA_SUBNETS" | tr -d '"|')

  CLOUD_LOCAL_SUBNETS="127.0.0.1/8,172.16.0.0/12,${VPC_CIDR}"
  if [ -n "$EXTRA_SUBNETS" ]; then
    CLOUD_LOCAL_SUBNETS="${CLOUD_LOCAL_SUBNETS},${EXTRA_SUBNETS}"
  fi

  echo ""
  echo "✅ Cloud (IP, self-signed Caddy) configured:"
  echo "   Frontend host:  ${PUBLIC_IP}"
  echo "   Public NAT IP:  ${PUBLIC_IP}"
  echo "   Frontend URL:   https://${PUBLIC_IP}        (Caddy :443)"
  echo "   SIP WSS URL:    wss://${PUBLIC_IP}:8443/ws  (Caddy :8443)"
  echo "   Local subnets:  ${CLOUD_LOCAL_SUBNETS}"
  echo ""

# ─────────────────────────────────────────────────────────────────────────────
# Mode 3 — Cloud, TLS terminated upstream
# ─────────────────────────────────────────────────────────────────────────────
elif [ "$DEPLOY_TYPE" = "3" ]; then
  echo "📖 Frontend hostname (what users type in the browser)"
  echo "   The domain your upstream proxy (ALB / Cloudflare / nginx) serves with a"
  echo "   real TLS certificate. The SIP WebSocket is served from the same hostname"
  echo "   under /ws, so the dialer and WSS share an origin (no CORS surprises)."
  echo "   Recommended: softphone.<your-domain>"
  echo ""
  read -p "Frontend hostname: " PUBLIC_DOMAIN
  PUBLIC_DOMAIN=$(echo "$PUBLIC_DOMAIN" | tr -d '"|')
  if [ -z "$PUBLIC_DOMAIN" ]; then
    echo "❌ Frontend hostname is required for Mode 3"
    exit 1
  fi
  CERT_DOMAIN="$PUBLIC_DOMAIN"

  echo ""
  echo "📖 Telemetry hostname (optional)"
  echo "   A separate hostname your upstream proxy routes to Homer on EC2:9080."
  echo "   Independent from the frontend hostname — it does NOT have to share a"
  echo "   base domain; pick whatever DNS / proxy you already have."
  echo "   Recommended: softphone-telemetry.<your-domain>"
  echo "   Leave blank to skip telemetry for now — you can add it to .env later."
  echo ""
  read -p "Telemetry hostname [blank to skip]: " TELEMETRY_DOMAIN
  TELEMETRY_DOMAIN=$(echo "$TELEMETRY_DOMAIN" | tr -d '"|')

  echo ""
  echo "📖 SIP WebSocket port (browser-facing)"
  echo "   The public port your upstream proxy exposes for the SIP WSS endpoint."
  echo "   Most setups front it on 443 with path-based routing (/ws → asterisk:8089)."
  echo "   Change it only if your proxy listens on a different port — you must"
  echo "   then also open that port in the EC2 Security Group, and configure"
  echo "   the proxy listener to terminate TLS there."
  echo ""
  read -p "WSS port [443]: " ASTERISK_WS_PORT_VAL
  ASTERISK_WS_PORT_VAL=$(echo "$ASTERISK_WS_PORT_VAL" | tr -d '"|[:space:]')
  ASTERISK_WS_PORT_VAL=${ASTERISK_WS_PORT_VAL:-443}
  if ! echo "$ASTERISK_WS_PORT_VAL" | grep -Eq '^[0-9]+$' \
     || [ "$ASTERISK_WS_PORT_VAL" -lt 1 ] || [ "$ASTERISK_WS_PORT_VAL" -gt 65535 ]; then
    echo "❌ WSS port must be a number between 1 and 65535"
    exit 1
  fi
  if [ "$ASTERISK_WS_PORT_VAL" = "443" ]; then
    WSS_DISPLAY="wss://${PUBLIC_DOMAIN}/ws"
  else
    WSS_DISPLAY="wss://${PUBLIC_DOMAIN}:${ASTERISK_WS_PORT_VAL}/ws"
  fi

  echo ""
  echo "📖 Server's public IP (numeric IPv4)"
  echo "   Asterisk writes this IP inside SIP/SDP messages so remote SIP and PSTN"
  echo "   destinations know where to send RTP audio packets."
  echo ""
  read -p "Public IP: " PUBLIC_IP
  PUBLIC_IP=$(echo "$PUBLIC_IP" | tr -d '"|')
  if [ -z "$PUBLIC_IP" ]; then
    echo "❌ Public IP is required"
    exit 1
  fi
  if ! echo "$PUBLIC_IP" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$'; then
    echo "❌ Public IP must be a numeric IPv4 (SDP cannot use hostnames)"
    exit 1
  fi

  echo ""
  echo "📖 LOCAL_SUBNETS = networks that can reach this server's PRIVATE IP directly."
  echo "   127.0.0.1/8 (localhost) and 172.16.0.0/12 (Docker bridge) are always included."
  echo ""
  read -p "Enter your VPC/private network CIDR (e.g. 172.31.0.0/16): " VPC_CIDR
  VPC_CIDR=$(echo "$VPC_CIDR" | tr -d '"|')
  if [ -z "$VPC_CIDR" ]; then
    echo "❌ VPC/private network CIDR is required for cloud deployment"
    exit 1
  fi

  read -p "Additional local subnets (VPN, office, etc.), comma-separated, no-space [blank to skip]: " EXTRA_SUBNETS
  EXTRA_SUBNETS=$(echo "$EXTRA_SUBNETS" | tr -d '"|')

  CLOUD_LOCAL_SUBNETS="127.0.0.1/8,172.16.0.0/12,${VPC_CIDR}"
  if [ -n "$EXTRA_SUBNETS" ]; then
    CLOUD_LOCAL_SUBNETS="${CLOUD_LOCAL_SUBNETS},${EXTRA_SUBNETS}"
  fi

  echo ""
  echo "✅ Cloud (TLS upstream) configured:"
  echo "   Frontend host:  ${PUBLIC_DOMAIN}"
  if [ -n "$TELEMETRY_DOMAIN" ]; then
    echo "   Telemetry host: ${TELEMETRY_DOMAIN}"
  else
    echo "   Telemetry host: (not set — telemetry disabled)"
  fi
  echo "   Public NAT IP:  ${PUBLIC_IP}"
  echo "   Frontend URL:   https://${PUBLIC_DOMAIN}            (your proxy → EC2:5173)"
  echo "   SIP WSS URL:    ${WSS_DISPLAY}  (your proxy → EC2:8089)"
  echo "   Local subnets:  ${CLOUD_LOCAL_SUBNETS}"
  echo ""

# ─────────────────────────────────────────────────────────────────────────────
# Mode 1 — Local development
# ─────────────────────────────────────────────────────────────────────────────
else
  CERT_DOMAIN="localhost"
  ASTERISK_WS_PORT_VAL="8089"
  echo "✅ Local development mode selected"
  echo ""

  echo "📖 Public IP (PUBLIC_NAT_IP)"
  echo "   Asterisk writes this IP inside SIP/SDP messages so external SIP"
  echo "   and PSTN destinations know where to send RTP audio back to you."
  echo "   Required — without it, calls connect at the signaling layer but"
  echo "   you'll get no audio (or the call stays stuck on 'Dialing...')."
  echo "   Must be a numeric IPv4 — SDP does not accept hostnames."
  echo ""
  read -p "Public IP: " PUBLIC_IP
  PUBLIC_IP=$(echo "$PUBLIC_IP" | tr -d '"|')
  if [ -z "$PUBLIC_IP" ]; then
    echo "❌ PUBLIC_NAT_IP is required"
    exit 1
  fi
  if ! echo "$PUBLIC_IP" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$'; then
    echo "❌ PUBLIC_NAT_IP must be a numeric IPv4 (SDP cannot use hostnames)"
    exit 1
  fi
  echo ""
fi

echo "📖 PSTN Gateway Domain (optional)"
echo "   The SIP domain of your outbound carrier (Twilio, Telnyx, etc.)."
echo "   Leave blank to configure later — calls to external numbers will"
echo "   not work until this is set in .env."
echo "   Examples:"
echo "     your-trunk.pstn.twilio.com"
echo "     sip.telnyx.com"
echo ""
read -p "PSTN Gateway Domain [blank to skip]: " PSTN_DOMAIN
PSTN_DOMAIN=$(echo "$PSTN_DOMAIN" | tr -d '"|')
echo ""

PSTN_TRANSPORT=""
if [ -n "$PSTN_DOMAIN" ]; then
  echo "🔌 PSTN transport (how Asterisk talks to your trunk):"
  echo "   tls - SIP/TLS:5061 + SRTP (Recommended)"
  echo "   udp - SIP/UDP:5060 + plain RTP"
  echo ""
  while true; do
    read -p "PSTN transport [tls]: " PSTN_TRANSPORT_INPUT
    PSTN_TRANSPORT_INPUT=$(echo "$PSTN_TRANSPORT_INPUT" | tr '[:upper:]' '[:lower:]' | tr -d '[:space:]"|')
    [ -z "$PSTN_TRANSPORT_INPUT" ] && PSTN_TRANSPORT_INPUT="tls"
    if [ "$PSTN_TRANSPORT_INPUT" = "tls" ] || [ "$PSTN_TRANSPORT_INPUT" = "udp" ]; then
      PSTN_TRANSPORT="$PSTN_TRANSPORT_INPUT"
      break
    fi
    echo "   ❌ Must be 'tls' or 'udp'. Try again."
  done
  echo ""
fi

# Create .env from template
echo "📝 Creating .env file from template..."

if [ ! -f ".env.example" ]; then
  echo "❌ Error: .env.example not found!"
  exit 1
fi

cp .env.example .env
chmod 600 .env

# Generate random SIP password
SIP_PASS=$(head -c 64 /dev/urandom | base64 | tr -d '/+=\n' | head -c 24)

# Update .env with generated values (anchored patterns tolerate any quoting style)
sed -i.bak "s|^SIP_PASSWORD=.*|SIP_PASSWORD=\"${SIP_PASS}\"|" .env

if [ -n "$PSTN_DOMAIN" ]; then
  sed -i.bak "s|^PSTN_GATEWAY_DOMAIN=.*|PSTN_GATEWAY_DOMAIN=\"${PSTN_DOMAIN}\"|" .env
fi

if [ -n "$PSTN_TRANSPORT" ]; then
  sed -i.bak "s|^PSTN_TRANSPORT=.*|PSTN_TRANSPORT=\"${PSTN_TRANSPORT}\"|" .env
fi

# For cloud deployments, write host, NAT IP, and local subnets
if [ "$DEPLOY_TYPE" = "2" ] || [ "$DEPLOY_TYPE" = "3" ]; then
  sed -i.bak "s|^ASTERISK_SERVER_HOST=.*|ASTERISK_SERVER_HOST=\"${CERT_DOMAIN}\"|" .env
  sed -i.bak "s|^ASTERISK_WS_PORT=.*|ASTERISK_WS_PORT=\"${ASTERISK_WS_PORT_VAL}\"|" .env
  sed -i.bak "s|^PUBLIC_NAT_IP=.*|PUBLIC_NAT_IP=\"${PUBLIC_IP}\"|" .env
  sed -i.bak "s|^LOCAL_SUBNETS=.*|LOCAL_SUBNETS=\"${CLOUD_LOCAL_SUBNETS}\"|" .env
  if [ "$DEPLOY_TYPE" = "3" ] && [ -n "$TELEMETRY_DOMAIN" ]; then
    sed -i.bak "s|^TELEMETRY_URL=.*|TELEMETRY_URL=\"https://${TELEMETRY_DOMAIN}\"|" .env
    sed -i.bak "s|^HOMER_CAPTURE_IP=.*|HOMER_CAPTURE_IP=\"heplify-server\"|" .env
  fi
  echo "   Wrote cloud configuration to .env"
else
  sed -i.bak "s|^PUBLIC_NAT_IP=.*|PUBLIC_NAT_IP=\"${PUBLIC_IP}\"|" .env
fi

rm -f .env.bak

echo "✅ .env file created with random SIP password"
echo ""

# Generate TLS certificates (or use existing ones)
echo "🔐 TLS certificates for: ${CERT_DOMAIN}..."
if [ ! -f "asterisk-conf/keys/cert.pem" ]; then
  if [ ! -f "generate-certs.sh" ]; then
    echo "❌ Error: generate-certs.sh not found!"
    exit 1
  fi
  if ! command -v openssl >/dev/null 2>&1; then
    echo "❌ Error: 'openssl' is required to generate self-signed certificates."
    echo "   Install it and re-run, OR provide your own CA-signed certs:"
    echo "     - asterisk-conf/keys/cert.pem    (full certificate chain)"
    echo "     - asterisk-conf/keys/privkey.pem (private key)"
    echo "   Install openssl:"
    echo "     macOS:         brew install openssl"
    echo "     Debian/Ubuntu: sudo apt-get install openssl"
    echo "     RHEL/Fedora:   sudo dnf install openssl"
    exit 1
  fi
  bash generate-certs.sh "$CERT_DOMAIN"
else
  echo "✅ Using existing TLS certificates in asterisk-conf/keys/"
  echo "   (Delete asterisk-conf/keys/*.pem and re-run to regenerate as self-signed)"
  echo ""
  echo "   💡 Bringing your own CA-signed certificates? Place them as:"
  echo "      - asterisk-conf/keys/cert.pem    (full certificate chain)"
  echo "      - asterisk-conf/keys/privkey.pem (private key)"
fi
echo ""

# Ensure directories exist
mkdir -p asterisk-logs bootstrap

echo "✅ Setup complete!"
echo ""

if [ "$DEPLOY_TYPE" = "2" ]; then
  # ───── Mode 2: cloud IP, self-signed Caddy ─────
  echo "📋 Next Steps (Cloud — IP, self-signed Caddy):"
  STEP=1
  echo "   ${STEP}. Review .env (PSTN_GATEWAY_DOMAIN, STUN_SERVER, RTP ports, etc.)"
  echo ""
  STEP=$((STEP+1))

  echo "   ${STEP}. Open Security Group inbound rules on ${PUBLIC_IP}:"
  echo "      - TCP 22         (SSH, from your laptop IP only)"
  echo "      - TCP 443        (frontend via Caddy)"
  echo "      - TCP 8443       (SIP WebSocket via Caddy)"
  echo "      - UDP 10000-10100 (RTP audio)"
  echo "      Optional (telemetry profile):"
  echo "      - TCP 9443       (Homer dashboard via Caddy, TLS)"
  echo ""
  STEP=$((STEP+1))

  echo "   ${STEP}. Start AeroDial:"
  echo "      docker compose --profile tls up -d"
  echo ""
  STEP=$((STEP+1))

  echo "   ${STEP}. Open in browser: https://${PUBLIC_IP}"
  echo "      You will see a 'Not secure' warning — click Advanced → Proceed."
  echo "      Then visit https://${PUBLIC_IP}:8443 ONCE and accept the warning"
  echo "      there too — the browser tracks the 'trust this cert' decision"
  echo "      per port, so :443 and :8443 each need their own click-through."
  echo ""
  STEP=$((STEP+1))

  echo "   ${STEP}. (Optional) Enable call telemetry:"
  echo "      In .env, set:"
  echo "        TELEMETRY_URL=\"https://${PUBLIC_IP}:9443\""
  echo "        HOMER_CAPTURE_IP=\"heplify-server\""
  echo "      Then:"
  echo "        docker compose --profile tls --profile telemetry up -d"
  echo "      (If the stack is already running, add --force-recreate asterisk frontend"
  echo "       so the new env vars are picked up.)"
  echo "      Homer: https://${PUBLIC_IP}:9443  (admin / sipcapture)"
  echo "      Homer runs on a new port, so accept its cert warning once as well."
  echo ""

elif [ "$DEPLOY_TYPE" = "3" ]; then
  # ───── Mode 3: cloud, TLS terminated upstream ─────
  echo "📋 Next Steps (Cloud — TLS terminated upstream):"
  STEP=1
  echo "   ${STEP}. Review .env (PSTN_GATEWAY_DOMAIN, STUN_SERVER, RTP ports, etc.)"
  echo ""
  STEP=$((STEP+1))

  echo "   ${STEP}. Configure DNS:"
  echo "      Point ${PUBLIC_DOMAIN} (A record) at your load-balancer / CDN edge."
  echo ""
  STEP=$((STEP+1))

  echo "   ${STEP}. Configure your upstream proxy (ALB / Cloudflare / nginx / etc.):"
  echo "      - https://${PUBLIC_DOMAIN}/         ➜  EC2:5173  (plain HTTP, frontend nginx)"
  echo "      - wss://${PUBLIC_DOMAIN}/ws         ➜  EC2:8089  (Asterisk transport-wss)"
  if [ -n "$TELEMETRY_DOMAIN" ]; then
    echo "      - https://${TELEMETRY_DOMAIN}/      ➜  EC2:9080  (Homer dashboard, with --profile telemetry)"
  fi
  echo "      The browser will hit:"
  echo "        https://${PUBLIC_DOMAIN}            (frontend)"
  echo "        ${WSS_DISPLAY}        (SIP signaling)"
  echo "      IMPORTANT: the proxy MUST forward the WebSocket Upgrade header for"
  echo "      the /ws path."
  echo ""
  STEP=$((STEP+1))

  echo "   ${STEP}. Open Security Group inbound rules on ${PUBLIC_IP}:"
  echo "      Sources should be restricted to your load-balancer / VPC:"
  echo "      - TCP 22         (SSH, from your laptop IP only)"
  echo "      - TCP 5173       (frontend, from LB security group)"
  echo "      - TCP 8089       (SIP WSS, from LB security group)"
  if [ -n "$TELEMETRY_DOMAIN" ]; then
    echo "      - TCP 9080       (Homer webapp, from LB security group, with --profile telemetry)"
  fi
  echo "      Public to internet (RTP cannot route through ALB):"
  echo "      - UDP 10000-10100 (RTP audio, 0.0.0.0/0)"
  echo ""
  STEP=$((STEP+1))

  echo "   ${STEP}. Start AeroDial:"
  echo "      docker compose up -d"
  echo "      (No --profile tls — TLS is upstream. Add --profile telemetry for Homer.)"
  echo ""
  STEP=$((STEP+1))

  echo "   ${STEP}. Open in browser:  https://${PUBLIC_DOMAIN}"
  echo "      Should load cleanly — no browser security warnings, no click-through."
  echo ""
  STEP=$((STEP+1))

  if [ -n "$TELEMETRY_DOMAIN" ]; then
    echo "   ${STEP}. Enable call telemetry:"
    echo "      .env already contains:"
    echo "        TELEMETRY_URL=\"https://${TELEMETRY_DOMAIN}\""
    echo "        HOMER_CAPTURE_IP=\"heplify-server\""
    echo "      Start the telemetry stack:"
    echo "        docker compose --profile telemetry up -d"
    echo "      Make sure your proxy routes https://${TELEMETRY_DOMAIN}/ → EC2:9080."
    echo "      Homer: https://${TELEMETRY_DOMAIN}  (admin / sipcapture)"
  else
    echo "   ${STEP}. (Optional) Enable call telemetry later:"
    echo "      Pick a telemetry hostname, point it at your proxy → EC2:9080, then"
    echo "      add to .env:"
    echo "        TELEMETRY_URL=\"https://<your-telemetry-host>\""
    echo "        HOMER_CAPTURE_IP=\"heplify-server\""
    echo "      Open TCP 9080 in the SG (from LB SG only), then:"
    echo "        docker compose --profile telemetry up -d --force-recreate asterisk frontend"
  fi
  echo ""

else
  # ───── Mode 1: local ─────
  echo "📋 Next Steps (Local Development):"
  STEP=1
  echo "   ${STEP}. Review .env and customize if needed (optional)"
  echo ""
  STEP=$((STEP+1))

  echo "   ${STEP}. Ensure these ports reach this machine for external calls:"
  echo "      - UDP: 10000-10100  (RTP audio from remote SIP/PSTN peers)"
  echo "      If you are behind a router, port-forward them to this host."
  echo "      Check the macOS firewall too (System Settings → Network → Firewall)."
  echo ""
  STEP=$((STEP+1))

  echo "   ${STEP}. Start AeroDial:"
  echo "      docker compose up -d"
  echo "      (If you edit .env later, use:"
  echo "       docker compose up -d --force-recreate asterisk"
  echo "       'docker compose restart' does NOT re-read .env.)"
  echo ""
  STEP=$((STEP+1))

  echo "   ${STEP}. IMPORTANT: Accept the self-signed certificate FIRST"
  echo "      Before opening the dialer, visit https://localhost:8089 once"
  echo "      and accept the browser security warning. Without this, the"
  echo "      dialer page will load but get stuck on 'Connecting...' because"
  echo "      the browser refuses the WSS connection to Asterisk."
  echo ""
  STEP=$((STEP+1))

  echo "   ${STEP}. Open the dialer:"
  echo "      http://localhost:5173"
  echo ""
  STEP=$((STEP+1))

  echo "   ${STEP}. (Optional) Enable call telemetry:"
  echo "      First, set these in .env so Asterisk ships HEP packets and the"
  echo "      UI links to Homer:"
  echo "        TELEMETRY_URL=\"http://localhost:9080\""
  echo "        HOMER_CAPTURE_IP=\"heplify-server\""
  echo "      Then start the stack:"
  echo "        docker compose --profile telemetry up -d"
  echo "      (If the stack is already running, add --force-recreate asterisk frontend"
  echo "       so the new env vars are picked up.)"
  echo "      Access Homer at: http://localhost:9080"
  echo "      Default credentials: admin / sipcapture"
  echo ""
fi

echo "📖 For more information, see README.md"
echo ""
