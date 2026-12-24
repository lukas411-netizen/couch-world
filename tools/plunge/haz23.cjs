// 2026-12-23 hazards + big moments (src/hazards.ts): staged pictures. SCENE=pothole|bounce|semi|bird|branch|frost|gold|revive|hail   (vite on PORT)
const { open } = require('../couch-round/lib.cjs');
const fs = require('fs'); const OUT = process.env.OUT || '/tmp/hz'; fs.mkdirSync(OUT, { recursive: true }); const SC = process.env.SCENE || 'pothole';
const LV = { sound: 1, pothole: 1, bounce: 1, semi: 2, bird: 1, branch: 3, frost: 3, gold: 1, revive: 2, hail: 3 }[SC];
const HZ = { pothole: 'pothole', bounce: 'pothole', semi: 'semi', bird: 'bird', branch: 'branch', frost: 'frost' }[SC];
(async () => {
  const { browser, page, errors } = await open((HZ ? '?haz=' + HZ : '?nohaz') + (process.env.Q || ''), { page: '/plunger.html', ready: '__phone', w: 390, h: 844, clock: true, dpr: +(process.env.DPR || 1), seed: +(process.env.SEED || 5) });
  await page.clock.runFor(2500); await page.waitForTimeout(4000); await page.clock.runFor(300);
  const P = (f, a) => page.evaluate(f, a); let n = 0;
  const shot = async (name) => { await page.waitForTimeout(SC === 'revive' ? 260 : 120); await page.screenshot({ path: `${OUT}/${SC}-${String(n++).padStart(2, '0')}-${name}.png` }); console.log(name, JSON.stringify(await P(() => { const p = window.__phone.p, d = p.debug(); return [d.phase, d.result, d.got, p.hz.kind, p.hz.ph, +p.hz.t.toFixed(2), p.cause, p.save.spare]; }))); };
  const tick = async (ms, name) => { for (let t = 0; t < ms; t += 50) await page.clock.runFor(50); if (name) await shot(name); };
  await P((lv) => { const p = window.__phone.p; p.save.beaten = [0, 1, 2, 3]; p.save.clean = [0, 1, 2, 3]; p.save.stars = [2, 2, 2, 2]; p.save.plays = 3; p.save.spare = 2; p.save.spSeen = 2; p.save.taught = new Proxy({}, { get: () => 9 }); p.startLevel(lv); }, LV); await tick(600);
  await page.click('#rd .gobig', { force: true }); await tick(500);
  await P(() => { const p = window.__phone.p; p.gripMax = 1e9; p.sw.next = 1e9; p.wp.next = 1e9; p.puffNext = 1e9; p.spawnT = 1e9; p.porcNext = 1e9; p.hl.t = -1e9; p.hz.next = 1e9; for (const k of p.things) if (k.kind === 'small') k.pop = 0; });
  await tick(900);
  await P(() => { const p = window.__phone.p; p.addBug(true, false, undefined, { at: { x: 0, y: 0.5 }, ci: 0 }); });
  await tick(700); await P(() => { const p = window.__phone.p, k = p.things.find((q) => q.kind === 'small' && p.live(q)); p.jumpTo(k.x, k.y); }); await tick(900);
  const bugs = (pts) => P((pts) => { const p = window.__phone.p, c = p.levelCrit ? p.levelCrit() : null; pts.forEach(([x, y], i) => p.addBug(true, false, undefined, { at: { x, y }, ci: i })); }, pts);
  await bugs([[-2.4, 3.4], [2.2, 4.2], [-2.3, -1.4], [2.5, -0.6], [0.6, 5.6], [-0.8, 2.2]]); await tick(1200);
  const fire = () => P(() => { const p = window.__phone.p; p.hz.next = p.time; });
  if (SC === 'pothole' || SC === 'bounce') {
    await fire(); await tick(700, 'sign'); await tick(650, 'coming');
    if (SC === 'bounce') { await tick(150); await P(() => { const p = window.__phone.p; p.jumpTo(-2.4, 3.4); }); await tick(250, 'in-the-air'); await tick(150, 'slam'); await tick(350, 'bounced'); }
    else { await tick(300, 'almost'); await tick(150, 'slam-held'); await tick(400, 'after'); }
  } else if (SC === 'semi') {
    await fire(); await tick(800, 'warn'); await tick(900, 'rig-beside'); await tick(500, 'mud-lands'); await tick(700, 'mud-on'); await tick(1500, 'rig-gone');
    await P(() => { const p = window.__phone.p; p.wp.next = p.time; }); await tick(1700, 'wiper-starts'); await tick(350, 'wiper-clears'); await tick(900, 'clean');
  } else if (SC === 'bird') {
    await fire(); await tick(700, 'bird'); await tick(450, 'drop'); await tick(450, 'splat'); await tick(900, 'gift');
    await P(() => { const p = window.__phone.p, k = p.things.find((q) => q.bird); if (k) p.jumpTo(k.x, k.y); }); await tick(450, 'lands-on-it'); await tick(300, 'slips');
  } else if (SC === 'branch') {
    await P(() => { const p = window.__phone.p; p.jumpTo(0.6, 5.6); }); await tick(900);
    await fire(); await tick(900, 'warn'); await tick(950, 'coming'); await tick(450, 'sweep'); await tick(300, 'got-him'); await tick(500, 'after');
  } else if (SC === 'frost') {
    await fire(); await tick(1800, 'frost'); await P(() => { const p = window.__phone.p, s = p.hz.slicks[0]; if (s) p.jumpTo(s.x, s.y); }); await tick(450, 'lands'); await tick(250, 'no-grip');
  } else if (SC === 'gold') {
    await P(() => { const p = window.__phone.p; const k = p.addBug(true, false, undefined, { gold: true, ci: 0, at: { x: 1.2, y: 2.6 } }); k.gold = true; k.tm = 9; p.glowHalo(k, 0xffd23c); }); await tick(900, 'gold-bug');
    await P(() => { const p = window.__phone.p, k = p.things.find((q) => q.gold); p.jumpTo(k.x, k.y); }); await tick(400); await tick(200, 'plunge'); await tick(500, 'burst'); await tick(900, 'slow'); await tick(1500, 'gold-time');
    await P(() => { const p = window.__phone.p, k = p.things.find((q) => q.gr && p.live(q)); if (k) p.jumpTo(k.x, k.y); }); await tick(700, 'double'); await tick(3500, 'ending'); await tick(1800, 'back');
  } else if (SC === 'revive') {
    await P(() => { const p = window.__phone.p; p.wipe(1); }); for (let i = 0; i < 60 && !(await P(() => !!window.__phone.p.hz.rv)); i++) await tick(50);
    const until = async (t, name, wait = 0) => { for (let i = 0; i < 400 && (await P((t) => { const v = window.__phone.p.hz.rv; return v && v.t < t; }, t)); i++) await page.clock.runFor(16); if (wait) await page.waitForTimeout(wait); await shot(name); };
    await until(0.3, 'fell'); await until(0.9, 'charge-starts', 300); await until(1.5, 'charging', 900); await until(1.95, 'full-charge', 600);
    await P(() => document.getAnimations().forEach((a) => { try { if (a.animationName === 'rvBeam') { a.currentTime = 240; a.pause(); } } catch (e) {} })); await shot('zap');
    await until(9, 'hit'); await tick(100, 'slam'); await tick(300, 'back-on'); await tick(500, 'banner'); await tick(900, 'line');
  } else if (SC === 'sound') {
    const r = await P(async () => {
      const m = await import('/src/hazards.ts'), sr = 44100, ctx = new OfflineAudioContext(1, sr * 3.4, sr), nb = ctx.createBuffer(1, sr * 2, sr), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      m.reviveSfx(ctx, ctx.destination, nb, 1.5, 1.6); const buf = await ctx.startRendering(), x = buf.getChannelData(0), out = []; let peak = 0;
      for (let i = 0; i < x.length; i += sr / 10) { let s = 0, pk = 0; for (let j = i; j < Math.min(x.length, i + sr / 10); j++) { s += x[j] * x[j]; pk = Math.max(pk, Math.abs(x[j])); } out.push([+(i / sr).toFixed(1), +Math.sqrt(s / (sr / 10)).toFixed(3), +pk.toFixed(2)]); peak = Math.max(peak, pk); }
      return { peak, out };
    });
    console.log('peak', r.peak); for (const [t, rms, pk] of r.out) console.log(t.toFixed(1), 'rms', rms.toFixed(3), 'peak', pk.toFixed(2), '#'.repeat(Math.round(rms * 60)));
  } else if (SC === 'hail') {
    await P(() => { const p = window.__phone.p; p.hl.t = 0; p.hl.gap = 0; p.hl.phase = 'calm'; p.wv.st = 'swarm'; p.wv.i = 0; p.wv.t = 0; }); await tick(300, 'red-circle');
    const at = await P(() => { const d = window.__phone.p.hl.dots.find((q) => q.me); return d ? d.at : 1.5; }); await tick(Math.max(0, at * 1000 - 300 - 350), 'ice-coming'); await tick(250, 'ice-close'); await tick(200, 'hit'); await tick(300, 'falls');
    for (let i = 0; i < 60 && !(await P(() => !!window.__phone.p.hz.rv)); i++) await tick(50); await tick(1700); await tick(900, 'crack-stays');
  }
  console.log('errors', errors.slice(0, 5));
  await browser.close();
})();
