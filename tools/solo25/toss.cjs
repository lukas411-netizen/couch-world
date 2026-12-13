// round 25: the football toss. Close-up frames of the flat throw, then two checks: a hassle beside him goes down, one above does not.
const { open } = require('../couch-round/lib.cjs');
const sharp = require('sharp');
const O = 'tools/local/out/round25/';
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('wear.v1', { 4: { fit: 'dad-football' } }); s('fits.v1', ['dad-football']); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all&autopilot&god', { w: 390, h: 844, init: save, clock: true, dpr: 2, seed: 7 });
  await page.addStyleTag({ content: '#toast, #pops { display: none !important; }' });
  await page.clock.runFor(1500);
  await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(9000);
  const crop = async () => { const c = await page.evaluate(() => window.__r17.at()); const S = 260; return page.screenshot({ clip: { x: Math.max(0, Math.min(390 - S, c.x - S / 2)), y: Math.max(0, Math.min(844 - S, c.y - S / 2 + 10)), width: S, height: S } }); };
  const place = (ox, oy) => page.evaluate(([ox, oy]) => { const h = window.__h, B = window.__r21.B; if (!h) return; const dx = B.x + ox - h.x, dy = B.y + oy - h.y; h.x += dx; h.y += dy; if (h.home) { h.home[0] += dx; h.home[1] += dy; } h.m.position.x = h.x; h.m.position.y = h.y; }, [ox, oy]);
  const shots = [];
  await page.keyboard.down('ArrowRight'); await page.clock.runFor(150); await page.keyboard.up('ArrowRight');
  await page.mouse.click(195, 500);
  for (const ms of [50, 60, 60, 60, 70, 80]) { await page.clock.runFor(ms); shots.push(await crop()); }
  await page.clock.runFor(600);
  for (const [name, ox, oy, want] of [['beside him', 2.4, 0.5, false], ['above his head', 0, 2.6, true]]) {
    let ok = false; for (let i = 0; i < 6 && !ok; i++) { ok = await page.evaluate(() => { const h = window.__r19.spawn('engine', false, 3); window.__h = h; return !!h; }); if (!ok) await page.clock.runFor(600); }
    await page.keyboard.down('ArrowRight'); await page.clock.runFor(100); await page.keyboard.up('ArrowRight');
    await place(ox, oy); await page.mouse.click(195, 500);
    for (let i = 0; i < 20; i++) { await place(ox, oy); await page.clock.runFor(30); if (i === 9 && !want) shots.push(await crop()); }
    const alive = await page.evaluate(() => window.__h.alive); console.log(name + ': hassle still up', alive, alive === want ? 'OK' : 'WRONG');
    await page.evaluate(() => { window.__h.alive = false; window.__h.m.visible = false; }); await page.clock.runFor(700);
  }
  const bufs = await Promise.all(shots.map((b) => sharp(b).resize(260).toBuffer()));
  await sharp({ create: { width: 266 * bufs.length, height: 260, channels: 3, background: '#222' } }).composite(bufs.map((b, i) => ({ input: b, left: i * 266, top: 0 }))).png().toFile(O + '2-football-toss.png');
  console.log(errors.filter((e) => !/404/.test(e)).slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
