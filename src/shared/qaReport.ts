import { formatJson } from './format';
import type { LogEntry, RuntimeSnapshot } from './types';

const LOG_SOURCES = new Set([
  'system', 'report', 'logs', 'runtime', 'console', 'window', 'bridge', 'platform',
  'viewport', 'permissions', 'deeplink', 'upload', 'navigation', 'forms', 'storage',
]);
const LOG_LEVELS = new Set(['info', 'success', 'warning', 'error']);
const PLATFORMS = new Set(['android', 'ios', 'desktop', 'unknown']);

export function createShareableLogs(logs: LogEntry[]) {
  return logs.map(({ timestamp, source, level }) => ({
    timestamp: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(timestamp) ? timestamp : undefined,
    source: LOG_SOURCES.has(source) ? source : 'other',
    level: LOG_LEVELS.has(level) ? level : 'info',
  }));
}

export function createQaReport(snapshot: RuntimeSnapshot, logs: LogEntry[]) {
  const { viewport, safeArea, storage, nativeBridge } = snapshot;
  return {
    title: 'WebView QA Console Report',
    generatedAt: new Date().toISOString(),
    snapshot: {
      platformGuess: PLATFORMS.has(snapshot.platformGuess) ? snapshot.platformGuess : 'unknown',
      online: snapshot.online === true,
      cookieEnabled: snapshot.cookieEnabled === true,
      devicePixelRatio: snapshot.devicePixelRatio,
      viewport: {
        innerWidth: viewport.innerWidth,
        innerHeight: viewport.innerHeight,
        visualWidth: viewport.visualWidth,
        visualHeight: viewport.visualHeight,
      },
      safeArea: {
        top: safeArea.top, right: safeArea.right, bottom: safeArea.bottom, left: safeArea.left,
      },
      storage: {
        localStorage: storage.localStorage === true,
        sessionStorage: storage.sessionStorage === true,
        indexedDB: storage.indexedDB === true,
      },
      nativeBridge: {
        androidObject: nativeBridge.androidObject === true,
        iosHandlerCount: nativeBridge.iosMessageHandlers.length,
        reactNativeWebView: nativeBridge.reactNativeWebView === true,
      },
    },
    logs: createShareableLogs(logs.slice(0, 80)),
  };
}

export function createQaReportText(snapshot: RuntimeSnapshot, logs: LogEntry[]) {
  return formatJson(createQaReport(snapshot, logs));
}

export async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return 'clipboard';
    } catch {
      // Some WebViews expose the API but deny clipboard access.
    }
  }

  const previousFocus = document.activeElement as HTMLElement | null;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', 'true');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  try {
    textarea.select();
    if (!document.execCommand('copy')) throw new Error('Copy failed');
  } finally {
    textarea.remove();
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  }

  return 'fallback';
}
