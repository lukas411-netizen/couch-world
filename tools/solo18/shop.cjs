// round 18: the Shop with WHO on the rug (default Mom), so the others are seen sitting. W H DPR SHOTS WHO
const { open } = require('../couch-round/lib.cjs');
const SH = process.env.SHOTS || '/tmp/claude-0/shots18', W = +(process.env.W || 1280), H = +(process.env.H || 800);
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all', { w: W, h: H, clock: true, dpr: 2, seed: 3, init: `try{localStorage.setItem('cw.km.intros.v1','{"family":1}');localStorage.setItem('cw.ung_runs','24')}catch(e){}` });
  await page.clock.runFor(2500);
  await page.evaluate((w) => { window.__r11.SP.who = w; window.__r11.openSpot('looks'); }, +(process.env.WHO || 3));
  await page.clock.runFor(2000); await page.evaluate((w) => { const b = [...document.querySelectorAll('#spWho .sp-p')].find((x) => x.textContent.trim().toLowerCase() === w); b && b.click(); }, process.env.NAME || 'mom'); await page.clock.runFor(2500); if (process.env.CAM) await page.evaluate((c) => { const [x, y, z, tx, ty, tz, fov] = JSON.parse(c); const cam = window.__r11.camera; window.__r11.SPC && (window.__r11.SPC.freeze = true); cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }, process.env.CAM); await page.clock.runFor(50); await page.screenshot({ path: `${SH}/shop-${process.env.NAME || 'mom'}-${W}${process.env.TAG || ''}.png` });
  console.log(errors.slice(0, 3).join('\n') || 'no errors'); await browser.close();
})();
