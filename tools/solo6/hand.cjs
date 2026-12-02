// round 6: the hand. Autopilot climb, the hand is due at once; frames every 0.35 s while it is about
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const fs = require('fs'); const { execSync } = require('child_process');
const OUT = process.env.OUT || 'hand', D = `/home/user/shots/${OUT}`;
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); } catch (e) {} ${process.env.INIT || ''}`;
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: +(process.env.W || 390), h: +(process.env.H || 844), init });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `${D}/00_title.png` });
  await page.evaluate((w) => window.__game.play(w, false, true), +(process.env.WHO || 0));
  await page.waitForTimeout(2500);
  await page.evaluate(() => { window.__r6.H.nextM = 0; });
  let n = 1, seen = 0;
  for (let i = 0; i < 60 && n < 22; i++) {
    await page.waitForTimeout(300);
    const st = await page.evaluate(() => ({ h: window.__r6.H.st, s: window.__game.state, m: Math.floor(window.__game.maxY * 2), rush: window.__game.B.rush }));
    if (st.h === 'grope' && !process.env.MISS) await page.evaluate(() => { const g = window.__game, h = window.__r6; g.B.x = h.H.hx; });
    if (st.h !== 'off') { seen++; await page.screenshot({ path: `${D}/${String(n++).padStart(2, '0')}_${st.h}.png` }); console.log(n, JSON.stringify(st)); }
    else if (seen) break;
    if (st.s === 'over') break;
  }
  console.log(errors.slice(0, 8).join('\n') || 'no errors');
  await browser.close();
  execSync(`montage ${D}/*.png -tile 8x -geometry 293x634+2+2 -background '#222' ${D}.png`);
})();
