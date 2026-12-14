// GO icons per action + game over GO goes straight into a run (2026-12-13)
const { open } = require('../couch-round/lib.cjs');
const OUT = process.env.OUT || '/tmp/gi'; require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a);
  const st = () => P(() => { const p = window.__phone.p, d = p.debug(), g = document.querySelector('#rd .gobig'); return [d.phase, d.result, d.map, g.className, g.dataset.ic, [...g.querySelectorAll('.cb-w')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.dataset.i || 'play').join()]; });
  const shot = async (n) => { await P(() => document.getAnimations().forEach((a) => { try { a.currentTime = 5000; a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${n}.png`, clip: { x: 80, y: 620, width: 230, height: 224 } }); await P(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); console.log(n, JSON.stringify(await st())); };
  await P(() => { const p = window.__phone.p; p.save.beaten = []; p.save.plays = 3; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2, howto: 1, flick: 1 }; p.startLevel(1); }); await page.clock.runFor(600);
  await shot('1-ready-first');
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(1300);
  await P(() => { const p = window.__phone.p; p.lives = 1; p.save.spare = 0; p.run = 3; p.got = 3; p.letGo(); }); await page.clock.runFor(4500);
  await shot('2-lose');
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(600);
  console.log('after GO on lose (want play phase, no card)', JSON.stringify(await st()), await P(() => document.querySelector('#rd .ready').className));
  await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1]; p.startLevel(1); }); await page.clock.runFor(600);
  await shot('3-ready-replay');
  await P(() => { const p = window.__phone.p; p.showMap(1); }); await page.clock.runFor(1500);
  console.log('map', JSON.stringify(await st()));
  console.log('errors', errors.slice(0, 5));
  await browser.close();
})();
