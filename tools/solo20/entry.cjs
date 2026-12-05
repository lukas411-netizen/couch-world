// round 20: Dad's whole way into the couch as a film strip (the game's own camera). env OUT, W, H, STEP (ms), N, Q (extra
// query, e.g. &entrylong), RUNS (how many entries were made before: 0 = the first, long one), TAP=1 taps through lines
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const { outDir, montage, frames } = require('./util.cjs');
const D = outDir('entry');
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const W = +(process.env.W || 390), H = +(process.env.H || 844), STEP = +(process.env.STEP || 250), N = +(process.env.N || 80);
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); localStorage.setItem('cw.entry.v1', '${process.env.RUNS || 0}'); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro' + (process.env.Q || ''), { w: W, h: H, init, clock: true, dpr: +(process.env.DPR || 1) });
  const fast = async (ms) => { await page.evaluate(() => { const r = window.__game.renderer; if (!r.__real) { r.__real = r.render; } r.render = () => {}; }); await page.clock.runFor(Math.max(0, ms - 34)); await page.evaluate(() => { const r = window.__game.renderer; r.render = r.__real; }); await page.clock.runFor(34); };
  await page.addStyleTag({ content: '#toast{display:none!important}' });   // the no-tilt notice only shows on a touch screen with no tilt sensor (this test browser)
  await fast(3000);
  await page.evaluate(() => { window.__game.play(4); });
  await fast(60);
  await page.evaluate(() => { window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 50, gamma: 0 })); document.querySelectorAll('.toast,#toast').forEach((e) => e.classList.remove('show')); });
  let last = '';
  for (let i = 0; i < N; i++) {
    await fast(STEP);
    const st = await page.evaluate(() => ({ s: window.__game.state, i: window.__e20.ACT.i, k: window.__e20.ACT.kind, say: document.querySelector('.pop.say.row')?.textContent || '' }));
    await page.evaluate(() => document.getAnimations().forEach((a) => { try { if (!a.effect?.target?.matches?.('.pop, .fs-me, .fs-up')) return; a.currentTime = Math.min(600, (a.effect?.getTiming().duration || 600) * 0.5); a.pause(); } catch (e) {} }));
    await page.screenshot({ path: `${D}/f${String(i).padStart(3, '0')}.png` });
    const tag = `${st.s} ${st.k} ${st.i} ${st.say}`; if (tag !== last) { console.log(i, tag); last = tag; }
    if (st.s === 'play' && !process.env.ON) break;
  }
  console.log(errors.slice(0, 8).join('\n') || 'no errors');
  await browser.close();
  const crop = process.env.CROP ? process.env.CROP.split(',').map(Number) : undefined, cell = (process.env.CELL || '195,422').split(',').map(Number);
  await montage(frames(D, /^f.*.png$/), `${D}.png`, +(process.env.COLS || 10), cell[0], cell[1], crop);   // env CROP="left,top,width,height" in screenshot pixels, COLS, CELL="w,h"
})();
