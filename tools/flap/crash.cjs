// Pop Ride: a bump, then Dad's ragdoll bounce. Logs the lowest bit of Dad each frame (must never go under the floor) and
// saves frames. node tools/flap/crash.cjs <out dir>
const { open } = require('../couch-round/lib.cjs');
const out = process.argv[2] || '/tmp/flc';
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&flap', { w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: 5 });
  await page.clock.runFor(2000);
  console.log(await page.evaluate(() => { document.getElementById('bossGo')?.remove(); window.__flap.start(); const f = window.__flap.f; f.auto = true; f.tapNow(); return Object.keys(f.dad.nodes).filter((n) => /Toe|Foot|Hand|Head/.test(n)).join(','); }));
  await page.evaluate(() => { const f = window.__flap.f; for (let i = 0; i < 60 * 3; i++) f.update(1 / 60); f.auto = false; });
  const lows = [];
  for (let i = 0; i < 26; i++) {
    await page.clock.runFor(80);
    const r = await page.evaluate(() => { const f = window.__flap.f, d = f.dad, v = new d.root.position.constructor(); let low = 99, who = ''; d.root.traverse((o) => { if (o.isBone) { o.getWorldPosition(v); if (v.y < low) { low = v.y; who = o.name; } } }); return { ph: f.debug().phase, low: +low.toFixed(2), who }; });
    lows.push(r.ph[0] + ':' + r.low + r.who.replace(/[a-z]/g, ''));
    if (i % 3 === 0) await page.screenshot({ path: `${out}/c${String(i).padStart(2, '0')}.png` });
    if (i === 25) { const b = await page.evaluate(() => { const f = window.__flap.f, v = f.rider.position.clone(); return f.scr(v); }); await page.screenshot({ path: `${out}/rest-close.png`, clip: { x: Math.max(0, b.x - 120), y: Math.max(0, b.y - 140), width: 240, height: 200 } }); }
  }
  console.log(lows.join(' '));
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
