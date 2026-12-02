const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const D = '/home/user/shots/r11';
const W = +(process.env.W || 390), Hh = +(process.env.H || 844), tag = process.env.TAG || 'p';
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all', { w: W, h: Hh, init: `localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); localStorage.setItem('cw.pennies.v1','900'); localStorage.setItem('cw.shop.v1', JSON.stringify({spring:2, magnet:1, catch:1, lift:1})); localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: 2400, owned: [], skin: '', muted: true }));` });
  await page.waitForTimeout(6000);
  await page.screenshot({ path: `${D}/${tag}-title.png` });
  await page.click('.fam.spotfam'); await page.waitForTimeout(2500);
  await page.screenshot({ path: `${D}/${tag}-looks0.png` });
  await page.click('.sp-tabs button[data-t="shop"]'); await page.waitForTimeout(2000);
  await page.screenshot({ path: `${D}/${tag}-shop.png` });
  await page.click('.sp-up >> nth=0'); await page.waitForTimeout(200);
  await page.screenshot({ path: `${D}/${tag}-shop-buy.png` });
  await page.click('.sp-tabs button[data-t="looks"]'); await page.waitForTimeout(800);
  for (const i of [1, 2, 3]) { await page.click(`.sp-p >> nth=${i}`); await page.waitForTimeout(2500); await page.screenshot({ path: `${D}/${tag}-looks${i}.png` }); }
  await page.click('#spBack'); await page.waitForTimeout(1500);
  await page.screenshot({ path: `${D}/${tag}-back.png` });
  console.log(errors.join('\n') || 'ok');
  await browser.close();
})();
