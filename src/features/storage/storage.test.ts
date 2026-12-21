import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkIndexedDb, runStorageChecks } from './storage';

const originalWindow = globalThis.window;

afterEach(() => {
  vi.unstubAllGlobals();
  if (originalWindow === undefined) {
    // @ts-expect-error restoring undefined global window in node environment
    delete globalThis.window;
  } else {
    globalThis.window = originalWindow;
  }
});

describe('cookie write verification', () => {
  async function check(readBack: (written: string) => string) {
    let written = '';
    const storage = { setItem: vi.fn(), getItem: vi.fn() };
    vi.stubGlobal('window', { localStorage: storage, sessionStorage: storage });
    vi.stubGlobal('document', {
      set cookie(raw: string) { written = raw.split(';')[0]; },
      get cookie() { return readBack(written); },
    });
    const results = await runStorageChecks();
    return results.find(result => result.name === 'cookie');
  }

  it('finds the exact encoded pair among other cookies and duplicate names', async () => {
    const result = await check(pair => `webview-qa-storage-check=old; ${pair}; theme=dark`);
    expect(result?.persisted).toBe(true);
    expect(result?.value).toBeDefined();
  });

  it.each([
    ['another name', (pair: string) => `saved-${pair}`],
    ['a stale value', () => 'webview-qa-storage-check=old'],
    ['a longer value', (pair: string) => `${pair}-extra`],
  ] as const)('rejects %s without reporting the proposed value', async (_, readBack) => {
    const result = await check(readBack);
    expect(result?.persisted).toBe(false);
    expect(result?.value).toBeUndefined();
  });
});

describe('checkIndexedDb', () => {
  it('closes a late connection without writing after a timeout', async () => {
    const request = {} as IDBOpenDBRequest;
    const db = { close: vi.fn(), transaction: vi.fn() };
    vi.stubGlobal('window', { indexedDB: { open: () => request } });
    const result = await checkIndexedDb('k', 'v', 1);
    expect(result.error).toContain('timed out');
    Object.defineProperty(request, 'result', { value: db });
    request.onsuccess?.(new Event('success'));
    expect(db.transaction).not.toHaveBeenCalled();
    expect(db.close).toHaveBeenCalledOnce();
  });

  it('resolves safely when open is blocked', async () => {
    const request = {} as IDBOpenDBRequest;
    globalThis.window = {
      indexedDB: {
        open: () => {
          queueMicrotask(() => request.onblocked?.(new Event('blocked') as IDBVersionChangeEvent));
          return request;
        },
      },
    } as unknown as Window & typeof globalThis;

    const result = await checkIndexedDb('k', 'v', 200);
    expect(result.name).toBe('IndexedDB');
    expect(result.persisted).toBe(false);
    expect(result.error).toContain('blocked');
  });

  it('resolves and closes database when write transaction aborts', async () => {
    let closed = false;
    const request = {} as IDBOpenDBRequest;
    const tx = {
      objectStore: () => ({ put: () => ({}) }) as unknown as IDBObjectStore,
    } as unknown as IDBTransaction;
    const db = {
      transaction: () => {
        queueMicrotask(() => tx.onabort?.(new Event('abort')));
        return tx;
      },
      close: () => {
        closed = true;
      },
    } as unknown as IDBDatabase;

    globalThis.window = {
      indexedDB: {
        open: () => {
          queueMicrotask(() => {
            Object.defineProperty(request, 'result', { value: db });
            request.onsuccess?.(new Event('success'));
          });
          return request;
        },
      },
    } as unknown as Window & typeof globalThis;

    const result = await checkIndexedDb('k', 'v', 200);
    expect(result.persisted).toBe(false);
    expect(result.error).toContain('aborted');
    expect(closed).toBe(true);
  });
});
