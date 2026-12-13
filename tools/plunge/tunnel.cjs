// tunnel stop pictures. SCENE=base|gold|curve|power  OUT= TAG= LV= FR=ms,...
const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/tun'; fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 't', SCENE = process.env.SCENE || 'base', FR = (process.env.FR || '300').split(',').map(Number);
(async () => {
  const { browser, page, errors } = await open((process.env.NOSHARP ? '?x' : '?sharp') + (process.env.Q || ''), { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 5 });
  await page.clock.runFor(2500); await page.waitForTimeout(2000);
  const P = (f, a) => page.evaluate(f, a);
  const fast = (on) => P((on) => { const p = window.__phone.p; if (on) { p._r ??= p.render; p.render = () => {}; } else if (p._r) p.render = p._r; }, on);
  let last = 0; const frames = async () => { last = 0; for (const t of FR) { await page.clock.runFor(Math.max(1, t - last - 34)); await fast(false); await page.clock.runFor(34); last = t; await P(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${TAG}-${SCENE}-${String(t).padStart(4, '0')}.png` }); await P(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); await fast(true); console.log('shot', t, JSON.stringify(await P(() => { const q = window.__phone.p; return { dk: q.dk, lv: q.lv, got: q.got, ph: q.phase, wp: q.wp.phase }; }))); } };
  const safe = () => P(() => { const p = window.__phone.p; p.bugHit = () => {}; for (const k of p.things) if (k.kind === 'tox') k.pop = 0; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; });
  const lv = +(process.env.LV || 2);
  await P((lv) => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3]; p.save.plays = 9; p.save.seen = [0,1,2,3,4,5,6]; p.save.spare = 0; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(lv); }, lv);
  await page.clock.runFor(400); await P((t) => { const p = window.__phone.p; if (t) p.tunnel(true); for (const k of ['ready', 'hint', 'tut']) p.ui[k].style.display = 'none'; p.flickNow(0.2, 1.0); }, !process.env.NOTUN);
  await page.clock.runFor(500); await safe(); await fast(true);
  await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.jumpTo(-0.6, -1.2); });
  await page.clock.runFor(700); await safe();
  const add = (list) => P((list) => { const p = window.__phone.p; for (const [x, y, ci, gold] of list) { const k = p.addBug(false, false, undefined, { at: { x, y }, ci, gold: !!gold }); if (k && k.swell !== undefined) { k.swell = undefined; if (k.ring) k.ring.visible = false; } if (k && gold) k.tm = 99; } }, list);
  if (SCENE !== 'none') await add([[-2.3, 4.4, 0], [1.9, 3.9, 3], [-1.6, 1.6, 9], [2.2, 0.6, 12, 1], [0.4, 5.6, 14], [-2.4, -2.4, 7], [2.0, -3.0, 1]]);
  await page.clock.runFor(1600); await safe();
  if (SCENE === 'curve') await P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.sw.next = p.time; p.drag = { id: 7, x: 200, y: 400, cx: 200, cy: 400, t0: performance.now() - 500 }; });
  if (SCENE === 'black') await P(() => { const p = window.__phone.p; p.got = Math.ceil(p.debug().got + 0) ; p.got = 24; });
  if (SCENE === 'wiper') await P(() => { const p = window.__phone.p; p.wp.next = p.time; p.wipe = () => {}; });
  if (SCENE === 'win') await P(() => { const p = window.__phone.p; p.got = 999; p.win(); });
  if (SCENE === 'power') await P(() => { const p = window.__phone.p; p.pw = 99; p.power(); });
  await frames();
  console.log(errors.slice(0, 8).join('\n') || 'no errors'); await browser.close();
})();
