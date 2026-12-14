// 2026-12-14: squeegee pickup = SWIPE button (tap = blade wipes every splat and bug), coffee = Dad zips and plunges the 2 nearest bugs
// env OUT, FILM=1 (jpeg frames every 50 ms for a gif), LV
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/sqjoe14'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(4000); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const st = () => P(() => { const p = window.__phone.p, d = p.debug(); return [d.phase, p.got, p.things.filter((k) => k.kind === 'small' && k.pop === undefined).length, p.things.filter((k) => k.kind === 'tox' && k.pop === undefined).length]; });
  const shot = async (name, film) => {
    if (film) { await page.screenshot({ path: `${OUT}/f${String(n++).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 80 }); return; }
    await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${String(n++).padStart(2, '0')}-${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); console.log(name, JSON.stringify(await st())); };
  const FILM = process.env.FILM === '1';
  const run = async (ms, name) => { if (!FILM) { await page.clock.runFor(ms); await page.waitForTimeout(150); await shot(name); return; } for (let t = 0; t < ms; t += 50) { await page.clock.runFor(50); await page.evaluate(() => document.getAnimations().forEach((a) => { try { if (!a.__ft) { a.__ft = 1; a.pause(); a.__t = 0; } else a.__t += 50; a.currentTime = a.__t; } catch (e) {} })); await shot('', true); } }   // css animations stepped with the fake clock, so the film shows them at real speed
  await P((lv) => { const p = window.__phone.p; p.save.beaten = [0, 1, 2]; p.save.sg = [3, 3, 3]; p.save.stars = [2, 2, 2]; p.save.plays = 5; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2, wiper: 2, hot: 2, bee: 2, power: 2, blind: 2, jar: 2, bank: 2, porc: 2, sq: 2 }; p.startLevel(lv); }, +(process.env.LV || 1)); await page.clock.runFor(600);
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(500);
  await P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.zapNext = 1e9; p.porcNext = 1e9; p.jackNext = 1e9; p.toolOut = true; p.sy.cupOut = true; });
  // bugs and splats on the glass
  await P(() => { const p = window.__phone.p; [[-1.6, 2.6], [1.6, 3.0], [-1.8, -0.8], [1.5, 0.4], [0.3, 1.8]].forEach(([x, y], i) => p.addBug(false, false, undefined, { at: { x, y }, ci: [0, 7, 11, 3, 1][i] })); p.leaveSplat(-0.6, 0.9, 0x7cff4a); p.leaveSplat(1.0, -1.4, 0x7cff4a); });
  await page.clock.runFor(1200);
  if (!process.env.NOSQ) {
  await P(() => window.__phone.p.pickTool()); await run(600, 'sq-got'); await run(1200, 'sq-button');
  await P(() => window.__phone.p.sqFire());
  for (const t of [120, 200, 200, 250, 500]) await run(t, 'swipe' + t);
  } else { await P(() => { const p = window.__phone.p; p.pickTool(); p.sqFire(); }); await page.clock.runFor(1500); }
  // coffee
  await P(() => { const p = window.__phone.p; [[-1.9, 0.6], [1.7, 2.2], [2.0, -0.6], [-0.6, 3.4]].forEach(([x, y], i) => p.addBug(false, false, undefined, { at: { x, y }, ci: [3, 6, 0, 12][i] })); });
  await page.clock.runFor(1200);
  await P(() => window.__phone.p.drink());
  for (const t of (process.env.JT || '60,200,300,250,150,150,150,150,200,300,600').split(',').map(Number)) await run(t, 'joe' + t);
  console.log('errors', errors.slice(0, 5));
  await browser.close();
})();
