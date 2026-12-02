// fork tip / spoon launch strip: node launch.cjs fork|spoon [who]
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const { execSync } = require('child_process'); const fs = require('fs');
const K = process.argv[2] || 'fork', WHO = +(process.argv[3] || 0), N = +(process.env.N || 16), DT = +(process.env.DT || 90);
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&all', { w: 390, h: 844, dpr: 1, init, clock: true, seed: 5 });
  await page.clock.runFor(2500);
  await page.evaluate((w) => window.__game.play(w, false, true), WHO);
  await page.clock.runFor(600);
  await page.evaluate((K) => { const G = window.__game, L = G.level, B = G.B; L.reset(1.2); L.topY = 1e9;
    L.add('normal', 0, 2, 3);
    if (K === 'fork') { L.add('fork', 1.6, 5.0, 1.7, 'fork', 1); B.x = 0.85; B.y = 6.2; B.vy = -1; }
    else { L.add('spoon', 0.6, 5.0, 1.05, 'spoon', -1); B.x = 0.6; B.y = 6.2; B.vy = -1; }
    B.vx = 0; }, K);
  const dir = `/home/user/shots/launch_${K}${WHO}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const log = [];
  for (let i = 0; i < N; i++) {
    await page.clock.runFor(DT);
    await page.screenshot({ path: `${dir}/${String(i).padStart(2, '0')}.png` });
    log.push(await page.evaluate(() => { const B = window.__game.B; return `y${B.y.toFixed(1)} x${B.x.toFixed(2)} vy${B.vy.toFixed(1)}`; }));
  }
  console.log(log.join(' | '));
  console.log(errors.slice(0, 4).join('\n'));
  await browser.close();
  execSync(`montage ${dir}/*.png -tile 8x -geometry 195x422+2+2 -background '#222' ${dir}.png`);
})();
