// game feel pass pictures. SCENE=streak|blast|power|curve|hold|lose|win  OUT= TAG= PORT= LV=  frames at FR=ms,... after the trigger
const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/feel'; fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'a', SCENE = process.env.SCENE || 'streak', FR = (process.env.FR || '60,300').split(',').map(Number);
(async () => {
  const { browser, page, errors } = await open('?sharp' + (process.env.Q || ''), { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 5 });
  await page.clock.runFor(2500); await page.waitForTimeout(2000);
  const P = (f, a) => page.evaluate(f, a);
  const fast = (on) => P((on) => { const p = window.__phone.p; if (on) { p._r ??= p.render; p.render = () => {}; } else if (p._r) p.render = p._r; }, on);
  let last = 0; const frames = async () => { last = 0; for (const t of FR) { await page.clock.runFor(t - last - 34); await fast(false); await page.clock.runFor(34); last = t; await P(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} })); await page.screenshot({ path: `${OUT}/${TAG}-${SCENE}-${String(t).padStart(4, '0')}.png` }); await P(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); await fast(true); console.log('shot', t, JSON.stringify(await P(() => { const q = window.__phone.p, d = q.debug(); delete d.save; d.sw = q.sw.phase + ':' + q.sw.t.toFixed(2) + ':' + q.sw.held.toFixed(2); d.cause = q.cause; d.drag = !!q.drag; d.grip = q.grip.toFixed(2); d.lit = q.sy.lit; d.sg = q.save.sg[q.lv]; return d; }))); } };
  const safe = () => P(() => { const p = window.__phone.p; p.bugHit = () => {}; for (const k of p.things) if (k.kind === 'tox') k.pop = 0; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; });
  const lv = +(process.env.LV || 1);
  await P((lv) => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3]; p.save.plays = 9; p.save.seen = [0,1,2,3,4,5,6]; p.save.spare = 0; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(lv); }, lv);
  await page.clock.runFor(400); await P(() => { for (const k of ['ready', 'hint', 'tut']) window.__phone.p.ui[k].style.display = 'none'; window.__phone.p.flickNow(0.2, 1.0); });
  await page.clock.runFor(500); await safe(); if (!process.env.SLOW) await fast(true);
  await P(() => { const p = window.__phone.p; for (const k of p.things) if (k.kind !== 'wide') k.pop = 0; p.jumpTo(-1.0, -2.0); });
  await page.clock.runFor(700); await safe();
  const add = (list) => P((list) => { const p = window.__phone.p; for (const [x, y, ci] of list) { const k = p.addBug(false, false, undefined, { at: { x, y }, ci }); if (k && k.swell !== undefined) { k.swell = undefined; if (k.ring) k.ring.visible = false; } } }, list);
  const plunge = (ci) => P((ci) => { const q = window.__phone.p; const info = [q.phase, q.cause, q.chain, q.pts, q.things.filter((k) => k.kind === 'small' && k.pop === undefined).length].join(' '); const p = window.__phone.p; const ks = p.things.filter((k) => k.kind === 'small' && k.pop === undefined && p.live(k) && (ci === undefined || k.ci === ci)); const k = ks.sort((a, b) => Math.hypot(a.x - p.ax, a.y - p.ay) - Math.hypot(b.x - p.ax, b.y - p.ay))[0]; if (k) p.jumpTo(k.x, k.y); return info; }, ci).then((i) => console.log('plunge', i));
  const grid = (cis) => cis.map((ci, i) => [-2.2 + (i % 4) * 1.45, 4.6 - Math.floor(i / 4) * 2.0, ci]);
  if (SCENE === 'streak') { for (let r = 0; r < 3; r++) { await add(grid([0, 3, 1, 0, 3, 1, 0, 3].map((c, i) => [0, 3, 1][(i + r) % 3]))); await page.clock.runFor(1600); await safe(); for (let i = 0; i < 4; i++) { await plunge(); await page.clock.runFor(520); await safe(); } } }
  if (SCENE === 'blast') { await add(grid([2, 0, 2, 3, 0, 2, 3, 0])); await page.clock.runFor(1600); await safe(); await plunge(0); await page.clock.runFor(520); await plunge(0); await page.clock.runFor(520); await safe();
    if (process.env.THIRD) { await plunge(0); } }
  if (SCENE === 'power') { await add(grid([0, 3, 1, 0, 3, 1])); await page.clock.runFor(1600); await safe(); await P(() => { const p = window.__phone.p; p.pw = 99; p.power(); }); }
  if (SCENE === 'curve' || SCENE === 'hold') { await add(grid([0, 3, 1])); await page.clock.runFor(1600); await P((hold) => { const p = window.__phone.p; p.gripMax = 1.2; p.grip = -0.6; p.lives = 1; p.sw.next = p.time; if (hold) { const r = p.el.getBoundingClientRect(); p.drag = { id: 7, x: 200, y: 400, cx: 200, cy: 400, t0: performance.now() - 500 }; } }, SCENE === 'hold'); }
  if (SCENE === 'lose') { await P((W) => { const p = window.__phone.p; p.lives = 1; p.save.spare = 0; p.gripMax = W ? 1e9 : 1.2; p.chain = 7; p.setChain(); p.run = 12; p.wp.next = p.time; }, !!process.env.WIPE); }
  if (SCENE === 'coffee') { await add(grid([0, 3, 1, 0, 3, 1, 0, 3])); await page.clock.runFor(1600); await safe(); await P(() => { const p = window.__phone.p; p.drink(); }); await page.clock.runFor(300); await plunge(); }
  if (SCENE === 'wipe2') { await add(grid([0, 3, 1, 0])); await page.clock.runFor(1600); await P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wipe = () => {}; p.wp.next = p.time; p.jumpTo(2.2, 3.5); }); }
  if (SCENE === 'win') { await P(() => { const p = window.__phone.p; p.sy.best = 12; p.pts = 99999; p.got = 999; p.win(); }); }
  await frames();
  const rp = await P(() => window.__phone.p.lastRp || []); rp.forEach((u, i) => fs.writeFileSync(`${OUT}/${TAG}-rp${i}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
  console.log(errors.slice(0, 8).join('\n') || 'no errors'); await browser.close();
})();
