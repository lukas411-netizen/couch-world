// round 29: a hassle is heard before it is seen. Puts one well above the screen and logs each time it makes its noise:
// how far above the top of the screen it was (metres; negative = on screen) and how loud.
const { open } = require('../couch-round/lib.cjs');
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all&autopilot&god', { w: 390, h: 844, init: save, clock: true, dpr: 1, seed: 7 });
  await page.clock.runFor(1500); await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(9000);
  await page.evaluate(() => { const r = window.__r21, L = r.level; for (const h of L.hazards) if (h.life) { h.alive = false; h.m.visible = false; }
    const top = r.camY + r.halfH, p = L.platforms.filter((q) => q.type === 'normal' && q.y > top + 7).sort((a, b) => a.y - b.y)[0];
    const h = window.__r19.spawn('alarm', false, p.y - r.B.y); window.__h = h; window.__log = [];
    const a = r.audio, o = a.life.bind(a); a.life = (id, lv) => { window.__log.push([+((window.__h.y - (r.camY + r.halfH)) * 2).toFixed(1), +lv.toFixed(2)]); o(id, lv); }; });
  for (let i = 0; i < 60; i++) { await page.clock.runFor(250); if (!(await page.evaluate(() => window.__h.alive))) break; }
  console.log('metres above the top of the screen, loudness:', JSON.stringify(await page.evaluate(() => window.__log)));
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
