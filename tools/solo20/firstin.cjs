// round 20: the first-time-inside scene and the first seconds of the climb after it (does the game really start?)
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const { outDir, montage, frames } = require('./util.cjs');
const D = process.env.OUT || outDir('firstin');
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); localStorage.setItem('cw.entry.v1', '3'); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&firstin', { w: 390, h: 844, init, clock: true, dpr: 1 });
  const fast = async (ms) => { await page.evaluate(() => { const r = window.__game.renderer; if (!r.__real) { r.__real = r.render; } r.render = () => {}; }); await page.clock.runFor(Math.max(0, ms - 34)); await page.evaluate(() => { const r = window.__game.renderer; r.render = r.__real; }); await page.clock.runFor(34); };
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await fast(3000); await page.evaluate(() => window.__game.play(4));
  for (let i = 0; i < 60; i++) { await fast(250); if (await page.evaluate(() => window.__game.state === 'play')) break; }
  let k = 0; const shot = async () => page.screenshot({ path: `${D}/f${String(k++).padStart(3, '0')}.png` });
  for (let i = 0; i < 8; i++) { await fast(700); await shot(); await page.mouse.click(195, 500); }
  for (let i = 0; i < 12; i++) { await fast(500); await shot(); }
  console.log(errors.slice(0, 5).join('\n') || 'no errors');
  await browser.close();
  await montage(frames(D, /^f.*.png$/), `${D}.png`, 10, 195, 422);
  console.log(D + '.png');
})();
