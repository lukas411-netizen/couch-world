// node tools/who/shot.cjs <outdir> [query] : the road map with the choose-your-character button, and the picker open (needs vite preview on 4173)
const { open } = require('../couch-round/lib.cjs'); const fs = require('fs');
(async () => {
  const [out = '/tmp/who', q = ''] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const { browser, page, errors } = await open('', { page: '/plunger.html' + q, ready: '__phone', w: 390, h: 844, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3000); await page.clock.runFor(300);
  await page.evaluate(() => { const p = window.__phone.p; p.save.plays = 9; p.save.beaten = [0]; p.save.clean = [0]; p.showMap(); });
  await page.clock.runFor(1500); await page.waitForTimeout(1500);
  await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.finish(); } catch { a.pause(); } }));
  await page.screenshot({ path: out + '/map.png' });
  await page.evaluate(() => document.querySelector('#rd .map .who').click());
  await page.clock.runFor(600); await page.waitForTimeout(800);
  await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.finish(); } catch { a.pause(); } }));
  await page.screenshot({ path: out + '/pick.png' });
  console.log('errors', errors.slice(0, 5)); await browser.close();
})();
