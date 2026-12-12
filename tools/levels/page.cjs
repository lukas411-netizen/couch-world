// The Levels button and page in the real game: fresh player, then with level 1 beaten, then a tap on level 2.  PORT=5174 node tools/levels/page.cjs
const { open } = require('../couch-round/lib.cjs');
(async () => {
  for (const [tag, init] of [['fresh', ''], ['beaten', `localStorage.setItem('cw.levels.v1','[1]');`]]) {
    const { browser, page, errors } = await open('?nohint', { w: 390, h: 844, init: `try{localStorage.setItem('cw.km.intros.v1','{"family":1}');${init}}catch(e){}`, clock: true, dpr: 2, seed: 7 });
    await page.clock.runFor(2500); const stop = () => page.evaluate(() => document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { a.pause(); } }));
    await stop(); await page.screenshot({ path: `/tmp/out/pg-${tag}-home.png` });
    await page.click('#levelsBtn'); await page.clock.runFor(600); await page.waitForTimeout(500); await page.screenshot({ path: `/tmp/out/pg-${tag}-open.png` });
    const cards = await page.evaluate(() => [...document.querySelectorAll('#lvSheet .lv')].map((e) => e.className + ':' + e.innerText.replace(/\n/g, ' ')));
    console.log(tag, cards.join(' | '));
    if (tag === 'beaten') { await page.click('#lvSheet button.lv:nth-of-type(2)'); await page.clock.runFor(3000); console.log('picked', JSON.stringify(await page.evaluate(() => ({ state: window.__game.state, lv: window.__level.now.n, sheet: document.getElementById('lvSheet').className, saved: localStorage.getItem('cw.level.v1') })))); }
    else { await page.click('#lvBack'); await page.clock.runFor(500); console.log('closed', await page.evaluate(() => document.getElementById('lvSheet').className + '|' + window.__game.state)); }
    console.log(errors.filter((e) => !/404/.test(e)).slice(0, 4).join('\n') || 'no errors'); await browser.close();
  }
})();
