// The road to the first boss: calm to 250 m, hassles to 750, then the storm. Pictures of the rain, the warning strip, the bolt and a zap.
//   GPU=1 PORT=5185 node tools/boss/storm.cjs
const { open } = require('../couch-round/lib.cjs'); const path = require('path');
const OUT = path.join(__dirname, '../local/out/boss');
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const FROM = process.env.FROM || 752;
  const { browser, page, errors } = await open('?from=' + FROM + '&nohint&nointro&all&autopilot', { w: 390, h: 844, init: save, clock: true, dpr: 1, seed: +process.env.SEED || 7 });
  const st = () => page.evaluate(() => { const S = window.__storm, B = window.__r21.B; return { state: window.__game.state, m: Math.round(B.y * 2), x: +B.x.toFixed(2), k: +S.STORM.k.toFixed(2), warn: +S.STORM.warn.toFixed(2), sx: +S.STORM.x.toFixed(2), bolt: +S.STORM.bolt.toFixed(2), stops: S.stops, haz: S.haz }; });
  await page.clock.runFor(1500); console.log('stops before', JSON.stringify((await st()).stops));
  await page.evaluate(() => window.__game.play(4, false, true));
  if (process.env.CALM) { let s; for (let i = 0; i < 240; i++) { await page.clock.runFor(500); s = await st(); if ((s.state !== 'play' && s.state !== 'launch') || s.m > +process.env.CALM) break; } console.log('calm', JSON.stringify(s)); console.log('first hassles at', JSON.stringify(await page.evaluate(() => window.__firstHz))); await page.screenshot({ path: path.join(OUT, 'st-calm.png') }); await browser.close(); return; }
  let s, shot = { rain: 0, warn: 0, bolt: 0 };
  for (let i = 0; i < 600; i++) {
    await page.clock.runFor(100); s = await st(); if (s.state !== 'play' && s.state !== 'launch') break;
    if (s.k >= 1 && !shot.rain && s.warn === 0) { shot.rain = 1; await page.screenshot({ path: path.join(OUT, 'st-1-rain.png') }); }
    if (s.warn > 0 && s.warn < 0.5 && !shot.warn) { shot.warn = 1; await page.screenshot({ path: path.join(OUT, 'st-2-warn.png') }); }
    if (s.warn > 0 && s.warn <= 0.45 && process.env.ZAP) await page.evaluate(() => { window.__r21.B.x = window.__storm.STORM.x; });
    if (s.bolt > 0.05 && !shot.bolt) { shot.bolt = 1; await page.screenshot({ path: path.join(OUT, process.env.ZAP ? 'st-4-zap.png' : 'st-3-bolt.png') }); console.log('bolt', JSON.stringify(s)); if (process.env.ZAP) { await page.clock.runFor(450); await page.screenshot({ path: path.join(OUT, 'st-4b-zap.png') }); } else break; }
  }
  if (process.env.ZAP) { for (let i = 0; i < 20; i++) { await page.clock.runFor(500); s = await st(); if (s.state !== 'play') break; } await page.clock.runFor(4000); await page.screenshot({ path: path.join(OUT, 'st-5-over.png') }); }
  console.log('end', JSON.stringify(s)); console.log(errors.filter((e) => !/404/.test(e)).slice(0, 6).join('\n') || 'no errors'); await browser.close();
})();
