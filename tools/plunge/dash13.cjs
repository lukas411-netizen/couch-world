// the truck nose in play (2026-12-13): GO, then a beat in, shot at DPR 2
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/dash13'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open(process.env.Q || '', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  await page.evaluate(() => { const p = window.__phone.p; p.save.beaten = [0]; p.save.plays = 3; p.save.taught = {}; p.startLevel(+(window.__LV || 0)); });
  await page.clock.runFor(900); await page.click('#rd .gobig', { force: true }); await page.clock.runFor(1800); await page.waitForTimeout(1500); await page.clock.runFor(100);
  await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} }));
  await page.screenshot({ path: `${OUT}/${process.env.NAME || 'play'}.png` }); console.log('errors', errors.slice(0, 5)); await browser.close();
})();
