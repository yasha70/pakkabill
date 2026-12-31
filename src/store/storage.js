export let COLLECTIONS = ['business', 'parties', 'products', 'invoices', 'meta'];
let storagePrefix = window.pbShopPrefix ? window.pbShopPrefix() : 'pakkabill:';
let storageKind = 'memory';
let idb = null;
let memoryStore = new Map();
let withTimeout = (e, A) => Promise.race([e, new Promise((e, t) => setTimeout(() => t(Error('timeout')), A))]);
function idbRequest(e, A) {
  return new Promise((t, r) => {
    if (!idb) {
      return r(Error('no db'));
    }
    let n = idb.transaction('kv', e);
    let a = A(n.objectStore('kv'));
    n.oncomplete = () => t(a.result);
    n.onerror = () => r(n.error);
    n.onabort = () => r(n.error);
  });
}
export async function openStorage() {
  try {
    if (typeof indexedDB !== 'undefined') {
      idb = await withTimeout(
        new Promise((e, A) => {
          try {
            let t = indexedDB.open(window.pbShopDb ? window.pbShopDb() : 'pakkabill', 1);
            t.onupgradeneeded = () => t.result.createObjectStore('kv');
            t.onsuccess = () => e(t.result);
            t.onerror = () => A(t.error);
            t.onblocked = () => A(Error('blocked'));
          } catch (e) {
            A(e);
          }
        }),
        2500,
      );
      await withTimeout(
        idbRequest('readwrite', (e) => e.put(1, '__probe')),
        2500,
      );
      return (storageKind = 'idb');
    }
  } catch {
    idb = null;
  }
  try {
    localStorage.setItem(storagePrefix + '__probe', '1');
    localStorage.removeItem(storagePrefix + '__probe');
    return (storageKind = 'local');
  } catch {
    return (storageKind = 'memory');
  }
}
export async function readKey(e) {
  if (storageKind === 'idb') {
    return idbRequest('readonly', (A) => A.get(e));
  }
  if (storageKind === 'local') {
    let A = localStorage.getItem(storagePrefix + e);
    if (A) {
      return JSON.parse(A);
    } else {
      return undefined;
    }
  }
  return memoryStore.get(e);
}
export async function writeKey(e, A) {
  if (storageKind === 'idb') {
    await idbRequest('readwrite', (t) => t.put(A, e));
  } else if (storageKind === 'local') {
    localStorage.setItem(storagePrefix + e, JSON.stringify(A));
  } else {
    memoryStore.set(e, A);
  }
}
export async function keepStorage() {
  try {
    let storage = navigator.storage;
    if (!storage || !storage.persist) {
      return false;
    }
    if (await storage.persisted()) {
      return true;
    }
    return await storage.persist();
  } catch {
    return false;
  }
}
