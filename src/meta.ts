// Round 5 of the standalone (Luke 2026-12-01): the "one more time" pull. Every find has an owner and a jar, and a full
// jar gives that person something you can see in the living room (and a small perk in the climb). Pennies go in the
// family's penny jar and buy upgrades whose prices keep climbing. The climb goes to 10,000 m in 20 stages of 500 m,
// each adding one twist that stays on. Dad asks for one thing a day.
//
// Saves (all get "cw." in front, store.ts): pennies.v1, shop.v1, jars.v1 (jars already celebrated), ask.v1.
// Never rename them. Jar progress is read from the Lost and Found box (box.v1), so nothing is spent from it.
import { boxLoad } from './solo';

const num = (v: unknown) => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0);
function read<T>(k: string, d: T): T { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v ?? d; } catch { return d; } }
function write(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } }

// ---------------------------------------------------------------- the penny jar
// Luke 2026-12-05: "we lose everythign in the shop and the pennies too. buttons are the currency". The wallet is buttons now, in
// buttons.v1 (pennies.v1 and shop.v1 are left alone, nothing reads them). A button is only ever picked up on a climb (or won from
// a boss): every old penny payout (penniesAdd) pays nothing. The names below are kept so the rest of the game still reads the wallet.
export function pennies() { return num(read('buttons.v1', 0)); }
export function penniesAdd(_n: number) { /* the old payouts: gone */ }
export function buttonsAdd(n: number) { write('buttons.v1', pennies() + Math.max(0, Math.floor(n))); }
export function penniesSpend(n: number) { const p = pennies(); if (p < n) return false; write('buttons.v1', p - n); return true; }

// ---------------------------------------------------------------- upgrades, bought with pennies, prices climbing
export type UpId = 'spring' | 'magnet' | 'catch' | 'lift';
export interface Upgrade { id: UpId; name: string; what: string; prices: number[] }
export const UPGRADES: Upgrade[] = [];   // the Workshop is closed (Luke 2026-12-05): nothing to build
export const OLD_UPGRADES: Upgrade[] = [
  { id: 'spring', name: 'Springier Cushions', what: 'Every bounce goes a little higher', prices: [15, 35, 70, 130, 220] },
  { id: 'magnet', name: 'Stronger Magnet', what: 'Penny magnets last longer and pull from further', prices: [10, 25, 50, 90, 160] },
  { id: 'lift', name: 'The Elevator', what: 'Start from any 500 m mark you have reached', prices: [80] },
];
// round 12 (Luke 2026-12-02 "eliminate the pillow save"): Caught You! is gone from the Workshop. Old saves keep their level in
// shop.v1 but nothing reads it for play; the pennies they spent stay spent (they were paid at round-10 prices, a few dozen at most).
const RETIRED: Upgrade[] = [{ id: 'catch', name: 'Caught You!', what: '', prices: [30, 140, 400] }];
const upDef = (id: UpId) => OLD_UPGRADES.find((u) => u.id === id) ?? RETIRED.find((u) => u.id === id)!;
export function upLevel(_id: UpId) { return 0; }
export function upLevelOld(id: UpId) { const s = read<Record<string, number>>('shop.v1', {}); return Math.min(upDef(id).prices.length, num(s?.[id])); }
export function upPrice(id: UpId) { const u = upDef(id); if (!UPGRADES.includes(u)) return 0; return u.prices[upLevel(id)] ?? 0; }   // 0 = all bought
export function upBuy(id: UpId) {
  const price = upPrice(id); if (!price || !penniesSpend(price)) return false;
  const s = read<Record<string, number>>('shop.v1', {}) || {}; s[id] = upLevel(id) + 1; write('shop.v1', s); return true;
}

