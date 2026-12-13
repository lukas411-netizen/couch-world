// round 18 pictures in the real game. PART=ball|upper|horse|hint|shop  W H DPR SHOTS
// build (VITE_SOLO=1 npm run build), npx vite preview --port 4173, then: PART=ball node tools/solo18/play.cjs
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots18'; fs.mkdirSync(SH, { recursive: true });
const W = +(process.env.W || 390), H = +(process.env.H || 844), tag = W > H ? 'tab' : 'ph', DPR = +(process.env.DPR || 2), PART = process.env.PART || 'ball';
const save = (runs) => `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '${runs}'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
const freeze = '.pop { animation-delay: -0.3s !important; animation-play-state: paused !important; } *{caret-color:transparent}';
(async () => {
  const q = PART === 'hint' ? '?nointro&teach=tilt' : PART === 'upper' || PART === 'horse' ? '?nohint&nointro&autopilot&move=' + PART : '?nohint&nointro';
  const { browser, page, errors } = await open(q, { w: W, h: H, init: save(PART === 'hint' ? 0 : 24), clock: true, dpr: DPR, seed: +(process.env.SEED || 7) });
  const shot = async (n) => { await page.evaluate(() => document.getAnimations().forEach((a) => { if (a.playState === 'running' && !(a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#teach'))) a.pause(); })); await page.screenshot({ path: `${SH}/${tag}-${n}.png` }); console.log('shot', n); };
  await page.clock.runFor(1500); await page.addStyleTag({ content: freeze });
  if (PART === 'shop') {
    await page.evaluate(() => window.__r11.openSpot('looks')); await page.clock.runFor(2500);
    await page.evaluate(() => { const b = [...document.querySelectorAll('#spWho .sp-p')].find((x) => /Dad/.test(x.textContent)); b && b.click(); }); await page.clock.runFor(2500); await shot('shop');
    await page.evaluate(() => document.querySelector('.sp-moves')?.scrollIntoView({ block: 'center' })); await page.clock.runFor(300); await shot('shop-moves');
  } else {
    await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(PART === 'hint' ? 3000 : 5200);
    if (PART === 'hint') { await shot('hint'); await page.clock.runFor(4000); await shot('hint-gone'); }
    if (PART === 'ball') {
      await page.evaluate(() => window.__r9.sim(6)); await page.evaluate(() => !!window.__r17.puff(1.3, 3)); await page.clock.runFor(500); await shot('ball');
      await page.evaluate(() => window.__r17.puff(0, 0.6)); await page.clock.runFor(1300); await shot('ball-line');
      await page.clock.runFor(900); await shot('ball-line-2');
    }
    if (PART === 'upper' || PART === 'horse') {
      await page.evaluate(() => window.__r9.sim(5));
      await page.evaluate(() => { for (let i = 0; i < 400; i++) { const B = window.__r17.B; if (B.vy < 3 && B.vy > 0) break; window.__r9.sim(0.016); } });
      const b0 = await page.evaluate(() => { const B = window.__r17.B; return [B.x, B.y, B.vy]; });
      await page.evaluate(() => window.__r17.dadTap());
      for (const [i, ms] of [[1, 110], [2, 110], [3, 250]]) { await page.clock.runFor(ms); await shot(PART + '-' + i); }
      console.log('before', b0, 'after', await page.evaluate(() => { const B = window.__r17.B; return [B.x, B.y, B.vy]; }));
    }
  }
  console.log(PART, errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
