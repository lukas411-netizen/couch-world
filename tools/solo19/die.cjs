// round 19: touch a creature from below (the climb ends) and stomp one from above (it goes). W H DPR SHOTS KIND
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots19'; fs.mkdirSync(SH, { recursive: true });
const W = +(process.env.W || 390), H = +(process.env.H || 844), tag = W > H ? 'tab' : 'ph', DPR = +(process.env.DPR || 1), KIND = process.env.KIND || 'brick';
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all' + (process.env.AP ? '&autopilot' : ''), { w: W, h: H, init: save, clock: true, dpr: DPR, seed: +(process.env.SEED || 7) });
  const shot = async (n) => { await page.evaluate(() => document.getAnimations().forEach((a) => { if (a.playState === 'running') a.pause(); })); await page.screenshot({ path: `${SH}/${tag}-${n}.png` }); await page.evaluate(() => document.getAnimations().forEach((a) => { if (a.playState === 'paused') a.play(); })); console.log('shot', n); };
  await page.clock.runFor(1500);
  await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(5200);
  await page.evaluate(() => { window.__r6.H.came = true; });
  await page.evaluate(() => { window.__r6.H.came = true; });
  const find = (kind, mode) => page.evaluate(([kind, mode]) => { const g = window.__r17, B = g.B; const h = window.__r19.spawn(kind === 'brick' || kind === 'crumb' ? kind : 'bunny', true); if (!h) return null; B.x = h.x + (mode === 'up' ? 0.2 : 0); B.vx = 0; if (mode === 'up') { B.y = h.y - 2.4; B.vy = 9; } else { B.y = h.y + 1.3; B.vy = -1; } return [h.kind, !!h.armed, h.x, h.y]; }, [kind, mode]);
  console.log('stomp', await find(KIND, 'down')); await page.clock.runFor(330); await shot(KIND + '-0-before'); await page.clock.runFor(140); await shot(KIND + '-1a'); await page.clock.runFor(140); await shot(KIND + '-1-stomp');
  console.log('touch', await find(KIND, 'up')); await page.clock.runFor(50); await shot(KIND + '-2-before');
  for (let i = 3; i < 7; i++) { await page.clock.runFor(i === 3 ? 160 : 260); await shot(KIND + '-' + i + '-hit'); console.log(await page.evaluate(() => [window.__r19.dead.toFixed(2), window.__game.state])); }
  await page.clock.runFor(2500); await shot(KIND + '-7-after'); console.log(await page.evaluate(() => [window.__r19.dead, window.__game.state]));
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