// ---------------------------------------------------------------- find jars: every find belongs to somebody
export type Who = 'dad' | 'mom' | 'lulu' | 'iris' | 'george' | 'all';
export interface Jar { id: string; who: Who; name: string; need: Record<string, number>; perk: string; line: string }
export const JARS: Jar[] = [
  { id: 'flannel', who: 'dad', name: "Dad's New Flannel", need: { button: 8 }, perk: "Dad's move reaches further", line: 'Look at me. I look like a lumberjack.' },
  { id: 'hair', who: 'mom', name: "Mom's Hair, Pinned Up", need: { bobbypin: 8 }, perk: 'Mom floats down slower', line: 'I knew they were all down there.' },
  { id: 'pony', who: 'lulu', name: "Lulu's Ponytail", need: { hairtie: 6 }, perk: 'Lulu steers quicker', line: 'Now nothing gets in my eyes!' },
  { id: 'drawing', who: 'iris', name: "Iris's Drawing", need: { crayon: 6 }, perk: "Iris's kick reaches further", line: 'It is the couch. From the inside.' },
  { id: 'bed', who: 'george', name: "George's Dog Bed", need: { granola: 4, bone: 3 }, perk: 'Lost things turn up more often', line: 'George approves. He is asleep.' },
  { id: 'mouse', who: 'all', name: 'A Mouse Moves In', need: { cheese: 4 }, perk: 'Kicks shake loose a penny', line: 'Nobody tell Mom.' },
  { id: 'castle', who: 'all', name: 'The Brick Castle', need: { brick: 8 }, perk: 'A bigger first bounce', line: 'Do not step on it. Seriously.' },
  { id: 'cake', who: 'all', name: 'Birthday Cake', need: { candle: 5 }, perk: 'A slice for the road: 3 pennies every climb', line: 'Whose birthday is it? Does it matter?' },
  { id: 'game', who: 'all', name: 'Game Night', need: { die: 1, jigsaw: 1, marble: 4 }, perk: 'Quarters turn up more often', line: 'Every piece. For the first time ever.' },
  { id: 'band', who: 'dad', name: "Dad's Old Guitar", need: { pick: 1, earbud: 1 }, perk: 'Penny magnets turn up more often', line: 'I was in a band, you know.' },
  { id: 'night', who: 'mom', name: "Mom's Night Out", need: { earring: 1, carkeys: 1 }, perk: "Mom's twirl lifts her higher", line: 'Both earrings AND the keys. Who are you?' },
  { id: 'glasses', who: 'dad', name: "Dad's Reading Glasses", need: { remote: 1, glasses: 1, five: 1 }, perk: 'One penny in ten extra, every climb', line: 'Remote, glasses, five bucks. Best day of my life.' },
  { id: 'puppet', who: 'lulu', name: 'The Sock Puppet', need: { sock: 1 }, perk: 'Sock worms drop a quarter', line: 'His name is Mister Toes.' },
];
/** which jar each find goes in */
export const JAR_OF: Record<string, string> = Object.fromEntries(JARS.flatMap((j) => Object.keys(j.need).map((id) => [id, j.id])));
export function boxCounts(box = boxLoad()) { const n: Record<string, number> = {}; for (const id of box) n[id] = (n[id] || 0) + 1; return n; }
/** how far along a jar is, 0..1, and whether it is full */
export function jarFill(j: Jar, n = boxCounts()) {
  let got = 0, all = 0; for (const [id, k] of Object.entries(j.need)) { got += Math.min(k, n[id] || 0); all += k; }
  return { got, all, full: got >= all };
}
export function jarsFull(n = boxCounts()) { return new Set(JARS.filter((j) => jarFill(j, n).full).map((j) => j.id)); }
/** jars that are full but not yet celebrated (it happens once, on the recap) */
export function jarsNew(n = boxCounts()) { const seen = new Set(read<string[]>('jars.v1', [])); return JARS.filter((j) => jarFill(j, n).full && !seen.has(j.id)); }
export function jarsSeen(ids: string[]) { const s = new Set(read<string[]>('jars.v1', [])); for (const i of ids) s.add(i); write('jars.v1', [...s]); }

// ---------------------------------------------------------------- Dad's ask: one thing a day
const ASKS: [string, number, string][] = [['button', 2, '2 buttons'], ['bobbypin', 2, '2 bobby pins'], ['hairtie', 2, '2 hair ties'], ['crayon', 2, '2 crayons'], ['brick', 2, '2 toy bricks'],
  ['cheese', 1, 'that old cheese'], ['bone', 1, "George's bone"], ['granola', 1, 'a granola bar'], ['candle', 1, 'a birthday candle'], ['marble', 1, 'a marble']];
export interface Ask { day: string; id: string; need: number; word: string; got: number; done: boolean; paid: boolean }
export const ASK_PAY = 15;
export function today() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
export function askNow(): Ask {
  const day = today(), a = read<Ask | null>('ask.v1', null);
  if (a && a.day === day && ASKS.some((x) => x[0] === a.id)) return a;
  let h = 7; for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [id, need, word] = ASKS[h % ASKS.length];
  const fresh: Ask = { day, id, need, word, got: 0, done: false, paid: false }; write('ask.v1', fresh); return fresh;
}
/** a find came home: does Dad's ask count it? Returns true the moment the ask is done */
export function askCount(findId: string) {
  const a = askNow(); if (a.done || a.id !== findId) return false;
  a.got = Math.min(a.need, a.got + 1); a.done = a.got >= a.need; write('ask.v1', a); return a.done;
}
export function askPay() { const a = askNow(); if (!a.done || a.paid) return 0; a.paid = true; write('ask.v1', a); penniesAdd(ASK_PAY); return ASK_PAY; }

