// Round 10: Bertram's brass key is a sure find at 300 m once he has asked (Luke, 2026-11-29), and never luck before that height. Moved to 300 m on 2026-11-30 (Luke).
// Needs a VITE_STAGE=1 build on `npx vite preview --port 4175`.
const { chromium } = require('playwright');
let fails = 0; const ok = (n, v, x = '') => { console.log((v ? 'ok   ' : 'FAIL ') + n + (x ? '   ' + x : '')); if (!v) fails++; };
async function open(save, seed) {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  p.on('pageerror', (e) => { console.log('PAGEERR', e.message); fails++; });
  await p.addInitScript(([save, seed]) => { localStorage.setItem('kmhouse.next.v1', JSON.stringify(save)); localStorage.setItem('kmhouse.v1', JSON.stringify(save));
    let s = seed >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, [save, seed]);
  await p.goto('http://localhost:' + (process.env.PORT || 4175) + '/keira.html?from=house&nointro');
  await p.waitForFunction(() => !!window.__game, null, { timeout: 60000 });
  return { b, p };
}
/** build the tower up to `m` metres without playing it, and list the finds by height */
const tower = (p, m) => p.evaluate((m) => { const L = __game.level; L.fill(m / 2 + 20); return L.finds.map((f) => [f.def.id, Math.round(f.y * 2)]); }, m);
const SAVE = (found, bags = { keira: [], mila: [] }, inbox = []) => ({ v: 1, found, bags, inbox, companions: [], owned: [], treasures: [], got: [], hero: 'keira', visits: 3 });
(async () => {
  // 1. Bertram has asked: the key is there, once, on the first seat past 300 m, on five different towers
  for (const seed of [3, 11, 27, 40, 77]) {
    const { b, p } = await open(SAVE(['portal', 'traveled', 'bertram']), seed);
    await p.evaluate(() => __game.play(1)); await p.waitForTimeout(400);
    const f = await tower(p, 700), keys = f.filter((x) => x[0] === 'key');
    ok('seed ' + seed + ': one key, just past 300 m', keys.length === 1 && keys[0][1] >= 300 && keys[0][1] <= 340, JSON.stringify(keys) + ' of ' + f.length + ' finds');
    if (seed === 3) {
      // picking it up sends it home, and it is not offered again on the next climb
      await p.evaluate(() => { const k = __game.level.finds.find((f) => f.def.id === 'key'); __game.B.x = k.x; __game.B.y = k.y - 0.7; __game.B.vy = 0; });
      await p.waitForFunction(() => { const h = JSON.parse(localStorage.getItem('kmhouse.next.v1')); return h.inbox.includes('key'); }, null, { timeout: 15000 }).catch(() => {});
      const h = await p.evaluate(() => JSON.parse(localStorage.getItem('kmhouse.next.v1')));
      ok('picked up: the key is on its way home', h.inbox.includes('key'), JSON.stringify(h.inbox));
      ok('and it is not wanted any more', await p.evaluate(() => !__game.level.wantKey && __game.level.keyDone));
      await p.evaluate(() => { __game.gameOver(); }); await p.waitForTimeout(1500); await p.evaluate(() => __game.play(1)); await p.waitForTimeout(400);
      const f2 = await tower(p, 1500); ok('next climb: no second key', !f2.some((x) => x[0] === 'key'), f2.length + ' finds');
    }
    if (seed === 11) {
      // missed (it scrolled away below): it is waiting again higher up
      const y0 = keys[0][1];
      const f3 = await p.evaluate((y0) => { const L = __game.level; L.cull(y0 / 2 + 3); L.fill(L.topY + 120); return L.finds.map((f) => [f.def.id, Math.round(f.y * 2)]); }, y0);
      const k3 = f3.filter((x) => x[0] === 'key'); ok('missed: it waits again higher up', k3.length === 1 && k3[0][1] > y0, y0 + ' then ' + JSON.stringify(k3));
    }
    await b.close();
  }
  // 2. he has not asked yet: nothing is promised, and the key is never below 300 m
  let low = 0, n = 0;
  for (const seed of [5, 6, 7, 8]) { const { b, p } = await open(SAVE(['portal', 'traveled']), seed); await p.evaluate(() => __game.play(1)); await p.waitForTimeout(400); const f = await tower(p, 3000); n += f.length; low += f.filter((x) => x[0] === 'key' && x[1] < 300).length; await b.close(); }
  ok('not asked yet: no key below 300 m', low === 0, n + ' finds looked at');
  // 3. the key is already in a bag, or Bertram has it: never again
  for (const [name, save] of [['key in a bag', SAVE(['bertram'], { keira: [{ id: 'key', n: 1 }], mila: [] })], ['Bertram has it', SAVE(['bertram', 'bertramKey'])], ['key in the inbox', SAVE(['bertram'], undefined, ['key'])]]) {
    const { b, p } = await open(save, 9); await p.evaluate(() => __game.play(1)); await p.waitForTimeout(400); const f = await tower(p, 3000);
    ok(name + ': no key anywhere', !f.some((x) => x[0] === 'key'), f.length + ' finds'); await b.close();
  }
  console.log(fails ? 'FAILED ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
