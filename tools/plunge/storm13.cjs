// ?storm (2026-12-13): Gail the storm spider drops on her silk in the tunnel, the blue ring locks on, the web flies; a hit = stuck 2 s
// SCENE=web (default: drop, aim, web hits, stuck, free) | wiper (webbed when the wiper comes) | curve (webbed through a curve) | miss (Dad hops away)
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/storm13'; fs.mkdirSync(OUT, { recursive: true }); const SC = process.env.SCENE || 'web';
(async () => {
  const { browser, page, errors } = await open('?storm', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(4000); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const st = () => P(() => { const p = window.__phone.p, d = p.debug(), g = p.things.find((k) => k.ss); return [d.phase, d.result, +p.webStick.toFixed(2), g ? [g.ss.ph, +g.x.toFixed(2), +g.y.toFixed(2), g.ss.shots] : '-', p.shots.length, d.lv]; });
  const shot = async (name) => { await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.currentTime = 120; a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${SC}-${String(n++).padStart(2, '0')}-${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); console.log(name, JSON.stringify(await st())); };
  await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3]; p.save.stars = [2, 2, 2, 2]; p.save.plays = 3; p.save.taught = { grip: 2, red: 2, gold: 2, puff: 2, splat: 2, coffee: 2, wiper: 2, hot: 2, bee: 2, power: 2, blind: 2, jar: 2, bank: 2, porc: 2, dark: 2, swerve: 2 }; p.startLevel(4); }); await page.clock.runFor(600);
  await page.click('#rd .gobig', { force: true }); await page.clock.runFor(500);
  await P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.stormNext = 1e9; p.dk && (p.dk.blackAt = 1e9); });
  await P(() => { const p = window.__phone.p; [[-1.7, 2.6], [1.8, -2.2], [-1.9, -1.4]].forEach(([x, y], i) => p.addBug(false, false, undefined, { at: { x, y }, ci: [17, 18, 20][i] })); p.stormNext = 0; });
  const run = async (t, name) => { const t0 = await P(() => window.__phone.p.time); for (let i = 0; i < 200 && (await P(() => window.__phone.p.time)) - t0 < t / 1000; i++) await page.clock.runFor(50); await page.waitForTimeout(150); if (name) await shot(name); };
  await run(300, 'drop'); await run(600, 'landed'); await run(900, 'hang');
  if (SC === 'wiper') await P(() => { const p = window.__phone.p; p.wp.next = p.time + 1.0; });
  if (SC === 'curve') await P(() => { const p = window.__phone.p; p.sw.next = p.time + 0.9; });
  if (SC === 'plunge') { await P(() => { const p = window.__phone.p, k = p.things.find((q) => q.ss); p.jumpTo(k.x, k.y); }); for (const t of [60, 120, 200, 300, 500]) await run(t, 'plunge'); console.log('errors', errors.slice(0, 5)); await browser.close(); return; }
  await run(300, 'aim-follow'); await run(350, 'aim-locked');
  if (SC === 'miss') await P(() => { const p = window.__phone.p, k = p.things.find((q) => q.kind === 'small' && !q.ss && p.live(q)); p.jumpTo(k.x, k.y); });
  await run(220, 'web-flying'); await run(330, SC === 'miss' ? 'missed' : 'webbed');
  await run(80, 'wobble'); await run(150, 'settle'); await P(() => window.__phone.p.tapAt(200, 300)); await run(60, 'tap-stuck');
  for (const t of [500, 500, 500, 500]) await run(t, 'later');
  console.log('errors', errors.slice(0, 5));
  await browser.close();
})();