// ---------------------------------------------------------------- 20 stages of 500 m, each adds a twist that stays on
export interface Knobs {
  wind: number;      // 0..3: drafts that push you sideways
  lint: number;      // 0..3: lint balls falling from above
  snap: boolean;     // rusty springs snap after one bounce
  narrow: number;    // seat width, times
  creature: number;  // how often creatures come, times
  moving: number;    // extra share of sliding seats
  movingFast: number;// sliding seats speed, times
  crumble: number;   // extra share of worn cushions
  drift: number;     // share of seats that drift side to side
  fade: number;      // share of seats that fade in and out
  gapAdd: number;    // a little more air between seats
  flicker: boolean;  // the lights go out for a moment now and then
  hzSpeed: number;   // creatures move faster, times
  storm: boolean;    // rain, thunder and lightning (the last stretch before the first boss)
}
export interface Stage { m: number; twist: string; pic: string }
// pic: one small symbol for the banner and the elevator (words only as a short label)
export const STAGES: Stage[] = [
  { m: 0, twist: '', pic: '' },
  { m: 500, twist: 'Drafts', pic: '≋' },
  { m: 1000, twist: 'Crumbly cushions', pic: '◌' },
  { m: 1500, twist: 'Rusty springs', pic: '⌇' },
  { m: 2000, twist: 'Lint rain', pic: '❉' },
  { m: 2500, twist: 'Thin seats', pic: '▭' },
  { m: 3000, twist: 'More creatures', pic: '✸' },
  { m: 3500, twist: 'Sliding seats', pic: '⇆' },
  { m: 4000, twist: 'Strong drafts', pic: '≋' },
  { m: 4500, twist: 'Drifting seats', pic: '∿' },
  { m: 5000, twist: 'Heavy lint', pic: '❉' },
  { m: 5500, twist: 'Fading seats', pic: '◍' },
  { m: 6000, twist: 'Longer jumps', pic: '↕' },
  { m: 6500, twist: 'Flickering lights', pic: '☾' },
  { m: 7000, twist: 'Quick creatures', pic: '✸' },
  { m: 7500, twist: 'Thinner seats', pic: '▭' },
  { m: 8000, twist: 'Crumbling everywhere', pic: '◌' },
  { m: 8500, twist: 'Gales', pic: '≋' },
  { m: 9000, twist: 'Ghost seats', pic: '◍' },
  { m: 9500, twist: 'Everything at once', pic: '!' },
];
export const TOP_M = 10000;
// the road to the first boss (Luke 2026-12-05): 0 to 250 m nothing after you, 250 to 500 hassles, 500 to 750 hassles and wind,
// 750 to 1000 wind, rain and thunder (lightning ends the climb), then the boss at 1000. Nothing is saved before that boss is beaten
export const CALM_TO = 250, STORM_FROM = 750, BOSS_AT = 1000;
// ship plan C (Luke 2026-12-06 v1 answers): "Wind+rain+thunder come ONCE per level, together. Wind = furnace, rain = Dad's spilled
// pop". So no drafts on their own before it: one storm, STORM_ON to STORM_OFF, then a calm last stretch up to the boss
export const STORM_ON = 765, STORM_OFF = 930;
/** is this height free of hassles? (the calm start, and the storm) */
export function noHassles(m: number) { return m < CALM_TO || (m >= STORM_FROM - 6 && m < BOSS_AT); }
/** the highest boss beaten, kept for good: the only thing that lets a climb start higher up */
export function bossDone(): number { return Number(read('boss.v1', 0)) || 0; }
export function bossSet(m: number) { if (m > bossDone()) write('boss.v1', m); }
/** the level picked on the Levels page */
export function levelPick(): number { return Number(read('level.v1', 0)) || 0; }
export function levelPickSet(n: number) { write('level.v1', n); }
export function stageAt(m: number) { return Math.max(0, Math.min(STAGES.length - 1, Math.floor(m / 500))); }
export function knobs(m: number): Knobs {
  const s = stageAt(m), storm = m >= STORM_ON && m < STORM_OFF;
  return {
    storm,
    wind: storm ? 2 : m < BOSS_AT ? 0 : s >= 17 ? 3 : s >= 8 ? 2 : s >= 1 ? 1 : 0,
    lint: s >= 19 ? 3 : s >= 10 ? 2 : s >= 4 ? 1 : 0,
    snap: s >= 3,
    narrow: s >= 15 ? 0.8 : s >= 5 ? 0.9 : 1,
    creature: s >= 18 ? 1.9 : s >= 6 ? 1.45 : 1,
    moving: s >= 7 ? 0.12 : 0,
    movingFast: s >= 7 ? 1.35 : 1,
    crumble: s >= 16 ? 0.25 : s >= 2 ? 0.1 : 0,
    drift: s >= 19 ? 0.35 : s >= 9 ? 0.2 : 0,
    fade: s >= 18 ? 0.3 : s >= 11 ? 0.18 : 0,
    gapAdd: s >= 12 ? 0.15 : 0,
    flicker: s >= 13,
    hzSpeed: s >= 19 ? 1.6 : s >= 14 ? 1.4 : 1,
  };
}
/** the elevator's stops: every 500 m mark reached so far (0 is always there) */
export function liftStops(best: number) { const out = [0]; for (let m = 500; m < TOP_M && m <= best; m += 500) out.push(m); return out; }
