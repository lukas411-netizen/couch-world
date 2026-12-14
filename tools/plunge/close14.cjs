// 2026-12-14: Dad and the plunger close up through one flick and landing, frame by frame (for the toy plunger and the bobblehead Dad).
// out: <OUT>/f00.jpg ... env Q (page query, e.g. "?plunger=b"), OUT, LV (0), N (10 frames), STEP (60 ms), PRE (0 ms after the flick), FX,FY (flick 0,0.5), PAD (1.5), DPR (2)
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/close14'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const dpr = +(process.env.DPR || 2);
  const { browser, page, errors } = await open('', { page: '/plunger.html' + (process.env.Q || ''), ready: '__phone', w: 390, h: 844, clock: true, dpr, seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a);
  await P((d) => { const p = window.__phone.p; p.host.renderer.setPixelRatio(d); window.dispatchEvent(new Event('resize')); p.__render = p.render; }, dpr);
  // FOLLOW=1: the close-up frame rides with Dad (middle of the cup and his hips) instead of staying where he first hung
  const run = async (ms, draw) => { await P(() => { window.__phone.p.render = () => {}; }); await page.clock.runFor(ms); return P(([d, fol, hide]) => { const p = window.__phone.p; p.render = p.__render; if (d) {
    if (fol && p.__view) { const cv = p.host.renderer.domElement, W = cv.width, H = cv.height, [w, h] = p.__view; p.cam.clearViewOffset(); p.cam.updateProjectionMatrix(); const c = p.cup.position.clone().add(p.hold.position).multiplyScalar(0.5).project(p.cam); p.cam.setViewOffset(W, H, (c.x + 1) / 2 * W - w / 2, (1 - c.y) / 2 * H - h * 0.42, w, h); }
    if (hide) for (const k of p.things) if (k.kind === hide) k.m.visible = false;
    p.render(); return p.host.renderer.domElement.toDataURL('image/jpeg', 0.92); } }, [draw, !!process.env.FOLLOW, process.env.HIDE || '']); };   // HIDE=tox: no goo splats in the way
  const lv = +(process.env.LV || 0), fx = +(process.env.FX || 0), fy = +(process.env.FY || 0.5);
  await P((lv) => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3, 4].slice(0, lv); p.save.plays = 9; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(lv); }, lv);
  await page.waitForTimeout(4000); await run(800); await page.waitForTimeout(1500);
  await P(([x, y]) => { window.__phone.p.flickNow(x, y); }, [fx, fy]); await run(700);
  await P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.spawnT = 1e9; });
  await run(1500);
  console.log('rect', await P(([pad, full]) => {
    const p = window.__phone.p, cv = p.host.renderer.domElement, cam = p.cam, W = cv.width, H = cv.height, V = p.cup.position.constructor;
    const px = (v) => { const q = v.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
    const a = px(new V(p.ax, p.ay + 0.5, 1.9)), f = new V(); (p.dad.nodes.Foot_L || p.hold).getWorldPosition(f); const b = px(f);
    const cx = a[0], top = Math.min(a[1], b[1]), bot = Math.max(a[1], b[1]), h = (bot - top) * pad, w = h * W / H, y0 = (top + bot) / 2 - h / 2, x0 = cx - w / 2;
    if (!full) cam.setViewOffset(W, H, x0, y0, w, h); p.__view = [w, h]; return JSON.stringify([x0, y0, w, h, W, H].map((v) => +v.toFixed(1)));
  }, [+(process.env.PAD || 1.5), !!process.env.FULL]));   // FULL=1: the whole screen, not the close-up
  const save = (i, d) => fs.writeFileSync(`${OUT}/f${String(i).padStart(2, '0')}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
  save(0, await run(16, true));
  if (process.env.EVAL) await P((c) => { new Function('p', c)(window.__phone.p); }, process.env.EVAL);
  else await P(([x, y]) => { window.__phone.p.flickNow(x, y); }, [fx, fy]);
  if (+process.env.PRE) await run(+process.env.PRE);
  const N = +(process.env.N || 10), STEP = +(process.env.STEP || 60);
  // FLICKS="12:-0.5,0.4;26:0.4,0.5": more flicks, at those frame numbers
  const more = Object.fromEntries((process.env.FLICKS || '').split(';').filter(Boolean).map((f) => { const [i, v] = f.split(':'); return [+i, v.split(',').map(Number)]; }));
  for (let i = 1; i <= N; i++) { if (more[i]) await P(([x, y]) => { window.__phone.p.flickNow(x, y); }, more[i]); save(i, await run(STEP, true)); if (process.env.LOG) console.log(i, await P(() => { const p = window.__phone.p; return p.phase + ' gap ' + (p.fistGap || 0).toFixed(2); })); }   // LOG=1: how far apart his fists are in each frame
  console.log('errors', errors.slice(0, 5));
  await browser.close();
})();
