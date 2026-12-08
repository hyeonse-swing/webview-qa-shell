import { describe, expect, it } from 'vitest';
import { shouldOpenExternally } from './navigationPolicy';

describe('shouldOpenExternally', () => {
  it('keeps web and inline schemes inside the WebView', () => {
    expect(shouldOpenExternally('https://example.com/path')).toBe(false);
    expect(shouldOpenExternally('http://localhost:8080/')).toBe(false);
    expect(shouldOpenExternally('about:blank')).toBe(false);
    expect(shouldOpenExternally('blob:https://example.com/123')).toBe(false);
    expect(shouldOpenExternally('data:text/html,hi')).toBe(false);
  });

  it('routes tel, mailto, and custom app deep links externally', () => {
    expect(shouldOpenExternally('tel:+821012345678')).toBe(true);
    expect(shouldOpenExternally('mailto:qa@example.com')).toBe(true);
    expect(shouldOpenExternally('sms:01012345678')).toBe(true);
    expect(shouldOpenExternally('myapp://checkout/done')).toBe(true);
  });
});
