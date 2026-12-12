// stop 2 and 3 creatures (bee, spider, frog): pictures. node tools/plunge/hw.cjs <out>
const { open } = require('../couch-round/lib.cjs');
const out = process.argv[2] || '/tmp/hw';
(async () => {
  const { browser, page, errors } = await open('', { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: 1, seed: +(process.env.SEED || 5) });
  await page.clock.runFor(2500);
  for (const lv of [1, 2]) {
    await page.evaluate((lv) => { const p = window.__phone.p; p.startLevel(lv); }, lv); await page.clock.runFor(400);
    if (lv === 2) await page.screenshot({ path: out + '/0-title3.png' });
    await page.evaluate(() => { const p = window.__phone.p; p.flickNow(1.2, 1.0); p.auto = true; });
    const got = {};
    for (let i = 0; i < 90; i++) {
      await page.clock.runFor(250);
      const st = await page.evaluate(() => { const p = window.__phone.p; return { ph: p.phase, th: p.things.map((t) => [t.sp || t.kind, t.born >= (t.fly || 0), !!t.dart, !!(t.tongue && t.tongue.visible), +(t.tm || 0).toFixed(1)]), stuck: p.stuckT, d: p.debug() }; });
      const shot = async (n) => { if (!got[n]) { got[n] = 1; await page.screenshot({ path: `${out}/${lv}-${n}.png` }); } };
      if (st.th.some((t) => t[0] === 'bee' && t[1] && t[4] > 2.2)) await shot('bee-angry');
      if (st.th.some((t) => t[2])) await shot('bee-dart');
      if (st.th.some((t) => t[0] === 'spider' && t[1])) await shot('spider');
      if (st.stuck > 0) await shot('webbed');
      if (st.th.some((t) => t[3])) await shot('tongue');
      if (st.th.filter((t) => t[1]).length >= 5) await shot('busy');
      if (st.ph === 'over') break;
    }
    console.log(lv, JSON.stringify(await page.evaluate(() => window.__phone.p.debug())).slice(0, 220), Object.keys(got).join(','));
    await page.evaluate(() => { window.__phone.p.auto = false; });
  }
  console.log(errors.slice(0, 6).join('\n') || 'no errors'); await browser.close();
})();
