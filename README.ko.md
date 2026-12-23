# WebView QA Shell

[English](https://github.com/hyeonse-swing/webview-qa-shell#readme)

로컬이나 스테이지에서 구동 중인 페이지를 iOS WKWebView와 Android WebView로 열어 화면, 탐색 기록, 오류 복구를 확인해요. 브라우저 테스트에서 앱의 응답을 직접 정하려면 [WebView Bridge Mock](https://www.npmjs.com/package/@ihyeon/webview-bridge-mock)을 사용하세요. 두 도구는 각각 설치할 수 있어요.

## 새 프로젝트 만들기

Node.js 22.13 이상과 pnpm 10.11.0을 준비하세요. 처음이라면 [설치 안내](SETUP-KO.md)부터 읽어 보세요.

```sh
npx @ihyeon/webview-qa-shell init qa-shell
cd qa-shell
pnpm install --frozen-lockfile
pnpm run doctor
```

`init`은 기존 폴더를 덮어쓰지 않아요. 상위 폴더가 있는 새 경로를 지정하세요. 생성 명령 자체에는 런타임 의존성이 없어요. 생성된 앱의 Expo, React Native와 웹 도구는 pnpm으로 설치합니다. GitHub 릴리스를 직접 풀었다면 그 폴더에서 설치와 환경 진단만 실행하세요.

## 주소 열기

iOS는 macOS의 Xcode 시뮬레이터, Android는 Android Studio의 가상 기기와 SDK가 필요해요. 실행 스크립트는 Bash를 사용합니다. 모든 Android 명령은 `ANDROID_HOME`, `ANDROID_SDK_ROOT`, 운영체제별 기본 위치 순으로 SDK를 찾습니다. 공백이 있는 경로도 지원합니다. 기기에는 Expo SDK 55와 호환되는 Expo Go가 필요해요. 환경 진단 결과에서 사용할 플랫폼을 확인하고 아래 명령 중 하나를 선택하세요.

```sh
pnpm launch:ios https://example.com
pnpm launch:android https://example.com
```

화면의 QA 버튼을 열면 Edge와 Safe를 전환하거나 탐색 기록을 볼 수 있어요. 연결이 실패하면 같은 주소에서 Retry를 눌러 복구를 확인해 보세요. Android 에뮬레이터에서 컴퓨터의 로컬 웹 서버에 접속할 때는 `10.0.2.2`를 사용하세요.

저장소·권한·뷰포트 동작을 직접 시험하려면 `pnpm dev:qa`로 선택형 웹 콘솔을 실행하고 8090번 포트를 여세요. 저장소 검사는 콘솔을 연 출처에 적용됩니다.

[한국어 빠른 시작](QUICKSTART-KO.md) · [QA 도구 모음](https://qa.hyeonse.dev/?lang=ko)

별도 Android 앱을 빌드할 경우 React Native 0.83.6에서 사용하는 Foojay 플러그인과의 호환성을 위해 Expo 사전 빌드가 기본 Gradle 9.0.0을 8.14.3으로 맞춥니다. Expo Go로 실행할 때는 Gradle 빌드가 필요 없습니다.

Android 별도 빌드에서도 에뮬레이터와 같은 네트워크의 개발 서버에 접속할 수 있도록 HTTP를 허용합니다. 민감한 데이터에는 HTTPS를 사용하세요. Android 릴리스 빌드에서 HTTPS만 허용하려면 사전 빌드 전에 `native/app.json`의 플러그인 옵션에서 `usesCleartextTraffic`을 `false`로 설정하세요. 디버그 빌드에서는 Metro 연결을 위해 Expo가 HTTP를 계속 허용합니다.
