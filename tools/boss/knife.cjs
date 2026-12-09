// Dad holding the spread knife, for a picture.  GPU=1 PORT=5185 node tools/boss/knife.cjs   env V='[{"k":{..},"arm":{..}},..]'
const { open } = require('../couch-round/lib.cjs'); const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '../local/out/boss');
const V = JSON.parse(process.env.V || '[{}]'), VIEW = JSON.parse(process.env.VIEW || '[120,545,150,325]');
(async () => {
  const { browser, page, errors } = await open('?boss&nohint', { w: 390, h: 844, init: `try{localStorage.setItem('cw.km.intros.v1','{"family":1}')}catch(e){}`, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(1200); await page.click('#bossGo'); await page.clock.runFor(900); await page.evaluate(() => window.__boss.begin()); await page.clock.runFor(1500);
  for (let i = 0; i < 14; i++) { await page.mouse.click(200, 300); await page.clock.runFor(300); if ((await page.evaluate(() => window.__boss.fight.phase)) === 'fight') break; }
  const run = async (ms) => { for (let i = 0; i < ms / 100; i++) { await page.evaluate(() => { window.__boss.BF.hurt = 0.5; }); await page.clock.runFor(100); } };
  await run(1200);
  await page.addStyleTag({ content: '#hud,.pop,#bossBar,#dadBar,[id^=boss]:not(canvas),.bosscard{visibility:hidden!important}' });
  await page.evaluate((v) => { window.__game.camera.setViewOffset(390, 844, v[0], v[1], v[2], v[3]); window.__stand0 = JSON.stringify(window.__boss.BF.stand); }, VIEW);
  const names = [];
  for (let i = 0; i < V.length; i++) {
    await page.evaluate((v) => { if (window.__k) window.__k.removeFromParent(); const st = window.__boss.BF.stand; for (const k of Object.keys(st)) delete st[k]; Object.assign(st, JSON.parse(window.__stand0), v.arm || {}); window.__k = v.solo ? window.__knife({ x: window.__r21.B.x, y: window.__boss.arena.y + 0.62, z: 0.7, ...(v.k || {}) }) : window.__knife({ hand: v.hand || "Hand_R", ...(v.k || {}) }); if (v.face) window.__r21.B.face = v.face; }, V[i]);
    await run(500); await page.evaluate((v) => { window.__boss.BF.hurt = 0; const k = window.__k; if (v.world && k && !v.solo) { const Q = k.quaternion.constructor, E = k.rotation.constructor; const hq = k.parent.getWorldQuaternion(new Q()).invert(); k.quaternion.copy(hq.multiply(new Q().setFromEuler(new E(v.world[0], v.world[1], v.world[2])))); } }, V[i]); await page.clock.runFor(34); const n = 'knife-' + i; names.push(n); await page.screenshot({ path: path.join(OUT, n + '.png') });
  }
  const b2 = await browser.newPage({ viewport: { width: names.length * 398 + 8, height: 852 } });
  await b2.setContent('<body style="margin:0;background:#333;display:flex">' + names.map((n) => '<img style="width:390px;margin:4px" src="data:image/png;base64,' + fs.readFileSync(path.join(OUT, n + '.png')).toString('base64') + '">').join(''));
  await b2.screenshot({ path: path.join(OUT, 'sheet-knife.png') });
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 6).join('\n') || 'no errors'); await browser.close();
})();
