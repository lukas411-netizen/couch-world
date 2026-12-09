// Round 9 of the standalone (Luke 2026-12-02: "focus on the moments and elements that make it addictive").
// The honest pull to play one more climb: a run of fresh seats that is yours to lose, close calls that are saves,
// thirteen secrets nobody tells you about, a sight to tick off on every floor, and an easier start after a few short climbs.
// Nothing here locks play, nags, or sells anything.
//
// Saves (all get "cw." in front, store.ts). New in round 9, never rename: roll.v1 (longest run of fresh seats),
// sights.v1 (floors whose landmark has been seen), secrets.v1 (secrets found), warm.v1 (short climbs in a row),
// fam9.v1 (who climbed 100 m today).
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0);
function read<T>(k: string, d: T): T { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v ?? d; } catch { return d; } }
function write(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } }

// ---------------------------------------------------------------- the run of fresh seats
/** the longest run of fresh seats ever */
export function rollBest() { return num(read('roll.v1', 0)); }
export function rollStore(n: number) { if (n > rollBest()) { write('roll.v1', n); return true; } return false; }
/** what a run pays when it reaches n (every fifth seat, a little more each time) */
export function rollPay(n: number) { return n > 0 && n % 10 === 0 ? Math.min(5, n / 10) : 0; }   // round 11: buttons are rare (Luke)
/** the notes the cushions play as a run builds: up a pentatonic scale, two octaves, then it stays at the top */
export function rollPitch(n: number) { const s = [0, 2, 4, 7, 9], k = Math.min(n, 14); return Math.pow(2, (s[k % 5] + 12 * Math.floor(k / 5)) / 12); }

// ---------------------------------------------------------------- round 10: where the last climb ended, and the chip's label
// New saves, never rename: last.v1 (metres where the last climb ended), rolltell.v1 (times the chip has explained itself)
export function lastFall() { return num(read('last.v1', 0)); }
export function lastStore(m: number) { write('last.v1', num(m)); }
/** true the first three times it is asked: the chip then shows what it counts */
export function rollTell() { const n = num(read('rolltell.v1', 0)); if (n >= 3) return false; write('rolltell.v1', n + 1); return true; }

// ---------------------------------------------------------------- sights: the one big odd thing on each floor
/** in the order of FLOORS (and of landmarks.ts MAKERS) */
export const SIGHTS: [string, string][] = [
  ['The Zipper', 'Somebody zipped the couch up from the inside.'],
  ['The Cookie', 'One bite gone. Nobody is owning up.'],
  ['The Toy Spring', 'It walked down the stairs once and never came back.'],
  ['The Washing Line', 'Every sock on it is a left sock.'],
  ['The Piggy Bank', 'It rattles. It will not say how much.'],
  ['The Scissors', 'The good scissors. So this is where they went.'],
  ['The Television', 'Stuck on channel 13. There is no channel 13.'],
  ['The Tag', 'DO NOT REMOVE. Nobody ever has.'],
  ['The Bear', 'One eye. He has seen enough.'],
  ['The Flashlight', 'Still on. The batteries are from 1974.'],
  ['The Bath Duck', 'A long way from the bath.'],
  ['The Toy Boat', 'It sails on lint. It is not fast.'],
  ['The Thread Spool', 'One end is tied to something far below.'],
  ['The Till', 'NO SALE. It has never sold anything.'],
  ['The Tack Hammer', 'It built this couch and then fell in.'],
  ['The Pinwheel', 'It turns when there is no draft.'],
  ['The Pincushion', 'Every pin Mom ever lost.'],
  ['The Signpost', 'OUT 5,000 m. COUCH 5,000 m. SNACKS ?'],
  ['The Toaster', 'Two slices, done some time ago.'],
  ['The VCR', 'It has said 12:00 for longer than you have been alive.'],
  ['The Floor Lamp', 'It lights nothing in particular.'],
  ['The Photograph', 'This couch, in 1974, on a different curb.'],
  ['The Pogo Stick', 'It got further than most.'],
  ['The Vacuum', 'It came in after the dust. The dust won.'],
  ['The Safety Pin', 'Holding the last cushion on.'],
  ['The Cushion', 'HOME sweet HOME. Stitched by hand.'],
  ['The Cardboard Sign', 'HOME, nearly. Somebody was here first.'],
];
export const SIGHT_PAY = 3;
export function sightsSeen(): Set<number> { const a = read<number[]>('sights.v1', []); return new Set(Array.isArray(a) ? a.filter((x) => Number.isInteger(x) && x >= 0 && x < SIGHTS.length) : []); }
/** a sight went by: true the first time ever */
export function sightSee(i: number) { const s = sightsSeen(); if (s.has(i) || i < 0 || i >= SIGHTS.length) return false; s.add(i); write('sights.v1', [...s].sort((a, b) => a - b)); return true; }

