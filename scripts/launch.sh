#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FIRST_ARG="${1:-}"
SECOND_ARG="${2:-}"

if [[ "$FIRST_ARG" == "ios" || "$FIRST_ARG" == "android" ]]; then
  PLATFORM="$FIRST_ARG"
  RAW_URL="${SECOND_ARG:-${TARGET_URL:-}}"
else
  PLATFORM="${PLATFORM:-ios}"
  RAW_URL="${FIRST_ARG:-${TARGET_URL:-}}"
fi

if [[ -z "$RAW_URL" ]]; then
  cat <<'USAGE'
Usage:
  pnpm launch:ios https://stage.example.com
  pnpm launch:android https://stage.example.com
  pnpm launch ios https://stage.example.com
  pnpm launch android https://stage.example.com

If the URL has no scheme, http:// is used for local hosts and https:// is used otherwise.
USAGE
  exit 1
fi

# Reuse the native field's URL rules before starting either emulator.
cd "$ROOT_DIR"
TARGET_URL="$(node --experimental-strip-types --disable-warning=ExperimentalWarning --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --input-type=module - "$RAW_URL" <<'JS'
import { normalizeTargetUrl } from './native/src/targetUrl.ts';
try {
  process.stdout.write(normalizeTargetUrl(process.argv[2]));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
JS
)"
export TARGET_URL

echo "Platform: $PLATFORM"
echo "WebView target: $TARGET_URL"

case "$PLATFORM" in
  ios)
    bash scripts/open-ios.sh
    ;;
  android)
    bash scripts/open-android.sh
    ;;
  *)
    echo "Unknown platform: $PLATFORM"
    exit 1
    ;;
esac
