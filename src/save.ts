import { idbAll, idbPut } from './idb';
import { fresh, loadSettings, type State } from './store';
// Three local save slots. Slot 1 keeps the original keys so older saves still load.
let slot = 1;
try { slot = Number(localStorage.getItem('animeverse.slot')) || 1; } catch { /* not a browser */ }
export const getSlot = () => slot;
export const setSlot = (n: number) => { slot = n; try { localStorage.setItem('animeverse.slot', String(n)); } catch { /* ignore */ } };
const keyOf = (n = slot) => (n === 1 ? 'animeverse.save.v1' : `animeverse.save.v1.s${n}`);
const bakOf = (n = slot) => (n === 1 ? 'animeverse.save.bak' : `animeverse.save.bak.s${n}`);
export function slotInfo(n: number) { const x = read(keyOf(n)) ?? read(bakOf(n)); return x ? { level: x.level, coins: x.coins, region: x.region } : null; }

// Versioned validation. Add a migrate step per version when the schema changes.
export function validate(x: any): x is State {
  return !!x && (x.v === 1 || x.v === 2) && typeof x.level === 'number' && typeof x.xp === 'number' && typeof x.coins === 'number'
    && !!x.inv && !!x.flags && !!x.friend && !!x.quests && Array.isArray(x.found) && Array.isArray(x.taken)
    && !!x.pos && typeof x.pos.x === 'number' && typeof x.pos.y === 'number';
}
const read = (k: string) => { try { const x = JSON.parse(localStorage.getItem(k) ?? 'null'); return validate(x) ? x : null; } catch { return null; } };
export const hasSave = () => !!(read(keyOf()) || read(bakOf()));
export function save(s: State): boolean {
  if (!validate(s)) return false; // never overwrite a good save with a bad one
  try { const old = localStorage.getItem(keyOf()); if (old && read(keyOf())) localStorage.setItem(bakOf(), old); const json = JSON.stringify(s); localStorage.setItem(keyOf(), json); void idbPut(keyOf(), json); return true; } catch { return false; }
}
export function load(): State | null { const x = read(keyOf()) ?? read(bakOf()); return x ? { ...fresh(), ...x, v: 2 as const, settings: loadSettings() } : null; }
export function exportSave(s: State) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'animeverse-save.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function importSave(f: File): Promise<boolean> {
  try { const x = JSON.parse(await f.text()); return validate(x) && save({ ...fresh(), ...x, v: 2 as const }); } catch { return false; }
}

// Restore any slot that exists in IndexedDB but is missing/corrupt in localStorage (e.g. after the browser cleared it).
export async function hydrate(): Promise<void> {
  const all = await idbAll();
  for (const [k, v] of Object.entries(all)) {
    try { if (!read(k) && validate(JSON.parse(v))) localStorage.setItem(k, v); } catch { /* ignore */ }
  }
}
