// 2026-12-14: golden bug close up next to the same bug in its own colours (gold eyes check). env CI (bug kinds, "0,10"), OUT, LV, Q
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/gold14'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html' + (process.env.Q || ''), ready: '__phone', w: 390, h: 844, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a);
  await P(() => { const p = window.__phone.p; p.host.renderer.setPixelRatio(2); window.dispatchEvent(new Event('resize')); p.__render = p.render; });
  const run = async (ms, draw) => { await P(() => { window.__phone.p.render = () => {}; }); await page.clock.runFor(ms); if (draw) return P(() => { const p = window.__phone.p; p.render = p.__render; p.render(); return p.host.renderer.domElement.toDataURL('image/jpeg', 0.92); }); };
  await P((lv) => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3, 4].slice(0, lv); p.save.plays = 9; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(lv); }, +(process.env.LV || 1));
  await page.waitForTimeout(6000); await run(800); await page.waitForTimeout(1500);
  await P(() => { const p = window.__phone.p; p.flickNow(0, 0.5); });
  await run(700);
  const cis = (process.env.CI || '0,10').split(',').map(Number);
  await P((cis) => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.spawnT = 1e9; p.sy.goldOut = 9; p.sy.rbOut = 1;
    for (const k of p.things) if (k.kind === 'small' || k.kind === 'tox') k.m.visible = false;
    cis.forEach((ci, i) => { const y = 2.2 - i * 2.4; const a = p.addBug(true, false, undefined, { ci, at: { x: -1.25, y } }); const g = p.addBug(true, false, undefined, { ci, gold: true, at: { x: 1.25, y } }); if (g) { g.gold = true; g.tm = 99; } }); }, cis);
  await run(2500);
  for (let i = 0; i < 4; i++) { const d = await run(i ? 450 : 16, true); fs.writeFileSync(`${OUT}/f${i}.jpg`, Buffer.from(d.split(',')[1], 'base64')); }
  // the GOLDEN BUG portrait off the cards
  const ic = await P(() => window.__phone.p.icons?.g0 || ''); if (ic) fs.writeFileSync(`${OUT}/icon-g0.png`, Buffer.from(ic.split(',')[1], 'base64'));
  console.log('errors', errors.slice(0, 5));
  await browser.close();
})();
