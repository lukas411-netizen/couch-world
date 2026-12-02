// scripted story capture: OPS="r1500,t,s,..." r<ms> run the clock, t tap the story on, s shoot, j<js> run js
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
(async () => {
  const W = +(process.env.W||390), H = +(process.env.H||844);
  const { browser, page, errors } = await open(process.env.Q||'?intro', { w: W, h: H, dpr: +(process.env.DPR||1), clock: true, seed: 7 });
  let i = 0;
  for (const op of (process.env.OPS||'').split(',')) {
    if (op[0] === 'r') await page.clock.runFor(+op.slice(1));
    else if (op === 't') { await page.evaluate(() => document.getElementById('kmIntro')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await page.clock.runFor(350); }
    else if (op === 's') await page.screenshot({ path: `/home/user/shots/${process.env.N||'q'}${i++}.png` });
  }
  console.log(errors.join('\n'));
  await browser.close();
})();
