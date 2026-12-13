// round 21: the pause card with its two boxes (phone pictures), each feel's bounce height and air time, a click on every
// sound pad, and half a minute of autopilot climbing on a few feels to shake out errors.
// GPU=1 PORT=4173 node tools/solo21/pause.cjs  -> temp/s21/pause
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'), os = require('os'), path = require('path');
const SH = process.env.OUT || path.join(os.tmpdir(), 's21', 'pause'); fs.mkdirSync(SH, { recursive: true });
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all&god&autopilot', { w: 390, h: 844, init: save, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(1500);
  await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(9000);
  // bounce height and air time per feel
  const rows = [];
  for (const id of await page.evaluate(() => window.__r21.FEELS.map((f) => f.id))) {
    const r = await page.evaluate((id) => { const R = window.__r21; R.feelSet(R.FEELS.find((f) => f.id === id)); return 1; }, id);
    await page.clock.runFor(3000);
    // watch two bounces: highest rise above the seat he left, and the time between landings
    const m = await page.evaluate(async () => 0);
    let y0 = null, top = 0, t = 0, lastVy = 0, lands = [], rise = 0;
    for (let i = 0; i < 240; i++) { await page.clock.runFor(1000 / 60); t += 1 / 60; const b = await page.evaluate(() => ({ y: window.__r21.B.y, vy: window.__r21.B.vy }));
      if (lastVy <= 0 && b.vy > 8) { lands.push(t); y0 = b.y; top = 0; } if (y0 !== null) { top = Math.max(top, b.y - y0); rise = Math.max(rise, top); } lastVy = b.vy; }
    rows.push(`${id.padEnd(7)} rise ${rise.toFixed(2)}  bounce every ${lands.length > 1 ? ((lands[lands.length - 1] - lands[0]) / (lands.length - 1)).toFixed(2) : '?'} s  dead ${await page.evaluate(() => window.__r21.dead)}`);
  }
  console.log(rows.join('\n'));
  await page.evaluate(() => { const R = window.__r21; R.feelSet(R.FEELS[0]); });
  await page.evaluate(() => window.__r21.togglePause(true)); await page.clock.runFor(300);
  await page.screenshot({ path: path.join(SH, '1-paused.png') });
  await page.click('#pFeel'); await page.clock.runFor(200); await page.screenshot({ path: path.join(SH, '2-feel.png') });
  await page.click('#feelBox button:nth-child(2)'); await page.clock.runFor(100);
  console.log('feel now', await page.evaluate(() => window.__r21.feel.id), 'saved', await page.evaluate(() => localStorage.getItem('cw.feel.v1')));
  await page.click('#pSfx'); await page.clock.runFor(200); await page.screenshot({ path: path.join(SH, '3-sounds.png') });
  const n = await page.evaluate(() => { const bs = [...document.querySelectorAll('#sfxBox button')]; bs.forEach((b) => b.click()); return bs.length; });
  await page.clock.runFor(500);
  console.log('sound pads clicked', n, 'picks', await page.evaluate(() => localStorage.getItem('cw.sfxpicks.v1')));
  await page.evaluate(() => { document.querySelector('#sfxBox').scrollTop = 99999; }); await page.clock.runFor(100); await page.screenshot({ path: path.join(SH, '4-sounds-end.png') });
  await page.click('#resume'); await page.clock.runFor(20000);
  console.log('after 20 s more:', await page.evaluate(() => ({ y: Math.round(window.__r21.B.y * 2), state: window.__game.state })));
  console.log(SH, errors.filter((e) => !/404/.test(e)).slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
