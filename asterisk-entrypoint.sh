#!/bin/sh
set -e

echo "⚙️  Generating Asterisk configurations from templates..."

# Copy templates
cp /etc/asterisk/pjsip.conf.template /etc/asterisk/pjsip.conf
cp /etc/asterisk/extensions.conf.template /etc/asterisk/extensions.conf
cp /etc/asterisk/hep.conf.template /etc/asterisk/hep.conf
cp /etc/asterisk/rtp.conf.template /etc/asterisk/rtp.conf

# Substitute pjsip.conf variables. Escape sed metacharacters (& | \) in
# SIP_PASSWORD so that user-supplied passwords with these chars don't corrupt
# the config.
ESCAPED_SIP_PASSWORD=$(printf '%s' "${SIP_PASSWORD:-changeme}" | sed 's/[&|\]/\\&/g')
sed -i "s|__SIP_PASSWORD__|${ESCAPED_SIP_PASSWORD}|g" /etc/asterisk/pjsip.conf

# Expand LOCAL_SUBNETS (CSV) into multiple local_net= lines.
# Always writes to a temp file then uses `sed r/d` to inject — portable across
# BSD and GNU sed, avoids awk newline-in-variable limitations.
LOCAL_NETS_INPUT="${LOCAL_SUBNETS:-127.0.0.1/8,172.16.0.0/12}"
LOCAL_NETS_FILE=$(mktemp)
trap 'rm -f "$LOCAL_NETS_FILE"' EXIT
OLD_IFS="$IFS"
IFS=','
set -f  # disable globbing so a stray * in LOCAL_SUBNETS can't expand to filenames
for net in $LOCAL_NETS_INPUT; do
  net=$(echo "$net" | tr -d '[:space:]')
  [ -z "$net" ] && continue
  echo "local_net=${net}" >> "$LOCAL_NETS_FILE"
done
set +f
IFS="$OLD_IFS"
sed -e "/__LOCAL_NETS__/{
r $LOCAL_NETS_FILE
d
}" /etc/asterisk/pjsip.conf > /etc/asterisk/pjsip.conf.tmp
mv /etc/asterisk/pjsip.conf.tmp /etc/asterisk/pjsip.conf
echo "✓ Local networks: ${LOCAL_NETS_INPUT}"

# Require PUBLIC_NAT_IP — Asterisk must advertise a routable IP in SIP/SDP so
# external SIP/PSTN peers can send RTP audio back. setup.sh enforces this at
# install time; re-check here to fail fast if .env was edited by hand.
if [ -z "${PUBLIC_NAT_IP}" ]; then
  echo "❌ PUBLIC_NAT_IP is required. Set it in .env to your public IPv4." >&2
  exit 1
fi
# Reject hostnames, IPv6, and out-of-range octets (e.g. 999.0.0.1).
if ! echo "${PUBLIC_NAT_IP}" | grep -Eq '^(25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])(\.(25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])){3}$'; then
  echo "❌ PUBLIC_NAT_IP must be a valid IPv4 address (SDP cannot use hostnames), got: ${PUBLIC_NAT_IP}" >&2
  exit 1
fi

# Single global substitution covers external_media_address,
# external_signaling_address, and from_domain on both outbound trunks.
sed -i "s|__PUBLIC_NAT_IP__|${PUBLIC_NAT_IP}|g" /etc/asterisk/pjsip.conf
echo "✓ NAT public IP: ${PUBLIC_NAT_IP}"

# Substitute extensions.conf variables
sed -i "s|__PSTN_GATEWAY_DOMAIN__|${PSTN_GATEWAY_DOMAIN:-pstn.example.com}|g" /etc/asterisk/extensions.conf

# Substitute rtp.conf variables — ICE/STUN always on since PUBLIC_NAT_IP is mandatory.
sed -i "s|__RTP_START__|${RTP_START:-10000}|g" /etc/asterisk/rtp.conf
sed -i "s|__RTP_END__|${RTP_END:-10100}|g" /etc/asterisk/rtp.conf
sed -i "s|__ICE_SUPPORT__|yes|g" /etc/asterisk/rtp.conf
sed -i "s|__STUN_SERVER__|${STUN_SERVER:-stun.l.google.com:19302}|g" /etc/asterisk/rtp.conf

# Handle HEP/Homer configuration
if [ -n "${HOMER_CAPTURE_IP}" ]; then
  sed -i "s|__HOMER_CAPTURE_IP__|${HOMER_CAPTURE_IP}|g" /etc/asterisk/hep.conf
  echo "✓ Homer telemetry enabled (${HOMER_CAPTURE_IP}:9060)"
else
  sed -i "s|enabled = yes|enabled = no|g" /etc/asterisk/hep.conf
  sed -i "/__HOMER_CAPTURE_IP__/d" /etc/asterisk/hep.conf
  echo "✓ Homer telemetry disabled"
fi

# Sanity check: any leftover __FOO__ placeholder means a template variable
# wasn't substituted — fail loud rather than boot Asterisk with broken config.
LEFTOVER=$(grep -hEo '__[A-Z0-9_]+__' \
  /etc/asterisk/pjsip.conf \
  /etc/asterisk/extensions.conf \
  /etc/asterisk/rtp.conf \
  /etc/asterisk/hep.conf 2>/dev/null | sort -u || true)
if [ -n "$LEFTOVER" ]; then
  echo "❌ Unsubstituted placeholders found in rendered configs:" >&2
  echo "$LEFTOVER" >&2
  exit 1
fi

echo "✅ Configurations generated successfully."
echo "🚀 Starting Asterisk..."

# Clean up the temp file explicitly — the EXIT trap won't fire after exec.
rm -f "$LOCAL_NETS_FILE"
trap - EXIT

exec asterisk -f -vvv