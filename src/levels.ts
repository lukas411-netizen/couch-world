// THE LEVELS (Luke 2026-12-05): "10 levels. each 1000 meters ... each level should have three different mini bosses as you
// climb ... Each level should be independant. so its not a continuation of the same level." One climb is one level: it starts
// at the bottom, the final boss waits at LEVEL_M, and beating it brings Dad back out into the living room and opens the next.
// Each level is its own piece with its own link: ?level=2 goes straight into level 2 (add &from=700 to start part way up,
// or &boss to start at its boss), so one level can be worked on without playing the others.
export type BossId = 'list' | 'cheese';
export interface LevelDef {
  n: number; id: string; name: string;
  boss: BossId; bossName: string;
  /** the three mini bosses on the way up, at MINI_M (not built yet: names only) */
  minis: [string, string, string];
  /** false: a placeholder, cannot be played yet */
  ready: boolean;
}
export const LEVEL_M = 1000;
export const MINI_M = [250, 500, 750];
const soon = (n: number): LevelDef => ({ n, id: 'level' + n, name: '? ? ?', boss: 'list', bossName: '', minis: ['', '', ''], ready: false });
export const LEVELS: LevelDef[] = [
  { n: 1, id: 'couches', name: 'Five More Minutes', boss: 'list', bossName: 'The Honey-Do List', minis: ['The Dirty Laundry', 'The Garbage Can', 'The Dirty Dishes'], ready: true },
  { n: 2, id: 'cheese', name: 'Cheese and Crackers', boss: 'cheese', bossName: 'Chad Cheddar and Don Camembert', minis: ['The Olive', 'The Pepperoni', 'The Pickle'], ready: true },
  // Luke 2026-12-09: "I like your ideas for level three. Let's make those other ones 4 and 5." Not built yet (ready false)
  { ...soon(3), id: 'toolbox', name: 'The Toolbox' }, { ...soon(4), id: 'change', name: 'Loose Change' }, { ...soon(5), id: 'homework', name: 'Lost Homework' },
  soon(6), soon(7), soon(8), soon(9), soon(10),
];
export const levelDef = (n: number) => LEVELS[Math.max(1, Math.min(LEVELS.length, Math.round(n) || 1)) - 1];

const KEY = 'levels.v1';   // the game's storage adds its own cw. in front
function load(): number[] {
  let got: number[] = [];
  try { const j = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(j)) got = j.filter((x) => Number.isInteger(x) && x >= 1 && x <= LEVELS.length); } catch { /* storage blocked */ }
  return got;
}
/** the levels whose final boss is beaten. oldBoss = the height of the highest boss beaten before there were levels (1000 = the list, 2000 = the cheese) */
export function beatenList(oldBoss = 0): number[] {
  const got = new Set(load());
  for (let n = 1; n <= Math.floor(oldBoss / LEVEL_M) && n <= LEVELS.length; n++) got.add(n);
  return [...got].sort((a, b) => a - b);
}
export function isBeaten(n: number, oldBoss = 0) { return beatenList(oldBoss).includes(n); }
export function setBeaten(n: number) { const got = new Set(load()); got.add(n); try { localStorage.setItem(KEY, JSON.stringify([...got].sort((a, b) => a - b))); } catch { /* storage blocked */ } }
/** level 1 is always open; the others open when the level before is beaten */
export function isOpen(n: number, oldBoss = 0) { const d = levelDef(n); return d.ready && (n <= 1 || isBeaten(n - 1, oldBoss)); }
/** the furthest level that can be played */
export function furthest(oldBoss = 0) { let n = 1; while (n < LEVELS.length && isOpen(n + 1, oldBoss)) n++; return n; }
