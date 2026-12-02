// The two kids (ship round 6b): who they are, and how every line of the game comes to say so.
//
// The game was written about Keira and Mila, and inside the code the two kids still go by those two words: they are
// the names of the two PLACES in the story (the older, careful one who keeps the notebook; the younger, loud one who
// does handstands), and every save, flag and bag is filed under them. What the player sees is another matter. A player
// can make the two kids their own: a name, a girl or a boy, hair, skin and build. This file holds that choice and
// turns the game's words into the player's words at the very last moment, as they go on screen:
//
//   Keira, Mila, KEIRA, MILA      become the two names the player chose
//   {K:she/he}  {M:her/his}       a word about one kid: the first form for a girl, the second for a boy
//   {B:sisters/brothers/kids}     a word about both: two girls, two boys, one of each (leave the third out and a
//                                 mixed pair gets the first)
//   {A:young lady/young man}      a word about whichever kid is being played right now, and {O:sister/brother}
//                                 about the other one
//
// Nothing else in the game has to know. Lines are written the way they always were, with the braces only where a word
// depends on who the kids are. `installText()` catches text on its way into the page (innerHTML, textContent) and onto
// painted signs (canvas fillText), so a line added in a later round is covered without doing anything.
//
// The same file is used by the house and by Couch World (keep the two copies the same).

export type Slot = 'keira' | 'mila';
/** one made-up kid. Everything but the name is optional: left out means "as the ready-made kid in that place looks" */
export interface Kid { name: string; boy?: boolean; hair?: string; skin?: string; build?: number; teen?: boolean; style?: string; shape?: number }
// teen (round 7): the older, taller look. style and shape (wardrobe round): a hair style from STYLES, and a body shape from
// -1 (very slim) to 1 (heavy), where 0 is the body as drawn. A kid saved before has `build` (-1 or 1) and no shape: see shapeOf.
export interface Kids { keira: Kid; mila: Kid }

/** the ready-made pair: the family's own game, and the starting point of the maker */
export const READY: Kids = { keira: { name: 'Keira' }, mila: { name: 'Mila' } };
/** a store build (VITE_STORE=1) has no ready-made pair and no real names: the maker comes first */
export const STORE = !!(import.meta as any).env?.VITE_STORE;

// what the maker offers. Colours are how they look on screen (sRGB); null is the ready-made kid's own.
export const HAIRS: { id: string; hex: string; hi: string }[] = [
  { id: 'black', hex: '#1d1715', hi: '#3d332f' },
  { id: 'dark', hex: '#3a2216', hi: '#6a4430' },
  { id: 'ash', hex: '#4a3c33', hi: '#7a6a5c' },
  { id: 'brown', hex: '#6b4526', hi: '#96693f' },
  { id: 'chestnut', hex: '#7a3a22', hi: '#a85c38' },
  { id: 'auburn', hex: '#8a2f1f', hi: '#b8543a' },
  { id: 'red', hex: '#a2481d', hi: '#cf7a3c' },
  { id: 'copper', hex: '#b8642a', hi: '#e2944c' },
  { id: 'strawberry', hex: '#c98a5e', hi: '#ebb98c' },
  { id: 'honey', hex: '#a87a3e', hi: '#d6ab68' },
  { id: 'blonde', hex: '#b98f57', hi: '#e6c88f' },
  { id: 'fair', hex: '#e2c98c', hi: '#f6e7bd' },
];
export const SKINS: { id: string; hex: string }[] = [
  // (2026-11-29, Luke: the two palest went, they showed the faces' flaws; two deeper ones came in. A kid saved with
  // 'fair' or 'light' is shown in 'olive', the palest left: see `skinNow`.)
  { id: 'olive', hex: '#d2a273' },
  { id: 'tan', hex: '#c98f62' },
  { id: 'brown', hex: '#9d6a44' },
  { id: 'umber', hex: '#83563a' },
  { id: 'deep', hex: '#6f472c' },
  { id: 'cocoa', hex: '#5c3a24' },
  { id: 'ebony', hex: '#47301e' },
];
/** the skin a made kid has until one is picked: the palest one offered */
export const MADE_SKIN = 'olive';
const GONE_SKINS: Record<string, string> = { fair: 'olive', light: 'olive' };
/** a saved skin as it is shown now */
export const skinNow = (id?: string) => (id ? GONE_SKINS[id] || id : id);
/** any hair colour (2026-11-29, Luke: a colour wheel, every colour there is). A kid's `hair` is one of HAIRS by name, or a
 *  colour of its own written '#rrggbb'; the lighter shade the light catches is made from it. */
