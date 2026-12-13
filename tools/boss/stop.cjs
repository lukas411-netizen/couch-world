// Dad stood still before a run, and stood still after one, each way.  GPU=1 PORT=5185 node tools/boss/stop.cjs
const { open } = require('../couch-round/lib.cjs'); const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '../local/out/boss');
(async () => {
  const { browser, page, errors } = await open('?boss&nohint', { w: 390, h: 844, init: `try{localStorage.setItem('cw.km.intros.v1','{"family":1}')}catch(e){}`, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(1200); await page.click('#bossGo'); await page.clock.runFor(900); await page.evaluate(() => window.__boss.begin()); await page.clock.runFor(1500);
  for (let i = 0; i < 14; i++) { await page.mouse.click(200, 300); await page.clock.runFor(300); if ((await page.evaluate(() => window.__boss.fight.phase)) === 'fight') break; }
  const run = async (ms) => { for (let i = 0; i < ms / 100; i++) { await page.evaluate(() => { window.__boss.BF.hurt = 0.5; }); await page.clock.runFor(100); } };
  const names = []; const shot = async (n) => { await page.evaluate(() => { window.__boss.BF.hurt = 0.5; }); names.push(n); await page.screenshot({ path: path.join(OUT, n + '.png'), clip: { x: 0, y: 520, width: 390, height: 230 } }); console.log(n, JSON.stringify(await page.evaluate(() => { const b = window.__game.bob || {}; const B = window.__r21.B; return { x: +B.x.toFixed(2), y: +(B.y - window.__boss.arena.y).toFixed(2), vx: +B.vx.toFixed(2), bx: +window.__boss.fight.x.toFixed(2) }; }))); };
  await run(1500); await shot('s0-before');
  await page.keyboard.down('ArrowRight'); await run(500); await shot('s1-running'); await page.keyboard.up('ArrowRight'); await run(1200); await shot('s2-after-right');
  await page.keyboard.down('ArrowLeft'); await run(900); await page.keyboard.up('ArrowLeft'); await run(1200); await shot('s3-after-left');
  const b2 = await browser.newPage({ viewport: { width: names.length * 398 + 8, height: 246 } });
  await b2.setContent('<body style="margin:0;background:#333;display:flex">' + names.map((n) => '<img style="width:390px;margin:4px" src="data:image/png;base64,' + fs.readFileSync(path.join(OUT, n + '.png')).toString('base64') + '">').join(''));
  await b2.screenshot({ path: path.join(OUT, 'sheet-stop.png') });
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 6).join('\n') || 'no errors'); await browser.close();
})();
