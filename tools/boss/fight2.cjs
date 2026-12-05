// The second boss (the big cheese) in pictures, and the first boss beaten by jumping on it (no kick yet).
//   GPU=1 PORT=5185 node tools/boss/fight2.cjs        ONE=1 for the first boss's stomp
const { open } = require('../couch-round/lib.cjs'); const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '../local/out/boss');
(async () => {
  const one = !!process.env.ONE;
  const { browser, page, errors } = await open((one ? '?boss' : '?boss=2') + '&nohint', { w: 390, h: 844, init: `try{localStorage.setItem('cw.km.intros.v1','{"family":1}')}catch(e){}`, clock: true, dpr: 1, seed: 7 });
  const st = () => page.evaluate(() => { const b = window.__boss, f = b.fight, B = window.__r21.B; return { state: window.__game.state, x: +B.x.toFixed(2), y: +B.y.toFixed(2), fight: f && { phase: f.phase, hp: f.hp, dad: f.dadHp, x: +f.x.toFixed(2), ...f.debug } }; });
  const names = []; const shot = async (n) => { names.push(n); await page.screenshot({ path: path.join(OUT, n + '.png') }); };
  await page.clock.runFor(1200); await page.click('#bossGo'); await page.clock.runFor(900); await page.evaluate(() => window.__boss.begin()); await page.clock.runFor(2500); await shot(one ? 'o1-intro' : 'c1-intro');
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
    let kicked = 0, hurt0 = false;
    for (let i = 0; i < 900; i++) { await page.clock.runFor(100); const s = await st(); if (!s.fight || s.fight.phase !== 'fight') break; const f = s.fight, m = f.mode;
      if (i === 5) { await shot('c2-stink'); console.log('stink', JSON.stringify(s)); }
      // once: he walks into the stink and stays, to see the cough and the heart go
      if (!seen.cough) { await page.evaluate((x) => { window.__r21.B.x = x; }, f.edge + 0.8); if (f.dad < 5) { seen.cough = 1; await shot('c2-cough'); console.log('cough', JSON.stringify(s)); } continue; }
      await page.evaluate(() => { window.__boss.BF.hurt = 0.5; });
      if (f.flies > 0 && !seen.flies && f.mt > 2.2) { seen.flies = 1; await shot('c2-flies'); console.log('flies', JSON.stringify(s)); }
      if (f.str === 'stuck' && !seen.str) { seen.str = 1; await page.clock.runFor(500); await shot('c2-string'); console.log('string', JSON.stringify(await st())); await page.keyboard.press('Space'); await page.clock.runFor(200); console.log('after a kick', (await st()).fight.str); }
      if (f.atk === 'string' && !seen.str) await page.evaluate(() => { window.__boss.BF.hurt = 0; });   // let the string catch him
      if (m === 'sniff' && !seen.sniff && f.mt > 0.45) { seen.sniff = 1; await shot('c2-sniff'); }
      if (m === 'held' && kicked < 4 && f.mt > 0.3) { await page.evaluate((x) => { window.__r21.B.x = x; window.__r21.B.vx = 2; }, f.tip - 0.7); await page.keyboard.press('Space'); await page.clock.runFor(150); kicked++; if (kicked === 1 || kicked === 3) await shot('c2-kick' + kicked); console.log('kick', JSON.stringify(await st())); await page.clock.runFor(500); }
      if (m === 'burp' && !seen.burp && f.mt > 0.1) { seen.burp = 1; await shot('c2-burp'); console.log('burp', JSON.stringify(s)); }
      if ((seen.flies && seen.str && seen.burp && kicked >= 4) || i > 800) break; }
    console.log('seen', Object.keys(seen).join(' '), 'kicks', kicked, JSON.stringify(await st()));
    await page.evaluate(() => window.__boss.hit(2)); await page.clock.runFor(2500); await shot('c3-sharp');
    await page.evaluate(() => window.__boss.hit(10)); await page.clock.runFor(1500); await shot('c4-tiny'); await page.clock.runFor(2600); await shot('c5-mouse'); await page.clock.runFor(1800); await shot('c6-off');
    for (let i = 0; i < 30; i++) { await page.clock.runFor(300); const s = await st(); if (!s.fight) break; await page.mouse.click(200, 300); }
    await page.clock.runFor(1500); console.log('after', JSON.stringify(await st()), JSON.stringify(await page.evaluate(() => window.__storm.stops)));
  }
  const b2 = await browser.newPage({ viewport: { width: Math.min(names.length, 6) * 330 + 10, height: Math.ceil(names.length / 6) * 708 + 12 } });
  await b2.setContent('<body style="margin:0;background:#333;display:flex;flex-wrap:wrap">' + names.map((n) => '<img style="height:700px;margin:4px" src="data:image/png;base64,' + fs.readFileSync(path.join(OUT, n + '.png')).toString('base64') + '">').join(''));
  await b2.screenshot({ path: path.join(OUT, one ? 'sheet-one.png' : 'sheet-vac.png') });
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 6).join('\n') || 'no errors'); await browser.close();
})();
