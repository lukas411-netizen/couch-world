// round 20: after an entry (RUNS earlier ones), how does Dad look in the climb? frames of the first seconds of play
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const { execSync } = require('child_process');
const D = process.env.OUT || '/tmp/s20/after';
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
(async () => {
  const init = `try { localStorage.setItem('cw.km.intros.v1', JSON.stringify({ family: 1 })); localStorage.setItem('cw.ung_runs','3'); localStorage.setItem('cw.entry.v1', '${process.env.RUNS || 3}'); } catch (e) {}`;
  const { browser, page, errors } = await open('?nohint&nointro', { w: 390, h: 844, init, clock: true, dpr: 1 });
  const fast = async (ms) => { await page.evaluate(() => { const r = window.__game.renderer; if (!r.__real) { r.__real = r.render; } r.render = () => {}; }); await page.clock.runFor(Math.max(0, ms - 34)); await page.evaluate(() => { const r = window.__game.renderer; r.render = r.__real; }); await page.clock.runFor(34); };
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await fast(3000);
  await page.evaluate(() => { window.__game.play(4); });
  for (let i = 0; i < 60; i++) { await fast(250); if (await page.evaluate(() => window.__game.state === 'play')) break; }
  for (let i = 0; i < 8; i++) { await fast(i < 4 ? 180 : 400); await page.screenshot({ path: `${D}/p${i}.png` }); }
  console.log(JSON.stringify(await page.evaluate(() => { const h = window.__e20.kids[4]; const q = h.restQ.Hips; return { ovOn: h.ovOn, rq: q && [q.x, q.y, q.z, q.w], bone: h.nodes.Hips.isBone, type: h.nodes.Hips.type, same: window.__game.hero === h }; })));
  console.log(JSON.stringify(await page.evaluate(() => { const h = window.__e20.kids[4]; const e = h.nodes.Hips.rotation; return { hips: [e.x, e.y, e.z], rot: [h.root.rotation.x, h.root.rotation.y, h.root.rotation.z], ov: !!h.ov, tip: h.tip }; })));
  console.log(errors.slice(0, 5).join('\n') || 'no errors');
  await browser.close();
  execSync(`montage ${D}/p*.png -tile 8x -geometry 240x520+2+2 -background '#222' ${D}.png`);
})();
