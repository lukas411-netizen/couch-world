// 2026-12-14: Dad and the plunger close up, as the game draws them (same light, same pose), for the art-direction mock-ups.
// out: <OUT>/dad-{full,W,B}.png (a tall crop round Dad hanging). env OUT, LV (0), RUN (1500)
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/dadclose'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html' + (process.env.Q || ''), ready: '__phone', w: 390, h: 844, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(3500); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a);
  await P(() => { const p = window.__phone.p; p.host.renderer.setPixelRatio(2); window.dispatchEvent(new Event('resize')); p.__render = p.render; });
  const run = async (ms) => { await P(() => { window.__phone.p.render = () => {}; }); await page.clock.runFor(ms); await P(() => { const p = window.__phone.p; p.render = p.__render; p.render(); }); };
  const lv = +(process.env.LV || 0);
  await P((lv) => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3, 4].slice(0, lv); p.save.plays = 9; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(lv); }, lv);
  await page.waitForTimeout(4000); await run(800); await page.waitForTimeout(1500);
  await P(() => { window.__phone.p.flickNow(0.0, 0.5); }); await run(700);
  await P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; p.spawnT = 1e9; });
  await run(+(process.env.RUN || 1500));
  const shots = await P(() => {
    const p = window.__phone.p, cv = p.host.renderer.domElement, out = {}, cam = p.cam, W = cv.width, H = cv.height;
    const Color = p.scene.fog.color.constructor, V = p.cup.position.constructor;
    const px = (v) => { const q = v.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
    const a = px(p.cup.position.clone()), f = new V(); (p.dad.nodes.Foot_L || p.hold).getWorldPosition(f); const b = px(f);
    const cx = (a[0] + b[0]) / 2, top = Math.min(a[1], b[1]), bot = Math.max(a[1], b[1]), h = (bot - top) * 1.5, w = h * W / H, y0 = (top + bot) / 2 - h / 2, x0 = cx - w / 2;
    out.rect = JSON.stringify([x0, y0, w, h, W, H]);
    cam.setViewOffset(W, H, x0, y0, w, h);
    const dadSet = new Set([p.cup, p.handle, p.hold]);
    const keepS = p.scene.children.map((c) => c.visible), keepB = p.bg.children.map((c) => c.visible), bgWas = p.bg.background, softWas = p.soft ? p.soft.on : false, midWas = p.soft ? p.soft.mid.visible : true;
    p.gauge.visible = false; p.render(); out.full = cv.toDataURL('image/png');
    for (const [k, col] of [['W', 0xffffff], ['B', 0x000000]]) {
      p.bg.children.forEach((c, i) => { c.visible = c.isLight ? keepB[i] : false; }); p.bg.background = new Color(col); if (p.soft) { p.soft.on = false; p.soft.mid.visible = false; }
      p.scene.children.forEach((c, i) => { c.visible = c.isLight ? keepS[i] : keepS[i] && dadSet.has(c); });
      p.render(); out[k] = cv.toDataURL('image/png');
    }
    return out;
  });
  console.log('rect', shots.rect); delete shots.rect;
  for (const k in shots) fs.writeFileSync(`${OUT}/dad-${k}.png`, Buffer.from(shots[k].split(',')[1], 'base64'));
  console.log('errors', errors.slice(0, 5));
  await browser.close();
})();
