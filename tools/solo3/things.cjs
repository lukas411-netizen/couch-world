// the round 4 things side by side, frozen-ish: node things.cjs name
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const N = process.argv[2] || 'things';
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro', { w: 390, h: 844, dpr: 2, init });
  await page.waitForTimeout(2500); await page.evaluate(() => window.__game.play(0, false, true));
  await page.waitForTimeout(600);
  await page.evaluate(() => { const G = window.__game, L = G.level, B = G.B; L.reset(1.2); L.topY = 1e9;
    L.add('normal', 0, 2, 3);
    L.add('normal', -1.7, 4.4, 1.5, 'footrest'); L.add('normal', 1.4, 4.6, 2.1, 'band');
    L.add('normal', -1.6, 7.0, 1.6, 'wrap'); L.add('normal', 1.6, 7.2, 1.5, 'quarter');
    const b = L.add('moving', -1.5, 9.8, 1.5, 'battery'); b.vx = 0.4; L.add('normal', 1.6, 9.9, 1.4, 'slipper');
    const z = G.hz.makeComb ? null : null; void z;
    B.x = 0; B.y = 2.2; B.vy = 2; });
  await page.evaluate(() => { const G = window.__game; import('/src/stuff.ts').then((m) => { const c = m.makeZipper(0.2, 11.8, 2.4); G.level.combs.push(c); G.level.scene.add(c.m); }); });
  await page.waitForTimeout(500);
  await page.evaluate(() => { const B = window.__game.B; B.y = 6; B.vy = 0.5; B.x = 0; });
  await page.waitForTimeout(250);
  await page.screenshot({ path: `/home/user/shots/${N}.png` });
  console.log(errors.join('\n'));
  await browser.close();
})();
