import { K } from './save';
// The daily tower: one tower a day, built from the date, so every phone climbs the same
// layout. Coming back on consecutive days builds a streak.
export function today(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function yesterday() { const d = new Date(); d.setDate(d.getDate() - 1); return today(d); }

// small, fast seeded random number generator
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function daySeed(day = today()) {
  let h = 2166136261;
  for (const c of 'up-to-no-good:' + day) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

interface DailySave { last: string; streak: number; bestDay: string; best: number; longest: number }
const KEY = K('ung_daily');
export function loadDaily(): DailySave {
  try { return { last: '', streak: 0, bestDay: '', best: 0, longest: 0, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
  catch { return { last: '', streak: 0, bestDay: '', best: 0, longest: 0 }; }
}
function saveDaily(d: DailySave) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* storage blocked */ } }

// call when a daily run starts: returns the streak, and whether it just went up
export function checkIn(): { streak: number; grew: boolean } {
  const d = loadDaily();
  const t = today();
  if (d.last === t) return { streak: d.streak, grew: false };
  d.streak = d.last === yesterday() ? d.streak + 1 : 1;
  d.longest = Math.max(d.longest, d.streak);
  d.last = t;
  saveDaily(d);
  return { streak: d.streak, grew: true };
}
// call at the end of a daily run: returns today's best and whether this run beat it
export function finish(score: number): { best: number; isBest: boolean } {
  const d = loadDaily();
  const t = today();
  if (d.bestDay !== t) { d.bestDay = t; d.best = 0; }
  const isBest = score > d.best;
  d.best = Math.max(d.best, score);
  saveDaily(d);
  return { best: d.best, isBest };
}
// the streak to show on the title screen (0 if it has lapsed)
export function streakNow() {
  const d = loadDaily();
  return d.last === today() || d.last === yesterday() ? d.streak : 0;
}
