// round 18: the title couch, several moments apart (the girls bounce), phone or tablet. W H DPR SHOTS N
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots18'; fs.mkdirSync(SH, { recursive: true });
const W = +(process.env.W || 390), H = +(process.env.H || 844), DPR = +(process.env.DPR || 2), tag = W > H ? 'tab' : 'ph';
const VET = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro' + (process.env.Q || ''), { w: W, h: H, init: VET, clock: true, dpr: DPR, seed: 3 });
  await page.clock.runFor(3000);
  for (let i = 0; i < +(process.env.N || 3); i++) { await page.screenshot({ path: `${SH}/${tag}-title-${i}.png` }); await page.clock.runFor(+(process.env.GAP || 370)); }
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
