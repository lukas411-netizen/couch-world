// the tape measure: pictures of what is coming up, at the start, near the key, with and without a house save
const { open } = require('./lib.cjs');
const W = Number(process.env.W || 390), H = Number(process.env.H || 844), OUT = process.env.OUT || '/home/user/shots';
(async () => {
  for (const [name, house] of [['fresh', null], ['bertram', { found: ['bertram', 'home:jigsaw'], bags: { keira: [{ id: 'earring', n: 1 }], mila: [] }, inbox: ['pick'] }]]) {
    const init = house ? `localStorage.setItem('kmhouse.next.v1', ${JSON.stringify(JSON.stringify(house))}); localStorage.setItem('kmhouse.v1', ${JSON.stringify(JSON.stringify(house))});` : '';
    const { browser, page, errors } = await open('', { w: W, h: H, init });
    await page.waitForTimeout(3500);
    await page.evaluate(() => window.__game.play());
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/tape_${name}_start_${W}.png`, clip: { x: 0, y: 0, width: W, height: 120 } });
    const have = await page.evaluate(() => [...window.__game.level.have].join(',') + ' want=' + window.__game.level.wantKey);
    for (const m of (process.env.MS || "70,360,430").split(",").map(Number)) {
      await page.evaluate((m) => { const G = window.__game; G.level.add('normal', 0, m / 2 - 0.4, 6); G.B.x = 0; G.B.y = m / 2; G.B.vy = 15; }, m);
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${OUT}/tape_${name}_${m}_${W}.png`, clip: { x: 0, y: 0, width: W, height: 120 } });
      if (process.env.FULL) await page.screenshot({ path: `${OUT}/full_${name}_${m}_${W}.png` });
    }
    console.log(name, 'have:', have, errors.length ? errors.join('\n') : 'no errors');
    await browser.close();
  }
})();
