// round 10: each floor's landmark seen on its own wall. env STARTS (500 m marks, comma list), OUT
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const fs = require('fs'); const { execSync } = require('child_process');
const OUT = process.env.OUT || 'marks10', D = `/home/user/shots/${OUT}`;
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const starts = (process.env.STARTS || '1000,1500,2000,2500,3000,3500,4000,4500,5000,5500,6000,6500,7000,7500,8000,8500,9000,9500').split(',').map(Number);
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3');
    localStorage.setItem('cw.keiramila.save.v1', JSON.stringify({ bolts: 0, best: 9900, owned: [], skin: '', muted: true }));
    localStorage.setItem('cw.shop.v1', JSON.stringify({ lift: 1 })); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: 390, h: 844, init });
  await page.waitForTimeout(2500);
  for (const start of starts) {
    for (let i = 0; i < 40; i++) { const t = await page.evaluate(() => document.getElementById('liftBtn')?.textContent || ''); if (new RegExp("(^|[^\\d,])" + start.toLocaleString() + " m").test(t)) break; await page.click('#liftBtn'); await page.waitForTimeout(60); }
    await page.evaluate(() => window.__game.play(0, false, true));
    await page.waitForTimeout(2600);
    const i = 9 + (start - 1000) / 500;
    await page.evaluate((i) => { const r = window.__r8; r.lmReset(); for (let k = 0; k < 27; k++) r.LM.done.add(k); r.lmPut(i, r.camY + 3.5); }, i);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${D}/${String(start).padStart(5, '0')}.png` });
    await page.evaluate(() => { const g = window.__game; g.gameOver(); });
    await page.waitForTimeout(300);
    await page.evaluate(() => { document.getElementById('home')?.click(); });
    await page.waitForTimeout(500);
  }
  console.log(errors.slice(0, 8).join('\n') || 'no errors');
  await browser.close();
  execSync(`montage ${D}/*.png -tile 6x -geometry 390x844+2+2 -background '#222' ${D}.png`);
})();
