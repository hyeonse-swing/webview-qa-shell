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

## Open a page

Set up a simulator in Xcode on macOS or an Android Virtual Device with Android Studio. The launch scripts use Bash and default to the Android SDK location on macOS. Set `ANDROID_HOME` for a different location. Check the platform details in the doctor output before launching.

```sh
pnpm --silent launch:ios https://example.com
pnpm --silent launch:android https://example.com
```

Run the command for your platform. The simulator or emulator needs Expo Go compatible with Expo SDK 55. An Android emulator can reach the host at `10.0.2.2`. Use HTTPS for remote targets and sign in after loading the page. For the optional console run `pnpm dev:qa` and open `http://127.0.0.1:8090`. Run `QA_ALLOW_LAN=1 pnpm dev:qa` to allow access from another device on your local network.

Use [WebView Bridge Mock](https://www.npmjs.com/package/@ihyeon/webview-bridge-mock) to simulate native replies in a browser test. Use Shell to check the page inside a native WebView. Each works independently.

[Setup and troubleshooting](https://github.com/hyeonse-swing/webview-qa-shell#readme) · [QA Suite](https://qa.hyeonse.dev/) · [MIT license](https://github.com/hyeonse-swing/webview-qa-shell/blob/main/LICENSE)