export const isHex = (s: unknown): s is string => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);
export function hairOf(id: string | undefined): { id: string; hex: string; hi: string } | null {
  if (!id) return null;
  const h = HAIRS.find((x) => x.id === id); if (h) return h;
  if (!isHex(id)) return null;
  const [hh, ss, ll] = toHsl(id);
  return { id, hex: id.toLowerCase(), hi: fromHsl(hh, Math.min(1, ss * 0.92 + 0.04), Math.min(0.88, ll + 0.13 + (1 - ll) * 0.08)) };
}
export function toHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1)), h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
export function fromHsl(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h * 6) % 2 - 1)), m = l - c / 2, k = Math.floor(h * 6) % 6;
  const [r, g, b] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][k < 0 ? 0 : k];
  return '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(1, v + m)) * 255).toString(16).padStart(2, '0')).join('');
}
/** hair styles (wardrobe round). Any kid can have any style; left out, a girl has the hair her body was drawn with and a
 *  boy has the short cut, which is how every kid looked before styles came in. */
export const STYLES = ['long', 'wavy', 'bob', 'short', 'pony', 'bun', 'buns', 'braids', 'curly', 'puffs'] as const;
export type Style = typeof STYLES[number];
/** the style each body was drawn with */
export const NATIVE: Record<Slot, Style> = { keira: 'long', mila: 'wavy' };
export const styleOf = (s: Slot, k: Kid | null | undefined): Style => (k?.style && (STYLES as readonly string[]).includes(k.style) ? k.style as Style : k?.boy ? 'short' : NATIVE[s]);
/** the body shape, -1 (very slim) to 1 (heavy). A kid saved before shapes came in keeps the build they were made with. */
export const shapeOf = (k: Kid | null | undefined): number => (typeof k?.shape === 'number' ? k.shape : k?.build === -1 ? -0.55 : k?.build === 1 ? 0.3 : 0);
/** how wide the body is drawn against its height: slight, as drawn, sturdy */
export const BUILDS = [-1, 0, 1] as const;
/** what each ready-made kid has when nothing is chosen */
export const OWN: Record<Slot, { hair: string; skin: string }> = { keira: { hair: 'dark', skin: 'fair' }, mila: { hair: 'blonde', skin: 'fair' } };
const GIRLS = ['Juniper', 'Hazel', 'Ivy', 'Nora', 'Poppy', 'Maeve', 'Clara', 'Ada', 'Ruby', 'Thea', 'Elsie', 'Flora', 'Mabel', 'Tess'];
const BOYS = ['Otis', 'Felix', 'Jasper', 'Arlo', 'Hugo', 'Theo', 'Ezra', 'Silas', 'Rufus', 'Finn', 'Abel', 'Gus', 'Ned', 'Wes'];
/** a name to start from (never one the other kid already has) */
export function suggestName(boy: boolean, not = ''): string { const l = (boy ? BOYS : GIRLS).filter((n) => n.toLowerCase() !== not.trim().toLowerCase()); return l[Math.floor(Math.random() * l.length)]; }

