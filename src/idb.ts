// IndexedDB mirror for saves: localStorage stays the fast path; every save is mirrored here and restored if localStorage is cleared.
const DB = 'animeverse', ST = 'saves';
const open = () => new Promise<IDBDatabase>((res, rej) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore(ST); };
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
export async function idbPut(key: string, val: string): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await open();
    await new Promise<void>((res, rej) => { const t = db.transaction(ST, 'readwrite'); t.objectStore(ST).put(val, key); t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
    db.close();
  } catch { /* storage blocked: localStorage still works */ }
}
export async function idbAll(): Promise<Record<string, string>> {
  if (typeof indexedDB === 'undefined') return {};
  try {
    const db = await open(), out: Record<string, string> = {};
    await new Promise<void>((res, rej) => {
      const c = db.transaction(ST, 'readonly').objectStore(ST).openCursor();
      c.onsuccess = () => { const cur = c.result; if (cur) { out[String(cur.key)] = String(cur.value); cur.continue(); } else res(); };
      c.onerror = () => rej(c.error);
    });
    db.close(); return out;
  } catch { return {}; }
}
