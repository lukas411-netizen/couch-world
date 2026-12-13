// the glovebox alone: map chip glowing, open it, tap a belly you have and one you don't
const { open } = require('../couch-round/lib.cjs'); const fs = require('fs');
const OUT = process.env.OUT || '/tmp/glove13'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3000);
  const P = (f, a) => page.evaluate(f, a);
  const shot = async (name) => { await P(() => document.getAnimations().forEach((a) => { try { a.currentTime = 5000; a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${name}.png` }); await P(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); console.log(name); };
  await P((b) => { const p = window.__phone.p; p.save.beaten = [0, 1]; p.save.stars = [3, 2]; p.save.plays = 5; p.save.belly = JSON.parse(b); p.save.bellyNew = true; p.showMap(); }, process.env.BELLY || '{"gold":3,"zap":1}');
  await page.clock.runFor(1500); await page.waitForTimeout(300); await shot('map');
  await page.click('#rd .map .gbx', { force: true }); await page.clock.runFor(500); await page.waitForTimeout(300); await shot('open');
  await page.click('#rd .gbo .bl[data-i="0"]', { force: true }); await page.clock.runFor(100); await shot('gold');
  await page.click('#rd .gbo .bl[data-i="2"]', { force: true }); await page.clock.runFor(100); await shot('gus');
  console.log('errors', errors.slice(0, 5)); await browser.close();
})();
