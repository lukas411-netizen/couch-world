// round 10: Dad in the air, a strip of frames at real speed (clock mode: 1/30 s apart). env OUT, N, WHO
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const fs = require('fs'); const { execSync } = require('child_process');
const OUT = process.env.OUT || 'dad', D = `/home/user/shots/${OUT}`;
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: 390, h: 844, init, clock: true });
  await page.clock.runFor(3000);
  await page.evaluate((w) => window.__game.play(w, false, true), +(process.env.WHO || 4));
  await page.clock.runFor(+(process.env.SKIP || 5000)); if (process.env.FLOP) await page.evaluate(() => { const d = window.__game.kids[4]; Object.defineProperty(d, 'dadStyle', { get() { return 3; }, set() {} }); });
  const N = +(process.env.N || 24), step = +(process.env.STEP || 66);
  for (let i = 0; i < N; i++) {
    await page.clock.runFor(step);
    const p = await page.evaluate(() => { const g = window.__game, v = g.B; const q = new (g.camera.position.constructor)(v.x, v.y + 0.8, 0).project(g.camera); return { x: (q.x * 0.5 + 0.5) * innerWidth, y: (-q.y * 0.5 + 0.5) * innerHeight }; });
    const s = 150; await page.screenshot({ path: `${D}/${String(i).padStart(2, '0')}.png`, clip: { x: Math.max(0, Math.min(390 - s, p.x - s / 2)), y: Math.max(0, Math.min(844 - s, p.y - s / 2)), width: s, height: s } });
  }
  console.log(errors.slice(0, 5).join('\n') || 'no errors');
  await browser.close();
  execSync(`montage ${D}/*.png -tile 8x -geometry 225x225+2+2 -background '#222' ${D}.png`);
})();
