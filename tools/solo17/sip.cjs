// Dad's sip in the living room, close up. SIP='[...]' overrides the pose numbers (cast.ts SIP). node tools/solo17/sip.cjs out.png
const { open } = require('../couch-round/lib.cjs');
(async () => {
  const out = process.argv[2], S = process.env.SIP ? JSON.parse(process.env.SIP) : null, amt = +(process.env.AMT || 1);
  const { browser, page, errors } = await open('?nohint&nointro', { w: 900, h: 700, dpr: 3, clock: true, init: `try{localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 }))}catch(e){}` });
  await page.clock.runFor(1500);
  await page.evaluate(([S, amt]) => { if (S) window.__sip = S; const f = window.__r9.fam; f.sipT = amt > 0 ? -0.01 : 9; }, [S, amt]);
  await page.clock.runFor(amt > 0 ? 1300 : 600);
  await page.evaluate(() => { const c = window.__r11.camera, d = window.__r14 && window.__r9.spots(); window.__zoom = true; });
  const sp = await page.evaluate(() => window.__r9.spots().dad);
  await page.screenshot({ path: out, clip: { x: 290, y: 300, width: 170, height: 170 } });
  console.log(errors.slice(0, 3).join('\n') || 'ok', JSON.stringify(sp)); await browser.close();
})();
