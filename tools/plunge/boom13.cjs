// ?boom test (2026-12-13): bugs on a fuse, one blows, goo covers the glass, lose card
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/boom13'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('?boom=' + (process.env.FUSE || 7), { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const st = () => P(() => { const p = window.__phone.p, d = p.debug(); return [d.phase, d.result, p.cause, p.things.filter((k) => k.kind === 'small').map((k) => k.bt === undefined ? '-' : k.bt.toFixed(1)).join(',')]; });
  const shot = async (name) => { await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.currentTime = 5000; a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${String(n++).padStart(2, '0')}-${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); console.log(name, JSON.stringify(await st())); };
  await P((lv) => { const p = window.__phone.p; p.save.beaten = [0]; p.save.sg = [3]; p.save.stars = [2]; p.save.plays = 3; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2, wiper: 2, hot: 2, bee: 2, power: 2, blind: 2, jar: 2, bank: 2 }; p.startLevel(lv); }, +(process.env.LV || 1)); await page.clock.runFor(600);
  await shot('ready');
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(500);
  await P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.lives = 99; });
  await P(() => { const p = window.__phone.p; [[-1.6, 2.2], [1.5, 1.0], [1.8, -2.6]].forEach(([x, y], i) => p.addBug(false, false, undefined, { at: { x, y }, ci: [0, 7, 11][i] })); });
  for (const t of (process.env.AT || '3000,1700,1400').split(',')) { await page.clock.runFor(+t); await page.waitForTimeout(200); await shot('t' + t); }
  for (const t of [120, 250, 400, 900]) { await page.clock.runFor(t); await page.waitForTimeout(300); await shot('boom' + t); }
  await page.clock.runFor(3500); await page.waitForTimeout(400); await shot('card');
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(800); await page.waitForTimeout(200); await shot('again');
  console.log('errors', errors.slice(0, 5));
  await browser.close();
})();
