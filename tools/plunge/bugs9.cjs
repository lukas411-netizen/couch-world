// bug character pass pictures: every creature on the glass, then a burst and its splat. OUT=, DPR=, TAG=, GIF=1 (frames)
const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/b9'; fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'a';
(async () => {
  const { browser, page, errors } = await open('?sharp', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 5 });
  await page.clock.runFor(2500); await page.waitForTimeout(4000);
  const P = (f, a) => page.evaluate(f, a);
  const shot = async (name) => { await P(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${TAG}-${name}.png` }); console.log('shot', name); };
  const safe = () => P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.hl && (p.hl.next = 1e9); });
  await P((c) => { window.__CIS = c; }, process.env.CIS ? process.env.CIS.split(',').map(Number) : null); await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3]; p.save.plays = 9; p.save.seen = [0,1,2,3,4,5,6]; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(2); });
  await page.clock.runFor(400); await P(() => { for (const k of ['ready', 'hint', 'tut']) window.__phone.p.ui[k].style.display = 'none'; window.__phone.p.flickNow(0.2, 1.0); });
  await page.clock.runFor(500); await safe();
  await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.jumpTo(-2.6, -3.6); }); await page.clock.runFor(700); await safe();
  await P(() => { const p = window.__phone.p; const xs = [-2.1, 0, 2.1];
    const at = [[-2.2, 5.3], [0.1, 5.6], [2.2, 5.1], [-2.1, 2.7], [0.2, 3.0], [2.2, 2.6], [-0.4, 0.5]];
    at.forEach(([x, y], i) => { const k = p.addBug(false, false, undefined, { at: { x, y }, ci: (window.__CIS || [0,1,2,3,4,5,6])[i] }); if (k && k.swell !== undefined) { k.swell = undefined; if (k.ring) k.ring.visible = false; } });
    const b = p.addBug(false, false, 'bee', { at: { x: 1.9, y: 0.2 } }); if (b) { b.x = 1.9; b.y = 0.2; }
  }); await safe();
  await page.clock.runFor(1000); await shot('1-landing');
  await page.clock.runFor(1700); await safe(); await shot('2-on-glass');
  if (process.env.GIF) { for (let w = 0; w < 10; w++) { await page.clock.runFor(500); await P(() => window.__phone.p.things.forEach((k) => { if (k.sp === 'bee') k.tm = 0.5; })); } await safe(); for (let i = 0; i < +(process.env.GIF); i++) { await page.clock.runFor(80); await P(() => window.__phone.p.things.forEach((k) => { if (k.sp === 'bee') k.tm = 0.5; })); await page.screenshot({ path: `${OUT}/${TAG}-g${String(i).padStart(3, '0')}.png`, clip: { x: 0, y: 40, width: 390, height: 440 } }); } }
  // plunge three: the burst and what is left
  await P(() => { const p = window.__phone.p; const k = p.things.filter((k) => k.kind === 'small' && k.pop === undefined && k.ci === 0)[0] || p.things.find((k) => k.kind === 'small' && k.pop === undefined && !k.sp); p.jumpTo(k.x, k.y); }); if (process.env.GIF) { for (let w = 0; w < 10; w++) { await page.clock.runFor(500); await P(() => window.__phone.p.things.forEach((k) => { if (k.sp === 'bee') k.tm = 0.5; })); } await safe(); for (let i = 0; i < 14; i++) { await page.clock.runFor(60); await page.screenshot({ path: `${OUT}/${TAG}-p${String(i).padStart(3, '0')}.png`, clip: { x: 0, y: 40, width: 390, height: 440 } }); } } else await page.clock.runFor(430); await shot('3-burst'); await page.clock.runFor(250); await shot('3b-burst');
  await page.clock.runFor(600); await safe();
  await P(() => { const p = window.__phone.p; const k = p.things.filter((k) => k.kind === 'small' && k.pop === undefined && k.ci === 3)[0] || p.things.find((k) => k.kind === 'small' && k.pop === undefined && !k.sp); p.jumpTo(k.x, k.y); }); await page.clock.runFor(1100); await safe();
  await P(() => { const p = window.__phone.p; const k = p.things.filter((k) => k.kind === 'small' && k.pop === undefined && k.ci === 2)[0] || p.things.find((k) => k.kind === 'small' && k.pop === undefined && !k.sp); p.jumpTo(k.x, k.y); }); await page.clock.runFor(1300); await safe();
  await shot('4-splats');
  console.log(errors.slice(0, 8).join('\n') || 'no errors'); await browser.close();
})();
