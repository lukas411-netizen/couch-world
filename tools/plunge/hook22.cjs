// first-minute hook pictures: staged shots of what a first-timer sees today (plunger.html?new)
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/h/out'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page } = await open('?new', { page: (process.env.BASE || '') + '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const shot = async (name) => { await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${String(n++).padStart(2, '0')}-${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); console.log(name, JSON.stringify(await P(() => { const p = window.__phone.p, d = p.debug(); return [d.phase, d.got, d.result]; }))); };
  await shot('open');
  await P(() => { const e = document.querySelector('.ht .skip, .htx, .ht'); if (e) e.click(); }); await page.clock.runFor(800); await shot('card');
  await P(() => { window.__phone.p.tapNow(0, 0); }); await page.clock.runFor(1500); await shot('lesson');
  await P(() => { window.__phone.p.flickNow(0.9, 0.4); }); await page.clock.runFor(450); await shot('squish'); await page.clock.runFor(900); await shot('nice');
  await page.clock.runFor(6000); await shot('play6'); await page.clock.runFor(6000); await shot('play12');
  await P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; });
  await page.clock.runFor(8000); await shot('play20');
  await browser.close();
})();
