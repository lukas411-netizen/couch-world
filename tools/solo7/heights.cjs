// round 7: one frame from each floor's look. env: STARTS (comma list of 500 m marks), OUT, SECS
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const fs = require('fs'); const { execSync } = require('child_process');
const OUT = process.env.OUT || 'looks', D = `/home/user/shots/${OUT}`;
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const starts = (process.env.STARTS || '0,500,1000').split(',').map(Number);
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3');
    localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: 9900, owned: [], skin: '', muted: false }));
    localStorage.setItem('cw.shop.v1', JSON.stringify({ lift: 1 })); } catch (e) {}`;
  for (const start of starts) {
    const { browser, page, errors } = await open('?nohint&nointro&autopilot' + (process.env.Q || ''), { w: 390, h: 844, init });
    await page.waitForTimeout(3000);
    if (start) for (let i = 0; i < 40; i++) { const t = await page.evaluate(() => document.getElementById('liftBtn')?.textContent || ''); if (t.includes("at " + start.toLocaleString() + " m")) break; await page.click('#liftBtn'); await page.waitForTimeout(60); }
    await page.evaluate((w) => window.__game.play(w, false, true), +(process.env.WHO || 0));
    await page.waitForTimeout(+(process.env.SECS || 9) * 1000);
    const st = await page.evaluate(() => ({ s: window.__game.state, m: Math.floor(window.__game.maxY * 2) }));
    await page.screenshot({ path: `${D}/${String(start).padStart(5, '0')}.png` });
    console.log(start, JSON.stringify(st), errors.slice(0, 3).join(' | '));
    await browser.close();
  }
  execSync(`montage ${D}/*.png -tile 7x -geometry 280x606+2+2 -background '#222' ${D}.png`);
})();
