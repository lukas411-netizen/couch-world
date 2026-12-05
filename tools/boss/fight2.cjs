// The second boss (the remote) in pictures, and the first boss beaten by jumping on it (no kick yet).
//   GPU=1 PORT=5185 node tools/boss/fight2.cjs        ONE=1 for the first boss's stomp
const { open } = require('../couch-round/lib.cjs'); const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '../local/out/boss');
(async () => {
  const one = !!process.env.ONE;
  const { browser, page, errors } = await open((one ? '?boss' : '?boss=2') + '&nohint', { w: 390, h: 844, init: `try{localStorage.setItem('cw.km.intros.v1','{"family":1}')}catch(e){}`, clock: true, dpr: 1, seed: 7 });
  const st = () => page.evaluate(() => { const b = window.__boss, f = b.fight, B = window.__r21.B; return { state: window.__game.state, x: +B.x.toFixed(2), y: +B.y.toFixed(2), fight: f && { phase: f.phase, hp: f.hp, dad: f.dadHp, x: +f.x.toFixed(2), ...f.debug } }; });
  const names = []; const shot = async (n) => { names.push(n); await page.screenshot({ path: path.join(OUT, n + '.png') }); };
  await page.clock.runFor(1200); await page.click('#bossGo'); await page.clock.runFor(900); await page.evaluate(() => window.__boss.begin()); await page.clock.runFor(2500); await shot(one ? 'o1-intro' : 'v1-intro');
  for (let i = 0; i < 14; i++) { await page.mouse.click(200, 300); await page.clock.runFor(300); if ((await st()).fight.phase === 'fight') break; }
  const seen = {};
  if (one) {
    let hp0 = (await st()).fight.hp;
    for (let i = 0; i < 400; i++) { await page.clock.runFor(100); const s = await st(); if (!s.fight || s.fight.phase !== 'fight') break;
      if (s.fight.mode === 'slam' && s.fight.stuck > 0) { if (!seen.flat && s.fight.stuck < 3.0) { seen.flat = 1; await shot('o2-flat'); }
        await page.evaluate((x) => { window.__r21.B.x = x; }, s.fight.x); await page.keyboard.press('Space'); if (s.fight.hp < hp0 && !seen.st) { seen.st = 1; await shot('o3-stomped'); } }
      if (s.fight.hp <= 6) break; }
    console.log('stomp result', JSON.stringify(await st()));
    await page.evaluate(() => window.__boss.hit(10)); for (let i = 0; i < 30; i++) { await page.clock.runFor(300); const s = await st(); if (!s.fight) break; if (i === 12) await shot('o4-kick-card'); await page.mouse.click(200, 300); }
    console.log('after', JSON.stringify(await st()));
  } else {
    let kicked = 0;
    for (let i = 0; i < 700; i++) { await page.clock.runFor(100); const s = await st(); if (!s.fight || s.fight.phase !== 'fight') break; const m = s.fight.mode;
      const want = { vol: s.fight.waves > 0 && s.fight.mt > 1.5, loud: s.fight.mt > 0.6, aim: s.fight.mt > 0.8, stuck: s.fight.mt > 0.3, rew: s.fight.mt > 1.3 }[m];
      if (!seen[m] && want) { seen[m] = 1; await shot('v2-' + m); console.log(m, JSON.stringify(s)); }
      if (s.fight.freeze > 0 && !seen.frozen) { seen.frozen = 1; await shot('v2-frozen'); console.log('frozen', JSON.stringify(s)); }
      // he stands still for the first PAUSE (to be frozen and hit), after that nothing can hurt him
      if (seen.frozen || m !== 'aim') await page.evaluate(() => { window.__boss.BF.hurt = 0.5; });
      if ((m === 'stuck' || m === 'loud') && s.fight.mt > 0.5 && kicked < 2 && seen.frozen) { await page.evaluate((x) => { window.__r21.B.x = x - 1.5; window.__r21.B.vx = 3; }, s.fight.x); await page.keyboard.press('Space'); await page.clock.runFor(180); await page.mouse.click(200, 300); await page.clock.runFor(120); kicked++; await shot('v2-kick' + kicked); console.log('kick', JSON.stringify(await st())); }
      if ((seen.vol && seen.loud && seen.aim && seen.stuck && seen.rew && seen.frozen && kicked >= 2) || i > 600) break; }
    console.log('seen', Object.keys(seen).join(' '), JSON.stringify(await st()));
    await page.evaluate(() => window.__boss.hit(4)); await page.clock.runFor(1200); await shot('v3-ff');
    await page.evaluate(() => window.__boss.hit(10)); await page.clock.runFor(2600); await shot('v4-win'); for (let i = 0; i < 30; i++) { await page.clock.runFor(300); const s = await st(); if (!s.fight) break; await page.mouse.click(200, 300); }
    await page.clock.runFor(1500); console.log('after', JSON.stringify(await st()), JSON.stringify(await page.evaluate(() => window.__storm.stops)));
  }
  const b2 = await browser.newPage({ viewport: { width: Math.min(names.length, 6) * 330 + 10, height: Math.ceil(names.length / 6) * 708 + 12 } });
  await b2.setContent('<body style="margin:0;background:#333;display:flex;flex-wrap:wrap">' + names.map((n) => '<img style="height:700px;margin:4px" src="data:image/png;base64,' + fs.readFileSync(path.join(OUT, n + '.png')).toString('base64') + '">').join(''));
  await b2.screenshot({ path: path.join(OUT, one ? 'sheet-one.png' : 'sheet-vac.png') });
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 6).join('\n') || 'no errors'); await browser.close();
})();
