// look.cjs [lv] [odo,odo,...]: plain pictures of the world behind the glass (graphics pass). OUT=, DPR=, W=, H=, UI=1 keeps the cards
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/look'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const lv = +(process.argv[2] || 0), odos = (process.argv[3] || '0').split(',').map(Number), tag = process.env.TAG || 'a';
  const { browser, page, errors } = await open(process.env.Q || '', { page: '/plunger.html', ready: '__phone', w: +(process.env.W || 390), h: +(process.env.H || 844), clock: true, dpr: +(process.env.DPR || 1), seed: 7 });
  await page.clock.runFor(2500); await page.waitForTimeout(5000); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a);
  await P((lv) => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3]; p.save.plays = 5; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(lv); }, lv);
  await page.clock.runFor(400);
  if (!process.env.UI) await P(() => { for (const k of ['ready', 'hint', 'tut']) window.__phone.p.ui[k].style.display = 'none'; });
  for (const o of odos) {
    await P((o) => { const p = window.__phone.p; p.odo = o; p.carV = 0; }, o); await page.clock.runFor(120); await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/${tag}-${lv}-${String(o).padStart(3, '0')}.png` }); console.log('shot', o);
  }
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
