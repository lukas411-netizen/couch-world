// animation pass close-ups. SCENE=idle|flick|strain|tier|flinch|fall|curve|win|folk  PORT= OUT= TAG= FR=ms,ms.. (after the trigger)  WIDE=1 full screen
const { open } = require('/home/user/couch-world/tools/couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/anim'; fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'a', SCENE = process.env.SCENE || 'idle', FR = (process.env.FR || '0,200,400').split(',').map(Number), WIDE = !!process.env.WIDE;
(async () => {
  const { browser, page, errors } = await open('?sharp' + (process.env.Q || ''), { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 2), seed: 5 });
  await page.clock.runFor(2500); await page.waitForTimeout(1500);
  const P = (f, a) => page.evaluate(f, a);
  const fast = (on) => P((on) => { const p = window.__phone.p; if (on) { p._r ??= p.render; p.render = () => {}; } else if (p._r) p.render = p._r; }, on);
  const safe = () => P(() => { const p = window.__phone.p; p.bugHit = () => {}; p.lives = 99; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.quipT = 1e9; });
  await P(() => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3]; p.save.plays = 9; p.save.seen = [0,1,2,3,4,5,6]; p.save.spare = 0; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(+(new URLSearchParams(location.search).get('lv') || 1)); });
  await page.clock.runFor(400); await P(() => { for (const k of ['ready', 'hint', 'tut']) window.__phone.p.ui[k].style.display = 'none'; window.__phone.p.flickNow(0.2, 1.0); });
  await page.clock.runFor(500); await safe(); await fast(true);
  await P(() => { const p = window.__phone.p; for (const k of p.things) k.pop = 0; p.jumpTo(0.3, 0.5); });
  await page.clock.runFor(900); await safe(); await P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.grip = 0; });
  const add = (list) => P((list) => { const p = window.__phone.p; for (const [x, y, ci] of list) { const k = p.addBug(false, false, undefined, { at: { x, y }, ci }); if (k) { k.swell = undefined; if (k.ring) k.ring.visible = false; k.v = 0; } } }, list);
  let clip = null;
  const where = async () => { const r = await P(() => { const p = window.__phone.p, T = window.__THREE; const v = p.hold.getWorldPosition(p.hold.position.clone()); const s = p.scr(v); return s; }); return { x: Math.max(0, r.x - 95), y: Math.max(0, r.y - 150), width: 190, height: 230 }; };
  if (SCENE === 'idle') { await add([[-2.2, 3.5, 0], [2.0, 2.5, 3]]); await page.clock.runFor(2500); }
  if (SCENE === 'strain') await P(() => { const p = window.__phone.p; p.gripMax = 2.0; p.grip = 1.0; });
  if (SCENE === 'folk') { await add([[-2.2, 3.5, 0], [2.0, 2.5, 3]]); }
  clip = await where();
  if (SCENE === 'flick') { await P(() => window.__phone.p.jumpTo(-1.4, 1.4)); clip = { x: 40, y: 180, width: 300, height: 340 }; }
  if (SCENE === 'tier') await P(() => window.__phone.p.tierUp(2));
  if (SCENE === 'flinch') await P(() => { const p = window.__phone.p; p.life.kick('flinch', 1, 1); p.folk.react('gasp'); });
  if (SCENE === 'fall') { await P(() => { const p = window.__phone.p; p.gripMax = 1; p.grip = 0.99; }); clip = { x: clip.x - 60, y: clip.y - 20, width: 310, height: 420 }; }
  if (SCENE === 'curve') await P(() => { const p = window.__phone.p; p.sw.next = p.time; p.sw.lock = 0; });
  if (SCENE === 'brace') await P(() => { const p = window.__phone.p; p.sw.next = p.time; p.drag = { id: 7, x: 200, y: 400, cx: 200, cy: 400, t0: performance.now() - 500 }; });
  if (SCENE === 'win') await P(() => { const p = window.__phone.p; p.got = 999; p.win(); });
  if (SCENE === 'folkcheer') await P(() => window.__phone.p.folk.react('cheer'));
  if (SCENE === 'folkwince') await P(() => window.__phone.p.folk.react('wince'));
  if (WIDE || SCENE.startsWith('folk')) clip = process.env.CLIP ? JSON.parse(process.env.CLIP) : null;
  const EV = { reel: [[150, 'p.jumpTo(-0.9, 1.3)'], [560, 'p.gripMax = 1e9; p.grip = 0'], [1000, 'p.tierUp(2); p.folk.react("cheer")'], [1900, 'p.gripMax = 3; p.grip = 1.5'], [3100, 'p.gripMax = 1e9; p.grip = 0; p.life.kick("flinch", 1, 1); p.folk.react("gasp")'], [5600, 'p.jumpTo(0.6, 0.9)']] }[SCENE] || [];
  if (SCENE === 'reel') clip = { x: 45, y: 150, width: 300, height: 380 };
  const fire = async (t0, t1) => { for (const [t, js] of EV) if (t >= t0 && t < t1) await P((js) => { const p = window.__phone.p; eval(js); }, js); };
  let last = 0;
  for (const t of FR) {
    await fire(last, t); await page.clock.runFor(Math.max(0, t - last - 34)); await fast(false); await page.clock.runFor(34); last = t;
    await P(() => document.getAnimations().forEach((a) => { try { a.pause(); } catch (e) {} }));
    await page.screenshot({ path: `${OUT}/${TAG}-${SCENE}-${String(t).padStart(5, '0')}.png`, ...(clip ? { clip } : {}) });
    await P(() => document.getAnimations().forEach((a) => { try { a.play(); } catch (e) {} })); await fast(true);
    await safe(); if (SCENE === 'fall') await P(() => { const p = window.__phone.p; p.lives = 99; });
    if (process.env.LOG) console.log(t, JSON.stringify(await P(() => { const p = window.__phone.p; return [p.phase, p.t.toFixed(2), p.grip.toFixed(2), p.dad.eyeShut]; })));
  }
  console.log(errors.slice(0, 8).join('\n') || 'no errors'); await browser.close();
})();
