// the bug close-up in the owner's manual (Luke 2026-12-13): opens the BUGS page, taps a found bug, spins it, pokes it, glow on/off
// PORT=<vite port> OUT=<dir> BUG=<crit index> node tools/plunge/bugcard13.cjs
const { open } = require('../couch-round/lib.cjs');
const OUT = process.env.OUT || '/tmp/bc', CI = +(process.env.BUG ?? 0);
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, dpr: +(process.env.DPR || 1) });
  const P = (f, a) => page.evaluate(f, a);
  await page.waitForFunction((ci) => window.__phone.p.crit?.[ci]?.calm, CI, { timeout: 120000 });
  await P(() => { const p = window.__phone.p; p.save.seen = [0, 1, 2, 3, 4, 5, 6, 7, 9, 11, 23, 25, 26, 28, 30, 31, 32, 33, 34]; p.save.sq = { 0: 37, 2: 12 }; p.save.met = { 1: 0 }; p.save.taught.howto = 1; p.howto.show(); p.howto.page(4); });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/0-page.png` });
  await page.click(`#rd .hto .bg[data-bug="${CI}"]`); await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/1-card.png` });
  const st = await page.$('#rd .bcd .st'); const b = await st.boundingBox(); const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
  // swipe to spin
  await page.mouse.move(cx - 80, cy); await page.mouse.down(); for (let i = 1; i <= 8; i++) { await page.mouse.move(cx - 80 + i * 20, cy, { steps: 1 }); await page.waitForTimeout(30); } await page.mouse.up();
  await page.waitForTimeout(250); await page.screenshot({ path: `${OUT}/2-spin.png` });
  await page.waitForTimeout(3500);
  // poke
  await page.mouse.click(cx, cy); await page.waitForTimeout(200); await page.screenshot({ path: `${OUT}/3-poke.png` });
  await page.waitForTimeout(2000);
  // glow off
  await page.click('#rd .bcd .sw'); await page.waitForTimeout(1200); await page.screenshot({ path: `${OUT}/4-glowoff.png` });
  console.log('page still', await P(() => window.__phone.p.howto.i), 'errors', errors.slice(0, 5));
  await browser.close();
})();
