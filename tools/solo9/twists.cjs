// round 9: what the unfair-looking moments look like. Lights out at 6,600 m, Channel 13, a draft's warning. env OUT
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const OUT = process.env.OUT || 'tw';
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); localStorage.setItem('cw.shop.v1', JSON.stringify({ lift: 1 }));
    localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: 9990, owned: [], skin: '', muted: true })); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: 390, h: 844, init });
  await page.waitForTimeout(2500);
  for (let i = 0; i < 40; i++) { const t = await page.evaluate(() => document.getElementById('liftBtn')?.textContent || ''); if (/(^|[^\d,])6,500 m/.test(t)) break; await page.click('#liftBtn'); await page.waitForTimeout(60); }
  await page.evaluate(() => { window.__game.play(0, false, true); window.__r9.sim(6); });
  await page.waitForTimeout(600); await page.screenshot({ path: `/home/user/shots/${OUT}_0lit.png` });
  await page.evaluate(() => { window.__r9.flick.on = 1.3; }); await page.waitForTimeout(350); await page.screenshot({ path: `/home/user/shots/${OUT}_1dark.png` });
  await page.waitForTimeout(2500);
  await page.evaluate(() => { window.__r6.tv13(); }); await page.waitForTimeout(700); await page.screenshot({ path: `/home/user/shots/${OUT}_2tv.png` });
  await page.evaluate(() => { window.__r6.tv.t = 0.01; window.__r9.wind.next = 0.01; }); await page.waitForTimeout(380); await page.screenshot({ path: `/home/user/shots/${OUT}_3draft.png` });
  console.log(await page.evaluate(() => JSON.stringify({ s: window.__game.state, w: window.__r9.wind })));
  console.log(errors.slice(0, 5).join('\n') || 'no errors');
  await browser.close();
  require('child_process').execSync(`cd /home/user/shots && montage ${OUT}_0lit.png ${OUT}_1dark.png ${OUT}_2tv.png ${OUT}_3draft.png -tile 4x -geometry 390x844+3+3 -background '#222' ${OUT}.png`);
})();
