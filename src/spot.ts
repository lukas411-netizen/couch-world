// Round 11 of the standalone (Luke 2026-12-02): "another screen to change your characters outfits and stuff when you get
// upgrades. Make it like a spotlight room... fun and cool like a workshop where you can do upgrades but the workshop is
// the living room." The Spotlight: whoever is picked stands on the rug in front of the couch under one light, the rest of
// the family watches from the couch in the dark, and below them are two drawers: LOOKS (clothes and extras) and the
// WORKSHOP (the penny upgrades, which sit on Dad's TV tray beside the rug and get bigger as you buy them).
//
// Saves (all get "cw." in front, store.ts): wear.v1 (what each person has on), fits.v1 (looks bought with pennies).
// Never rename them. Looks that come from a full jar are read from meta.jarsFull(), nothing is stored for them.
import * as meta from './meta';

function read<T>(k: string, d: T): T { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v ?? d; } catch { return d; } }
function write(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } }

/** kids[] order: 0 Iris, 1 Lulu, 2 George (not playable), 3 Mom, 4 Dad */
export type Who = 0 | 1 | 3 | 4;
export const PREFIX: Record<Who, string> = { 0: 'Keira', 1: 'Mila', 3: 'Mom', 4: 'Dad' };

/** a colour, or two colours in stripes across the body */
export type Paint = number | { stripes: [number, number]; n: number }
  // round 14: one flat colour (the check doesn't show through); a loud print (flowers of two colours on a ground);
  // two colours, one above a height and one below it (0..1 up the part: a speedo, bare legs underneath)
  | { solid: number } | { print: [number, number, number] } | { band: [number, number]; at: number };
export interface Fit {
  id: string; who: Who; name: string;
  /** model part (without the person's prefix) -> paint. 'hue' shifts the part's own colours instead (Dad's check) */
  parts: Record<string, Paint | { hue: number; sat?: number; light?: number }>;
  price?: number; jar?: string;
  /** the two colours on the chip */
  chip: [number, number];
}
// Luke 2026-12-05: "for the first release 10 buttons buys you a different color plaid shirt. classic is the red you start with.
// green, blue, yellow. that kind of thing. simplify everything." Every other outfit, extra and jar look is out.
export const SHIRT_PRICE = 10;
export const FITS: Fit[] = [
  { id: 'usual-0', who: 0, name: 'Everyday', parts: {}, chip: [0xf2efe8, 0x3e8a68] },
  { id: 'usual-1', who: 1, name: 'Everyday', parts: {}, chip: [0xf08aa8, 0x4fb0a8] },
  { id: 'usual-3', who: 3, name: 'Everyday', parts: {}, chip: [0xf0d04a, 0xf6f1e4] },
  { id: 'usual-4', who: 4, name: 'Classic Red', parts: {}, chip: [0xb8312c, 0x2a2420] },
  { id: 'dad-green', who: 4, name: 'Green', price: SHIRT_PRICE, parts: { plaid: { hue: 0.37, sat: 0.85, light: 0.9 }, shirt: { hue: 0.37, sat: 0.85, light: 0.9 } }, chip: [0x2f7a45, 0x1d2a22] },
  { id: 'dad-blue', who: 4, name: 'Blue', price: SHIRT_PRICE, parts: { plaid: { hue: 0.6, sat: 0.75, light: 0.9 }, shirt: { hue: 0.6, sat: 0.75, light: 0.9 } }, chip: [0x2f4f8c, 0x1d2233] },
  { id: 'dad-yellow', who: 4, name: 'Yellow', price: SHIRT_PRICE, parts: { plaid: { hue: 0.13, sat: 1.05, light: 1.5 }, shirt: { hue: 0.13, sat: 1.05, light: 1.5 } }, chip: [0xe2b22c, 0x2a2420] },
];

export interface Extra { id: string; who: Who; name: string; jar?: string; price?: number; icon: string }
// icon: a small drawing for the chip (inline svg path data, 24 x 24, drawn in ink)
export const EXTRAS: Extra[] = [];

const bought = () => new Set(read<string[]>('fits.v1', []));
/** owned: Everyday always; a jar look when that jar is full; a penny look once bought */
export function owns(x: { id: string; jar?: string; price?: number }, full = meta.jarsFull()) {
  if (x.jar) return full.has(x.jar);
  if (!x.price) return true;
  return bought().has(x.id);
}
export function buy(x: { id: string; price?: number }) {
  if (!x.price || bought().has(x.id) || meta.pennies() < x.price) return false;
  if (!meta.penniesSpend(x.price)) return false;
  const s = bought(); s.add(x.id); write('fits.v1', [...s]); return true;
}

interface Wear { fit?: string; off?: string[]; on?: string[] }
function wearAll() { return read<Record<string, Wear>>('wear.v1', {}) || {}; }
/** what this person has on: the outfit, and which extras. A jar extra is on from the day it comes, unless taken off. */
export function wearing(who: Who, full = meta.jarsFull()) {
  const w = wearAll()[who] ?? {};
  const fits = FITS.filter((f) => f.who === who);
  let fit = fits.find((f) => f.id === w.fit && owns(f, full));
  // before round 11 Dad's flannel went on by itself when the jar filled: keep that until somebody picks something else
  if (!fit && !w.fit && who === 4 && full.has('flannel')) fit = fits.find((f) => f.id === 'flannel');
  const extras = EXTRAS.filter((e) => e.who === who && owns(e, full) && (e.jar ? !(w.off ?? []).includes(e.id) : (w.on ?? []).includes(e.id)));
  return { fit: fit ?? fits[0], extras: new Set(extras.map((e) => e.id)) };
}
export function setFit(who: Who, id: string) { const a = wearAll(); a[who] = { ...(a[who] ?? {}), fit: id }; write('wear.v1', a); }
export function setExtra(who: Who, id: string, on: boolean) {
  const a = wearAll(), w = { off: [] as string[], on: [] as string[], ...(a[who] ?? {}) };
  w.off = (w.off ?? []).filter((x) => x !== id); w.on = (w.on ?? []).filter((x) => x !== id);
  const e = EXTRAS.find((x) => x.id === id);
  if (e?.jar) { if (!on) w.off.push(id); } else if (on) w.on.push(id);
  a[who] = w; write('wear.v1', a);
}
/** something in the Spotlight can be had right now: the dot on the button */
export function somethingToBuy() {
  const p = meta.pennies();
  return meta.UPGRADES.some((u) => { const c = meta.upPrice(u.id); return c > 0 && c <= p; })
    || [...FITS, ...EXTRAS].some((x) => x.price && !bought().has(x.id) && x.price <= p);
}
/** round 15: the Catwalk is clothes only, so its dot is only for clothes you can afford */
export function clothesToBuy() { const p = meta.pennies(); return [...FITS, ...EXTRAS].some((x) => x.price && !bought().has(x.id) && x.price <= p); }
export const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