/** a name as it may be kept: letters, digits, spaces, a hyphen or an apostrophe, twelve characters at most */
export function cleanName(s: unknown): string {
  return (typeof s === 'string' ? s : '').replace(/[^\p{L}\p{N} '\-.]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12).trim();
}
function cleanKid(k: any, own: Kid): Kid {
  const o: Kid = { name: cleanName(k?.name) || own.name };
  if (k?.boy === true) o.boy = true;
  if (typeof k?.hair === 'string' && hairOf(k.hair)) o.hair = isHex(k.hair) ? k.hair.toLowerCase() : k.hair;
  if (typeof k?.skin === 'string' && SKINS.some((h) => h.id === skinNow(k.skin))) o.skin = skinNow(k.skin);
  if (k?.build === -1 || k?.build === 1) o.build = k.build;
  if (k?.teen === true) o.teen = true;
  if (typeof k?.style === 'string' && (STYLES as readonly string[]).includes(k.style)) o.style = k.style;
  if (typeof k?.shape === 'number' && isFinite(k.shape)) { const v = Math.round(Math.max(-1, Math.min(1, k.shape)) * 100) / 100; if (v) o.shape = v; }
  return o;
}
/** whatever was saved, as a pair the game can trust; null when nothing (usable) was saved */
export function cleanKids(k: any): Kids | null {
  if (!k || typeof k !== 'object' || !k.keira || !k.mila) return null;
  const out = { keira: cleanKid(k.keira, READY.keira), mila: cleanKid(k.mila, READY.mila) };
  if (out.keira.name.toLowerCase() === out.mila.name.toLowerCase()) return null;   // two kids with one name cannot be told apart in the lines
  return out;
}

let cur: Kids = READY, made = false;
/** the pair in play. `null` (or anything unusable) is the ready-made pair. */
export function setKids(k: any) { const c = cleanKids(k); cur = c || READY; made = !!c; names = null; faces.keira = faces.mila = ''; paintFaces(); }
export const kids = () => cur;
/** true when the player made their own (so pictures of Keira and Mila must not be shown for them) */
export const kidsMade = () => made;
export const kidName = (s: Slot) => cur[s].name;
export const isBoy = (s: Slot) => !!cur[s].boy;
/** a store build before the maker has been through: there is nobody to show yet */
export const needsMaker = () => STORE && !made;

// ---------- the faces ----------
// The ready-made pair have their portraits as pictures. A made-up kid's portrait is taken from the model once it has
// its look on (main.ts), and handed in here; the page's styles read both through --face-k and --face-m.
const faces: Record<Slot, string> = { keira: '', mila: '' };
const VAR: Record<Slot, string> = { keira: '--face-k', mila: '--face-m' };
function paintFaces() {
  if (typeof document === 'undefined') return;
  for (const s of ['keira', 'mila'] as Slot[]) {
    const st = document.documentElement.style;
    if (made || STORE) st.setProperty(VAR[s], faces[s] ? `url(${faces[s]})` : 'none'); else st.removeProperty(VAR[s]);
  }
}
/** a portrait taken of a made-up kid (a data: picture) */
export function setFace(s: Slot, url: string) { faces[s] = url; paintFaces(); }
/** the picture to show for a kid: their own portrait if they were made up, the ready-made picture if not */
export const faceOf = (s: Slot) => (made || STORE ? faces[s] : `./face-${s}.jpg`);

// ---------- the words ----------
// A chosen name is shown with a word joiner (an invisible character that takes no room) tucked inside it whenever it
// is itself one of the game's two words. Otherwise a kid called Mila in the older kid's place would be turned into the
// younger kid's name the second time the text went through.
const WJ = '⁠';
const guard = (n: string) => (/^(keira|mila)$/i.test(n) ? n[0] + WJ + n.slice(1) : n);
/** a name shown exactly as written, whoever is in play (the maker's own labels) */
export const asShown = (n: string) => guard(n);
/** a name typed for something else (a little one, say) that must be shown as typed even if it is Keira or Mila */
export const asTyped = (n: string) => (made ? guard(n) : n);
let names: Record<string, string> | null = null;
let playing: () => Slot = () => 'keira';
/** the game says which kid is being played, for words about "you" and "your sister" */
export function setPlaying(fn: () => Slot) { playing = fn; }
function table() {
  if (!names) { const a = guard(cur.keira.name), b = guard(cur.mila.name); names = { Keira: a, Mila: b, KEIRA: a.toUpperCase(), MILA: b.toUpperCase() }; }
  return names;
}
const RE = /\{([KMBAO]):([^{}]*)\}|\b(Keira|Mila|KEIRA|MILA)\b/g;
const QUICK = /\{[KMBAO]:|Keira|Mila|KEIRA|MILA/;
/** one piece of plain text, in the player's words */
export function tx(s: string): string {
  if (typeof s !== 'string' || !QUICK.test(s)) return s;
  const t = table();
  return s.replace(RE, (_all, who: string, forms: string, name: string) => {
    if (name) return made ? (inAttr ? t[name].replace(/'/g, '&#39;') : t[name]) : STORE ? '' : name;   // a store game has nobody by those names, even before the maker
    const f = forms.split('/');
    if (who === 'B') { const a = !!cur.keira.boy, b = !!cur.mila.boy; return a && b ? f[1] ?? f[0] : a || b ? f[2] ?? f[0] : f[0]; }
    const s: Slot = who === 'K' ? 'keira' : who === 'M' ? 'mila' : (who === 'A') === (playing() === 'keira') ? 'keira' : 'mila';
    return cur[s].boy ? f[1] ?? f[0] : f[0];
  });
}
let inAttr = false;
const txAttr = (s: string) => { inAttr = true; try { return tx(s); } finally { inAttr = false; } };
const LABELS = /\b(aria-label|title|alt|placeholder)=("[^"]*"|'[^']*')/g;
/** a piece of HTML: the text between the tags is put into the player's words, and so are the labels read out by a
 *  screen reader. Everything else inside a tag (ids, classes, data the game reads back) is left exactly as it was. */
export function txHtml(s: string): string {
  if (typeof s !== 'string' || !QUICK.test(s)) return s;
  return s.replace(/<[^>]*>|[^<]+|</g, (part) => (part[0] === '<' ? part.replace(LABELS, (m) => (QUICK.test(m) ? txAttr(m) : m)) : tx(part)));
}

/** text that was already in the page before the game started (the help sheet, the bag's heading) */
export function sweep(root: ParentNode & Node) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n: Node | null;
  while ((n = w.nextNode())) { const v = n.nodeValue; if (v && QUICK.test(v)) n.nodeValue = tx(v); }
  root.querySelectorAll<HTMLElement>('[aria-label],[title],[alt],[placeholder]').forEach((el) => { for (const a of ['aria-label', 'title', 'alt', 'placeholder']) { const v = el.getAttribute(a); if (v && QUICK.test(v)) el.setAttribute(a, v); } });
}
let installed = false;
/** Catch text on its way to the screen. Called once, before anything is drawn. */
export function installText() {
  if (installed || typeof document === 'undefined') return; installed = true;
  const wrapSetter = (proto: any, prop: string, fix: (s: string) => string) => {
    const d = Object.getOwnPropertyDescriptor(proto, prop); if (!d || !d.set || !d.get) return;
    Object.defineProperty(proto, prop, { configurable: true, enumerable: d.enumerable, get: d.get, set(this: any, v: any) { d.set!.call(this, typeof v === 'string' ? fix(v) : v); } });
  };
  wrapSetter(Element.prototype, 'innerHTML', txHtml);
  wrapSetter(Node.prototype, 'textContent', tx);
  wrapSetter(HTMLElement.prototype, 'innerText', tx);
  const adj = Element.prototype.insertAdjacentHTML;
  Element.prototype.insertAdjacentHTML = function (this: Element, where: InsertPosition, html: string) { return adj.call(this, where, typeof html === 'string' ? txHtml(html) : html); };
  const ctn = Document.prototype.createTextNode;
  Document.prototype.createTextNode = function (this: Document, data: string) { return ctn.call(this, typeof data === 'string' ? tx(data) : data); };
  const sa = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (this: Element, name: string, value: string) { return sa.call(this, name, typeof value === 'string' && /^(aria-label|title|alt|placeholder)$/.test(name) ? tx(value) : value); };
  if (typeof CanvasRenderingContext2D !== 'undefined') {
    const C = CanvasRenderingContext2D.prototype as any;
    for (const fn of ['fillText', 'strokeText', 'measureText']) { const o = C[fn]; C[fn] = function (this: any, text: any, ...rest: any[]) { return o.call(this, typeof text === 'string' ? tx(text) : text, ...rest); }; }
  }
  if (document.body) sweep(document.body);
}
