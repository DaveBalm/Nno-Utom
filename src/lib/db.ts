/**
 * IndexedDB — caches ONLY the last search results (not the full dataset).
 * Full dataset stays online so ads load on every real search.
 * DEVSTATE: db.ts created 2026-07-17
 */

const DB_NAME = 'nno-utom-cache';
const DB_VERSION = 1;
const STORE = 'last-search';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export interface CachedSearch {
  query: string;
  category: string;
  results: object[];
  cachedAt: number;
}

/** Save the last search results (clears any previous entry). */
export async function saveLastSearch(data: CachedSearch): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(data, 'current');
    await new Promise<void>((res, rej) => {
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  } catch (e) {
    console.warn('[IDB] saveLastSearch failed', e);
  }
}

/** Get the last cached search, or null if nothing is saved. */
export async function getLastSearch(): Promise<CachedSearch | null> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get('current');
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

/** Clear the cached search (called before a new search). */
export async function clearLastSearch(): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete('current');
  } catch (e) {
    console.warn('[IDB] clearLastSearch failed', e);
  }
}
