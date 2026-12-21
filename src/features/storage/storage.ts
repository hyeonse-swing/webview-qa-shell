export interface StorageCheckResult {
  name: string;
  supported: boolean;
  persisted: boolean;
  value?: string;
  error?: string;
}

const INDEXED_DB_TIMEOUT_MS = 5000;

export async function runStorageChecks(): Promise<StorageCheckResult[]> {
  const key = 'webview-qa-storage-check';
  const value = new Date().toISOString();
  const results: StorageCheckResult[] = [];

  results.push(checkWebStorage('localStorage', key, value));
  results.push(checkWebStorage('sessionStorage', key, value));
  results.push(await checkIndexedDb(key, value));
  results.push(checkCookie(key, value));

  return results;
}

function checkWebStorage(kind: 'localStorage' | 'sessionStorage', key: string, value: string): StorageCheckResult {
  try {
    const storage = window[kind];
    storage.setItem(key, value);
    const stored = storage.getItem(key);

    return {
      name: kind,
      supported: true,
      persisted: stored === value,
      value: stored ?? undefined,
    };
  } catch (error) {
    return {
      name: kind,
      supported: false,
      persisted: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function checkCookie(key: string, value: string): StorageCheckResult {
  try {
    const pair = `${key}=${encodeURIComponent(value)}`;
    document.cookie = `${pair}; path=/; SameSite=Lax`;
    const persisted = document.cookie.split(';').some(cookie => cookie.trim() === pair);

    return {
      name: 'cookie',
      supported: persisted,
      persisted,
      value: persisted ? value : undefined,
    };
  } catch (error) {
    return {
      name: 'cookie',
      supported: false,
      persisted: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

export function checkIndexedDb(key: string, value: string, timeoutMs = INDEXED_DB_TIMEOUT_MS): Promise<StorageCheckResult> {
  if (!window.indexedDB) {
    return Promise.resolve({ name: 'IndexedDB', supported: false, persisted: false });
  }

  return new Promise((resolve) => {
    let settled = false;
    let database: IDBDatabase | null = null;
    const finish = (result: StorageCheckResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        database?.close();
      } catch {
        // Ignore close errors after aborted or failed transactions.
      }
      resolve(result);
    };

    const timer = setTimeout(() => {
      finish({
        name: 'IndexedDB',
        supported: true,
        persisted: false,
        error: 'IndexedDB check timed out',
      });
    }, timeoutMs);

    let request: IDBOpenDBRequest;
    try {
      request = window.indexedDB.open('webview-qa-console', 1);
    } catch (error) {
      finish({
        name: 'IndexedDB',
        supported: false,
        persisted: false,
        error: error instanceof Error ? error.message : String(error),
      });
      return;
    }

    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('checks')) {
        request.result.createObjectStore('checks');
      }
    };

    request.onblocked = () => {
      finish({
        name: 'IndexedDB',
        supported: true,
        persisted: false,
        error: 'IndexedDB open blocked by another connection',
      });
    };

    request.onerror = () => {
      finish({
        name: 'IndexedDB',
        supported: false,
        persisted: false,
        error: request.error?.message ?? 'IndexedDB open failed',
      });
    };

    request.onsuccess = () => {
      // A blocked or timed-out open can still succeed after the check has finished.
      if (settled) {
        request.result.close();
        return;
      }
      database = request.result;
      let transaction: IDBTransaction;
      try {
        transaction = database.transaction('checks', 'readwrite');
        const store = transaction.objectStore('checks');
        store.put(value, key);
      } catch (error) {
        finish({
          name: 'IndexedDB',
          supported: true,
          persisted: false,
          error: error instanceof Error ? error.message : String(error),
        });
        return;
      }

      transaction.onerror = () => {
        finish({
          name: 'IndexedDB',
          supported: true,
          persisted: false,
          error: transaction.error?.message ?? 'IndexedDB write failed',
        });
      };

      transaction.onabort = () => {
        finish({
          name: 'IndexedDB',
          supported: true,
          persisted: false,
          error: transaction.error?.message ?? 'IndexedDB write aborted',
        });
      };

      transaction.oncomplete = () => {
        if (!database) return;
        let readTransaction: IDBTransaction;
        let readRequest: IDBRequest;
        try {
          readTransaction = database.transaction('checks', 'readonly');
          readRequest = readTransaction.objectStore('checks').get(key);
        } catch (error) {
          finish({
            name: 'IndexedDB',
            supported: true,
            persisted: false,
            error: error instanceof Error ? error.message : String(error),
          });
          return;
        }

        readTransaction.onerror = () => {
          finish({
            name: 'IndexedDB',
            supported: true,
            persisted: false,
            error: readTransaction.error?.message ?? 'IndexedDB read failed',
          });
        };

        readTransaction.onabort = () => {
          finish({
            name: 'IndexedDB',
            supported: true,
            persisted: false,
            error: readTransaction.error?.message ?? 'IndexedDB read aborted',
          });
        };

        readRequest.onsuccess = () => {
          finish({
            name: 'IndexedDB',
            supported: true,
            persisted: readRequest.result === value,
            value: readRequest.result,
          });
        };

        readRequest.onerror = () => {
          finish({
            name: 'IndexedDB',
            supported: true,
            persisted: false,
            error: readRequest.error?.message ?? 'IndexedDB read request failed',
          });
        };
      };
    };
  });
}
