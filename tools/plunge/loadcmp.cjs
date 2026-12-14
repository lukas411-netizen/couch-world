// 2026-12-14 load-size pass: the same moment of each stop, drawn from two builds (PORT), to put the packed models beside the old ones.
// node tools/plunge/loadcmp.cjs <outdir>   env PORT (4173), LVS ("0,1,2,3,4"), T (ms of play, 7000), DPR (2)
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.argv[2] || '/tmp/loadcmp'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const dpr = +(process.env.DPR || 2), lvs = (process.env.LVS || '0,1,2,3,4').split(',').map(Number), T = +(process.env.T || 7000);
  for (const lv of lvs) {
    const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr, seed: 7 });
    const P = (f, a) => page.evaluate(f, a);
    await page.clock.runFor(2500); await page.waitForTimeout(2500);
    await P((d) => { const p = window.__phone.p; p.host.renderer.setPixelRatio(d); window.dispatchEvent(new Event('resize')); p.__render = p.render; p.render = () => {}; }, dpr);
    await P((lv) => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3, 4].slice(0, lv); p.save.clean = [0, 1, 2, 3, 4]; p.save.plays = 9; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(lv); }, lv);
    await page.waitForTimeout(6000);   // real time: the stop's models come down the wire
    await page.clock.runFor(600);
    await P(() => { const p = window.__phone.p; p.lives = 99; p.gripMax = 1e9; p.wp.next = 1e9; p.sw.next = 1e9; p.sy.spr.next = 1e9; });
    for (let t = 0; t < T; t += 500) { await page.clock.runFor(500); }
    await page.waitForTimeout(500);
    const url = await P(() => { const p = window.__phone.p; p.render = p.__render; p.render(); return p.host.renderer.domElement.toDataURL('image/jpeg', 0.92); });
    fs.writeFileSync(`${OUT}/stop${lv + 1}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
    const d = await P(() => { const p = window.__phone.p; return { lv: p.lv, bugs: p.things.filter((k) => k.kind === 'small').length, bodies: p.things.filter((k) => k.body).length }; });
    console.log('stop', lv + 1, JSON.stringify(d), errors.length ? 'ERR ' + errors.slice(0, 3).join(' | ') : '');
    await browser.close();
  }
})();
