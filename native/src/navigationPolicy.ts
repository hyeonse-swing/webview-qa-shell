const IN_WEBVIEW_SCHEMES = new Set(['http:', 'https:', 'about:', 'blob:', 'data:']);

const BLOCKED_SCHEMES = new Set(['javascript', 'vbscript', 'file', 'content', 'filesystem']);

export function isBlockedNavigation(url: string): boolean {
  const scheme = /^([a-z][a-z\d+.-]*):/i.exec(url.trim())?.[1].toLowerCase();
  return scheme ? BLOCKED_SCHEMES.has(scheme) : false;
}

export function shouldOpenExternally(url: string): boolean {
  const match = /^([a-z][a-z\d+.-]*):/i.exec(url.trim());
  if (!match) return false;
  return !IN_WEBVIEW_SCHEMES.has(`${match[1].toLowerCase()}:`);
}
