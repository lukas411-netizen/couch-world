// the diorama Driveway: staged shots down the street (ready card, then driving, a few places along the road)
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/dio/out'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open(process.env.Q || '', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a);
  const shot = async (name) => { await P(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${name}.png` }); await P(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); };
  await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3, 4]; p.save.clean = [0, 1, 2, 3, 4]; p.save.plays = 3; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2, howto: 1, flick: 1 }; p.startLevel(+(new URLSearchParams(location.search).get('shotlv') || 0)); }); await page.clock.runFor(900);
  await shot('0-ready');
  await page.click('#rd .gobig', { force: true }).catch(() => {}); await page.clock.runFor(1500);
  await P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; });
  for (const [i, odo] of (process.env.ODO || '30,95,170').split(',').entries()) { await P((o) => { window.__phone.p.odo = +o; }, odo); await page.clock.runFor(700); await shot(`${i + 1}-drive`); }
  console.log('errors', errors.slice(0, 5));
  await browser.close();
})();
