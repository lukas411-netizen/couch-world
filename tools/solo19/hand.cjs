// round 19: the hand pinches the hero by the underpants. WHO=4 (Dad) W H DPR SHOTS.  build, npx vite preview --port 4173
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots19'; fs.mkdirSync(SH, { recursive: true });
const W = +(process.env.W || 390), H = +(process.env.H || 844), tag = (W > H ? 'tab' : 'ph') + (process.env.WHO || 4), DPR = +(process.env.DPR || 1);
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); ${process.env.INIT || ''} } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: W, h: H, init: save, clock: true, dpr: DPR, seed: +(process.env.SEED || 7) });
  const shot = async (n) => { await page.evaluate(() => document.getAnimations().forEach((a) => { if (a.playState === 'running') a.pause(); })); const at = await page.evaluate(() => window.__r17.at()); await page.screenshot({ path: `${SH}/${tag}-${n}.png` }); if (process.env.CLOSE) await page.screenshot({ path: `${SH}/${tag}-${n}-close.png`, clip: { x: Math.max(0, Math.min(W - 200, at.x - 100)), y: Math.max(0, at.y - 190), width: 200, height: 260 } }); await page.evaluate(() => document.getAnimations().forEach((a) => { if (a.playState === 'paused') a.play(); })); console.log('shot', n); };
  await page.clock.runFor(1500);
  await page.evaluate((w) => window.__game.play(w), +(process.env.WHO || 4)); await page.clock.runFor(5200);
  await page.evaluate(() => window.__r9.sim(4));
  await page.evaluate(() => { window.__r6.H.nextM = 0; });
  let n = 0, seen = 0;
  for (let i = 0; i < 140 && n < 12; i++) {
    await page.clock.runFor(120);
    const st = await page.evaluate(() => ({ h: window.__r6.H.st, t: window.__r6.H.t, s: window.__game.state }));
    if (st.h === 'grope') await page.evaluate(() => { const g = window.__r17, h = window.__r6; g.B.x = h.H.hx; });
    if (st.h === 'haul' || (st.h === 'up' && seen < 99)) { if (st.h === 'up') seen = 99; if (i % 2 === 0 || st.h === 'up') await shot(String(n++).padStart(2, '0') + '_' + st.h); seen++; }
    else if (seen) { await page.clock.runFor(300); await shot(String(n++).padStart(2, '0') + '_after'); break; }
    if (st.s === 'over') break;
  }
  console.log('came', await page.evaluate(() => [window.__r6.H.came, window.__r6.H.st]), errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
