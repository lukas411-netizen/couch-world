// Bert, quicker: when each crack lands after he hits the glass, and three stomps to squash him
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/bert13'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('?move', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const shot = async (name) => { await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.currentTime = 5000; a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${String(n++).padStart(2, '0')}-${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); };
  await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1]; p.save.sg = [3, 3]; p.save.stars = [3, 3]; p.save.plays = 3; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2, wiper: 2, hot: 2, bee: 2, power: 2, blind: 2, jar: 2, bank: 2, spider: 2, frog: 2, jack: 2 }; p.save.seen = Array.from({ length: 30 }, (_, i) => i); p.startLevel(1); }); await page.clock.runFor(600);
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(500);
  const clear = () => P(() => { const p = window.__phone.p; for (const k of [...p.things]) p.layer.remove(k.m); p.things.length = 0; p.cracks = 0; for (const m of [...p.marks]) p.layer.remove(m.m); p.marks.length = 0; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.jackNext = 1e9; });
  // 1: leave him alone, log when each crack lands (game seconds since he hit the glass)
  await clear(); await P(() => { const p = window.__phone.p; window.__k = p.addBug(false, false, undefined, { at: { x: 1.2, y: -0.6 }, ci: 25 }); });
  const log = []; let last = 0;
  for (let i = 0; i < 60; i++) { await page.clock.runFor(200); const r = await P(() => { const p = window.__phone.p, k = window.__k; return [p.cracks, k.born - (k.fly || 0), p.cause]; }); if (r[0] !== last) { last = r[0]; log.push(`crack ${r[0]} at ${r[1].toFixed(2)} s`); if (r[0] === 1) await shot('crack-1'); } if (r[0] >= 3) break; }
  console.log(log.join(', '));
  // 2: stomp him three times
  await page.click('#rd .gobig', { force: true }).catch(() => {}); await P(() => { const p = window.__phone.p; p.startLevel(1); }); await page.clock.runFor(600); await page.click('#rd .gobig', { force: true }); await page.clock.runFor(500);
  await clear(); await P(() => { const p = window.__phone.p; window.__k = p.addBug(false, false, undefined, { at: { x: 1.2, y: -0.6 }, ci: 25 }); }); await page.clock.runFor(1200);
  for (let s = 0; s < 3; s++) {
    await P(() => { const p = window.__phone.p, k = window.__k; p.jumpTo(k.x, k.y); }); await page.clock.runFor(420);
    console.log('stomp', s + 1, await P(() => { const k = window.__k; return `hp ${k.jhp} pop ${k.pop !== undefined} cracks ${window.__phone.p.cracks}`; }));
    await page.clock.runFor(250); await shot('stomp-' + (s + 1)); await page.clock.runFor(400);
  }
  console.log('errors', errors.slice(0, 5)); await browser.close();
})();
