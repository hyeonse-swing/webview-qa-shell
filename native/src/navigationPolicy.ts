const IN_WEBVIEW_SCHEMES = new Set(['http:', 'https:', 'about:', 'blob:', 'data:']);

export function shouldOpenExternally(url: string): boolean {
  const match = /^([a-z][a-z\d+.-]*):/i.exec(url.trim());
  if (!match) return false;
  return !IN_WEBVIEW_SCHEMES.has(`${match[1].toLowerCase()}:`);
}
