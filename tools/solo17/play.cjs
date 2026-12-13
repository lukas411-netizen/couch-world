// round 17 pictures in the real game: the start of a climb (seat spacing), Brick Man and a cheese puff, a cheesy bounce.
// build (VITE_SOLO=1 npm run build), npx vite preview --port 4173, then: W=390 H=844 node tools/solo17/play.cjs
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots17'; fs.mkdirSync(SH, { recursive: true });
const W = +(process.env.W || 390), H = +(process.env.H || 844), tag = W > H ? 'tab' : 'ph', DPR = +(process.env.DPR || 1);
const VET = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
const freeze = '.pop { animation-delay: -0.3s !important; animation-play-state: paused !important; } *{caret-color:transparent}';
const shot = async (page, n) => { await page.screenshot({ path: `${SH}/${tag}-${n}.png` }); console.log('shot', n); };
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro', { w: W, h: H, init: VET, clock: true, dpr: DPR, seed: +(process.env.SEED || 7) });
  await page.clock.runFor(1500); await page.addStyleTag({ content: freeze });
  await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(5200); await shot(page, 'start');
  await page.evaluate(() => window.__r9.sim(6)); await page.clock.runFor(200); await shot(page, 'start-6s');
  console.log(await page.evaluate(() => JSON.stringify([window.__r17.brick(4), !!window.__r17.puff(1.3, 3)])));
  await page.clock.runFor(700); await shot(page, 'brick-puff');
  await page.evaluate(() => window.__r17.puff(0, 0.6)); await page.clock.runFor(400); await shot(page, 'ate-puff');
  await page.clock.runFor(900); await shot(page, 'cheesy-bounce');
  console.log('cheesy left', await page.evaluate(() => window.__r17.cheesy));
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
