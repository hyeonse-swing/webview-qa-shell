#!/usr/bin/env bash
# Shared by launch and direct open commands. Keep the target on the Metro server.
prepare_launch_target() {
  WEBVIEW_QA_LAUNCH_TARGET="$(
    cd "$ROOT_DIR"
    WEBVIEW_QA_CANDIDATE="${TARGET_URL:-}" WEBVIEW_QA_LOCAL_PORT="${TARGET_PORT:-8080}" \
      WEBVIEW_QA_LOCAL_HOST="$1" node --experimental-strip-types \
      --disable-warning=ExperimentalWarning --disable-warning=MODULE_TYPELESS_PACKAGE_JSON \
      --input-type=module <<'JS'
import { isValidPort, normalizeTargetUrl } from './native/src/targetUrl.ts';
try {
  const { WEBVIEW_QA_CANDIDATE: url, WEBVIEW_QA_LOCAL_PORT: port, WEBVIEW_QA_LOCAL_HOST: host } = process.env;
  if (!url && !isValidPort(port)) throw new Error('Use a port between 1 and 65535.');
  process.stdout.write(normalizeTargetUrl(url || `http://${host}:${port}`));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
JS
  )" || return 1
  export WEBVIEW_QA_LAUNCH_TARGET
  unset TARGET_URL EXPO_PUBLIC_TARGET_URL EXPO_PUBLIC_TARGET_PORT EXPO_PUBLIC_QA_PORT
  # Target settings come from the runtime endpoint, including when a local .env exists.
  export EXPO_NO_DOTENV=1 EXPO_NO_CLIENT_ENV_VARS=1
  # Expo advertises 127.0.0.1 for --localhost. Bind on the same loopback family.
  export NODE_OPTIONS="${NODE_OPTIONS:+$NODE_OPTIONS }--dns-result-order=ipv4first"
}
