// screenshots of the game to build the goo belly option pictures on: map, start card, in play with a golden bug
const { open } = require('../couch-round/lib.cjs'); const fs = require('fs');
const OUT = process.env.OUT || '/tmp/bellyg'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(4000); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a);
  const shot = async (name) => { await P(() => document.getAnimations().forEach((a) => { try { a.currentTime = 120; a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${name}.png` }); await P(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); console.log(name); };
  await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1]; p.save.sg = [3, 2]; p.save.stars = [3, 2]; p.save.plays = 6; p.save.bugs = 62; p.save.seen = Array.from({ length: 40 }, (_, i) => i); p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2, wiper: 2, hot: 2, bee: 2, power: 2, blind: 2, jar: 2, bank: 2, porc: 2, jack: 2 }; p.showMap(); });
  if (!process.env.PLAY) { await page.clock.runFor(2500); await page.waitForTimeout(500); await shot('map'); }
  await P(() => window.__phone.p.startLevel(1)); await page.clock.runFor(900); if (!process.env.PLAY) { await page.waitForTimeout(500); await shot('ready'); }
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(500);
  await P((ga) => { const p = window.__phone.p; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.zapNext = 1e9; [[-1.6, 2.6], [1.7, 3.0], [-1.8, -1.2], [1.6, -0.2]].forEach(([x, y], i) => p.addBug(false, false, undefined, { at: { x, y }, ci: [0, 7, 11, 3][i] })); if (ga) { const k = p.addBug(false, false, undefined, { gold: true, ci: 0, at: { x: 0, y: 3.3 } }); k.gold = true; k.tm = 99; } else p.addGold(); }, !!process.env.GOLDAT);
  await page.clock.runFor(1600); await page.waitForTimeout(400); await shot('play');
  console.log(await P(() => { const g = window.__phone.p.things.find((k) => k.gold); return g ? [g.x, g.y] : null; }));
  console.log('errors', errors.slice(0, 5)); await browser.close();
})();
