import { Platform, TurboModuleRegistry, type TurboModule } from 'react-native';
import { normalizeTargetUrl } from './targetUrl';

export const TARGET_PORT = 8080;

interface SourceCodeModule extends TurboModule {
  getConstants(): { scriptURL: string };
}

export function getDefaultLocalUrl() {
  const host = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
  return `http://${host}:${TARGET_PORT}`;
}

export async function getLaunchTarget() {
  if (!__DEV__) return getDefaultLocalUrl();

  const scriptUrl = TurboModuleRegistry.get<SourceCodeModule>('SourceCode')?.getConstants().scriptURL;
  const metroOrigin = /^https?:\/\/(?:localhost|127\.0\.0\.1|10\.0\.2\.2|\[::1\]):\d+(?=\/)/.exec(scriptUrl ?? '')?.[0];
  if (!metroOrigin) return getDefaultLocalUrl();

  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), 2000);
  try {
    const response = await fetch(`${metroOrigin}/_webview-qa/launch-target`, {
      headers: { 'X-WebView-QA-Launch': '1' },
      redirect: 'error',
      signal: abort.signal,
    });
    if (response.ok) {
      const target: unknown = await response.json();
      if (typeof target === 'string') return normalizeTargetUrl(target);
    }
  } catch {
    // A direct Expo start has no launcher, or the launch target was invalid.
  } finally {
    clearTimeout(timeout);
  }
  return getDefaultLocalUrl();
}
