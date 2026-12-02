// a played-in save, then open things. env: W H N CLICK="#id,#id" DPR Q
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
(async () => {
  const W = +(process.env.W||390), H = +(process.env.H||844);
  const init = () => { try {
    localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: 268, owned: ['emerald'], skin: 'emerald', muted: false }));
    localStorage.setItem('cw.box.v1', JSON.stringify(['cheese','button','button','hairtie','brick','brick','brick','granola','bone','earring','candle','earbud','carkeys','sock']));
    localStorage.setItem('cw.floors.v1', JSON.stringify([40, 3, 2, 1, 0, 0, 0, 0, 0, 0]));
    localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 }));
  } catch (e) {} };
  const { browser, page, errors } = await open(process.env.Q||'', { w: W, h: H, dpr: +(process.env.DPR||1), init });
  await page.waitForTimeout(3000);
  let i = 0;
  for (const sel of (process.env.CLICK||'').split(',').filter(Boolean)) {
    if (sel.startsWith('js:')) await page.evaluate(sel.slice(3)); else await page.click(sel);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `/home/user/shots/${process.env.N||'u'}${i++}.png` });
  }
  if (!process.env.CLICK) await page.screenshot({ path: `/home/user/shots/${process.env.N||'u'}0.png` });
  console.log(errors.join('\n'));
  await browser.close();
})();
