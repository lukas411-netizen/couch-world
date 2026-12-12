// round 23: a fall stays in the game (AGAIN, home, share). HOME is the tumble back to the living room; AGAIN is straight back in.
// Also the springy sides: hold right and Dad pings off the edge. Pictures into tools/local/out/round23.
const { open } = require('../couch-round/lib.cjs');
const O = 'tools/local/out/round23/';
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all', { w: 390, h: 844, init: save, clock: true, dpr: 2, seed: 7 });
  const st = () => page.evaluate(() => ({ state: window.__game.state, ticket: !document.getElementById('over').classList.contains('hidden'), x: +window.__r21.B.x.toFixed(2), vx: +window.__r21.B.vx.toFixed(1), feel: window.__r21.feel?.id }));
  await page.clock.runFor(1500);
  await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(9000);
  console.log('start', JSON.stringify(await st()));
  // sides
  await page.keyboard.down('ArrowRight'); let maxX = 0, pinged = false;
  for (let i = 0; i < 90; i++) { await page.clock.runFor(33); const s = await st(); maxX = Math.max(maxX, s.x); if (s.vx < -2 && !pinged) { pinged = true; await page.screenshot({ path: O + 'side.png' }); console.log('pinged at x', s.x, 'vx', s.vx); } }
  await page.keyboard.up('ArrowRight'); console.log('furthest right', maxX, 'pinged', pinged);
  // fall
  await page.evaluate(() => { window.__r21.B.y -= 60; });
  for (let i = 0; i < 20; i++) { await page.clock.runFor(250); if ((await st()).ticket) break; }
  console.log('after fall', JSON.stringify(await st())); await page.clock.runFor(900); await page.waitForTimeout(2500); await page.screenshot({ path: O + 'fell.png' });
  // again
  await page.click('#again'); await page.clock.runFor(2500); console.log('after AGAIN', JSON.stringify(await st())); await page.screenshot({ path: O + 'again.png' });
  await page.clock.runFor(4000);
  await page.evaluate(() => { window.__r21.B.y -= 60; });
  for (let i = 0; i < 20; i++) { await page.clock.runFor(250); if ((await st()).ticket) break; }
  // home
  await page.click('#home'); await page.clock.runFor(300); console.log('home pressed', JSON.stringify(await st()));
  for (let i = 0; i < 60; i++) { await page.clock.runFor(500); const s = await st(); if (i === 5) await page.screenshot({ path: O + 'home1.png' }); if (i === 9) await page.screenshot({ path: O + 'home2.png' }); if (s.state === 'title') { console.log('title after', (i + 1) / 2, 's'); break; } }
  console.log('end', JSON.stringify(await st())); await page.clock.runFor(1500); await page.screenshot({ path: O + 'home3.png' });
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
