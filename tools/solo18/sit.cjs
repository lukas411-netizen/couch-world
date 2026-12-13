// round 18: the girls and Dad sitting (the Shop with Mom on the rug, Mom hidden): hip heights and a picture. SHOTS OUT
const { open } = require('../couch-round/lib.cjs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots18';
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all', { w: 1000, h: 640, clock: true, dpr: 2, seed: 3, init: `try{localStorage.setItem('cw.km.intros.v1','{"family":1}');localStorage.setItem('cw.ung_runs','24')}catch(e){}` });
  await page.clock.runFor(2500);
  await page.evaluate(() => window.__r11.openSpot('looks')); await page.clock.runFor(1500);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#spWho .sp-p')].find((x) => x.textContent.trim().toLowerCase() === 'mom'); b && b.click(); }); await page.clock.runFor(2500);
  console.log(await page.evaluate(() => { const k = window.__game.kids, out = {}; k[3].root.visible = false; for (const i of [0, 1, 4]) { const h = k[i], p = h.nodes.Hips.getWorldPosition(h.root.position.clone()), f = h.nodes.Foot_L.getWorldPosition(h.root.position.clone()), hd = h.nodes.Hand_R.getWorldPosition(h.root.position.clone()), hl = h.nodes.Hand_L.getWorldPosition(h.root.position.clone()); out[h.name] = { root: h.root.position.toArray().map((x) => +x.toFixed(3)), hips: +p.y.toFixed(3), foot: +f.y.toFixed(3), handR: hd.toArray().map((x) => +x.toFixed(2)), handL: hl.toArray().map((x) => +x.toFixed(2)) }; } document.querySelector('#spot .sp-body, .sp-sheet, #spBody')?.remove?.(); return JSON.stringify(out); }));
  await page.clock.runFor(60); await page.screenshot({ path: `${SH}/${process.env.OUT || 'sit'}.png` });
  console.log(errors.slice(0, 3).join('\n') || 'no errors'); await browser.close();
})();
