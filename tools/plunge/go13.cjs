// the big green GO (2026-12-13): ready card, lose card straight away, tap anywhere = go, win card, map
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/go13'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: +(process.env.W || 390), h: +(process.env.H || 844), clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const st = () => P(() => { const p = window.__phone.p, d = p.debug(); return [d.phase, d.result, d.map, document.querySelector('#rd .gobig').className]; });
  const shot = async (name) => { await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.currentTime = 5000; a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${String(n++).padStart(2, '0')}-${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); console.log(name, JSON.stringify(await st())); };
  const safe = () => P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; });
  await P(() => { const p = window.__phone.p; p.save.beaten = [0]; p.save.sg = [3]; p.save.stars = [2]; p.save.plays = 3; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2 }; p.startLevel(1); }); await page.clock.runFor(600);
  await shot('ready');
  // GO on the ready card starts the stop
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(500); console.log('after GO', JSON.stringify(await st()));
  await page.clock.runFor(800);
  await P(() => { const p = window.__phone.p; p.lives = 1; p.save.spare = 0; p.run = 9; p.got = 9; p.knock('Right in the flannel.', 4, 'bug'); }); await page.clock.runFor(1600); await page.waitForTimeout(200);
  await shot('lose-right-away');
  // a tap anywhere (top of the screen) goes straight back in
  await page.mouse.click(80, 120); await page.clock.runFor(300); console.log('tap anywhere', JSON.stringify(await st()));
  await page.mouse.click(200, 400); await page.clock.runFor(600);
  await P(() => { const p = window.__phone.p; p.lives = 1; p.save.spare = 0; p.run = 3; p.got = 3; p.letGo(); }); await page.clock.runFor(4500); await page.waitForTimeout(300);
  await shot('lose-all-played');
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(300); console.log('GO on lose', JSON.stringify(await st()));
  // win
  await page.mouse.click(200, 400); await page.clock.runFor(600); await safe();
  await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.sy.bossPh = 'dead'; p.run = 31; p.sy.gold = 3; p.sy.big = 2; window.__wb = p.addBug(false, false, undefined, { at: { x: 1.2, y: 2.4 }, ci: 0 }); }); await page.clock.runFor(1300);
  await P(() => { const p = window.__phone.p; p.got = 38; const k = window.__wb; p.jumpTo(k.x, k.y); }); await page.clock.runFor(3400); await page.waitForTimeout(400);
  await shot('win');
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(2600); await page.waitForTimeout(2000);
  await shot('map');
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(600); console.log('GO on map', JSON.stringify(await st()));
  await shot('ready-from-map');
  console.log('errors', errors.slice(0, 5));
  await browser.close();
})();
