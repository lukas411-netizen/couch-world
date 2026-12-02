// a climb on autopilot. env: START (elevator m, needs BEST), BEST, SECS, SHOTS (how many frames), WHO, OUT, INIT
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const fs = require('fs'); const { execSync } = require('child_process');
const OUT = process.env.OUT || 'climb', D = `/home/user/shots/${OUT}`;
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const best = +(process.env.BEST || 0), start = +(process.env.START || 0);
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3');
    ${best ? `localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: ${best}, owned: [], skin: '', muted: false }));` : ''}
    ${start ? `localStorage.setItem('cw.shop.v1', JSON.stringify({ lift: 1 }));` : ''} } catch (e) {} ${process.env.INIT || ''}`;
  const { browser, page, errors } = await open('?nohint&nointro&autopilot' + (process.env.Q || ''), { w: 390, h: 844, init });
  await page.waitForTimeout(4000);
  console.log('best seen', await page.evaluate(() => document.getElementById('climbBest')?.textContent), 'lift', await page.evaluate(() => document.getElementById('liftBtn')?.textContent));
  if (start) { for (let i = 0; i < 40; i++) { const t = await page.evaluate(() => document.getElementById('liftBtn')?.textContent || ''); if (t.includes(start.toLocaleString() + ' m')) break; await page.click('#liftBtn'); await page.waitForTimeout(80); } }
  await page.screenshot({ path: `${D}/00_title.png` });
  await page.evaluate((w) => window.__game.play(w, false, true), +(process.env.WHO || 0));
  const secs = +(process.env.SECS || 30), n = +(process.env.SHOTS || 6);
  for (let i = 1; i <= n; i++) {
    await page.waitForTimeout(secs * 1000 / n);
    const st = await page.evaluate(() => ({ s: window.__game.state, m: Math.floor(window.__game.maxY * 2), p: window.__game.runBolts }));
    console.log(i, JSON.stringify(st));
    await page.screenshot({ path: `${D}/${String(i).padStart(2, '0')}.png` });
    if (st.s === 'over') break;
  }
  if (process.env.END) { await page.evaluate(() => { if (window.__game.state === 'play') window.__game.gameOver(); }); }
  await page.waitForTimeout(3500);
  await page.evaluate(() => document.getElementById('recap')?.classList.add('skip'));
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${D}/zz_recap.png` });
  console.log('pennies now', await page.evaluate(() => localStorage.getItem('pennies.v1')));
  console.log(errors.slice(0, 8).join('\n') || 'no errors');
  await browser.close();
  execSync(`montage ${D}/*.png -tile 8x -geometry 260x563+2+2 -background '#222' ${D}.png`);
})();
