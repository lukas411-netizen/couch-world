// round 12: tilt feels. For each feel: fake the phone (held up at beta 40), lean to a few angles, read sideways speed
// after 0.15 s and 0.5 s. Also a shaky hand at rest (noise +-1.5 deg) and a step back to level (how fast it stops).
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
(async () => {
  for (const feel of (process.env.FEELS || 'now,snappy,keys,steady').split(',')) for (const who of [0, 4]) {
    const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); } catch (e) {} DeviceOrientationEvent.requestPermission = async () => 'granted'; DeviceMotionEvent.requestPermission = async () => 'granted';`;
    const { browser, page, errors } = await open(`?nohint&nointro&all&tilt=${feel}`, { w: 390, h: 844, init, clock: true });
    await page.clock.runFor(2500);
    const lean = (g) => page.evaluate((g) => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 0, gamma: g })), g);
    await page.evaluate((w) => window.__game.play(w, false, true), who);
    // the browser only listens after a tap asks for tilt: tap the screen once
    await page.evaluate(() => window.__game.tiltOn());
    for (let i = 0; i < 70; i++) { await lean(0); await page.clock.runFor(1000 / 60); }   // the half second it learns how the phone is held
    const row = [];
    for (const deg of [3, 5, 7, 9, 12]) {
      // keep it alive: hold it in the air
      await page.evaluate(() => { const B = window.__game.B; B.vy = 2; B.vx = 0; });
      let v15 = 0;
      for (let i = 0; i < 9; i++) { await page.evaluate(() => { window.__game.B.vy = 2; }); await lean(deg); await page.clock.runFor(1000 / 60 * 1); if (i === 8) v15 = await page.evaluate(() => window.__game.B.vx); }
      for (let i = 0; i < 20; i++) { await page.evaluate(() => { window.__game.B.vy = 2; }); await lean(deg); await page.clock.runFor(1000 / 60); }
      const v50 = await page.evaluate(() => window.__game.B.vx);
      let stop = 0; for (let i = 0; i < 40; i++) { await page.evaluate(() => { window.__game.B.vy = 2; }); await lean(0); await page.clock.runFor(1000 / 60); if (Math.abs(await page.evaluate(() => window.__game.B.vx)) < 0.5) { stop = (i + 1) / 60; break; } }
      row.push(`${deg}deg ${v15.toFixed(1)}/${v50.toFixed(1)} stop ${stop ? stop.toFixed(2) + 's' : '>0.67s'}`);
    }
    // shaky hand at rest
    let drift = 0; const x0 = await page.evaluate(() => window.__game.B.x);
    for (let i = 0; i < 60; i++) { await page.evaluate(() => { window.__game.B.vy = 2; }); await lean((Math.random() * 2 - 1) * 1.5); await page.clock.runFor(1000 / 60); drift = Math.max(drift, Math.abs(await page.evaluate(() => window.__game.B.vx))); }
    const st = await page.evaluate(() => window.__game.state);
    console.log(feel.padEnd(7), who === 4 ? 'Dad ' : 'Iris', row.join(' | '), `| shake top speed ${drift.toFixed(1)}`, st, errors.slice(0, 2).join(' ') || '');
    await browser.close();
  }
})();
