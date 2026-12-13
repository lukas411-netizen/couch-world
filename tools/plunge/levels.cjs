// the road trip levels (plunger.html): map, stop 1, stop 2, losing plungers. node tools/plunge/levels.cjs <out>
const { open } = require('../couch-round/lib.cjs');
const out = process.argv[2] || '/tmp/lv', dpr = +(process.env.DPR || 1);
const dbg = (page) => page.evaluate(() => { const d = window.__phone.p.debug(); return d; });
const log = async (page, n) => { const d = await dbg(page); console.log(n, JSON.stringify(d)); return d; };
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr, seed: +(process.env.SEED || 7) });
  await page.clock.runFor(3000); await page.screenshot({ path: out + '/1-map.png' }); await log(page, 'map');
  await page.evaluate(() => document.querySelector('#rd .st.go').click()); await page.clock.runFor(600); await page.screenshot({ path: out + '/2-stop1.png' });
  await page.evaluate(() => { const p = window.__phone.p; p.flickNow(1.2, 1.0); p.auto = true; });
  for (let i = 0; i < 30; i++) { await page.clock.runFor(1000); const d = await dbg(page); if (i === 4) await page.screenshot({ path: out + '/3-stop1-play.png' }); if (d.phase === 'over') break; }
  await page.clock.runFor(900); await page.screenshot({ path: out + '/4-stop1-won.png' }); await log(page, 'won1');
  await page.evaluate(() => { window.__phone.p.auto = false; window.__phone.p.flickNow(0, 0); }); await page.clock.runFor(500); await page.screenshot({ path: out + '/5-map2.png' });
  await page.evaluate(() => document.querySelector('#rd .st.go').click()); await page.clock.runFor(500);
  // lose a plunger on purpose first
  await page.evaluate(() => { window.__phone.p.flickNow(1.2, 1.0); });
  for (let i = 0; i < 60; i++) { await page.clock.runFor(200); const d = await dbg(page); if (d.lives < 3) break; }
  await page.clock.runFor(700); await page.screenshot({ path: out + '/6-back-on.png' }); await log(page, 'lost one');
  await page.evaluate(() => { window.__phone.p.auto = true; });
  let shotTool = false, shotSign = false, shotWarn = false, shotTalk = false, shotTox = false;
  for (let i = 0; i < 120; i++) { await page.clock.runFor(350); const d = await dbg(page);
    const k = await page.evaluate(() => window.__phone.p.things.map((t) => t.kind));
    if (!shotTool && k.includes('tool')) { shotTool = true; await page.screenshot({ path: out + '/7-tool.png' }); }
    if (!shotSign && k.includes('sign')) { await page.clock.runFor(400); shotSign = true; await page.screenshot({ path: out + '/8-sign.png' }); }
    const st = await page.evaluate(() => [window.__phone.p.wp.phase, document.querySelector('#rd .car').className, window.__phone.p.things.some((t) => t.kind === 'small' && t.fly && t.born < t.fly && t.born > 0.5)]);
    if (!shotWarn && st[0] === 'warn') { await page.clock.runFor(300); shotWarn = true; await page.screenshot({ path: out + '/7a-warn.png' }); await page.clock.runFor(1250); await page.screenshot({ path: out + '/7b-sweep.png' }); }
    if (!shotTalk && st[1].includes('two')) { shotTalk = true; await page.screenshot({ path: out + '/7c-talk.png' }); }
    if (!shotTox && st[2] && k.includes('tox')) { shotTox = true; await page.screenshot({ path: out + '/7d-incoming.png' }); }
    if (i === 30) await page.screenshot({ path: out + '/9-stop2-play.png' });
    if (d.phase === 'over') break; }
  await page.clock.runFor(900); await page.screenshot({ path: out + '/10-stop2-end.png' }); await log(page, 'end2');
  await page.evaluate(() => { window.__phone.p.auto = false; window.__phone.p.flickNow(0, 0); }); await page.clock.runFor(500); await page.screenshot({ path: out + '/11-map3.png' });
  console.log(errors.slice(0, 6).join('\n') || 'no errors'); await browser.close();
})();
