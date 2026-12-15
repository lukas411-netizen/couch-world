// the ready card at the start of each stop (2026-12-13): stop 1 first time, stop 2 first time, stop 3 beaten
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/ready13'; fs.mkdirSync(OUT, { recursive: true });
const LV = (process.env.LV || '0,1,2').split(',').map(Number);
(async () => {
  const { browser, page, errors } = await open(process.env.Q || '', { page: '/plunger.html', ready: '__phone', w: +(process.env.W || 390), h: +(process.env.H || 844), clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  for (const lv of LV) {
    await page.evaluate((lv) => { const p = window.__phone.p; p.save.beaten = Array.from({ length: lv }, (_, i) => i); p.save.plays = 3; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2 }; p.startLevel(lv); }, lv);
    await page.clock.runFor(900); await page.waitForTimeout(2500); await page.clock.runFor(100);
    await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.currentTime = +(window.__AT || 1300); a.pause(); } catch (e) {} }));
    await page.screenshot({ path: `${OUT}/ready-${lv}.png` }); console.log('shot', lv);
    await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} }));
  }
  console.log('errors', errors.slice(0, 5)); await browser.close();
})();
