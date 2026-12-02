// drop onto each round 4 thing and log what it does: node landon.cjs
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro', { w: 390, h: 844, init, clock: true, seed: 7 });
  await page.clock.runFor(2500); await page.evaluate(() => window.__game.play(0, false, true)); await page.clock.runFor(600);
  for (const [look, type, w] of [['footrest', 'normal', 1.5], ['band', 'normal', 2.1], ['wrap', 'normal', 1.6], ['quarter', 'normal', 1.5], ['battery', 'moving', 1.5], ['slipper', 'normal', 1.4]]) {
    const out = [];
    if (await page.evaluate('__game.state') !== 'play') { await page.evaluate(() => window.__game.play(0, false, true)); await page.clock.runFor(600); }
    for (let k = 0; k < (look === 'wrap' || look === 'slipper' ? 4 : 1); k++) {
      await page.evaluate(([look, type, w, k]) => { const G = window.__game, L = G.level, B = G.B;
        if (k === 0) { L.reset(1.2); L.topY = 1e9; window.__p = L.add(type, 0.3, 4, w, look); if (type === 'moving') window.__p.vx = 1; }
        B.x = window.__p.x; B.y = window.__p.y + 0.5; B.vy = -3; B.vx = 0; }, [look, type, w, k]);
      await page.clock.runFor(120);
      out.push(await page.evaluate(() => { const B = window.__game.B, p = window.__p; return `vy${B.vy.toFixed(1)} y${p.y.toFixed(2)}${p.broken ? ' BROKEN' : ''}`; }));
      await page.clock.runFor(300);
      out.push(await page.evaluate(() => { const B = window.__game.B; return `x${B.x.toFixed(2)}`; }));
    }
    console.log(look, out.join(' '));
  }
  console.log(errors.slice(0, 5).join('\n') || 'no errors');
  await browser.close();
})();
