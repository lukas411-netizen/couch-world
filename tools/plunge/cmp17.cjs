// the old 3D green bug (left) and the new sprite one (right) through the same moments. PORT= OUT= DPR= node tools/plunge/cmp17.cjs
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/cmp17'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('?sharp' + (process.env.Q || ''), { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 5 });
  await page.clock.runFor(2500); await page.waitForTimeout(4000);
  const P = (f, a) => page.evaluate(f, a);
  const shot = async (name) => { await P(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${name}.png` }); console.log('shot', name); };
  const safe = () => P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.hl && (p.hl.next = 1e9); });
  await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3]; p.save.plays = 9; p.save.seen = [0,1,2,3,4,5,6]; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(0); });
  const ci = await P(async () => { const p = window.__phone.p; await p.loadKind('doug'); await p.loadKind('doug2'); return ['doug', 'doug2'].map((key) => p.crit.findIndex((s) => s.calm && s.calm.userData.key === key)); });
  console.log('ci', ci.join(' '));
  await page.clock.runFor(400); await P(() => { for (const k of ['ready', 'hint', 'tut']) window.__phone.p.ui[k].style.display = 'none'; window.__phone.p.flickNow(0.2, 1.0); });
  await page.clock.runFor(500); await safe();
  await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.jumpTo(0, -3.8); }); await page.clock.runFor(700); await safe();
  const fly = await P((c) => { const p = window.__phone.p; p.addBug(false, false, undefined, { at: { x: -1.7, y: 3.4 }, ci: c[0] }); p.addBug(false, false, undefined, { at: { x: 1.7, y: 3.4 }, ci: c[1] });
    const ks = p.things.filter((k) => k.ci === c[0] || k.ci === c[1]); const f = Math.max(...ks.map((k) => k.fly)); ks.forEach((k) => { k.fly = f; }); return f; }, ci); await safe();
  console.log('fly time', fly);
  let at = 0; const to = async (ms, name) => { await page.clock.runFor(ms - at); at = ms; await safe(); await shot(name); };
  const F = fly * 1000;
  await to(F * 0.3, 'a-far'); await to(F * 0.55, 'b-closer'); await to(F - 160, 'c-braced'); await to(F + 50, 'd-thunk'); await to(F + 260, 'e-splat');
  await to(F + 420, 'f-squash'); await to(F + 1200, 'g-stars'); await to(F + 2400, 'g2-stars2'); await to(F + 4200, 'h-sit'); for (let i = 0; i < 8; i++) await to(F + 6000 + i * 900, 'i-later' + i);
  console.log(errors.slice(0, 8).join('\n') || 'no errors'); await browser.close();
})();
