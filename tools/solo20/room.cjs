// the living room (start screen). TAG=room-now Q='' node tools/solo20/room.cjs   (preview on 4173)
const { open } = require('../couch-round/lib.cjs');
const VET = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: [], skin: '', muted: true }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro' + (process.env.Q || ''), { w: 390, h: 844, init: VET, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(1500);
  await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
  await page.screenshot({ path: `/tmp/shots20/${process.env.TAG}.png` }); console.log('shot', process.env.TAG, errors.slice(0, 3).join('|') || 'no errors'); await browser.close();
})();
