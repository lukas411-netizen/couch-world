// 2026-12-14: Driveway sprinkler jets arc in from the side + the once-a-run soccer ball (red ring follows Dad, locks, ball flies in)
// env OUT, FILM=1 (jpeg frames every 50 ms for a gif), HIT=1 (Dad stays under the ball)
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/sprball14'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(4000); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a); let n = 0; const FILM = process.env.FILM === '1';
  const shot = async (name, film) => {
    if (film) { await page.screenshot({ path: `${OUT}/f${String(n++).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 80 }); return; }
    await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${String(n++).padStart(2, '0')}-${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} }));
    console.log(name, JSON.stringify(await P(() => { const p = window.__phone.p; return [p.debug().phase, p.sy.spr.phase, p.bl.st]; }))); };
  const run = async (ms, name) => { if (!FILM) { await page.clock.runFor(ms); await page.waitForTimeout(150); await shot(name); return; } for (let t = 0; t < ms; t += 50) { await page.clock.runFor(50); await page.evaluate(() => document.getAnimations().forEach((a) => { try { if (!a.__ft) { a.__ft = 1; a.pause(); a.__t = 0; } else a.__t += 50; a.currentTime = a.__t; } catch (e) {} })); await shot('', true); } };
  await P(() => { const p = window.__phone.p; p.save.beaten = [0]; p.save.plays = 5; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2, wiper: 2, hot: 2, bee: 2, power: 2, blind: 2, jar: 2, bank: 2, spr: 3, flick: 2, tap: 2 }; p.startLevel(0); }); await page.clock.runFor(600);
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(500);
  await P((ns) => { const p = window.__phone.p; p.gripMax = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.zapNext = 1e9; p.porcNext = 1e9; p.sy.cupOut = true; p.got = 11; p.sy.spr.next = ns ? 1e9 : 0; }, !!process.env.NOSPR);
  if (!process.env.NOSPR) for (const t of (FILM ? [1300, 1300] : [700, 800, 250, 250])) await run(t, 'spr' + t);
  await page.clock.runFor(1500);
  await P(() => { const p = window.__phone.p; p.got = 15; p.sy.spr.next = p.time + 60; p.sy.spr.ret = 0; p.gripMax = 1e9; });
  if (!process.env.HIT) for (const t of (FILM ? [3200] : [300, 600, 450, 250, 120, 300])) await run(t, 'ball' + t);
  else for (const t of (FILM ? [3400] : [300, 850, 250, 150, 150, 400])) await run(t, 'hit' + t);
  console.log('errors', errors.slice(0, 5));
  await browser.close();
})();
