// round 17: the rest stop (every 20 m here), then a fall and the one restart. W H DPR SHOTS
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots17'; fs.mkdirSync(SH, { recursive: true });
const W = +(process.env.W || 390), H = +(process.env.H || 844), DPR = +(process.env.DPR || 1), tag = W > H ? 'tab' : 'ph';
const VET = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&rest=30', { w: W, h: H, init: VET, clock: true, dpr: DPR, seed: 5 });
  const shot = async (n) => { await page.screenshot({ path: `${SH}/${tag}-rest-${n}.png` }); console.log('shot', n); };
  const st = () => page.evaluate(() => JSON.stringify({ pit: !!window.__r17.pit, woke: window.__r17.pit && window.__r17.pit.woke, li: window.__r17.pit && window.__r17.pit.li, cp: window.__r17.cp, rst: !!window.__r17.rst, y: +window.__r17.B.y.toFixed(1), state: window.__r14.state }));
  await page.clock.runFor(1500);
  await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(5200);
  for (let i = 0; i < 60; i++) { const on = await page.evaluate(() => { window.__r9.sim(0.5); return !!window.__r17.pit; }); if (on) break; }
  console.log('pit', await st());
  await page.clock.runFor(1700); await shot('1-nap'); console.log(await st());
  await page.clock.runFor(1900); await shot('2-wake'); console.log(await st());
  await page.clock.runFor(1500); await shot('3-talk'); console.log(await st());
  for (let i = 0; i < 12; i++) { await page.clock.runFor(700); if (!(await page.evaluate(() => !!window.__r17.pit))) break; }
  await page.clock.runFor(900); await shot('4-off'); console.log('off', await st());
  // climb a little, then drop him off the bottom
  await page.evaluate(() => window.__r9.sim(3));
  await page.evaluate(() => { const B = window.__r17.B; B.y -= 40; B.vy = -5; });
  await page.clock.runFor(250); console.log('fell', await st());
  await page.clock.runFor(1300); await shot('5-dream'); console.log(await st());
  await page.clock.runFor(2600); await shot('6-dream-line'); console.log(await st());
  for (let i = 0; i < 10; i++) { await page.clock.runFor(700); if (!(await page.evaluate(() => !!window.__r17.pit))) break; }
  await page.clock.runFor(1200); await shot('7-again'); console.log('again', await st());
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
