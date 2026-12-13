const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: 3 });
  await page.clock.runFor(2500); await page.waitForTimeout(3000);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const shot = async (name) => { await page.screenshot({ path: `/tmp/r2/${String(n++).padStart(2, '0')}-${name}.png` }); console.log(name, JSON.stringify(await P(() => { const p = window.__phone.p, d = p.debug(); return [d.phase, d.got, d.lives, p.hl.phase, p.hl.dots.length, Object.keys(p.sp3).map(k => p.sp3[k].calm ? 1 : 0).join('')]; }))); };
  // level 1: an aimed bug, feet first, knocks him off
  await P(() => { window.__phone.p.startLevel(0); }); await page.clock.runFor(400);
  await P(() => { const p = window.__phone.p; const k = p.things[0]; p.flickNow((k.x - p.ax) * 0.5, (k.y - p.ay) * 0.5); }); await page.clock.runFor(500);
  await P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.spawnT = 1e9; p.addBug(false, false, undefined, { aim: true, ci: 1 }); }); await page.clock.runFor(600); await shot('incoming');
  await page.clock.runFor(350); await shot('incoming2'); await page.clock.runFor(190); await shot('feet'); await page.clock.runFor(110); await shot('face'); await page.clock.runFor(500); await shot('knocked');
  await P(() => { const p = window.__phone.p; p.jumpTo(-1.5, 2.5); }); await page.clock.runFor(500);
  for (const ci of [1, 2, 3, 0]) { await P((ci) => { const p = window.__phone.p; p.gripMax = 1e9; p.addBug(false, false, undefined, { ci, at: { x: [-2, 0, 2, 0][ci], y: [0, 1.5, 0, -2][ci] } }); }, ci); }
  await page.clock.runFor(1300); await shot('four');
  for (const i of [0, 1, 2, 3]) { await P(() => { const p = window.__phone.p; p.gripMax = 1e9; const k = p.things.find(t => t.kind === 'small' && t.pop === undefined && t.born > 1); if (k) p.jumpTo(k.x, k.y); }); await page.clock.runFor(380); if (i % 2 === 0) await shot('squish' + i); await page.clock.runFor(200); }
  await shot('splats');
  // hail
  await P(() => { const p = window.__phone.p; p.startLevel(3); }); await page.clock.runFor(400); await shot('hailready');
  await P(() => { const p = window.__phone.p; p.auto = true; p.flickNow(0.2, 1.5); });
  for (let i = 0; i < 9; i++) { await page.clock.runFor(1100); await shot('hail' + i); }
  // stop 3: the 3D bee, spider, frog
  await P(() => { const p = window.__phone.p; p.auto = false; p.startLevel(2); }); await page.clock.runFor(300);
  await P(() => { const p = window.__phone.p; p.flickNow(0.2, 1.5); }); await page.clock.runFor(500);
  await P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.spawnT = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.addBug(false, false, 'bee', { at: { x: -2, y: 3 } }); p.addBug(false, false, 'spider', { at: { x: 1.8, y: -1 } }); p.addBug(false, false, 'frog'); }); await page.clock.runFor(1500); await shot('sp3');
  await page.clock.runFor(1700); await shot('sp3b');
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
