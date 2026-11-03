#!/bin/sh
# Writes the dashboard runtime configuration from environment variables.
set -eu
: "${API_URL:?API_URL must be set to the public URL of the CMP backend}"
SAFETY_DELAY="${SAFETY_DELAY:-300}"
printf '{"apiUrl":"%s","safetyDelay":%s}\n' "$API_URL" "$SAFETY_DELAY" \
  > /usr/share/nginx/html/config.json
echo "dashboard: API_URL=$API_URL"
