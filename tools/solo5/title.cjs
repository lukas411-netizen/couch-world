// title screen on phone (and desktop with DESK=1). env INIT = extra localStorage script, Q = query, OUT = file name
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
(async () => {
  const desk = !!process.env.DESK;
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); } catch (e) {} ${process.env.INIT || ''}`;
  const { browser, page, errors } = await open((process.env.Q || '?nohint&nointro'), { w: desk ? 1280 : 390, h: desk ? 800 : 844, init, dpr: +(process.env.DPR || 1) });
  await page.waitForTimeout(+(process.env.WAIT || 6000));
  if (process.env.CLICK) { await page.click(process.env.CLICK); await page.waitForTimeout(900); }
  await page.screenshot({ path: `/home/user/shots/${process.env.OUT || 'title'}.png` });
  console.log(errors.slice(0, 6).join('\n') || 'no errors');
  await browser.close();
})();
