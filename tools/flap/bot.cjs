// every gap can be made: a simple bot flies each feel for 90 s of game time (no drawing) and reports how far it got
const { open } = require('../couch-round/lib.cjs');
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&flap', { w: 390, h: 844, clock: true, dpr: 1, seed: 9 });
  await page.clock.runFor(2000);
  const r = await page.evaluate(() => {
    document.getElementById('bossGo')?.remove(); window.__flap.start(); const f = window.__flap.f; const out = [];
    f.render();
    for (let feel = 0; feel < 3; feel++) for (let run = 0; run < 4; run++) {
      f.setFeel(feel); f.reset();
      f.auto = true; f.tapNow(); let t = 0; while (t < 90 && f.debug().phase === "fly") { f.update(1 / 60); t += 1 / 60; }
      out.push(feel + ':' + f.debug().score + (f.debug().phase === 'fly' ? '+' : ''));
    }
    return out.join(' ');
  });
  console.log(r); console.log(errors.slice(0, 4).join('\n') || 'no errors'); await browser.close();
})();
