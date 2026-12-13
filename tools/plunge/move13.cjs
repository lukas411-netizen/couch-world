// ?move test: crawlers, hoppers, runners, a full turn, and Bert the jackhammer weevil cracking the glass (3 goes = run over)
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/move13'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('?move', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const shot = async (name) => { await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.currentTime = 5000; a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${String(n++).padStart(2, '0')}-${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); };
  await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1]; p.save.sg = [3, 3]; p.save.stars = [3, 3]; p.save.plays = 3; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2, wiper: 2, hot: 2, bee: 2, power: 2, blind: 2, jar: 2, bank: 2, spider: 2, frog: 2, jack: 2 }; p.save.seen = Array.from({ length: 30 }, (_, i) => i); p.startLevel(1); }); await page.clock.runFor(600);
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(500);
  await P(() => { const p = window.__phone.p; for (const k of [...p.things]) { p.layer.remove(k.m); } p.things.length = 0; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.jackNext = 1e9;
    window.__b = [[-1.5, 2.2, 0], [1.5, 1.6, 7], [-1.4, -0.9, 10], [1.3, -1.6, 25]].map(([x, y, ci]) => p.addBug(false, false, undefined, { at: { x, y }, ci })); });
  await page.clock.runFor(1500); await page.waitForTimeout(200);
  console.log(await P(() => window.__b.map((k) => k && `${k.ci}:${k.gait}`).join(' ')));
  await P(() => { window.__b[1].gT = 0.01; window.__b[0].spin = 0.4; }); await page.clock.runFor(200); await shot('hop-and-turn');
  await P(() => { const j = window.__b[3].jk; j.ph = 'walk'; j.t = 0.01; }); await page.clock.runFor(500); await shot('bert-rears');
  await page.clock.runFor(600); await shot('bert-drills');
  for (let i = 0; i < 8 && !(await P(() => window.__phone.p.cracks)); i++) await page.clock.runFor(300); await page.clock.runFor(150); await shot('crack-1'); console.log('cracks', await P(() => window.__phone.p.cracks));
  // Dad lands next to the runner: it scuttles off
  await P(() => { const p = window.__phone.p, k = window.__b[2]; p.jumpTo(k.x + 1.6, k.y - 0.4); }); await page.clock.runFor(450); await shot('runner-scatters');
  await P(() => { const p = window.__phone.p; p.cracks = 2; const k = window.__b[3]; k.jk.ph = 'drill'; k.jk.t = 0.3; }); await page.clock.runFor(450); await shot('shatter');
  await page.clock.runFor(3500); await page.waitForTimeout(300); await shot('lose-card');
  console.log('errors', errors.slice(0, 5)); await browser.close();
})();
