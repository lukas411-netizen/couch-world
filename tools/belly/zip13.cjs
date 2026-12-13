// no-hold belly catch: spin + fly to the glovebox while play goes on, then the end card row
const { open } = require('../couch-round/lib.cjs'); const fs = require('fs');
const OUT = process.env.OUT || '/tmp/zip13'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3000);
  const P = (f, a) => page.evaluate(f, a);
  const shot = async (name, freeze = true) => { if (freeze) await P(() => document.getAnimations().forEach((a) => { try { if (!a.effect?.target?.classList?.contains('gbz')) a.currentTime = 5000; a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${name}.png` }); await P(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); console.log(name); };
  await P(() => { const p = window.__phone.p; p.save.belly = {}; p.save.beaten = [0]; p.save.plays = 3; p.save.seen = Array.from({ length: 40 }, (_, i) => i); p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(1); });
  await page.clock.runFor(600); await page.click('#rd .gobig', { force: true }); await page.clock.runFor(500);
  await P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.wp.next = 1e9; p.spawnT = 1e9; const k = p.addBug(false, false, undefined, { gold: true, ci: 0, at: { x: 0.5, y: 3 } }); k.gold = true; k.tm = 99; });
  await page.clock.runFor(1300);
  await P(() => { const p = window.__phone.p, k = p.things.find((q) => q.gold); k.pop = 0; p.bellyGet('gold', k); });
  for (const t of [0.3, 0.5, 0.8]) { await P((t) => document.querySelectorAll('.gbz').forEach((e) => e.getAnimations().forEach((a) => { a.currentTime = t * 1150; })), t); await shot('zip' + t); }
  await page.clock.runFor(1300); await page.waitForTimeout(200); await shot('chip');
  await P(() => { const p = window.__phone.p; p.result = 'win'; p.end(); p.ui.over.classList.add('on', 'win'); }); await page.clock.runFor(800); await page.waitForTimeout(300); await shot('card');
  console.log('errors', errors.slice(0, 4)); await browser.close();
})();
