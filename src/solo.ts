// The standalone Couch World app (Luke 2026-12-01): built with VITE_SOLO=1. No house: nothing is read from or written to
// the house's save, finds go into the Lost and Found box (kept here), the two girls are Iris and Lulu (same looks as
// the family's pair, made-up names for the stores), and everything the game saves gets "cw." in front (store.ts).
//
// Round 2: the whole family plays. Five players, each with their own move and feel; ten named floors up the inside of
// the couch with one goal on each; Dad joins when somebody brings him his remote.
export const SOLO = !!(import.meta as any).env?.VITE_SOLO;
export const SOLO_KIDS = { keira: { name: 'Iris' }, mila: { name: 'Lulu' } };
const BOX = 'box.v1';
/** every find ever brought out of the couch, in the order found (repeats of the common ones too) */
export function boxLoad(): string[] {
  try { const a = JSON.parse(localStorage.getItem(BOX) || '[]'); return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []; } catch { return []; }
}
export function boxAdd(id: string) {
  try { const a = boxLoad(); a.push(id); localStorage.setItem(BOX, JSON.stringify(a)); } catch { /* storage blocked */ }
}

// ---------------------------------------------------------------- the family
export type FamId = 'iris' | 'lulu' | 'george' | 'mom' | 'dad';
export interface Member {
  id: FamId; name: string;
  move: string;          // the name of the tap move, for the picker
  feel: string;          // one short line on how they play
  steer: number;         // top speed sideways (the girls: 10)
  grip: number;          // how fast they get up to it (the girls: 10)
  bounce: number;        // times the ordinary bounce (never under 1: the climb is built for it)
  fall: number;          // gravity on the way down (1 = normal; Mom floats)
  reach: number;         // how far the move reaches
  moveTime: number;      // how long the move stays out
  scale: number;         // drawn size in play
  need: string;          // what unlocks them, as words for the picker ('' = from the start)
  color: number[];       // sparkle colours for the move
}
export const FAMILY: Member[] = [
  { id: 'iris', name: 'Iris', move: 'Spin kick', feel: 'Neat and exact', steer: 10, grip: 10, bounce: 1, fall: 1, reach: 1.7, moveTime: 0.24, scale: 1, need: 'Climb to The Crumb Layer', color: [0xc8b4ff, 0xffffff, 0xffe9a8] },
  { id: 'lulu', name: 'Lulu', move: 'Somersault kick', feel: 'Quick and springy', steer: 11.5, grip: 14, bounce: 1.03, fall: 1, reach: 1.7, moveTime: 0.28, scale: 1, need: 'Climb to The Springs', color: [0x7fffe0, 0xffffff, 0xffe9a8] },
  { id: 'george', name: 'George', move: 'Zoomies', feel: 'Fast, and one extra hop in the air', steer: 13, grip: 16, bounce: 1, fall: 1, reach: 1.45, moveTime: 0.22, scale: 2.3, need: 'Climb to The Springs', color: [0xffc66b, 0xffffff, 0xf2a4b8] },
  { id: 'mom', name: 'Mom', move: 'Twirl', feel: 'Floats down, and a wide twirl', steer: 9.5, grip: 9, bounce: 1, fall: 0.62, reach: 2.35, moveTime: 0.42, scale: 0.9, need: 'Climb to The Coin Seam', color: [0xffd27a, 0xffffff, 0xff9fb8] },
  { id: 'dad', name: 'Dad', move: 'Big sneeze', feel: 'Quick on his feet', steer: 11.5, grip: 14, bounce: 1.03,   /* round 18 (Luke: "make dad's movement more like lulus. She has the best feel"): Lulu's numbers exactly; he was 9 / 5.5 / 1.07 */ fall: 1, reach: 2.2, moveTime: 0.3, scale: 0.86, need: '', color: [0xff8a5a, 0xffffff, 0xffe14a] },
];
export const GEORGE_M = 100, MOM_M = 230, REMOTE_M = 300;
// Round 14 (Luke: "making dad the main character... the kids make him go and get it"): Dad plays from the very start.
// The others are the ones you earn: Iris at The Crumb Layer, Lulu at Sock Country, Mom last, at Channel 13.
export const IRIS_M = 150, LULU_M = 300, MOM14_M = 700;   // round 15: the floors stretched (Crumb Layer, The Springs, The Coin Seam)
/** the height each one joins at (for the picker) */
export const JOIN_M: Record<FamId, number> = { iris: IRIS_M, lulu: LULU_M, george: 0, mom: MOM14_M, dad: 0 };
// Anybody who played before round 14 already had both girls (and Mom from 230 m): they keep them. Decided once, on the
// first start of round 14, and kept (save `old14.v1`, new, never rename).
let OLD: boolean | null = null;
export function oldPlayer(best: number) {
  if (OLD !== null) return OLD;
  try {
    const v = localStorage.getItem('old14.v1');
    if (v === '1' || v === '0') OLD = v === '1';
    else { OLD = best > 0 || boxLoad().length > 0 || Number(localStorage.getItem('ung_runs') || 0) > 0; localStorage.setItem('old14.v1', OLD ? '1' : '0'); }
  } catch { OLD = best > 0; }
  return OLD;
}
// Luke 2026-12-04: "I think he should be the only playable character, at least for now." Nothing is deleted and no save
// is touched: flip this back and the girls and Mom unlock by height again. (?all still opens everyone, for pictures.)
export const DAD_ONLY = true;
/** who can be played: Dad always; Iris, Lulu and Mom as the climb gets higher (players from before round 14 keep the girls) */
export function unlocked(best: number): Record<FamId, boolean> {
  let all = false; try { all = new URLSearchParams(location.search).has('all'); } catch { /* no page */ }
  if (DAD_ONLY && !all) return { iris: false, lulu: false, george: false, mom: false, dad: true };
  const old = oldPlayer(best);
  return { iris: all || old || best >= IRIS_M, lulu: all || old || best >= LULU_M, george: false, mom: all || best >= (old ? MOM_M : MOM14_M), dad: true };
}

