// first-minute hook pictures: clean plates (overlay hidden) for the storyboard
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/h/out2'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page } = await open('?new', { page: (process.env.BASE || '') + '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a);
  const shot = async (name, clean = true) => { await page.evaluate((c) => { document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} }); document.getElementById('rd').style.visibility = c ? 'hidden' : ''; }, clean); await page.screenshot({ path: `${OUT}/${name}.png` }); await page.evaluate(() => { document.getElementById('rd').style.visibility = ''; document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} }); }); console.log(name); };
  const safe = () => P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.spawnT = 1e9; p.puffNext = 1e9; if (p.sy && p.sy.spr) p.sy.spr.next = 1e9; });
  const clear = () => P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; });
  await P(() => { const e = document.querySelector('.ht .skip, .htx, .ht'); if (e) e.click(); }); await page.clock.runFor(600);
  await P(() => { window.__phone.p.tapNow(0, 0); }); await page.clock.runFor(1200); await shot('a-hang');
  await P(() => { window.__phone.p.flickNow(0.9, 0.4); }); await page.clock.runFor(380); await shot('b-squish'); await page.clock.runFor(250); await shot('b-squish2');
  await safe(); await page.clock.runFor(1200); await clear(); await page.clock.runFor(500);
  await P(() => { const p = window.__phone.p; p.jumpTo(-1.2, -2.2); }); await page.clock.runFor(500);
  await P(() => { const p = window.__phone.p; [[-0.2, -0.4], [1.2, 1.1], [-1.0, 2.4]].forEach(([x, y], i) => p.addBug(false, false, undefined, { at: { x, y }, ci: [0, 1, 3][i] })); }); await page.clock.runFor(1600); await shot('c-three');
  await clear(); await page.clock.runFor(400);
  await P(() => { const p = window.__phone.p; p.got = 4; p.addGold(); }); await page.clock.runFor(1400); await shot('d-gold');
  await P(() => { const p = window.__phone.p; const k = p.things.find(k => k.gold); if (k) p.jumpTo(k.x, k.y); }); await page.clock.runFor(450); await shot('d-gold-got');
  await clear(); await page.clock.runFor(400);
  await P(() => { const p = window.__phone.p; p.bossStart(); }); await page.clock.runFor(2600); await shot('e-boss'); await shot('e-boss-hud', false);
  await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.sy.bossPh = 'dead'; p.run = 31; p.sy.gold = 3; window.__wb = p.addBug(false, false, undefined, { at: { x: 1.2, y: 2.4 }, ci: 0 }); }); await page.clock.runFor(1300);
  await P(() => { const p = window.__phone.p; p.got = 24; const k = window.__wb; p.jumpTo(k.x, k.y); }); await page.clock.runFor(3200); await page.waitForTimeout(400); await shot('f-win', false);
  await P(() => { window.__phone.p.tapNow(0, 0); }); await page.clock.runFor(900); await page.waitForTimeout(500); await page.clock.runFor(2500); await page.waitForTimeout(2200); await shot('g-map', false);
  await browser.close();
})();
