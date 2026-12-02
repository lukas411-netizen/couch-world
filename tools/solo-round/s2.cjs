// frame-exact captures with a controlled clock: env Q, W, H, N, JS (run once), STEPS="ms,ms,..." (advance then shoot), CLIP
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
(async () => {
  const W = +(process.env.W||390), H = +(process.env.H||844);
  const { browser, page, errors } = await open(process.env.Q||'?nointro', { w: W, h: H, dpr: +(process.env.DPR||1), clock: true, seed: +(process.env.SEED||7) });
  await page.clock.runFor(+(process.env.PRE||2500));
  if (process.env.JS) await page.evaluate(process.env.JS);
  const clip = process.env.CLIP ? (([x,y,width,height]) => ({x,y,width,height}))(process.env.CLIP.split(',').map(Number)) : undefined;
  let i = 0;
  for (const ms of (process.env.STEPS||'500').split(',').map(Number)) {
    await page.clock.runFor(ms);
    if (process.env.EACH) await page.evaluate(process.env.EACH);
    await page.screenshot({ path: `/home/user/shots/${process.env.N||'f'}${i++}.png`, clip });
  }
  if (process.env.OUT) console.log(JSON.stringify(await page.evaluate(process.env.OUT)));
  console.log(errors.join('\n'));
  await browser.close();
})();
