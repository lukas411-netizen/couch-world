// round 17: the living room. Title (wide + phone), a bubble, the Shop on Dad in football gear, a climb's end (no flips).
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots17'; fs.mkdirSync(SH, { recursive: true });
const W = +(process.env.W || 390), H = +(process.env.H || 844), DPR = +(process.env.DPR || 1), tag = W > H ? 'tab' : 'ph';
const VET = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false });
  s('pennies.v1', 140); s('fits.v1', ['dad-football']); s('wear.v1', { 4: { fit: 'dad-football' } }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro', { w: W, h: H, init: VET, clock: true, dpr: DPR, seed: 3 });
  const shot = async (n) => { await page.screenshot({ path: `${SH}/${tag}-room-${n}.png` }); console.log('shot', n); };
  const freeze = () => page.evaluate(() => { const el = document.querySelector('.pop.row'); for (const a of el.getAnimations()) { a.pause(); a.currentTime = 900; } });
  await page.clock.runFor(3000); await shot('1-title');
  await page.evaluate(() => { window.__r9.fam.sipT = -0.01; }); await page.clock.runFor(1300); await shot('2-sip');
  await page.evaluate(() => window.__r14.banterAfter && 0);
  await page.evaluate(() => window.__r9.poke && 0);
  // a bubble from each end of the couch
  await page.evaluate(() => window.__r17.roomSay('Did you find the remote? I found a raisin.', -0.73, 0.4, 2600, 'dad')); await freeze(); await shot('3-bubble-dad');
  await page.evaluate(() => window.__r17.roomSay('Take your hat off your eyes, dear.', 0.76, 0.27, 2600, 'mom')); await freeze(); await shot('4-bubble-mom');
  await page.clock.runFor(2500);
  await page.evaluate(() => window.__r11.openSpot('looks')); await page.clock.runFor(2500);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#spWho .sp-p')].pop(); b && b.click(); }); await page.clock.runFor(2500); await shot('5-shop-dad');
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
