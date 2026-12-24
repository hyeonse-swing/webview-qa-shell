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

- Root web app: optional QA Console served at `http://127.0.0.1:8090` by default.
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
http://127.0.0.1:8090
```

If port `8090` is already occupied, use a temporary port for local verification:

```bash
QA_PORT=8091 pnpm dev:qa
```

`dev:qa` and `preview:qa` listen on loopback by default. Set `QA_ALLOW_LAN=1` for a console session you want to open from another device on a trusted local network.

```bash
QA_ALLOW_LAN=1 pnpm dev:qa
```

Copy Report and Copy logs share a summary of event categories, levels, and times. The report also includes viewport and capability checks. The local event stream shows IME text length, file count and type, and console severity without capturing text, filenames, or console arguments.

## Run The Native App

For non-developers or agent-driven usage, pass the staging URL directly:

```bash
pnpm install
pnpm --silent launch:ios https://stage.example.com
pnpm --silent launch:android https://stage.example.com
```

With Codex or another coding agent, ask:

```text
Open this staging URL in the iOS WebView: https://stage.example.com
```

The launch commands and the in-app URL field require HTTPS for remote targets. Local addresses such as `localhost`, `10.0.2.2`, private IPv4 addresses, and `.local` hostnames default to HTTP. You can explicitly use HTTPS for those addresses.

```bash
pnpm --silent launch:ios stage.example.com
pnpm --silent launch:android 10.0.2.2:8080
```

The older local workflow is still available. Start the target service first. By default the native shell opens:

- iOS simulator: `http://localhost:8080`
- Android emulator: `http://10.0.2.2:8080`

The native shell can switch the WebView frame between two modes from the `QA` overlay:

- `Edge`: default mode. The WebView renders edge-to-edge so the loaded web page can test notch, status bar, and bottom gesture areas directly.
- `Safe`: native safe-area mode. The app applies native safe-area insets around the WebView, so the loaded web page is prevented from drawing under unsafe areas.

Tap `QA` to open the controls and `Hide` to return to the WebView. The `QA` button can be dragged to another screen position if it covers content.

Launch and in-app URL entry reject embedded user credentials and standard authentication parameters such as `access_token` or `code`. Safe path, query, and fragment values are passed through for navigation. Sign in on the page when the test needs authentication. The launcher passes the target through the loopback Expo session at runtime. Bundles and QA diagnostics contain no launch URL. To avoid printing the target as a package manager argument, pass it as `TARGET_URL` to an `open` command as shown below.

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

For an optional native Android build, the Expo prebuild plugin selects Gradle 8.14.3 for the stock Gradle 9.0.0 wrapper with React Native 0.83.10. Its Foojay plugin relies on a Gradle API removed in 9. Expo Go does not require a Gradle build.

Separate Android builds permit HTTP for loopback and the Android emulator host by default. To test a specific private IPv4 address or `.local` hostname over HTTP, configure `["./withAndroidBuild.cjs", { "localHttpHosts": ["192.168.1.20"] }]` in `native/app.json` and rebuild. Separate iOS builds use the system's local-network ATS setting. Expo Go supplies its own native network settings, and the Shell enforces the local HTTP navigation rule there too.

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

Enter the service URL in the native app. For Android builds using an HTTP LAN URL, add the host to `localHttpHosts` before building.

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
