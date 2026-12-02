// round 9: the kinder start after three short climbs, the picture poke, a wide screen. env OUT
const { open } = require('/home/user/cs/tools/couch-round/lib.cjs');
const OUT = process.env.OUT || 'misc';
(async () => {
  for (const warm of [0, 3]) {
    const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); localStorage.setItem('cw.warm.v1', '${warm}'); } catch (e) {}`;
    const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: 390, h: 844, init, seed: 7 });
    await page.waitForTimeout(2500);
    const r = await page.evaluate(() => { const g = window.__game; g.play(0, false, true); window.__r9.sim(0.6); const ps = g.level.platforms.filter((p) => p.y < 50); return { n: ps.length, w: (ps.reduce((a, p) => a + p.w, 0) / ps.length).toFixed(2), gap: ((ps[ps.length - 1].y - ps[0].y) / (ps.length - 1)).toFixed(2), hz: g.level.hazards.filter((h) => h.y < 40).length, kind: g.level.kind }; });
    console.log('warm', warm, JSON.stringify(r));
    await page.waitForTimeout(700); await page.screenshot({ path: `/home/user/shots/${OUT}_warm${warm}.png` });
    if (warm) {
      // three more short falls keep it on; one long climb turns it off
      const w2 = await page.evaluate(() => { window.__r9.sim(20); const g = window.__game; if (g.state !== 'over') g.gameOver(); return [Math.floor(g.maxY * 2), localStorage.getItem('warm.v1')]; });
      console.log('after a long climb: m, warm.v1 =', JSON.stringify(w2));
    }
    console.log(errors.slice(0, 5).join('\n') || 'no errors');
    await browser.close();
  }
  // wide screen title + the picture poke after a fall
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro&autopilot&all', { w: 1280, h: 800, init });
  await page.waitForTimeout(3000);
  await page.evaluate(() => { window.__r8.fam.crook = 0.12; const f = window.__r9.frame0(); f.rotation.z = f.userData.rz + 0.12; });
  await page.waitForTimeout(300); await page.screenshot({ path: `/home/user/shots/${OUT}_wide0.png` });
  const sp = await page.evaluate(() => window.__r9.spots());
  await page.mouse.click(sp.picture.x, sp.picture.y); await page.waitForTimeout(2600);
  await page.screenshot({ path: `/home/user/shots/${OUT}_wide1.png` });
  console.log('secrets', await page.evaluate(() => localStorage.getItem('secrets.v1')));
  await page.click('#noteBtn'); await page.waitForTimeout(400); await page.screenshot({ path: `/home/user/shots/${OUT}_wide2.png` });
  console.log(errors.slice(0, 5).join('\n') || 'no errors');
  await browser.close();
})();
