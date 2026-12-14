// 2026-12-14: the start of a stop, frame by frame: the stop card (PRE frames of it first, to see Dad sway), GO, the first hop.
// out: <OUT>/h00.png ... (whole phone screen with the buttons). env Q (page query), LV (0), PRE (0 frames of the card before GO), N (30), STEP (45 ms), DPR (1), OUT
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/hero14'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open(process.env.Q || '?', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const lv = +(process.env.LV || 0);
  await page.evaluate((lv) => { const p = window.__phone.p; p.save.beaten = Array.from({ length: lv }, (_, i) => i); p.save.plays = 3; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(lv); p.__render = p.render; }, lv);
  await page.clock.runFor(900); await page.waitForTimeout(2500); await page.clock.runFor(100);
  await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.currentTime = 1300; a.pause(); } catch (e) {} }));
  const shot = (i) => page.screenshot({ path: `${OUT}/h${String(i).padStart(2, '0')}.png` });
  const run = async (ms) => { await page.evaluate(() => { window.__phone.p.render = () => {}; }); await page.clock.runFor(ms); await page.evaluate(() => { const p = window.__phone.p; p.render = p.__render; p.render(); }); };
  await run(16); await shot(0);
  const PRE = +(process.env.PRE || 0); for (let i = 1; i <= PRE; i++) { await run(+(process.env.STEP || 45)); await page.screenshot({ path: `${OUT}/c${String(i).padStart(2, '0')}.png` }); }
  await page.evaluate(() => { const p = window.__phone.p; p.goPress(); });
  await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) {} }));
  const N = +(process.env.N || 30), STEP = +(process.env.STEP || 45);
  for (let i = 1; i <= N; i++) { await run(STEP); await shot(i); }
  console.log('errors', errors.slice(0, 5)); await browser.close();
})();
