// level 2 pop can ride: pictures. node tools/flap/shot.cjs <out dir> [w h]
const { open } = require('../couch-round/lib.cjs');
const out = process.argv[2] || '/tmp/fl', w = +(process.argv[3] || 390), h = +(process.argv[4] || 844);
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&flap', { w, h, init: save, clock: true, dpr: 1, seed: 5 });
  await page.clock.runFor(3000);
  await page.evaluate(() => { document.getElementById('bossGo')?.remove(); window.__flap.start(); });
  await page.clock.runFor(600);
  await page.screenshot({ path: out + '/1-ready.png' });
  await page.evaluate(() => { const f = window.__flap.f; f.auto = true; f.tapNow(); });
  for (let i = 0; i < 6; i++) { await page.clock.runFor(1000); console.log(JSON.stringify(await page.evaluate(() => { const d = window.__flap.f.debug(); return { p: d.phase, y: +d.y.toFixed(2), s: d.score }; }))); }
  await page.screenshot({ path: out + '/2-fly.png' }); { const b = await page.evaluate(() => { const f = window.__flap.f; const v = f.rider.position.clone(); const p = f.scr(v); return p; }); await page.screenshot({ path: out + '/2b-dad.png', clip: { x: Math.max(0, b.x - 110), y: Math.max(0, b.y - 130), width: 220, height: 220 } }); }
  await page.evaluate(() => { window.__flap.f.tapNow(); }); await page.clock.runFor(70); await page.screenshot({ path: out + '/3-fizz.png' });
  await page.evaluate(() => { window.__flap.f.auto = false; });
  await page.clock.runFor(2600); await page.screenshot({ path: out + '/4-over.png' });
  console.log(errors.slice(0, 6).join('\n') || 'no errors'); await browser.close();
})();
