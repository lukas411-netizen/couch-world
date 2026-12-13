// pictures for 2026-12-13 round 2: the hailstorm bugs, stop 2's world, the GO button. env LV (default "1,3"), OUT
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/look13'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html' + (process.env.Q || ''), ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a);
  const shot = async (name) => { await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.currentTime = 5000; a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); };
  for (const lv of (process.env.LV || '1,3').split(',').map(Number)) {
    await P((lv) => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3].slice(0, lv); p.save.sg = [7, 7, 7, 7]; p.save.stars = [3, 3, 3, 3]; p.save.plays = 9; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2, hail: 2, wiper: 3, spr: 3, blind: 2, power: 2, bee: 2, frog: 2, spider: 2, hot: 2 }; p.startLevel(lv); }, lv);
    await page.waitForTimeout(4000); await page.clock.runFor(800); await page.waitForTimeout(1500);
    await shot(`lv${lv}-ready`);
    await P(() => { window.__phone.p.flickNow(0.9, 0.4); }); await page.clock.runFor(700);
    await P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; }); 
    await page.clock.runFor(6000); await page.waitForTimeout(800);
    await shot(`lv${lv}-play`);
  }
  console.log('errors', errors.slice(0, 5));
  await browser.close();
})();
