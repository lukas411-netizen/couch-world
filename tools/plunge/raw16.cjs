// Luke's own Rodin bugs as imported (road.ts RAW, 2026-12-16): the flying, squashed and dizzy models in the game. PORT= OUT= DPR= KEY=doug node tools/plunge/raw16.cjs
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/raw16'; fs.mkdirSync(OUT, { recursive: true }); const KEY = process.env.KEY || 'doug';
(async () => {
  const { browser, page, errors } = await open('?sharp', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 5 });
  await page.clock.runFor(2500); await page.waitForTimeout(4000);
  const P = (f, a) => page.evaluate(f, a);
  const shot = async (name) => { await P(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${name}.png` }); console.log('shot', name); };
  const safe = () => P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.hl && (p.hl.next = 1e9); });
  await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3]; p.save.plays = 9; p.save.seen = [0,1,2,3,4,5,6]; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(0); });
  const ci = await P(async (key) => { const p = window.__phone.p; await p.loadKind(key); await p.loadKind('beetle'); const c = p.crit.findIndex((s) => s.calm && s.calm.userData.key === key); return [c, !!p.crit[c].calm, !!p.crit[c].hit, !!p.crit[c].flat]; }, KEY);
  console.log('kind', KEY, 'ci, calm, hit, flat =', ci.join(' '));
  await page.clock.runFor(400); await P(() => { for (const k of ['ready', 'hint', 'tut']) window.__phone.p.ui[k].style.display = 'none'; window.__phone.p.flickNow(0.2, 1.0); });
  await page.clock.runFor(500); await safe();
  await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.jumpTo(-2.6, -3.6); }); await page.clock.runFor(700); await safe();
  const fly = await P((c) => { const p = window.__phone.p; const at = [[-1.9, 5.2], [1.9, 4.9], [0, 2.6], [-2.0, 0.4]];
    at.forEach(([x, y]) => p.addBug(false, false, undefined, { at: { x, y }, ci: c })); p.addBug(false, false, undefined, { at: { x: 2.0, y: 0.6 }, ci: 3 });
    return p.things.find((k) => k.ci === c).fly; }, ci[0]); await safe();
  console.log('fly time', fly);
  await page.clock.runFor(fly * 1000 * 0.86); await shot('1-flying-in');
  await page.clock.runFor(fly * 1000 * 0.14 + 300); await safe(); await shot('2-hits-the-glass');
  await page.clock.runFor(900); await safe(); await shot('3-dizzy');
  await page.clock.runFor(2600); await safe(); await shot('4-on-the-glass');
  await P((c) => { const p = window.__phone.p; const k = p.things.find((k) => k.kind === 'small' && k.pop === undefined && k.ci === c); p.jumpTo(k.x, k.y); }, ci[0]);
  for (let i = 0; i < 4; i++) { await page.clock.runFor(i === 0 ? 180 : 70); await shot('5-plunged-' + i); }
  await page.clock.runFor(1200); await safe(); await shot('6-after');
  console.log(errors.slice(0, 8).join('\n') || 'no errors'); await browser.close();
})();
