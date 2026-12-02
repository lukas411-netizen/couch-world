const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const D = '/home/user/shots/r11';
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all', { w: 390, h: 844, init: `localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); localStorage.setItem('cw.pennies.v1','300'); localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: 2400, owned: [], skin: '', muted: true }));` });
  await page.waitForTimeout(5000);
  await page.click('#shopBtn'); await page.waitForTimeout(1500);
  await page.screenshot({ path: `${D}/flow-shopbtn.png` });
  await page.click('.sp-tabs button[data-t="looks"]'); await page.click('.sp-p >> nth=3'); await page.waitForTimeout(600);
  await page.click('.sp-fit >> nth=3'); await page.waitForTimeout(400); await page.click('.sp-fit >> nth=2'); await page.waitForTimeout(800);
  await page.click('#spBack'); await page.waitForTimeout(1800);
  await page.screenshot({ path: `${D}/flow-back.png` });
  await page.click('#play'); await page.waitForTimeout(5000);
  await page.screenshot({ path: `${D}/flow-play.png` });
  console.log(await page.evaluate(() => [window.__game.state, localStorage.getItem('wear.v1'), localStorage.getItem('fits.v1'), localStorage.getItem('pennies.v1')].join(' | ')));
  console.log(errors.join('\n') || 'ok');
  await browser.close();
})();
