// first-minute hook pictures: cold open plate (no Dad, one big bug smacked on the glass)
const { open } = require('../couch-round/lib.cjs');
const OUT = process.env.OUT || '/tmp/h/out2';
(async () => {
  const { browser, page } = await open('?new', { page: (process.env.BASE || '') + '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a);
  const shot = async (name) => { await page.evaluate(() => { document.getElementById('rd').style.visibility = 'hidden'; }); await page.screenshot({ path: `${OUT}/${name}.png` }); await page.evaluate(() => { document.getElementById('rd').style.visibility = ''; }); console.log(name); };
  await P(() => { const e = document.querySelector('.ht .skip, .htx, .ht'); if (e) e.click(); }); await page.clock.runFor(600);
  await P(() => { window.__phone.p.tapNow(0, 0); }); await page.clock.runFor(1200);
  await P(() => { window.__phone.p.flickNow(0.9, 0.4); }); await page.clock.runFor(900);
  await P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.spawnT = 1e9; p.puffNext = 1e9; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; }); await page.clock.runFor(700);
  await P(() => { const p = window.__phone.p; p.jumpTo(-1.3, -2.9); }); await page.clock.runFor(600);
  await P(() => { const p = window.__phone.p; const k = p.addBug(false, false, undefined, { at: { x: 0.25, y: 0.9 }, ci: 45 }); k.sc = 2.2; window.__k = k; }); await page.clock.runFor(1500); await P(() => { window.__k.sc = 2.2; }); await page.clock.runFor(200); await shot('h-cold');
  await browser.close();
})();
