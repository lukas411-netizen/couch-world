// close-ups of Dad in the boss fight: stood, turned, running. GPU=1 PORT=5185 node tools/boss/stance.cjs
const { open } = require('../couch-round/lib.cjs'); const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '../local/out/boss');
(async () => {
  const { browser, page } = await open('?boss&nohint' + (process.env.Q || ''), { w: 390, h: 844, init: `try{localStorage.setItem('cw.km.intros.v1','{"family":1}')}catch(e){}`, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(1200); await page.click('#bossGo'); await page.clock.runFor(900);
  await page.evaluate(() => window.__boss.begin()); await page.clock.runFor(1500);
  const info = () => page.evaluate(() => { const h = window.__r14.bob, B = window.__r21.B; return { x: +B.x.toFixed(2), pose: h.pose, airW: +h.airW.toFixed(2), dadPitch: +h.dadPitch.toFixed(2), dadRoll: +h.dadRoll.toFixed(2), lean: +h.lean.toFixed(2), twirl: +h.twirl.toFixed(2), flailT: +h.flailT.toFixed(2), ground: window.__boss.BF.ground }; });
  const names = [];
  const close = async (n) => { const q = await page.evaluate(() => { const B = window.__r21.B, c = window.__game.camera, v = c.position.clone().set(B.x, B.y + 0.7, 0).project(c); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight }; }); names.push(n); await page.screenshot({ path: path.join(OUT, n + '.png'), clip: { x: Math.max(0, Math.min(210, q.x - 90)), y: Math.max(0, q.y - 110), width: 180, height: 180 } }); };
  for (let i = 0; i < 12; i++) { await page.mouse.click(200, 300); await page.clock.runFor(300); }
  await page.clock.runFor(1500); await page.keyboard.press('Space'); await page.clock.runFor(180); await close('s0-jump-up'); await page.clock.runFor(330); await close('s1-jump-down'); await page.clock.runFor(900);
  await page.clock.runFor(1500); console.log('still', JSON.stringify(await info())); await close('s2-still');
  await page.keyboard.down('ArrowRight'); await page.clock.runFor(200); console.log('run', JSON.stringify(await info())); await close('s3-run'); await page.clock.runFor(90); await close('s4-run'); await page.clock.runFor(90); await close('s5-run');
  await page.keyboard.up('ArrowRight'); await page.keyboard.down('ArrowLeft'); await page.clock.runFor(330); await close('s6-left'); await page.keyboard.press('Space'); await page.clock.runFor(200); await close('s7-jump'); await page.keyboard.press('Space'); await page.clock.runFor(90); await close('s8-kick'); await page.keyboard.up('ArrowLeft');
  const b2 = await browser.newPage({ viewport: { width: names.length * 250 + 10, height: 250 } });
  await b2.setContent('<body style="margin:0;background:#333;display:flex">' + names.map((n) => '<img style="height:240px;margin:4px" src="data:image/png;base64,' + fs.readFileSync(path.join(OUT, n + '.png')).toString('base64') + '">').join(''));
  await b2.screenshot({ path: path.join(OUT, 'sheet-s.png') }); await browser.close();
})();
