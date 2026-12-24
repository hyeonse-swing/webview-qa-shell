import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const platform = vi.hoisted(() => ({ OS: 'ios' }));
const source = vi.hoisted(() => ({ scriptURL: 'http://127.0.0.1:19000/node_modules/expo/AppEntry.bundle' }));
vi.mock('react-native', () => ({
  Platform: platform,
  TurboModuleRegistry: { get: () => ({ getConstants: () => source }) },
}));
import { getDefaultLocalUrl, getLaunchTarget } from './localUrl';

const fetchTarget = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal('__DEV__', true);
  vi.stubGlobal('fetch', fetchTarget);
  fetchTarget.mockReset();
  source.scriptURL = 'http://127.0.0.1:19000/node_modules/expo/AppEntry.bundle';
});
afterEach(() => {
  vi.unstubAllGlobals();
  platform.OS = 'ios';
});

describe('launch target selection', () => {
  it('retrieves the exact staging URL over the local launch channel', async () => {
    const url = 'https://stage.example.com/path?q=%2F&x=1#section';
    fetchTarget.mockResolvedValue(Response.json(url));
    expect(await getLaunchTarget()).toBe(url);
    expect(fetchTarget).toHaveBeenCalledWith('http://127.0.0.1:19000/_webview-qa/launch-target', expect.objectContaining({
      headers: { 'X-WebView-QA-Launch': '1' },
      redirect: 'error',
    }));
  });

  it('selects the platform-specific localhost address', () => {
    expect(getDefaultLocalUrl()).toBe('http://localhost:8080');
    platform.OS = 'android';
    expect(getDefaultLocalUrl()).toBe('http://10.0.2.2:8080');
  });

  it('does not read the launch channel outside development', async () => {
    vi.stubGlobal('__DEV__', false);
    expect(await getLaunchTarget()).toBe('http://localhost:8080');
    expect(fetchTarget).not.toHaveBeenCalled();
  });

  it.each(['file:///private/AppEntry.bundle', 'https://example.com/AppEntry.bundle', 'http://localhost:19000@example.com/AppEntry.bundle'])
    ('does not fetch a bootstrap URL from %s', async (url) => {
      source.scriptURL = url;
      expect(await getLaunchTarget()).toBe('http://localhost:8080');
      expect(fetchTarget).not.toHaveBeenCalled();
    });

  it.each([null, 'https://stage.example.com/?access_token=private', 'http://stage.example.com'])
    ('falls back when the local bootstrap response is missing or invalid', async (url) => {
      fetchTarget.mockResolvedValue(url ? Response.json(url) : new Response(null, { status: 404 }));
      expect(await getLaunchTarget()).toBe('http://localhost:8080');
    });
});
