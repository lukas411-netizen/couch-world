// thorn bug Trent (F) on the Highway: lands, sits, gets plunged
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/thorn13'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const shot = async (name) => { await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.currentTime = 5000; a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${String(n++).padStart(2, '0')}-${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); };
  await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1]; p.save.sg = [3, 3]; p.save.stars = [3, 3]; p.save.plays = 3; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2, wiper: 2, hot: 2, bee: 2, power: 2, blind: 2, jar: 2, bank: 2, spider: 2, frog: 2 }; p.save.seen = Array.from({ length: 30 }, (_, i) => i); p.startLevel(2); }); await page.clock.runFor(600);
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(500);
  await P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; });
  await P(() => { const p = window.__phone.p; window.__t = [[-1.3, 2.0], [1.4, 0.6]].map(([x, y]) => p.addBug(false, false, undefined, { at: { x, y }, ci: 24 })); p.addBug(false, false, undefined, { at: { x: -1.6, y: -1.4 }, ci: 0 }); });
  await page.clock.runFor(300); await page.waitForTimeout(200); await shot('landing');
  await page.clock.runFor(1600); await page.waitForTimeout(200); await shot('on-glass');
  await P(() => { const p = window.__phone.p, k = window.__t[1]; p.jumpTo(k.x, k.y); }); await page.clock.runFor(260); await page.waitForTimeout(200); await shot('plunge');
  console.log('errors', errors.slice(0, 5)); await browser.close();
})();
