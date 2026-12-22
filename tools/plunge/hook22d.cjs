// first-minute hook: staged check of the built first run (cold open, giant squish, can't-miss, gold, one-hit big bug, win)
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/h/out3'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('?new' + (process.env.Q || ''), { page: (process.env.BASE || '') + '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: 7 });
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const shot = async (name) => { await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${String(n++).padStart(2, '0')}-${name}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); console.log(name, JSON.stringify(await P(() => { const p = window.__phone.p, d = p.debug(); return [d.phase, d.got, d.result, p.hkO && p.hkO.st, p.lesson, p.things.filter(k => k.kind === 'small' && k.pop === undefined).length, +p.ay.toFixed(2)]; }))); };
  await page.clock.runFor(1500); await page.waitForTimeout(3500); await page.clock.runFor(200); await shot('open');
  for (let i = 0; i < 40; i++) { await page.clock.runFor(150); const st = await P(() => { const o = window.__phone.p.hkO; return o ? o.st : -1; }); if (st === 1 && !global.a) { global.a = 1; await shot('bug-coming'); } if (st === 2 && !global.b) { global.b = 1; await page.clock.runFor(200); await shot('splat'); } if (st === 3 && !global.c) { global.c = 1; await page.clock.runFor(250); await shot('i-got-it'); } if (st === -1) break; }
  await page.clock.runFor(900); await shot('thumb');
  await P(() => { window.__phone.p.flickNow(0.2, 0.9); }); await page.clock.runFor(420); await shot('squish'); await page.clock.runFor(500); await shot('squish2'); await page.clock.runFor(1500); await shot('after');
  const kill = async () => { await P(() => { const p = window.__phone.p; const k = p.things.find(k => k.kind === 'small' && k.pop === undefined && k.born >= (k.fly || 0)); if (k) { if (p.got < 5) p.flickNow(Math.sign(k.x - p.ax) * 0.5 || 0.5, 0.3); else p.jumpTo(k.x, k.y); } }); await page.clock.runFor(1300); };
  for (let i = 0; i < 6; i++) await kill(); await shot('three-up');
  for (let i = 0; i < 6; i++) { await kill(); if (await P(() => window.__phone.p.things.some(k => k.gold))) break; } await page.clock.runFor(700); await shot('gold'); await P(() => { const p = window.__phone.p, k = p.things.find(k => k.gold); if (k) p.jumpTo(k.x, k.y); }); await page.clock.runFor(450); await shot('jackpot'); await page.clock.runFor(900);
  for (let i = 0; i < 14; i++) { await kill(); const d = await P(() => { const p = window.__phone.p; return [p.got, p.sy.bossPh, p.result]; }); console.log(JSON.stringify(d)); if (d[1] !== 'none' && !global.d) { global.d = 1; await page.clock.runFor(900); await shot('big-one'); } if (d[2]) break; }
  await page.clock.runFor(2500); await page.waitForTimeout(400); await shot('end');
  console.log(errors.slice(0, 5).join('\n'));
  await browser.close();
})();
