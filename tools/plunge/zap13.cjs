// ?zap (2026-12-13): Rod the zapper bug crackles and hops; plunge him = a blue ZAP button (drains over 5 s); press it = lightning to every bug, each bursts like a star
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/zap13'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('?zap', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(4000); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const st = () => P(() => { const p = window.__phone.p, d = p.debug(); const g = p.things.find((k) => k.zb); return [d.phase, d.result, +p.zapT.toFixed(2), g ? [+g.x.toFixed(2), +g.y.toFixed(2), g.zb.h] : '-', d.pts]; });
  const shot = async (name) => { await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.currentTime = 120; a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${String(n++).padStart(2, '0')}-${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); console.log(name, JSON.stringify(await st())); };
  await P((lv) => { const p = window.__phone.p; p.save.beaten = [0]; p.save.sg = [3]; p.save.stars = [2]; p.save.plays = 3; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2, wiper: 2, hot: 2, bee: 2, power: 2, blind: 2, jar: 2, bank: 2, porc: 2 }; p.startLevel(lv); }, +(process.env.LV || 1)); await page.clock.runFor(600);
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(500);
  await P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.zapNext = 1e9; });
  await P(() => { const p = window.__phone.p; [[-1.6, 2.4], [1.6, 2.8], [-1.7, -1.6], [1.5, -0.6]].forEach(([x, y], i) => p.addBug(false, false, undefined, { at: { x, y }, ci: [0, 7, 11, 3][i] })); p.zapNext = 0; });
  for (const t of (process.env.RT || '1400,500,700,200').split(',').map(Number)) { await page.clock.runFor(t); await page.waitForTimeout(200); await shot('rod' + t); }
  await P(() => { const p = window.__phone.p, k = p.things.find((q) => q.zb); k.zb.h = -1; k.pop = 0; p.zapGet(k); });
  for (const t of [16, 120, 260, 500]) { await page.clock.runFor(t); await page.waitForTimeout(200); await shot('get' + t); }
  await P(() => { const p = window.__phone.p; [[-0.5, 3.4], [1.9, 0.9], [-1.9, 0.6]].forEach(([x, y], i) => p.addBug(true, false, undefined, { at: { x, y }, ci: [9, 12, 15][i] })); });
  await page.clock.runFor(1500); await page.waitForTimeout(200); await shot('button'); await page.clock.runFor(4000); await page.waitForTimeout(200); await shot('still');
  await P(() => window.__phone.p.zapFire());
  for (const t of (process.env.ZT || '16,150,120,150,200,300').split(',').map(Number)) { await page.clock.runFor(t); await page.waitForTimeout(200); await shot('fire' + t); }
  await page.clock.runFor(1000); await page.waitForTimeout(300); await shot('end');
  console.log('errors', errors.slice(0, 5));
  await browser.close();
})();
