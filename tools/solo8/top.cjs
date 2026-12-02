// round 8: the light on The Way Out, at half and full strength
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3');
    localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: 9900, owned: [], skin: '', muted: false })); localStorage.setItem('cw.shop.v1', JSON.stringify({ lift: 1 })); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&autopilot', { w: 390, h: 844, init });
  await page.waitForTimeout(3000);
  for (let i = 0; i < 40; i++) { const t = await page.evaluate(() => document.getElementById('liftBtn')?.textContent || ''); if (t.includes('at 9,500 m')) break; await page.click('#liftBtn'); await page.waitForTimeout(60); }
  await page.evaluate(() => window.__game.play(0, false, true));
  await page.waitForTimeout(5000);
  for (const k of [0.5, 1]) { await page.evaluate((k) => { window.__r8.LM.dbg = k; }, k); await page.waitForTimeout(700); await page.screenshot({ path: `/home/user/shots/top_${k}.png` }); }
  console.log(await page.evaluate(() => window.__game.state + ' ' + Math.floor(window.__game.maxY * 2)), errors.slice(0, 5).join('|'));
  await browser.close();
})();
