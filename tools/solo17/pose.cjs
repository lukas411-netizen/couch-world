// round 17: close-ups of Dad mid-move (DPR 3, cropped round him). MOVE=rocket|flop|hat|hike, T=ms after the tap (comma list)
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots17'; fs.mkdirSync(SH, { recursive: true });
const MOVE = process.env.MOVE || 'rocket', TS = (process.env.T || '120,260').split(',').map(Number);
const VET = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&move=' + MOVE, { w: 390, h: 844, init: VET, clock: true, dpr: 3, seed: 11 });
  await page.clock.runFor(1500);
  await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(5200);
  await page.evaluate(() => window.__r9.sim(4));
  await page.evaluate(() => { for (let i = 0; i < 400; i++) { const B = window.__r17.B; if (B.vy < 1 && B.vy > -1) break; window.__r9.sim(0.016); } window.__r17.B.y += 1.5; window.__r17.B.vy = 0; });
  await page.evaluate(() => window.__r17.dadTap());
  let t0 = 0;
  for (const [i, ms] of TS.entries()) {
    await page.clock.runFor(ms - t0); t0 = ms;
    const q = await page.evaluate(() => window.__r17.at());
    const CW = +(process.env.CW || 200); const x = Math.max(0, Math.min(390 - CW, q.x - CW / 2)), y = Math.max(0, Math.min(844 - 200, q.y - 110));
    await page.screenshot({ path: `${SH}/pose-${MOVE}-${i}.png`, clip: { x, y, width: CW, height: 200 } });
  }
  console.log(MOVE, errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
