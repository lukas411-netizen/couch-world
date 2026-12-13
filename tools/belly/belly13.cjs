// goo bellies in the game: first catch = big moment (game holds), repeat = quick zip, then the glovebox on the map
const { open } = require('../couch-round/lib.cjs'); const fs = require('fs');
const OUT = process.env.OUT || '/tmp/belly13'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('?zap&porc&move', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(4000); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a);
  const shot = async (name, at = 5000) => { await P((at) => document.getAnimations().forEach((a) => { try { a.currentTime = at; a.pause(); } catch (e) {} }), at); await page.screenshot({ path: `${OUT}/${name}.png` }); await P(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); console.log(name, await P(() => [window.__phone.p.gbHold.toFixed(2), JSON.stringify(window.__phone.p.save.belly)])); };
  await P(() => { const p = window.__phone.p; localStorage.clear(); p.save.belly = {}; p.save.beaten = [0]; p.save.sg = [3]; p.save.stars = [2]; p.save.plays = 3; p.save.seen = Array.from({ length: 40 }, (_, i) => i); p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2, wiper: 2, hot: 2, bee: 2, power: 2, blind: 2, jar: 2, bank: 2, porc: 2, jack: 2, zap: 2 }; p.startLevel(1); });
  await page.clock.runFor(600); await page.click('#rd .gobig', { force: true }); await page.clock.runFor(500);
  await P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.zapNext = 1e9; p.porcNext = 1e9; p.jackNext = 1e9; [[-1.6, 2.6], [1.7, 3.0], [-1.8, -1.2], [1.6, -0.2]].forEach(([x, y], i) => p.addBug(false, false, undefined, { at: { x, y }, ci: [0, 7, 11, 3][i] })); const k = p.addBug(false, false, undefined, { gold: true, ci: 0, at: { x: 0, y: 3.3 } }); k.gold = true; k.tm = 99; });
  await page.clock.runFor(1400);
  const catchIt = (key) => P((key) => { const p = window.__phone.p, k = key === 'gold' ? p.things.find((q) => q.gold && q.pop === undefined) : p.things.find((q) => q.kind === 'small' && q.pop === undefined); k.pop = 0; p.bellyGet(key, k); }, key);
  await catchIt('gold');
  for (const [t, at] of [[100, 250], [500, 700], [1100, 5000]]) { await page.clock.runFor(t); await page.waitForTimeout(200); await shot('big' + t, at); }
  await page.clock.runFor(600); await page.waitForTimeout(200); await shot('fly', 5000);
  await page.clock.runFor(500); await page.waitForTimeout(200); await shot('chip', 300);
  await page.clock.runFor(2500);
  await P(() => { const p = window.__phone.p, k = p.addBug(false, false, undefined, { gold: true, ci: 0, at: { x: 1.2, y: 1.0 } }); k.gold = true; k.tm = 99; }); await page.clock.runFor(1200);
  await catchIt('gold'); await page.clock.runFor(150); await page.waitForTimeout(200); await shot('zip', 120);
  await page.clock.runFor(900); await page.waitForTimeout(200); await shot('zipchip', 300);
  await catchIt('zap'); await page.clock.runFor(1100); await page.waitForTimeout(200); await shot('rod', 5000);
  await page.clock.runFor(3000);
  await P(() => { const p = window.__phone.p; p.save.belly.porc = 0; p.showMap(); }); await page.clock.runFor(2000); await page.waitForTimeout(300); await shot('map', 400);
  await page.click('#rd .map .gbx', { force: true }); await page.clock.runFor(500); await page.waitForTimeout(300); await shot('glovebox', 5000);
  await page.click('#rd .gbo .bl[data-i="0"]', { force: true }); await page.clock.runFor(200); await shot('tapgold', 5000);
  await page.click('#rd .gbo .bl[data-i="1"]', { force: true }); await page.clock.runFor(200); await shot('tapbert', 5000);
  console.log('errors', errors.slice(0, 5)); await browser.close();
})();
