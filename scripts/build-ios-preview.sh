#!/usr/bin/env bash
# Ad Hoc IPA for the preview app. EAS reads one iOS profile from credentials.json (the
# App Store one), so point it at the preview profile for this build, then restore it.
set -euo pipefail
cd "$(dirname "$0")/.."

PROFILE="credentials/ios/preview.mobileprovision"
BACKUP="credentials/credentials.store-backup.json"
APP_ID="com.opensikhapps.gurbaniaudioplayer.preview"

restore() {
  if [ -f "$BACKUP" ]; then
    mv -f "$BACKUP" credentials.json
  fi
}

# Left behind only if an earlier run was force-killed.
restore

for file in credentials.json "$PROFILE" GoogleService-Info-preview.plist; do
  if [ ! -f "$file" ]; then
    echo "Missing $file. See docs/preview-app.md." >&2
    exit 1
  fi
done

plist="$(mktemp)"
trap 'rm -f "$plist"; restore' EXIT
trap 'exit 130' INT TERM

security cms -D -i "$PROFILE" -o "$plist"
profile_app="$(plutil -extract Entitlements.application-identifier raw "$plist")"
if [ "${profile_app#*.}" != "$APP_ID" ]; then
  echo "$PROFILE is for ${profile_app#*.}, not $APP_ID." >&2
  exit 1
fi
if ! plutil -extract ProvisionedDevices raw "$plist" >/dev/null 2>&1; then
  echo "$PROFILE lists no devices, so it is not an Ad Hoc profile." >&2
  exit 1
fi
expires="$(plutil -extract ExpirationDate raw "$plist")"
days_left=$((($(date -ju -f '%Y-%m-%dT%H:%M:%SZ' "$expires" +%s) - $(date +%s)) / 86400))
if [ "$days_left" -lt 1 ]; then
  echo "$PROFILE expires $expires. Create a new one; see docs/preview-app.md." >&2
  exit 1
fi
if [ "$days_left" -lt 30 ]; then
  echo "Warning: $PROFILE expires in $days_left days ($expires). The app stops opening after that." >&2
fi
if [ "${1:-}" = "--check" ]; then
  echo "Preview signing files look right. Profile expires $expires."
  exit 0
fi

cp -p credentials.json "$BACKUP"
PROFILE="$PROFILE" node -e '
  const fs = require("node:fs");
  const json = JSON.parse(fs.readFileSync("credentials.json", "utf8"));
  json.ios.provisioningProfilePath = process.env.PROFILE;
  fs.writeFileSync("credentials.json", JSON.stringify(json, null, 2));
'
unset APP_VARIANT
eas build --profile preview --platform ios --local --output ./build-ios-preview.ipa