// ---------------------------------------------------------------- thirteen things nobody tells you
export interface Secret { id: string; hint: string; name: string; what: string }
/** `hint` is all anybody is told until it is found: a nudge, not an instruction */
export const SECRETS: Secret[] = [
  { id: 'thirteen', hint: 'Something good is on. Keep clicking.', name: 'Channel 13', what: 'Clicked the old remote all the way round to 13.' },
  { id: 'fingers', hint: 'Almost missing is not missing.', name: 'By the Fingernails', what: 'Three fingertip saves in one climb.' },
  { id: 'roll', hint: 'Never sit in the same seat twice.', name: 'Thirteen Fresh Seats', what: 'A run of thirteen seats, every one of them new.' },
  { id: 'comfy', hint: 'Found a comfy one? Stay a while.', name: 'The Comfy One', what: 'Thirteen bounces on the very same seat.' },
  { id: 'round', hint: 'The couch has no sides.', name: 'Round the Back', what: 'Out one side and in the other, twice in one jump.' },
  { id: 'skint', hint: 'Leave the money. All of it. For a while.', name: 'Skint', what: 'A hundred metres up without one button.' },
  { id: 'heads', hint: 'Their heads are seats too.', name: 'Stepping Stones', what: 'Three creatures bounced on in a row, no seat between.' },
  { id: 'unlucky', hint: 'Unlucky for some.', name: 'Unlucky for Some', what: 'A climb that ended on a 13.' },
  { id: 'dad', hint: 'Dad is not asleep.', name: 'I Was Watching That', what: 'Poked Dad until he said something.' },
  { id: 'george', hint: 'Let sleeping dogs lie. Or do not.', name: 'Walkies', what: 'Woke George. He came down the couch early.' },
  { id: 'picture', hint: 'That picture is not straight.', name: 'Straightened Up', what: 'Put the lake picture right. For now.' },
  { id: 'family', hint: 'Everybody gets a turn.', name: 'Family Night', what: 'Four of the family past 100 m in one day.' },
  { id: 'regular', hint: 'Same time tomorrow?', name: 'A Regular', what: "Today's couch, three days running." },
];
export const SECRET_PAY = 10;
export function secretsFound(): Set<string> { const a = read<string[]>('secrets.v1', []); return new Set(Array.isArray(a) ? a.filter((x) => SECRETS.some((s) => s.id === x)) : []); }
/** found one: returns it the first time, null after */
export function secretFind(id: string): Secret | null {
  const s = secretsFound(), sec = SECRETS.find((x) => x.id === id); if (!sec || s.has(id)) return null;
  s.add(id); write('secrets.v1', SECRETS.filter((x) => s.has(x.id)).map((x) => x.id)); return sec;
}

// ---------------------------------------------------------------- family night: who has been past 100 m today
export function famClimbed(day: string, who: string): number {
  const f = read<{ day: string; who: string[] } | null>('fam9.v1', null), cur = f && f.day === day && Array.isArray(f.who) ? f.who : [];
  if (!cur.includes(who)) { cur.push(who); write('fam9.v1', { day, who: cur }); }
  return cur.length;
}

// ---------------------------------------------------------------- a kinder start after a few short climbs
/** After three climbs in a row that ended under 80 m, the next climbs start a little kinder (wider seats, more of
 *  them, no creatures at first) until one gets past 80 m. Nobody is told; it just stops being a wall. */
export const SHORT_M = 80;
export function warmCount() { return num(read('warm.v1', 0)); }
export function warmEnd(metres: number, fromBottom: boolean) { if (!fromBottom) return; write('warm.v1', metres < SHORT_M ? Math.min(9, warmCount() + 1) : 0); }
export function warmOn() { return warmCount() >= 2; }   // round 10: after two short climbs, not three
