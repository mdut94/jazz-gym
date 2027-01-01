// Saved on this device: settings, tunes, licks and practice log in localStorage, recorded takes in IndexedDB.
const KEY = 'jazz-gym.v1';
const fresh = () => ({ v: 1, set: { form: 'marabi', tonic: 0, feel: 'marabi', bpm: 116, con: 'guide', mins: 3, cycle: false, rec: 'notes', mute: {}, echo: false, lick: null }, tunes: [], licks: [], log: {} });
export const data = fresh();
function take(d) { Object.assign(data, { tunes: d.tunes || [], licks: d.licks || [], log: d.log || {} }); Object.assign(data.set, d.set); }
try { const r = JSON.parse(localStorage.getItem(KEY)); if (r) take(r); } catch { /* first visit, or storage is off */ }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; } }
/** Another open tab saved something: pick it up here, so neither tab overwrites the other. */
export function onOutsideSave(fn) { addEventListener('storage', (e) => { if (e.key !== KEY || !e.newValue) return; try { take(JSON.parse(e.newValue)); } catch { return; } fn(); }); }
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function weekMinutes() { let s = 0; for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() - i); s += data.log[today(d)] || 0; } return Math.round(s / 60); }
export function logTime(sec) { const k = today(); data.log[k] = (data.log[k] || 0) + sec; save(); }

export let takes = [];
const db = new Promise((ok) => { try { const r = indexedDB.open('jazz-gym', 1); r.onupgradeneeded = () => r.result.createObjectStore('takes', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); } });
const run = async (mode, fn) => { const d = await db; if (!d) return null; return new Promise((ok, no) => { const t = d.transaction('takes', mode), q = fn(t.objectStore('takes')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
export async function loadTakes() { takes = ((await run('readonly', (s) => s.getAll())) || []).sort((a, b) => b.when - a.when); }
export async function putTake(t) { if (!takes.includes(t)) takes.unshift(t); await run('readwrite', (s) => s.put(t)); }
export async function dropTake(id) { takes = takes.filter((t) => t.id !== id); await run('readwrite', (s) => s.delete(id)); }
export const backup = () => JSON.stringify({ app: 'jazz-gym', ...data, takes: takes.filter((t) => !t.blob) });
/** Adds to what is here: tunes, licks and takes with the same id are replaced, the rest are kept. */
export async function restore(text) {
  const d = JSON.parse(text); if (d.app !== 'jazz-gym' || !Array.isArray(d.tunes)) throw new Error('Not a Jazz Gym backup');
  data.tunes = [...data.tunes.filter((t) => !d.tunes.some((x) => x.id === t.id)), ...d.tunes];
  const licks = Array.isArray(d.licks) ? d.licks : []; data.licks = [...data.licks.filter((l) => !licks.some((x) => x.id === l.id)), ...licks];
  for (const k in d.log) data.log[k] = Math.max(data.log[k] || 0, d.log[k]);
  for (const t of d.takes || []) await run('readwrite', (s) => s.put(t));
  save(); await loadTakes();
}
