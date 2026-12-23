#!/usr/bin/env bash
# Shared by the diagnostics, launcher and direct Android commands.
ANDROID_SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [[ -z "$ANDROID_SDK" ]]; then
  case "$OSTYPE" in
    darwin*) ANDROID_SDK="$HOME/Library/Android/sdk" ;;
    msys*|cygwin*) ANDROID_SDK="${LOCALAPPDATA:-$HOME/AppData/Local}/Android/Sdk" ;;
    *) ANDROID_SDK="$HOME/Android/Sdk" ;;
  esac
fi

if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
  set -euo pipefail
  export ANDROID_HOME="$ANDROID_SDK" ANDROID_SDK_ROOT="$ANDROID_SDK"
  export PATH="$ANDROID_SDK/emulator:$ANDROID_SDK/platform-tools:$PATH"
  case "${1:-}" in
    avds) exec "$ANDROID_SDK/emulator/emulator" -list-avds ;;
    start) shift; exec pnpm --dir native android "$@" ;;
    *) echo 'Expected avds or start' >&2; exit 2 ;;
  esac
fi
