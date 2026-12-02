import './store';
// Player progress, kept on the device. (Cloud save comes with the store release.)
export interface Save { bolts: number; best: number; owned: string[]; skin: string; muted: boolean }
// A staging build (VITE_STAGE=1, the couch-next test link) lives on the same site as the real game, so it keeps
// its own copy of everything it saves, made from the real ones the first time it runs. The staged house
// (house-next) uses the same two names for the wallet and the house save, so the two test copies share them.
export const STAGE = !!(import.meta as any).env?.VITE_STAGE;
const STAGED: Record<string, string> = { 'keiramila.save.v1': 'keiramila.save.next', 'kmhouse.v1': 'kmhouse.next.v1' };
/** the name a save is really kept under (its own copy on a staging build) */
export function K(name: string) { return STAGE ? STAGED[name] ?? name + '.next' : name; }
if (STAGE) try {
  for (const from of ['keiramila.save.v1', 'kmhouse.v1', 'ung_book', 'ung_book_seen', 'ung_hero', 'ung_runs', 'ung_daily']) {
    if (localStorage.getItem(K(from)) === null && localStorage.getItem(from) !== null) localStorage.setItem(K(from), localStorage.getItem(from)!);
  }
} catch { /* private mode */ }
const KEY = document.body?.dataset.edition === 'bday' ? K('keiramila.save.v1') : 'boostbob.save.v1';
const DEFAULT: Save = { bolts: 0, best: 0, owned: ['emerald'], skin: 'emerald', muted: false };

export function load(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && typeof s === 'object') return { ...DEFAULT, ...s, owned: Array.isArray(s.owned) && s.owned.length ? s.owned : ['emerald'] };
  } catch { /* storage blocked: play without saving */ }
  return { ...DEFAULT, owned: [...DEFAULT.owned] };
}
export function store(s: Save) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
}
