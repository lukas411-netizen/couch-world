// round 24: with the old football gear on, a tap throws a football at the nearest hassle. Picture strip + counts.
const { open } = require('../couch-round/lib.cjs');
const sharp = require('sharp');
const O = 'tools/local/out/round24/';
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false });
  s('wear.v1', { 4: { fit: 'dad-football' } }); s('fits.v1', ['dad-football']); OWNKEYS } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all&autopilot&god', { w: 390, h: 844, init: save.replace('OWNKEYS', process.env.OWN || ''), clock: true, dpr: 2, seed: 7 });
  await page.addStyleTag({ content: '#toast { display: none !important; }' });
  await page.clock.runFor(1500);
  await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(9000);
  const shots = [];
  for (let n = 0; n < 6 && shots.length < 4; n++) {
    const ok = await page.evaluate(() => { const h = window.__r19.spawn('alarm', false, 3.2); window.__h = h; return !!h; });
    if (!ok) { await page.clock.runFor(700); continue; }
    await page.clock.runFor(120);
    await page.mouse.click(195, 500);
    for (let k = 0; k < 4; k++) { await page.clock.runFor(k === 0 ? 50 : 70); if (shots.length < 4 && (n === 0 || k === 3)) shots.push(await page.screenshot()); }
    await page.clock.runFor(500);
    console.log('throw', n + 1, 'hassle still up:', await page.evaluate(() => window.__h.alive));
  }
  const bufs = await Promise.all(shots.map((b) => sharp(b).resize(300).toBuffer()));
  await sharp({ create: { width: 310 * bufs.length, height: 650, channels: 3, background: '#222' } }).composite(bufs.map((b, i) => ({ input: b, left: i * 310, top: 0 }))).png().toFile(O + '1-football-toss.png');
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
