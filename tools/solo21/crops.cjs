// round 21: a close crop of each hassle in the real climb, with (BOX=1) or without its collider outline.
// GPU=1 PORT=4173 node tools/solo21/crops.cjs   -> temp/s21/crops/sheet.png   (KINDS=vacuum,vacuum,vacuum WAITS=300,900,1500)
const { open } = require('../couch-round/lib.cjs');
const { montage } = require('../solo20/util.cjs');
const fs = require('fs'), os = require('os'), path = require('path');
const SH = process.env.OUT || path.join(os.tmpdir(), 's21', 'crops'); fs.mkdirSync(SH, { recursive: true });
const BOX = process.env.BOX !== '0';
const KINDS = (process.env.KINDS || 'sock,honeyDo,bill,phone,garbage,vacuum,alarm,chirper,dishes,engine').split(',');
const WAITS = (process.env.WAITS || '').split(',').filter(Boolean).map(Number);
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: ['emerald'], skin: 'emerald', muted: false }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&all&autopilot&god' + (BOX ? '&boxes' : '') + (process.env.Q || ''), { w: 390, h: 844, init: save, clock: true, dpr: 2, seed: +(process.env.SEED || 7) });
  await page.addStyleTag({ content: '#pops, .hsay, #toast { display: none !important; }' });
  await page.clock.runFor(1500);
  await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(9000);
  await page.evaluate(() => { window.__r6.H.came = true; window.__r9.sim(4); });
  const files = [];
  for (let n = 0; n < KINDS.length; n++) {
    let at = null;
    for (let tries = 0; tries < 6 && !at; tries++) {
      at = await page.evaluate((k) => { const h = window.__r19.spawn(k, false, 2.2); if (!h) return null; window.__h = h; return 1; }, KINDS[n]);
      if (!at) await page.clock.runFor(700);
    }
    if (!at) { console.log('no seat for', KINDS[n]); continue; }
    await page.clock.runFor(WAITS[n] || 250);
    const c = await page.evaluate(() => { const h = window.__h, v = h.m.position.clone(); v.y += 0.3; v.project(window.__game.camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, alive: h.alive }; });
    const S = 230, f = path.join(SH, `c${String(n).padStart(2, '0')}-${KINDS[n]}.png`);
    await page.screenshot({ path: f, clip: { x: Math.max(0, Math.min(390 - S, c.x - S / 2)), y: Math.max(0, Math.min(844 - S, c.y - S / 2)), width: S, height: S } });
    files.push(f);
    await page.evaluate(() => { window.__h.alive = false; window.__h.m.visible = false; window.__r9.sim(3); });
  }
  await montage(files, path.join(SH, 'sheet.png'), +(process.env.COLS || 5), 300, 300);
  console.log(path.join(SH, 'sheet.png'), errors.filter((e) => !/404/.test(e)).slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