// ---------------------------------------------------------------- ten floors, a goal on each
// Floors are stretches of the climb (metres). A goal only counts what happens ON its floor, so each one is a reason to
// get there and each floor is known for something. Counts add up over every climb and are kept.
export type GoalKind = 'coin' | 'kick' | 'spring' | 'sock' | 'silver' | 'remote' | 'channel' | 'ride' | 'bunny' | 'dark' | 'find' | 'out';
export interface Floor { m: number; name: string; wall: number; goal: string; kind: GoalKind; need: number }
export const FLOORS: Floor[] = [
  { m: 0, name: 'Under the Cushions', wall: 0x6a3c50, goal: 'Pick up 3 buttons', kind: 'coin', need: 3 },
  { m: 150, name: 'The Crumb Layer', wall: 0x70502c, goal: 'Kick 3 creatures', kind: 'kick', need: 3 },
  { m: 300, name: 'The Springs', wall: 0x2c5660, goal: 'Bounce on 5 springs', kind: 'spring', need: 5 },
  { m: 500, name: 'Sock Country', wall: 0x345a86, goal: 'Squish 3 sock worms', kind: 'sock', need: 3 },
  { m: 700, name: 'The Coin Seam', wall: 0x7a6a2e, goal: 'Find 2 quarters', kind: 'silver', need: 2 },
  { m: 900, name: 'The Lining', wall: 0x3e3a7c, goal: "Find Dad's remote", kind: 'remote', need: 1 },
  { m: 1150, name: 'Channel 13', wall: 0x2a5a4a, goal: 'Change the channel 5 times', kind: 'channel', need: 5 },
  { m: 1400, name: 'The Back of the Couch', wall: 0x60401f, goal: 'Catch a ride home', kind: 'ride', need: 1 },
  { m: 1700, name: 'The Fold-Out Bed', wall: 0x5a2f4a, goal: 'Bounce on 3 dust bunnies', kind: 'bunny', need: 3 },
  { m: 2000, name: 'Where the Light Stops', wall: 0x1a1722, goal: 'Climb 100 m into the dark', kind: 'dark', need: 100 },
  // round 5 (Luke 2026-12-01): the climb goes on to 10,000 m. Round 15 (Luke: the early floors came too fast): the first ten
  // stretch from 150 to 300 m each, then a floor every 450 m from 2,300 m to the way out
  { m: 2300, name: 'The Stuffing', wall: 0x6e5a48, goal: 'Pick up 8 buttons', kind: 'coin', need: 8 },
  { m: 2750, name: 'The Lint Clouds', wall: 0x585a66, goal: 'Kick 5 creatures', kind: 'kick', need: 5 },
  { m: 3200, name: 'The Loose Threads', wall: 0x6a3a3a, goal: 'Bounce on 6 springs', kind: 'spring', need: 6 },
  { m: 3650, name: 'The Old Coin Hoard', wall: 0x6e6230, goal: 'Find 3 quarters', kind: 'silver', need: 3 },
  { m: 4100, name: 'The Upholstery Tacks', wall: 0x3c4a5a, goal: 'Find 2 lost things', kind: 'find', need: 2 },
  { m: 4550, name: 'The Draughty Gap', wall: 0x4a5e62, goal: 'Catch a ride home', kind: 'ride', need: 1 },
  { m: 5000, name: 'The Button Hollow', wall: 0x5e3a52, goal: 'Pick up 12 buttons', kind: 'coin', need: 12 },
  { m: 5450, name: 'Halfway Up', wall: 0x3a5a44, goal: 'Kick 8 creatures', kind: 'kick', need: 8 },
  { m: 5900, name: 'The Crumb Mountains', wall: 0x6a5232, goal: 'Squish 4 sock worms', kind: 'sock', need: 4 },
  { m: 6350, name: 'The Remote Graveyard', wall: 0x2e4a46, goal: 'Change the channel 6 times', kind: 'channel', need: 6 },
  { m: 6800, name: 'The Flickering Lamp', wall: 0x4e3e28, goal: 'Bounce on 4 dust bunnies', kind: 'bunny', need: 4 },
  { m: 7250, name: 'The Fading Fabric', wall: 0x4a4258, goal: 'Find 3 lost things', kind: 'find', need: 3 },
  { m: 7700, name: 'The Spring Forest', wall: 0x2c5056, goal: 'Bounce on 10 springs', kind: 'spring', need: 10 },
  { m: 8150, name: 'The Dust Storm', wall: 0x5a5048, goal: 'Kick 10 creatures', kind: 'kick', need: 10 },
  { m: 8600, name: 'The Seam', wall: 0x5a2e36, goal: 'Find 4 quarters', kind: 'silver', need: 4 },
  { m: 9050, name: 'The Last Cushion', wall: 0x6a4a2a, goal: 'Catch 2 rides home', kind: 'ride', need: 2 },
  { m: 9500, name: 'The Way Out', wall: 0x7a6a4a, goal: 'Climb out at 10,000 m', kind: 'out', need: 1 },
];
export function floorAt(m: number) { let i = 0; while (i < FLOORS.length - 1 && m >= FLOORS[i + 1].m) i++; return i; }
const GOALS = 'floors.v1';
export function goalsLoad(): number[] {
  let a: any = null;
  try { a = JSON.parse(localStorage.getItem(GOALS) || 'null'); } catch { /* storage blocked */ }
  return FLOORS.map((_, i) => (Array.isArray(a) && Number.isFinite(a[i]) ? Math.max(0, Number(a[i])) : 0));
}
export function goalsStore(g: number[]) { try { localStorage.setItem(GOALS, JSON.stringify(g)); } catch { /* storage blocked */ } }
export function goalsDone(g = goalsLoad()) { return FLOORS.filter((f, i) => g[i] >= f.need).length; }

// ---------------------------------------------------------------- settings (the standalone has its own page for these)
const SET = 'settings.v1';
export interface Settings { sound: boolean; music: boolean; buzz: boolean }
export function settingsLoad(): Settings {
  try { const s = JSON.parse(localStorage.getItem(SET) || 'null'); if (s && typeof s === 'object') return { sound: s.sound !== false, music: s.music !== false, buzz: s.buzz !== false }; } catch { /* storage blocked */ }
  return { sound: true, music: true, buzz: true };
}
export function settingsStore(s: Settings) { try { localStorage.setItem(SET, JSON.stringify(s)); } catch { /* storage blocked */ } }
