// near miss -> the sprite bug drops to the hood, sits, flies back. PORT= OUT= DPR= node tools/plunge/hood17.cjs
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/hood17'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('?sharp&hood', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 5 });
  await page.clock.runFor(2500); await page.waitForTimeout(4000);
  const P = (f, a) => page.evaluate(f, a);
  const shot = async (name) => { await P(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${name}.png` }); console.log('shot', name); };
  const safe = () => P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.hl && (p.hl.next = 1e9); });
  await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3]; p.save.plays = 9; p.save.seen = [0,1,2,3,4,5,6]; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(0); });
  const ci = await P(async () => { const p = window.__phone.p; await p.loadKind('doug2'); return p.crit.findIndex((s) => s.calm && s.calm.userData.key === 'doug2'); });
  await page.clock.runFor(400); await P(() => { for (const k of ['ready', 'hint', 'tut']) window.__phone.p.ui[k].style.display = 'none'; window.__phone.p.flickNow(0.2, 1.0); });
  await page.clock.runFor(500); await safe();
  await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.jumpTo(-2, -3.8); }); await page.clock.runFor(700); await safe();
  const fly = await P((c) => { const p = window.__phone.p; p.addBug(false, false, undefined, { at: { x: 0.6, y: 2.2 }, ci: c }); return p.things.find((k) => k.ci === c).fly; }, ci); await safe();
  await page.clock.runFor(fly * 1000 + 4200); await safe(); await shot('a-sitting');
  await P((c) => { const p = window.__phone.p; const k = p.things.find((k) => k.ci === c); p.jumpTo(k.x - 1.7, k.y - 0.9); }, ci); await page.clock.runFor(420); console.log(await P((c) => { const p = window.__phone.p, k = p.things.find((k) => k.ci === c); return JSON.stringify({ ax: p.ax, ay: p.ay, kx: k.x, ky: k.y, phase: p.phase, hd: !!k.hoodD }); }, ci)); await P((c) => { const p = window.__phone.p, k = p.things.find((k) => k.ci === c); if (!k.hoodD) p.hoodDrop(k.x - 1, k.y); }, ci);
  let at = 0; const to = async (ms, name) => { await page.clock.runFor(ms - at); at = ms; await safe(); await shot(name); console.log(await P((c) => { const k = window.__phone.p.things.find((k) => k.ci === c); return k ? JSON.stringify({ y: +k.y.toFixed(2), hd: k.hoodD && k.hoodD.ph }) : 'gone'; }, ci)); };
  await to(450, 'b-miss'); await to(800, 'c-falling'); await to(1600, 'd-on-hood'); await to(3200, 'e-on-hood2'); await to(4300, 'f-flying-up'); await to(6500, 'g-back');
  console.log(errors.slice(0, 8).join('\n') || 'no errors'); await browser.close();
})();
