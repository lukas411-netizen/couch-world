// round 9: the ticket after a fall. env: BEST, AT (metres to fall at), OUT, INIT, W, H
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
(async () => {
  const best = +(process.env.BEST || 700), at = +(process.env.AT || 650), OUT = process.env.OUT || 'ticket';
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3');
    localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: ${best}, owned: [], skin: '', muted: true })); ${process.env.INIT || ''} } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: +(process.env.W || 390), h: +(process.env.H || 844), init });
  await page.waitForTimeout(2500);
  const r = await page.evaluate((at) => { const g = window.__game; g.play(+(new URLSearchParams(location.search).get('who') || 0), false, true); let x = 0; while (g.maxY * 2 < at && x++ < 400) { const s = window.__r9.sim(1); if (s.state !== 'play' && s.state !== 'dive' && s.state !== 'launch') break; } return { m: Math.floor(g.maxY * 2), s: g.state }; }, at);
  console.log(JSON.stringify(r));
  await page.waitForTimeout(600); await page.screenshot({ path: `/home/user/shots/${OUT}_play.png` });
  await page.evaluate(() => { if (window.__game.state === 'play') window.__r7.startSpit(); });
  await page.waitForTimeout(1500); await page.mouse.click(200, 300);
  await page.waitForFunction(() => !document.getElementById('over').classList.contains('hidden'), null, { timeout: 120000 });
  await page.waitForTimeout(700); await page.screenshot({ path: `/home/user/shots/${OUT}_a.png` });
  await page.evaluate(() => document.getElementById('recap')?.classList.add('skip')); await page.waitForTimeout(500);
  await page.screenshot({ path: `/home/user/shots/${OUT}.png` });
  console.log(errors.slice(0, 6).join('\n') || 'no errors');
  await browser.close();
})();
