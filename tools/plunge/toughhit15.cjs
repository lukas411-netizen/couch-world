// 2026-12-15 a bug that takes more than one hit (Bert the jackhammer weevil, a boss): frames from the plunge on, to see the cup vs the bug
// env OUT (/tmp/tough15), WHO (bert|boss), DPR (1), Q, FR (frame times in ms after the plunge lands, "0,60,120,200,320,480")
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/tough15'; fs.mkdirSync(OUT, { recursive: true });
const WHO = process.env.WHO || 'bert', FR = (process.env.FR || '0,60,120,200,320,480').split(',').map(Number);
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html' + (process.env.Q || ''), ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a);
  await P(() => { const p = window.__phone.p; p.__render = p.render; });
  const run = async (ms) => { await P(() => { window.__phone.p.render = () => {}; }); await page.clock.runFor(ms); await P(() => { const p = window.__phone.p; p.render = p.__render; p.render(); }); };
  const shot = async (name) => { await P(() => document.getAnimations().forEach((a) => { try { a.currentTime = 5000; a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${name}.png`, clip: { x: 0, y: 150, width: 390, height: 520 } }); await P(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); };
  const lv = WHO === 'boss' ? 0 : 2;
  await P((lv) => { const p = window.__phone.p; p.save.beaten = [0, 1, 2].slice(0, lv); p.save.plays = 9; p.save.taught = new Proxy({}, { get: () => 9 }); p.save.seen = Array.from({ length: 40 }, (_, i) => i); p.startLevel(lv); }, lv);
  await page.waitForTimeout(3000); await run(600); await P(() => window.__phone.p.goPress()); await run(900);
  await P(() => { const p = window.__phone.p; for (const k of [...p.things]) p.layer.remove(k.m); p.things.length = 0; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.jackNext = 1e9; if (p.sy.spr) p.sy.spr.next = 1e9; });
  if (WHO === 'boss') {
    await P(() => { const p = window.__phone.p, v = window.__phone.p.constructor; p.got = 24 - 3; p.bossStart ? p.bossStart() : null; });
    for (let i = 0; i < 40; i++) { await run(250); const ph = await P(() => window.__phone.p.sy.bossPh); if (ph === 'on' || ph === 'land' || ph === 'sit') break; }
    await P(() => { const p = window.__phone.p; window.__k = p.things.find((k) => k.boss !== undefined); });
  } else {
    await P(() => { const p = window.__phone.p; window.__k = p.addBug(false, false, undefined, { at: { x: 0.6, y: -0.2 }, ci: 25 }); });
    await run(1400);
  }
  console.log('bug', await P(() => { const k = window.__k; return k ? `${k.x.toFixed(2)},${k.y.toFixed(2)} boss ${k.boss} gait ${k.gait}` : 'none'; }));
  await P(() => { const p = window.__phone.p, k = window.__k; p.jumpTo(k.x, k.y); });
  for (let i = 0; i < 30; i++) { await run(30); const h = await P(() => { const k = window.__k; return (k.jhp ?? 3) < 3 || (k.boss !== undefined && window.__phone.p.sy.bossPh === 'leave') || window.__phone.p.phase === 'hang'; }); if (h) break; }
  let t = 0; for (const f of FR) { await run(Math.max(1, f - t)); t = f; await shot(`${WHO}-${String(f).padStart(4, '0')}`); }
  console.log('errors', errors.slice(0, 4)); await browser.close();
})();
