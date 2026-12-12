// round 20: the story's living room part, at chosen lines, with the game camera and close cameras.
// env OUT, W, H, AT="remote:4,peer:3" (which moments, how many frames each), STEP ms
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const { execSync } = require('child_process');
const D = process.env.OUT || '/tmp/s20/intro';
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const W = +(process.env.W || 390), H = +(process.env.H || 844), STEP = +(process.env.STEP || 300);
  const { browser, page, errors } = await open('?nohint&intro' + (process.env.Q || ''), { w: W, h: H, clock: true, dpr: +(process.env.DPR || 1) });
  const fast = async (ms) => { await page.evaluate(() => { const r = window.__game.renderer; if (!r.__real) { r.__real = r.render; } r.render = () => {}; }); await page.clock.runFor(Math.max(0, ms - 34)); await page.evaluate(() => { const r = window.__game.renderer; r.render = r.__real; }); await page.clock.runFor(34); };
  const text = () => page.evaluate(() => document.querySelector('#kmIntro .bub.show span')?.textContent || '');
  const cams = { top: [0.35, 2.6, 1.5, 0.35, 0.6, 0.25, 30], side: [3.2, 1.2, 0.9, 0.2, 0.85, 0.25, 26], front: [0.3, 1.2, 2.9, 0.3, 0.95, 0, 34] };
  const close = async (name) => { for (const [n, c] of Object.entries(cams)) { await page.evaluate((c) => { const g = window.__game, Y = -200; g.camera.position.set(c[0], Y + c[1], c[2]); g.camera.fov = c[6]; g.camera.updateProjectionMatrix(); g.camera.lookAt(c[3], Y + c[4], c[5]); g.renderer.render(g.scene, g.camera); }, c); await page.screenshot({ path: `${D}/${name}-${n}.png` }); } };
  let prev = '', phase = '', n = 0, left = 0;
  for (let i = 0; i < 400; i++) {
    await fast(STEP);
    const t = await text();
    if (t !== prev) { if (/kitchen/.test(prev) && t === '') { phase = 'remote'; left = +(process.env.NR || 7); n = 0; } if (/went down/.test(t)) { phase = 'peer'; left = +(process.env.NP || 4); n = 0; } if (/YOU go/.test(t)) { phase = 'back'; left = 1; n = 0; } prev = t; }
    if (left > 0) { left--; await page.screenshot({ path: `${D}/${phase}${n}-game.png` }); await close(`${phase}${n}`); n++; if (phase === 'back' && left === 0) break; }
  }
  console.log(errors.slice(0, 8).join('\n') || 'no errors');
  await browser.close();
})();
