// Beat a level's boss and see Dad come out into the living room, the ticket, and the next level open.  PORT=5174 [Q='?boss=2'] node tools/levels/won.cjs
const { open } = require('../couch-round/lib.cjs'); const path = require('path'), fs = require('fs');
const OUT = '/tmp/out';
(async () => {
  const { browser, page, errors } = await open((process.env.Q || '?boss') + '&nohint', { w: 390, h: 844, init: `try{localStorage.setItem('cw.km.intros.v1','{"family":1}')}catch(e){}`, clock: true, dpr: 1, seed: 7 });
  const st = () => page.evaluate(() => ({ state: window.__game.state, lv: window.__level.now.n, won: window.__level.won && window.__level.won.n, fight: !!window.__boss.fight, saved: localStorage.getItem('cw.levels.v1'), title: document.getElementById('overTitle').textContent, zone: document.getElementById('overZone').textContent, btn: (document.getElementById('bossGo') || {}).textContent }));
  console.log('start', JSON.stringify(await st()));
  await page.clock.runFor(1200); await page.click('#bossGo'); await page.clock.runFor(900); await page.evaluate(() => window.__boss.begin()); await page.clock.runFor(2500);
  for (let i = 0; i < 14; i++) { await page.mouse.click(200, 300); await page.clock.runFor(300); }
  await page.evaluate(() => window.__boss.hit(12));
  for (let i = 0; i < 40; i++) { await page.clock.runFor(300); const s = await st(); if (!s.fight) break; await page.mouse.click(200, 300); }
  console.log('fight over', JSON.stringify(await st()));
  for (let i = 0; i < 60; i++) { await page.clock.runFor(500); const s = await st(); console.log(i, s.state, s.won, s.fight, s.title, await page.evaluate(() => Math.round(window.__r21.B.y * 10) / 10 + ' a' + (window.__boss.arena && window.__boss.arena.y))); if (s.state === 'out') await page.screenshot({ path: path.join(OUT, 'won-room.png') }); if (s.state === 'over') break; if (i > 14 && s.state === 'play') break; }
  await page.clock.runFor(4000); await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
  console.log('end', JSON.stringify(await st())); await page.screenshot({ path: path.join(OUT, 'won-ticket.png') });
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 6).join('\n') || 'no errors'); await browser.close();
})();
