(function attachXListStore(global) {
  const DB_NAME = "x-list-curator-db";
  const DB_VERSION = 1;
  const STORE_NAME = "app";
  const STATE_KEY = "state";
  const SCHEMA_VERSION = 2;
  let dbPromise;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!global.indexedDB) return reject(new Error("IndexedDB unavailable"));
      const request = global.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("IndexedDB open failed"));
    }).catch((error) => {
      dbPromise = null;
      throw error;
    });
    return dbPromise;
  }

  function transaction(mode, operation) {
    return openDb().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, mode);
      const store = tx.objectStore(STORE_NAME);
      let result;
      try { result = operation(store); } catch (error) { reject(error); return; }
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error || new Error("IndexedDB transaction failed"));
      tx.onabort = () => reject(tx.error || new Error("IndexedDB transaction aborted"));
    }));
  }

  const LOCAL_KEY = "x-list-curator-state-v1";
  let revision = null;

  async function latest() {
    // A transient read error must not be mistaken for an empty database.
    const primary = global.indexedDB
      ? (await transaction("readonly", (store) => store.get(STATE_KEY))).result
      : null;
    const fallback = (await chrome.storage.local.get(LOCAL_KEY))[LOCAL_KEY];
    const value = !primary || (fallback?.revision || 0) > (primary.revision || 0) ? fallback : primary;
    if (value?.revision != null && (!Number.isSafeInteger(value.revision) || value.revision < 0)) {
      throw new Error("Invalid storage revision");
    }
    return { value, fallback };
  }

  // Web Locks serialize the read/check/write sequence across tabs on this origin.
  function locked(operation) {
    return global.navigator.locks.request(DB_NAME, operation);
  }

  async function load() {
    return locked(async () => {
      const { value } = await latest();
      revision = value?.revision || 0;
      return value ? { ...value, schemaVersion: value.schemaVersion || SCHEMA_VERSION } : null;
    });
  }

  async function save(state) {
    const value = JSON.parse(JSON.stringify({ ...state, schemaVersion: SCHEMA_VERSION }));
    return locked(async () => {
      const { value: current, fallback } = await latest();
      if (revision !== (current?.revision || 0)) {
        throw Object.assign(new Error("Stale tab"), { code: "STALE_STATE" });
      }
      value.revision = revision + 1;
      try {
        await transaction("readwrite", (store) => store.put(value, STATE_KEY));
      } catch {
        await chrome.storage.local.set({ [LOCAL_KEY]: value });
        revision = value.revision;
        return;
      }
      revision = value.revision;
      // Retire the obsolete copy only after the primary transaction commits.
      if (fallback) {
        try { await chrome.storage.local.remove(LOCAL_KEY); } catch {}
      }
    });
  }

  global.XListStore = { SCHEMA_VERSION, load, save };
})(globalThis);
