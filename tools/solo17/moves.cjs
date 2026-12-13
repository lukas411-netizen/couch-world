// round 17: one picture per Dad move, mid-move. MOVE=rocket|flop|hat|hike  W H DPR SHOTS
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots17'; fs.mkdirSync(SH, { recursive: true });
const W = +(process.env.W || 390), H = +(process.env.H || 844), DPR = +(process.env.DPR || 1), MOVE = process.env.MOVE || 'rocket';
const VET = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
const freeze = '.pop { animation-delay: -0.3s !important; animation-play-state: paused !important; } *{caret-color:transparent}';
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&move=' + MOVE, { w: W, h: H, init: VET, clock: true, dpr: DPR, seed: 11 });
  const shot = async (n) => { await page.screenshot({ path: `${SH}/mv-${MOVE}-${n}.png` }); console.log('shot', n); };
  await page.clock.runFor(1500); await page.addStyleTag({ content: freeze });
  await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(5200);
  await page.evaluate(() => window.__r9.sim(5));
  // wait for the top of a bounce, then tap
  await page.evaluate(() => { for (let i = 0; i < 400; i++) { const B = window.__r17.B; if (B.vy < 2 && B.vy > -2) break; window.__r9.sim(0.016); } });
  if (MOVE === 'hat') await page.evaluate(() => { window.__r17.brick(1); });
  await page.evaluate(() => window.__r17.dadTap());
  for (const [i, ms] of [[1, 130], [2, 220], [3, 500]]) { await page.clock.runFor(ms); await shot(i); }
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
