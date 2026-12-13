// round 21 (Luke: "on phone he looks like he's leaning back", desktop "straight up or leaning forward slightly"): the same
// bounce on a phone (tilt, leaning the phone DEG degrees) and on a desktop (right arrow held), Dad cropped, side by side.
// GPU=1 PORT=4173 node tools/solo21/lean.cjs  -> temp/s21/lean/sheet.png   (top row phone, bottom row desktop)
const { open } = require('../couch-round/lib.cjs');
const { montage } = require('../solo20/util.cjs');
const fs = require('fs'), os = require('os'), path = require('path');
const SH = process.env.OUT || path.join(os.tmpdir(), 's21', 'lean'); fs.mkdirSync(SH, { recursive: true });
const DEG = +(process.env.DEG || 5), N = 7, TAG = process.env.TAG || 'a';
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}
  try { DeviceOrientationEvent.requestPermission = async () => 'granted'; DeviceMotionEvent.requestPermission = async () => 'granted'; } catch (e) {}`;
(async () => {
  const files = [];
  for (const dev of ['phone', 'desk']) {
    const ph = dev === 'phone';
    const { browser, page, errors } = await open('?nohint&nointro&all&god', { w: ph ? 390 : 1440, h: ph ? 844 : 900, init: save, clock: true, dpr: 2, seed: 7 });
    await page.addStyleTag({ content: '#pops, .hsay, #toast { display: none !important; }' });
    await page.clock.runFor(1500);
    await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(9000);
    const lean = (g) => page.evaluate((g) => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 40, gamma: g })), g);
    if (ph) { await page.evaluate(() => window.__game.tiltOn()); for (let i = 0; i < 70; i++) { await lean(0); await page.clock.runFor(1000 / 60); } }
    else await page.clock.runFor(70000 / 60);
    // steer right for the whole strip, held in the air on a slow rise and fall so every frame is mid-bounce
    if (!ph) await page.keyboard.down('ArrowRight');
    await page.evaluate(() => { const B = window.__r21.B; B.x = -1.5; B.vy = 15; });
    for (let k = 0; k < N; k++) {
      for (let i = 0; i < 8; i++) { if (ph) await lean(DEG); await page.clock.runFor(1000 / 60); }
      const c = await page.evaluate(() => { const B = window.__r21.B, v = new (window.__game.camera.position.constructor)(B.x, B.y + 0.7, 0); v.project(window.__game.camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, vx: B.vx, vy: B.vy, tilt: window.__game.tilt.active }; });
      const S = 150, f = path.join(SH, `${TAG}-${dev}-${k}.png`);
      await page.screenshot({ path: f, clip: { x: Math.max(0, c.x - S / 2), y: Math.max(0, c.y - S / 2), width: S, height: S } });
      files.push(f); if (k === 3) console.log(dev, JSON.stringify(c));
    }
    console.log(errors.filter((e) => !/404/.test(e)).slice(0, 3).join('\n')); await browser.close();
  }
  await montage(files, path.join(SH, `sheet-${TAG}.png`), N, 220, 220);
  console.log(path.join(SH, `sheet-${TAG}.png`));
})();
