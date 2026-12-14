// ?hail2 (2026-12-14): pictures of the new hailstorm. SCENE=hide (bugs run under Dad, he bails late, the ice gets them) | early (he bails too soon) | rock (the ice rock lands, slides, Dad smashes it)
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/h2'; fs.mkdirSync(OUT, { recursive: true }); const SC = process.env.SCENE || 'hide';
(async () => {
  const { browser, page, errors } = await open('?hail2', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 5 });
  await page.clock.runFor(2500); await page.waitForTimeout(4000); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const st = () => P(() => { const p = window.__phone.p, d = p.debug(), h = p.hl; return [d.phase, d.result, d.got, h.phase, p.wv.st, p.wv.i, h.ice, h.dots.length, h.rocks.length]; });
  const shot = async (name) => { await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.currentTime = 120; a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${SC}-${String(n++).padStart(2, '0')}-${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); console.log(name, JSON.stringify(await st())); };
  await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3]; p.save.stars = [2, 2, 2, 2]; p.save.plays = 3; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(3); }); await page.clock.runFor(600);
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(500);
  await P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.sw.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.porcNext = 1e9; p.hl.t = -1e9; for (const k of p.things) if (k.kind === 'small') k.pop = 0; });
  const run = async (t, name) => { const t0 = await P(() => window.__phone.p.time); for (let i = 0; i < 300 && (await P(() => window.__phone.p.time)) - t0 < t / 1000; i++) await page.clock.runFor(50); await page.waitForTimeout(100); if (name) await shot(name); };
  await run(900);
  // Dad on a bug in the middle, bugs round him
  await P(() => { const p = window.__phone.p; p.addBug(true, false, undefined, { at: { x: 0, y: 0.5 }, ci: 0 }); });
  await run(700); await P(() => { const p = window.__phone.p, k = p.things.find((q) => q.kind === 'small' && p.live(q)); p.jumpTo(k.x, k.y); }); await run(900);
  
  await P(() => { const p = window.__phone.p; [[-2.6, 1.8], [2.4, 2.4], [-2.2, -1.6], [2.5, -1.2], [0.4, 3.4]].forEach(([x, y], i) => p.addBug(true, false, undefined, { at: { x: p.ax + x, y: p.ay + y - 0.5 }, ci: [1, 3, 6, 11, 12][i] })); });
  await run(1100, 'bugs-round-dad');
  await P((rk) => { const p = window.__phone.p; p.hl.t = 0; p.hl.gap = 0; p.hl.phase = 'calm'; p.wv.st = 'swarm'; p.wv.i = rk ? 1 : 0; p.wv.t = 0; }, SC === 'rock'); await run(150, 'red-dot-on-dad');
  await run(SC === 'early' ? 450 : 700, 'they-hide');
  const me = await P(() => { const d = window.__phone.p.hl.dots.find((q) => q.me); return d ? d.at : 0; });
  const leave = SC === 'early' ? 0 : Math.max(0, me - 1.15 - 0.4);
  await run(leave * 1000, 'hiding-under-dad');
  await P(() => { const p = window.__phone.p, far = { x: p.ax > 0 ? -2.6 : 2.6, y: p.ay - 3.2 }; p.addBug(true, false, undefined, { at: far, ci: 0 }); });
  await run(250); await P(() => { const p = window.__phone.p, s = p.hl.safe; p.jumpTo(s.x, s.y); });
  await run(250, 'bails'); await run(400, 'ice-lands'); await run(300, 'iced'); await run(700, 'combo');
  if (SC === 'rock') { await P(() => { const p = window.__phone.p; p.hl.gap = 1e9; p.wv.st = 'flow'; p.wv.i = 3; }); await run(300); await P(() => { const p = window.__phone.p, r = p.hl.rocks[0]; if (r) { const x = r.x > 0 ? -2.6 : 2.6; p.addBug(true, false, undefined, { at: { x, y: -1 }, ci: 0 }); } }); await run(300); await P(() => { const p = window.__phone.p, r = p.hl.rocks[0]; if (r) p.jumpTo(r.x > 0 ? -2.6 : 2.6, -1); }); await run(1000, 'rock-sits'); await run(1500, 'rock-slides'); await P(() => { const p = window.__phone.p, r = p.hl.rocks[0]; if (r) { [[-1.5, 0.6], [1.6, 0.2], [0.2, -1.6]].forEach(([x, y], i) => p.addBug(true, false, undefined, { at: { x: r.x + x, y: r.y + y }, ci: [3, 6, 12][i] })); } }); await run(900, 'bugs-by-rock'); await P(() => { const p = window.__phone.p, r = p.hl.rocks[0]; if (r) p.jumpTo(r.x, r.y); }); for (const t of [200, 120, 150, 300, 600]) await run(t, 'smash'); }
  console.log('errors', errors.slice(0, 5));
  await browser.close();
})();
