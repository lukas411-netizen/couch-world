const { open } = require('./lib.cjs');
(async () => {
  const { browser, page, errors } = await open('', { w: Number(process.env.W || 390), h: Number(process.env.H || 844) });
  await page.evaluate(() => window.__game.play && window.__game.play());
  await page.waitForTimeout(1500);
  for (const short of (process.env.S || "0.3,0.8,1.1,1.4,2.0").split(",").map(Number)) {
    const r = await page.evaluate(async (short) => {
      const G = window.__game, L = G.level, B = G.B;
      if (G.state === 'play') { G.gameOver(); await new Promise((r) => setTimeout(r, 1500)); } G.play(); for (let i = 0; i < 100 && G.state !== 'play'; i++) await new Promise((r) => setTimeout(r, 50)); await new Promise((r) => setTimeout(r, 600)); const st0 = G.state;
      L.reset(1.2); L.topY = 1e9;
      const PH = 0.34;
      const base = L.add('normal', 0, 20, 3.5);
      const top0 = 20 + PH / 2, apex = top0 + 15.5 * 15.5 / 64;
      const p = L.add('normal', 0.2, apex + short - PH / 2, 1.3);
      B.x = 0; B.y = top0 + 0.01; B.vy = -1; B.vx = 0; B.rush = 0;
      let maxY = 0, landedHigh = false, caught = false; const pt = p.y + PH / 2;
      const t0 = performance.now();
      while (performance.now() - t0 < 2200) {
        await new Promise((res) => requestAnimationFrame(res));
        maxY = Math.max(maxY, B.y); if (G.catching) caught = true;
        if (B.vy > 10 && B.y > pt - 0.05 && B.y < pt + 1) landedHigh = true;
      }
      return { st0, short, maxAbove: +(maxY - (p.y + PH / 2)).toFixed(2), caught, landedHigh, state: G.state };
    }, short);
    console.log(JSON.stringify(r));
  }
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})();
