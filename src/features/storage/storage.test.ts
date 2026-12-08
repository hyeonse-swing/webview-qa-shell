import { afterEach, describe, expect, it } from 'vitest';
import { checkIndexedDb } from './storage';

const originalWindow = globalThis.window;

afterEach(() => {
  if (originalWindow === undefined) {
    // @ts-expect-error restoring undefined global window in node environment
    delete globalThis.window;
  } else {
    globalThis.window = originalWindow;
  }
});

describe('checkIndexedDb', () => {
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
