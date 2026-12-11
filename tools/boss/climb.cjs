// The boss in a normal climb, put at 40 m: does he get onto the long cushion by himself, does winning move the start, does losing end the climb.
//   GPU=1 PORT=5185 node tools/boss/climb.cjs
const { open } = require('../couch-round/lib.cjs'); const path = require('path');
const OUT = path.join(__dirname, '../local/out/boss');
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?bossm=40&nohint&nointro&all&autopilot', { w: 390, h: 844, init: save, clock: true, dpr: 1, seed: +process.env.SEED || 7 });
  const st = () => page.evaluate(() => { const b = window.__boss, f = b.fight, B = window.__r21.B; return { state: window.__game.state, y: +B.y.toFixed(2), arena: b.arena && { y: b.arena.y, over: b.arena.over, done: b.arena.done }, fight: f && { phase: f.phase, hp: f.hp, dad: f.dadHp }, cp: b.cp, seats: window.__r21.level.platforms.filter((p) => b.arena && p.y > b.arena.y - 4).map((p) => +(p.y - b.arena.y).toFixed(1)).sort((a, c) => a - c).slice(0, 8).join(' ') }; });
  await page.clock.runFor(1500); await page.evaluate(() => window.__game.play(4, false, true)); 
  let s; for (let i = 0; i < 80; i++) { await page.clock.runFor(500); s = await st(); if (s.fight || s.state !== 'play') break; if (i % 6 === 0) console.log('climbing', JSON.stringify(s)); }
  console.log('reached', JSON.stringify(s)); await page.screenshot({ path: path.join(OUT, 'c1-reached.png') });
  if (process.env.LOSE) {
    await page.clock.runFor(14000);
    for (let i = 0; i < 80; i++) { await page.clock.runFor(500); s = await st(); if (!s.fight) break; }
    await page.clock.runFor(2500); console.log('lost', JSON.stringify(await st())); await page.screenshot({ path: path.join(OUT, 'c2-lost.png') });
  } else {
    for (let i = 0; i < 30; i++) { await page.mouse.click(200, 400); await page.clock.runFor(300); if ((await st()).fight.phase === 'fight') break; }
    await page.evaluate(() => window.__boss.hit(10)); for (let i = 0; i < 40; i++) { await page.mouse.click(200, 400); await page.clock.runFor(400); if (!(await st()).fight) break; }
    console.log('won', JSON.stringify(await st())); await page.clock.runFor(1500); await page.screenshot({ path: path.join(OUT, 'c2-won.png') });
    for (let i = 0; i < 16; i++) { await page.clock.runFor(500); s = await st(); } console.log('climbing on', JSON.stringify(s));
    for (let i = 0; i < 60; i++) { await page.clock.runFor(500); s = await st(); if (s.fight || s.state !== 'play') break; } console.log('second boss in the same climb', JSON.stringify(s)); await page.screenshot({ path: path.join(OUT, 'c2b-second.png') });
    await page.evaluate(() => window.__game.gameOver()); await page.clock.runFor(3000); await page.evaluate(() => window.__game.play(4, false, true)); await page.clock.runFor(1500);
    console.log('next climb', JSON.stringify(await st())); await page.screenshot({ path: path.join(OUT, 'c3-next.png') });
  }
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 6).join('\n') || 'no errors'); await browser.close();
})();
