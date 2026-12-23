# WebView QA Shell

[한국어](https://github.com/hyeonse-swing/webview-qa-shell/blob/main/README.ko.md)

Open a local or staging URL in iOS WKWebView or Android WebView. Inspect navigation and logs, switch between Edge and Safe layouts, and retry failed loads. The optional web console tests storage, permissions and viewport behavior on its own origin.

## Create a project

Use Node.js 22.13 or later and pnpm 10.11.0. Pick a new directory whose parent already exists.

```sh
npx @ihyeon/webview-qa-shell init qa-shell
cd qa-shell
pnpm install --frozen-lockfile
pnpm run doctor
```

The generator has zero runtime dependencies. It copies the matching release into a new folder, leaves existing paths alone and never installs dependencies or starts a device for you. The generated project installs Expo, React Native and the web tooling separately.

If you downloaded the [GitHub release](https://github.com/hyeonse-swing/webview-qa-shell/releases/latest), run the install and doctor commands in the extracted project. The [WebView Bridge Mock](https://www.npmjs.com/package/@ihyeon/webview-bridge-mock) package simulates app messages for browser tests. Both tools work independently.

Korean quickstart for non-developers: [QUICKSTART-KO.md](./QUICKSTART-KO.md)

Setup guide for first-time iOS/Android simulator users: [SETUP-KO.md](./SETUP-KO.md)

The project has two layers:

- Root web app: optional QA Console served at `http://localhost:8090` by default.
- `native/`: Expo React Native app that opens the target service in `react-native-webview`.

Port ownership:

- `3000`, `3001`, and `8080` are reserved for other local services.
- The native shell opens `8080` by default because that is the target service under test.
- This project's own optional web console uses `8090` by default to avoid occupying the target port.

## Run The Web Console

```bash
pnpm install
pnpm dev:qa
```

Default URL:

```text
http://localhost:8090
```

If port `8090` is already occupied, use a temporary port for local verification:

```bash
QA_PORT=8091 pnpm dev:qa
```

The default QA console port is `8090`; `QA_PORT` is only a fallback for local conflicts.

## Run The Native App

For non-developers or agent-driven usage, pass the staging URL directly:

```bash
pnpm install
pnpm launch:ios https://stage.example.com
pnpm launch:android https://stage.example.com
```

With Codex or another coding agent, ask:

```text
Open this staging URL in the iOS WebView: https://stage.example.com
```

The launch commands and the in-app URL field use HTTPS for public hostnames and HTTP for local addresses such as `localhost`, `10.0.2.2`, private IPv4 addresses, and `.local` hostnames. To override the default, include the scheme.

```bash
pnpm launch:ios stage.example.com
pnpm launch:android 10.0.2.2:8080
```

The older local workflow is still available. Start the target service first. By default the native shell opens:

- iOS simulator: `http://localhost:8080`
- Android emulator: `http://10.0.2.2:8080`

The native shell can switch the WebView frame between two modes from the `QA` overlay:

- `Edge`: default mode. The WebView renders edge-to-edge so the loaded web page can test notch, status bar, and bottom gesture areas directly.
- `Safe`: native safe-area mode. The app applies native safe-area insets around the WebView, so the loaded web page is prevented from drawing under unsafe areas.

Tap `QA` to open the controls and `Hide` to return to the WebView. The `QA` button can be dragged to another screen position if it covers content.

The URL field defaults bare staging hostnames to HTTPS. In this field, loopback, private IPv4, and `.local` hostnames default to HTTP for local development. Explicit HTTP/HTTPS links keep their paths and query strings unchanged; invalid input displays a message without replacing the page.

`Start` returns to the URL used to launch the app, including a staging URL. Network and main-page HTTP failures remain visible with a `Retry` action even when the QA panel is closed. Android subresource SSL errors are reported in diagnostics without blocking the whole page. On Android, hardware Back closes an open QA panel first, then navigates WebView history. The panel scrolls on short or landscape screens.

Then launch the native shell:

```bash
pnpm open:ios
pnpm open:android
```

Useful checks:

```bash
pnpm run doctor
pnpm android:avds
```

If Node.js or pnpm is missing, run `bash scripts/doctor.sh` directly. The doctor continues through all checks when an individual tool fails and reports dependency installation state as well as available simulators/emulators.

All Android commands use `ANDROID_HOME`, then `ANDROID_SDK_ROOT`, then the standard SDK location for the host OS. Paths with spaces are supported.

For an optional native Android build, the Expo prebuild plugin selects Gradle 8.14.3 for the stock Gradle 9.0.0 wrapper with React Native 0.83.6. Its Foojay plugin relies on a Gradle API removed in 9. Expo Go does not require a Gradle build.

This test app permits HTTP in Android native builds so it can reach local development servers on the emulator or LAN. Use HTTPS for sensitive data. For HTTPS-only Android release builds, set `usesCleartextTraffic` to `false` in the plugin options in `native/app.json` before prebuild. Debug builds retain Expo’s HTTP access for Metro.

Pick a specific simulator or AVD:

```bash
SIMULATOR_NAME="iPhone 16 Pro" pnpm open:ios
AVD_NAME="Pixel_8_Pro_API_36" pnpm open:android
```

Open a different local target port:

```bash
TARGET_PORT=8090 pnpm open:ios
TARGET_PORT=8090 pnpm open:android
```

Open an explicit URL:

```bash
TARGET_URL="https://example.com" pnpm open:ios
TARGET_URL="https://example.com" pnpm open:android
```

Physical device:

- iOS: enter `http://<mac-lan-ip>:8080` in the native app URL field.
- Android: enter `http://<mac-lan-ip>:8080` in the native app URL field.

For web safe-area checks, the target page should include:

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
```

Then use CSS variables such as `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)`.

## Verify

```bash
pnpm typecheck
pnpm --dir native typecheck
pnpm test
pnpm build
pnpm e2e
```

If `8090` is occupied during E2E:

```bash
QA_PORT=8091 pnpm e2e
```

If the target service is on a different port when launching the native shell:

```bash
TARGET_PORT=8090 pnpm open:ios
TARGET_PORT=8090 pnpm open:android
```
