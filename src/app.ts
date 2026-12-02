// The game as an installed app (ship round 8). THE SAME FILE in the house and in Couch World: change one, copy it.
//
// On the web this file does almost nothing. Inside the app (the Capacitor wrapper in /mnt/project-files/app) the native
// side puts `window.Capacitor` on the page before any of the game's own code runs, with every native plugin under
// `Capacitor.Plugins`. Nothing here imports a Capacitor package, so the web build stays exactly the size it was.
//
// What it looks after:
//  1. SAVES. A phone or tablet may empty a web page's storage (low disk, a system clean-up). The app's own storage
//     (Preferences: UserDefaults on Apple, SharedPreferences on Android, both part of the device's backup) is never
//     emptied that way. Everything the game saves still goes to localStorage first, exactly as before, and is copied
//     to the app's storage a moment later. If the web side ever comes back empty, the copy is put back before the
//     game starts. The game's own code does not know any of this happens.
//  2. SLEEP. When the app goes to the background the sound stops at once and comes back when the app does.
//  3. The Android BACK button: the page says what "back" means right now; if nothing is open the app steps aside.
//  4. The opening picture stays up until the game says it is ready (`appReady`).
//  5. THE STORES (ship round 9): asking the store for its own rating card. The age range some places make stores pass
//     to apps is asked for by the native side alone (app project, StorePlugin): the page never sees an age.
const w: any = typeof window !== 'undefined' ? window : {};
const cap: any = w.Capacitor;
/** true inside the installed app (iPad, iPhone, Android, Fire); false on the web */
export const APP: boolean = !!(cap && cap.Plugins && typeof cap.nativePromise === 'function' && (typeof cap.isNativePlatform !== 'function' || cap.isNativePlatform()));
/** 'ios', 'android', or '' on the web */
export const APP_OS: string = APP && typeof cap.getPlatform === 'function' ? String(cap.getPlatform()) : '';
const plug = (name: string): any => (APP ? cap.Plugins[name] : undefined);
if (APP) try { document.documentElement.classList.add('app', 'app-' + APP_OS); } catch { /* no page */ }

// ---------- 1. saves ----------
// The mark is written once and never removed. Web side has it: the web side is whole and is the truth.
// Web side lacks it but the app's storage has it: the web side was emptied, so everything is put back.
const MARK = 'tth.keep';
const SP: any = typeof Storage !== 'undefined' ? Storage.prototype : null;
// the browser's own doors, taken before anything else (store.ts) puts a wrapper on them
const rawGet = SP ? SP.getItem : null, rawSet = SP ? SP.setItem : null, rawDel = SP ? SP.removeItem : null;
const ls = (): Storage | null => { try { return w.localStorage || null; } catch { return null; } };
const waiting = new Map<string, string | null>();
let timer = 0, mirroring = false;
function flush() {
  clearTimeout(timer); timer = 0;
  const P = plug('Preferences'); if (!P || !waiting.size) return;
  for (const [key, value] of waiting) { try { void (value === null ? P.remove({ key }) : P.set({ key, value })).catch(() => {}); } catch { /* bridge gone: the next start heals it */ } }
  waiting.clear();
}
function note(key: string, value: string | null) { waiting.set(key, value); if (!timer) timer = w.setTimeout(flush, 250); }
function mirror() {
  if (mirroring || !SP || !ls()) return; mirroring = true;
  if (SP.__tth) console.warn('app.ts must load before store.ts');
  SP.setItem = function (this: Storage, k: string, v: string) { rawSet.call(this, k, v); if (this === ls()) note(String(k), String(v)); };
  SP.removeItem = function (this: Storage, k: string) { rawDel.call(this, k); if (this === ls()) note(String(k), null); };
}
const within = <T>(p: Promise<T>, ms: number): Promise<T | undefined> => Promise.race([p, new Promise<undefined>((r) => setTimeout(() => r(undefined), ms))]);
/** how the last start went, for the tests: 'web', 'fresh', 'whole', 'restored N', 'no plugin', 'late', 'failed ...' */
export let keepState = 'web';
let gaveUp = false;
async function keep(): Promise<void> {
  const P = plug('Preferences'), L = ls();
  if (!P || !L) { keepState = 'no plugin'; return; }
  const kept: string[] = (await P.keys()).keys || [];
  if (gaveUp) return;
  if (rawGet.call(L, MARK) === null && kept.includes(MARK)) {
    // the web side was emptied: everything comes back from the app's copy, in one go or not at all
    const got = await Promise.all(kept.map(async (key) => [key, (await P.get({ key })).value] as [string, unknown]));
    if (gaveUp) return;                      // too slow, the game has started without it: the next start tries again
    let n = 0;
    for (const [key, value] of got) if (typeof value === 'string') { rawSet.call(L, key, value); n++; }
    keepState = 'restored ' + n;
  } else {
    // the web side is the truth: bring the copy in line with it (a write may have been lost when the app was closed)
    const have = new Set<string>();
    for (let i = 0; i < L.length; i++) { const key = L.key(i); if (key === null) continue; have.add(key); const value = rawGet.call(L, key); if (value !== null) void P.set({ key, value }).catch(() => {}); }
    for (const key of kept) if (!have.has(key) && key !== MARK) void P.remove({ key }).catch(() => {});
    keepState = kept.includes(MARK) ? 'whole' : 'fresh';
  }
  if (rawGet.call(L, MARK) === null) rawSet.call(L, MARK, String(Date.now()));
  void P.set({ key: MARK, value: rawGet.call(L, MARK) }).catch(() => {});
}
/** Call once, first thing on the app's first page (the house), and wait for it before the game reads a save. On the web it returns at once. */
export async function appStart(): Promise<void> {
  if (!APP) {
    // the web: ask the browser to keep the save through its own clean-ups (Firefox would show a question, so not there)
    try { if (!/Firefox\//.test(navigator.userAgent)) void (navigator as any).storage?.persist?.().catch(() => {}); } catch { /* old browser */ }
    return;
  }
  try {
    const done = await within(keep().then(() => true), 4000);
    if (!done) { gaveUp = true; keepState = 'late'; return; }      // no mark is set, so nothing is copied over the good copy
  } catch (e) { gaveUp = true; keepState = 'failed ' + String((e as any)?.message || e).slice(0, 60); return; }
  mirror();
}
// A web side that carries the mark is whole, so its writes are copied from the first moment (this is every page after
// the first start, Couch World included). Without the mark nothing is copied until the house has sorted it out above:
// an emptied page must never write its emptiness over the good copy.
if (APP) try { const L = ls(); if (L && rawGet.call(L, MARK) !== null) mirror(); } catch { /* storage shut */ }

// ---------- 2. sleep ----------
let asleep = false, napping = false;
const sleepers: (() => void)[] = [], wakers: (() => void)[] = [];
/** true while the app is in the background or the page is hidden */
export const appAsleep = () => asleep;
export function onSleep(fn: () => void) { sleepers.push(fn); }
export function onWake(fn: () => void) { wakers.push(fn); }
function setAsleep(v: boolean) {
  if (v === asleep) return; asleep = v;
  for (const fn of v ? sleepers : wakers) { try { fn(); } catch { /* one bad listener must not stop the rest */ } }
  if (v) flush();
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => setAsleep(document.hidden || napping));
  w.addEventListener?.('pagehide', flush);
}
if (APP) {
  // Inside the app nothing may make a sound while it is in the background. An Android web view keeps playing unless
  // it is told to stop, so every sound the page makes is known here and held while asleep.
  const ctxs: AudioContext[] = [], held = new Set<HTMLMediaElement>(), seen = new Set<HTMLMediaElement>();
  for (const name of ['AudioContext', 'webkitAudioContext']) {
    const AC = w[name]; if (typeof AC !== 'function' || AC.__app) continue;
    const Wrapped: any = function (this: any, ...a: any[]) {
      const c = new AC(...a); ctxs.push(c);
      const resume = c.resume.bind(c);
      c.resume = () => (asleep ? Promise.resolve() : resume());
      if (asleep) void c.suspend().catch(() => {});                 // made while in the background: it starts held
      return c;
    };
    Wrapped.prototype = AC.prototype; Wrapped.__app = true; w[name] = Wrapped;
  }
  if (typeof HTMLMediaElement !== 'undefined') {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) { seen.add(this); if (asleep) { held.add(this); return Promise.resolve(); } return play.call(this); };
    onSleep(() => {
      for (const el of seen) if (!el.paused) { held.add(el); try { el.pause(); } catch { /* gone */ } }
      for (const c of ctxs) if (c.state === 'running') void c.suspend().catch(() => {});
    });
    onWake(() => {
      for (const c of ctxs) if (c.state !== 'running' && c.state !== 'closed') void c.resume().catch(() => {});
      for (const el of held) void play.call(el).catch(() => {});
      held.clear();
    });
  }
  const A = plug('App');
  try {
    A?.addListener('pause', () => { napping = true; setAsleep(true); });
    A?.addListener('resume', () => { napping = false; setAsleep(document.hidden); });
  } catch { /* no App plugin: the page's own hidden signal still works */ }
}

