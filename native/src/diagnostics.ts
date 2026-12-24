// The loaded page controls every field of its bridge messages.
export function describeBridgeMessage(data: string): string {
  if (data.length > 1024) return 'WebView message received';

  let message: unknown;
  try {
    message = JSON.parse(data);
  } catch {
    return 'WebView message received';
  }
  const type = message && typeof message === 'object' && 'type' in message ? message.type : null;
  switch (type) {
    case 'WEBVIEW_QA_READY': return 'WebView ready';
    case 'WEBVIEW_QA_RESOURCE_ERROR': return 'WebView resource failed';
    case 'WEBVIEW_QA_ERROR': return 'WebView JavaScript error';
    case 'WEBVIEW_QA_REJECTION': return 'WebView promise rejected';
    case 'WEBVIEW_QA_PROBE': return 'WebView QA probe received';
    default: return 'WebView message received';
  }
}

export function describeHttpError(statusCode: number): string {
  return Number.isInteger(statusCode) && statusCode >= 400 && statusCode <= 599
    ? `Page request failed (HTTP ${statusCode})`
    : 'Page request failed';
}

export const injectedDiagnostics = `
  (function () {
    function post(type) {
      window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: type }));
    }

    post('WEBVIEW_QA_READY');

    window.addEventListener('error', function (event) {
      post(event.target && event.target !== window ? 'WEBVIEW_QA_RESOURCE_ERROR' : 'WEBVIEW_QA_ERROR');
    }, true);

    window.addEventListener('unhandledrejection', function () {
      post('WEBVIEW_QA_REJECTION');
    });
  })();
  true;
`;
