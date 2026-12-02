// The store build (VITE_STORE=1, ship round 6b) keeps everything it saves under its own names.
// The game and Couch World remember things under a dozen names scattered through the code (the house, the wallet,
// stories already seen, the sound switch...). On a phone the store app has its own storage and none of this matters,
// but its test page lives on the same web site as the family's game, and there it must never read or write the
// family's save. So in a store build every name gets "tth." in front, right at the door of the browser's storage.
// This file must be the first thing loaded (boot.ts and save.ts import it first).
const STORE = !!(import.meta as any).env?.VITE_STORE, SOLO = !!(import.meta as any).env?.VITE_SOLO;
// the standalone Couch World app keeps its saves under "cw.", apart from both the family's game and the store game
if ((STORE || SOLO) && typeof Storage !== 'undefined' && !(Storage.prototype as any).__tth) {
  const P = SOLO ? 'cw.' : 'tth.', S = Storage.prototype as any;
  for (const fn of ['getItem', 'setItem', 'removeItem']) { const o = S[fn]; S[fn] = function (this: Storage, k: string, ...rest: any[]) { return o.call(this, P + k, ...rest); }; }
  S.__tth = true;
}
export {};