// ---------- 3. the Android back button ----------
let backFn: (() => boolean) | null = null;
/** The page says what "back" does right now. Return true when something was closed; false lets the app step aside. */
export function onBack(fn: () => boolean) { backFn = fn; }
if (APP) try {
  plug('App')?.addListener('backButton', () => {
    let done = false;
    try { done = !!backFn?.(); } catch { /* treat as nothing to close */ }
    if (!done) try { void plug('App').minimizeApp?.(); } catch { /* stays where it is */ }
  });
} catch { /* no App plugin */ }

// ---------- 4. the opening picture ----------
let shown = false;
/** The game is on screen: take the opening picture away. Safe to call more than once, and on the web. */
export function appReady() {
  if (shown) return; shown = true;
  try { void plug('SplashScreen')?.hide({ fadeOutDuration: 250 })?.catch?.(() => {}); } catch { /* none to hide */ }
}
if (APP) setTimeout(appReady, 12000);   // never leave a player looking at the opening picture

/** leave the app the polite way (Android), or do nothing */
export function appStepAside() { try { void plug('App')?.minimizeApp?.(); } catch { /* not there */ } }

// ---------- 5. the stores (ship round 9) ----------
// The native side has one small plugin of our own, "Store" (app project: StorePlugin.java, StorePlugin.swift).
//   review(): the store's own rating card (Apple, Google Play) or the game's page in the Amazon Appstore.
//   age():    one word about what the age check did at start, for the tests. Never an age: the page is not told.
/** true inside an app whose native side can ask its store for a rating */
export const canRate = (): boolean => !!plug('Store');
/** Ask the store to show its rating card. Resolves with the native side's word for what it did, or '' when it could not. */
export async function rateGame(): Promise<string> {
  try { const r = await within(Promise.resolve(plug('Store')?.review()), 20000); return String((r as any)?.how || ''); } catch { return ''; }
}
/** what the age check did at start ('none', 'asked', 'shared', 'off', ...); '' on the web. Test only. */
export async function ageCheck(): Promise<string> {
  try { const r = await within(Promise.resolve(plug('Store')?.age()), 5000); return String((r as any)?.state || ''); } catch { return ''; }
}
