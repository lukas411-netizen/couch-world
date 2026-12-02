const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const D = '/home/user/shots/r11';
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all', { w: 390, h: 844, init: `localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); localStorage.setItem('cw.pennies.v1','9000'); localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: 2400, owned: [], skin: '', muted: true }));` });
  await page.waitForTimeout(6000);
  await page.click('.fam.spotfam'); await page.waitForTimeout(1500);
  for (const p of [0, 1, 2, 3]) {
    await page.click(`.sp-p >> nth=${p}`); await page.waitForTimeout(800);
    const n = await page.locator('.sp-fit').count();
    for (let f = 1; f < n; f++) {
      await page.click(`.sp-fit >> nth=${f}`); await page.waitForTimeout(150);
      await page.evaluate(() => { window.__r11.SP.vel = 0; window.__r11.SP.turn = 0.25; window.__r11.SP.hopT = 9; });
      await page.waitForTimeout(120);
      await page.evaluate(() => { window.__r11.SP.vel = 0; window.__r11.SP.turn = 0.25; });
      await page.screenshot({ path: `${D}/fit-${p}-${f}.png`, clip: { x: 60, y: 60, width: 270, height: 400 } });
    }
    const xs = await page.locator('.sp-x').count();
    for (let x = 0; x < xs; x++) await page.click(`.sp-x >> nth=${x}`);
    await page.waitForTimeout(300); await page.evaluate(() => { window.__r11.SP.vel = 0; window.__r11.SP.turn = 0.35; window.__r11.SP.hopT = 9; }); await page.waitForTimeout(150);
    await page.screenshot({ path: `${D}/ex-${p}.png`, clip: { x: 60, y: 60, width: 270, height: 400 } });
  }
  await page.screenshot({ path: `${D}/drawer-all.png` });
  console.log(errors.join('\n') || 'ok');
  await browser.close();
})();
