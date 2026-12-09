// The level links: ?level=2 opens level 2 alone; with level 1 beaten and no link, the next climb is level 2.  PORT=5174 node tools/levels/link.cjs
const { open } = require('../couch-round/lib.cjs');
(async () => {
  for (const [q, init] of [['?nohint', `localStorage.setItem('cw.levels.v1','[1]');`]]) {
    const { browser, page, errors } = await open(q, { w: 390, h: 844, init: `try{localStorage.setItem('cw.km.intros.v1','{"family":1}');${init}}catch(e){}`, clock: true, dpr: 1, seed: 7 });
    await page.clock.runFor(1200);
    const btn = await page.evaluate(() => (document.getElementById('bossGo') || {}).innerText || '');
    if (btn) { await page.screenshot({ path: '/tmp/out/link.png' }); await page.click('#bossGo'); } else await page.click('#play');
    await page.clock.runFor(6000);
    console.log(q, init, '|', btn.replace(/\n/g, ' '), '|', JSON.stringify(await page.evaluate(() => ({ state: window.__game.state, lv: window.__level.now.n, name: window.__level.now.name, y: Math.round(window.__r21.B.y), arena: window.__boss.arena && window.__boss.arena.y }))), errors.filter((e) => !/404/.test(e)).slice(0, 3).join(' ') || 'no errors');
    await browser.close();
  }
})();
