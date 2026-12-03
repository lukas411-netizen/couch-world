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
export const FITS: Fit[] = [
  // Iris: serious, studious, books and piano
  { id: 'usual-0', who: 0, name: 'Everyday', parts: {}, chip: [0xf2efe8, 0x3e8a68] },
  { id: 'iris-sweater', who: 0, name: 'School Sweater', price: 20, parts: { shirt: 0x2d3d63, sleeves: 0x2d3d63, shorts: 0x55555f, shoes: 0x6b3f27, shoetrim: 0xe9e2d2 }, chip: [0x2d3d63, 0x55555f] },
  { id: 'iris-breton', who: 0, name: 'Ball Game', price: 45, parts: { shirt: 0xf1ece0, sleeves: 0x26375e, shorts: 0x9b3b33, shoes: 0x23232a }, chip: [0xf1ece0, 0x26375e] },
  { id: 'iris-forest', who: 0, name: 'Forest', price: 90, parts: { shirt: 0x56633a, sleeves: 0x56633a, shorts: 0xc2ab80, shoes: 0x3b2a1f, shoetrim: 0xc2ab80 }, chip: [0x56633a, 0xc2ab80] },
  // Lulu: the clown, the gymnast
  { id: 'usual-1', who: 1, name: 'Everyday', parts: {}, chip: [0xf08aa8, 0x4fb0a8] },
  { id: 'lulu-leo', who: 1, name: 'Gym Day', price: 20, parts: { shirt: 0x2b8a88, shorts: 0x2b8a88, shoes: 0xf1ece0 }, chip: [0x2b8a88, 0xf1ece0] },
  { id: 'lulu-circus', who: 1, name: 'Cherry', price: 45, parts: { shirt: 0xc8403a, shorts: 0xf1ece0, shoes: 0xc8403a }, chip: [0xc8403a, 0xf1ece0] },
  { id: 'lulu-sun', who: 1, name: 'Sunshine', price: 90, parts: { shirt: 0xe3a52b, shorts: 0x4a6590, shoes: 0xf1ece0 }, chip: [0xe3a52b, 0x4a6590] },
  // Mom
  { id: 'usual-3', who: 3, name: 'Everyday', parts: {}, chip: [0xf0d04a, 0xf6f1e4] },
  { id: 'mom-sage', who: 3, name: 'Garden Party', price: 25, parts: { dress: 0x8ea488, shirt: 0x8ea488, shorts: 0x8ea488, belt: 0x6b4a30 }, chip: [0x8ea488, 0x6b4a30] },
  { id: 'mom-red', who: 3, name: 'Date Night', price: 55, parts: { dress: 0x8c2433, shirt: 0x8c2433, shorts: 0x8c2433, belt: 0x1d1a1c, shoes: 0x1d1a1c }, chip: [0x8c2433, 0x1d1a1c] },
  { id: 'mom-denim', who: 3, name: 'Saturday', price: 110, parts: { dress: 0x6584ab, shirt: 0x6584ab, shorts: 0x6584ab, belt: 0xb58a55, shoes: 0xf1ece0 }, chip: [0x6584ab, 0xb58a55] },
  // Dad
  { id: 'usual-4', who: 4, name: 'Everyday', parts: {}, chip: [0xb8312c, 0x2a2420] },
  { id: 'flannel', who: 4, name: 'New Flannel', jar: 'flannel', parts: { plaid: { hue: 0.42, sat: 0.8, light: 0.85 }, shirt: { hue: 0.42, sat: 0.8, light: 0.85 } }, chip: [0x2f6a4c, 0x23324a] },
  { id: 'dad-blue', who: 4, name: 'Blue Check', price: 30, parts: { plaid: { hue: 0.6, sat: 0.75, light: 0.9 }, shirt: { hue: 0.6, sat: 0.75, light: 0.9 } }, chip: [0x2f4f8c, 0x1d2233] },
  // round 14 (Luke: "things that make him look a bit ridiculous"): Dad's old football gear, a beach day, his 1975 wedding
  // suit, and a ski trip from 1986. Each has its own bits (helmet, shades, bow tie, goggles: main.ts dadKit)
  { id: 'dad-football', who: 4, name: 'Old Football Gear', price: 60, parts: { plaid: { solid: 0x7a1f2b }, shirt: { solid: 0x7a1f2b }, shorts: { solid: 0xe8e1cf }, shoes: 0x2a2420, socks: { band: [0x7a1f2b, 0x7a1f2b], at: 2 }, sockband: 0x7a1f2b }, chip: [0x7a1f2b, 0xe0b23a] },
  { id: 'dad-beach', who: 4, name: 'Beach Day', price: 40, parts: { plaid: { print: [0x1f8fa0, 0xf2c94c, 0xef6f5c] }, shirt: { print: [0x1f8fa0, 0xf2c94c, 0xef6f5c] }, shorts: { band: [0xe6b998, 0xe6b998], at: 2 }, shoes: 0xe6b998, socks: { band: [0xe8b996, 0xe8b996], at: 2 }, sockband: 0xe6b998, cap: 0xf4f0e4, capfront: 0xf4f0e4, cappeak: 0x1f8fa0 }, chip: [0x1f8fa0, 0xf2c94c] },
  { id: 'dad-wedding', who: 4, name: 'Wedding 1975', price: 90, parts: { plaid: { solid: 0x9cc3e0 }, shirt: { solid: 0x9cc3e0 }, shorts: { solid: 0x9cc3e0 }, shoes: 0xf4f1ea, socks: { solid: 0xf4f1ea }, sockband: 0xf4f1ea, cap: 0x9cc3e0, capfront: 0x9cc3e0, cappeak: 0x9cc3e0 }, chip: [0x9cc3e0, 0x7a2440] },
  { id: 'dad-ski', who: 4, name: "Ski Trip '86", price: 120, parts: { plaid: { stripes: [0x2fd3c2, 0xf0459a], n: 7 }, shirt: { stripes: [0x2fd3c2, 0xf0459a], n: 7 }, shorts: { solid: 0x3b2b7a }, shoes: 0xf4f1ea, sockband: 0xf0459a, cap: 0xf2e03a, capfront: 0xf2e03a, cappeak: 0x3b2b7a }, chip: [0x2fd3c2, 0xf0459a] },
  { id: 'dad-hivis', who: 4, name: 'Hi-Vis', price: 150, parts: { plaid: { hue: 0.065, sat: 1.15, light: 1.35 }, shirt: { hue: 0.065, sat: 1.15, light: 1.35 }, cap: 0xf06a1c, capfront: 0xf06a1c }, chip: [0xf26a1b, 0x2a2420] },
];

