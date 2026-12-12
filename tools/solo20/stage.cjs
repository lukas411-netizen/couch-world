// Round 20 review: the same hand-laid stretch of climb in each platform style, in the real game.
// VITE_SOLO=1 npm run build; npx vite preview --port 4173; TAG=a Q='&plat=a' node tools/solo20/stage.cjs
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs');
const SH = process.env.OUT || '/tmp/shots20'; fs.mkdirSync(SH, { recursive: true });
const tag = process.env.TAG || 'now';
const VET = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('keiramila.save.v1', { bolts: 0, best: 1320, owned: [], skin: '', muted: true }); } catch (e) {}`;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro' + (process.env.Q || ''), { w: 390, h: 844, init: VET, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(1500);
  await page.evaluate(() => window.__game.play(4)); await page.clock.runFor(5200);
  for (let i = 0; i < 80 && (await page.evaluate(() => window.__game.state)) !== 'play'; i++) await page.evaluate(() => window.__r9.sim(0.5));   // step through the couch entry scene (round 20)
  for (let i = 0; i < 6 && (await page.evaluate(() => !!window.__r14.pit)); i++) { await page.evaluate(() => window.__r14.pitEnd()); await page.clock.runFor(400); }   // skip the first-time-inside scene
  await page.evaluate(() => window.__r9.sim(1.5)); await page.clock.runFor(2500);
  await page.waitForTimeout(1500);
  const info = await page.evaluate((enemy) => {
    const g = window.__game, L = g.level, B = g.B, sc = g.scene;
    // clear the climb and lay our own stretch around the camera
    for (const p of L.platforms) p.group.parent && p.group.parent.remove(p.group); L.platforms = [];
    for (const k of ['bolts', 'hazards', 'powers', 'finds', 'combs', 'keys']) { for (const o of L[k]) (o.m.parent || sc).remove(o.m); L[k] = []; }
    L.topY = 1e6;
    const y0 = g.camY - 6.6; L.colorI = 0;
    const row = (i) => y0 + i * 2.75;
    const base = L.add('normal', 0.2, row(0), 1.9);
    L.add('normal', -1.7, row(1), 1.7);
    L.add('moving', 1.5, row(2), 1.6).vx = 0;
    const seat = L.add('normal', -0.9, row(3), 1.9);
    L.add('crumble', 1.9, row(4) - 0.3, 1.5); L.add('normal', -2.0, row(4) + 0.3, 1.4);
    L.add('spring', 0.6, row(5), 1.5);
    if (enemy) { const r = window.__r20, h = r.standOut(r.makeLife(r.LIFE.find((d) => d.id === 'honeyDo'), seat, 0, 0, [-3, 3])); h.vx = 0.0001; L.hazards.push(h); sc.add(h.m); }
    L.addBolt(-2.6, row(2) + 0.3, 1);
    B.x = 0.2; B.y = row(0) + 0.17 + 1.5; B.vy = 3; B.vx = 0; g.particles.clear && g.particles.clear();
    return { camY: g.camY, y0 };
  }, process.env.ENEMY !== '0');
  if (process.env.POOF) { await page.evaluate(() => { const g = window.__game, c = g.level.platforms.find((q) => q.type === 'crumble'); g.B.x = c.x; g.B.y = c.y + 0.6; g.B.vy = -6; g.B.vx = 0; }); await page.clock.runFor(+process.env.POOF); }
  if (process.env.JUMP) {   // Dad comes down on the bottom seat and bounces: one picture per step (ms)
    await page.evaluate(() => { const g = window.__game, b = g.level.platforms[0]; g.B.x = b.x; g.B.y = b.y + 0.17 + 1.2; g.B.vy = -3; g.B.vx = 0; });
    let i = 0; for (const ms of process.env.JUMP.split(',').map(Number)) { await page.clock.runFor(ms); await page.evaluate(() => document.getAnimations().forEach((a) => a.pause())); await page.screenshot({ path: `${SH}/jump-${tag}-${++i}.png` }); }
    console.log('jump', tag, await page.evaluate(() => JSON.stringify([window.__game.B.y, window.__game.B.vy]))); await browser.close(); return;
  }
  await page.clock.runFor(120);
  await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
  await page.screenshot({ path: `${SH}/stage-${tag}.png` }); console.log('shot', tag, JSON.stringify(info));
  console.log(errors.slice(0, 5).join('\n') || 'no errors'); await browser.close();
})();
