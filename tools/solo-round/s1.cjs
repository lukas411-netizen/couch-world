// node s1.cjs  (env: W H N Q DPR WAIT CLIP="x,y,w,h" JS="code to run in page")
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
(async () => {
  const W = +(process.env.W||390), H = +(process.env.H||844);
  const { browser, page, errors } = await open(process.env.Q||'?nointro', { w: W, h: H, dpr: +(process.env.DPR||1) });
  await page.waitForTimeout(+(process.env.WAIT||3500));
  if (process.env.JS) { await page.evaluate(process.env.JS); await page.waitForTimeout(+(process.env.WAIT2||1500)); }
  const clip = process.env.CLIP ? (([x,y,width,height]) => ({x,y,width,height}))(process.env.CLIP.split(',').map(Number)) : undefined;
  const n = +(process.env.SHOTS||1);
  for (let i = 0; i < n; i++) { await page.screenshot({ path: '/home/user/shots/' + (process.env.N||'s') + (n > 1 ? i : '') + '.png', clip }); if (n > 1) await page.waitForTimeout(+(process.env.GAP||300)); }
  console.log(errors.join('\n'));
  await browser.close();
})();