export interface Extra { id: string; who: Who; name: string; jar?: string; price?: number; icon: string }
// icon: a small drawing for the chip (inline svg path data, 24 x 24, drawn in ink)
export const EXTRAS: Extra[] = [
  { id: 'pencil', who: 0, name: 'Pencil', jar: 'drawing', icon: 'M4 20l2-5L16 5l3 3L9 18zM14 7l3 3' },
  { id: 'specs', who: 0, name: 'Glasses', price: 35, icon: 'M3 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M14 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M10 12h4' },
  { id: 'pony', who: 1, name: 'Ponytail', jar: 'pony', icon: 'M9 6a4 4 0 1 0 6 0M15 8c4 1 5 6 3 11M17 9c2 3 2 6 0 9' },
  { id: 'shades', who: 1, name: 'Shades', price: 35, icon: 'M2 9h20M4 9c0 5 6 5 6 0M14 9c0 5 6 5 6 0' },
  { id: 'bun', who: 3, name: 'Hair Up', jar: 'hair', icon: 'M8 13a4 4 0 1 1 8 0M10 6a2.4 2.4 0 1 1 4 0' },
  { id: 'pearls', who: 3, name: 'Pearls', jar: 'night', icon: 'M5 8a7 7 0 0 0 14 0M6 11h.01M8.5 13.5h.01M12 14.5h.01M15.5 13.5h.01M18 11h.01' },
  { id: 'readers', who: 4, name: 'Readers', jar: 'glasses', icon: 'M3 12a3.5 3 0 1 0 7 0a3.5 3 0 1 0-7 0M14 12a3.5 3 0 1 0 7 0a3.5 3 0 1 0-7 0M10 12h4' },
];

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
