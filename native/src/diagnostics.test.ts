import { expect, it } from 'vitest';
import { describeBridgeMessage, describeHttpError, injectedDiagnostics } from './diagnostics';

it('only renders fixed diagnostics for messages from a loaded page', () => {
  const privateValue = 'https://private.example.test/account/123?token=private';
  expect(describeBridgeMessage(privateValue)).toBe('WebView message received');
  expect(describeBridgeMessage(JSON.stringify({ type: privateValue }))).toBe('WebView message received');
  expect(describeBridgeMessage(JSON.stringify({ type: 'WEBVIEW_QA_ERROR', href: privateValue }))).toBe('WebView JavaScript error');
  expect(describeBridgeMessage(JSON.stringify({ type: 'WEBVIEW_QA_PROBE' }))).toBe('WebView QA probe received');
  expect(describeHttpError(502)).toBe('Page request failed (HTTP 502)');
});

it('keeps page, resource and rejection values off the WebView bridge', () => {
  const messages: string[] = [];
  const events = new Map<string, (payload: unknown) => void>();
  const window = {
    location: { href: 'private' },
    ReactNativeWebView: { postMessage: (message: string) => messages.push(message) },
    addEventListener: (name: string, listener: (payload: unknown) => void) => events.set(name, listener),
  };
  new Function('window', injectedDiagnostics)(window);
  events.get('error')?.({ target: { src: 'private' } });
  events.get('error')?.({ target: window, message: 'private', filename: 'private' });
  events.get('unhandledrejection')?.({ reason: 'private' });
  expect(messages.map((message) => JSON.parse(message))).toEqual([
    { type: 'WEBVIEW_QA_READY' }, { type: 'WEBVIEW_QA_RESOURCE_ERROR' },
    { type: 'WEBVIEW_QA_ERROR' }, { type: 'WEBVIEW_QA_REJECTION' },
  ]);
});
