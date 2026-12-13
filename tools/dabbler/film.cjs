// node tools/dabbler/film.cjs [wide] : films the living room for the Dabbler World splash (frames -> out/film[-wide]/f####.jpg).
// Timeline (seconds): 0-2.6 as on the home screen, 2.6-4.0 Dad points the remote at the crooked letter and puts it down,
// 4.0-5.3 he nods off (dips, jerks, gone), then asleep. The title letters are not in the film: the page lays them on top.
const { open } = require('../couch-round/lib.cjs'); const fs = require('fs');
const WIDE = process.argv[2] === 'wide', FPS = 24, DUR = +(process.env.DUR || 7.5);
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); } catch (e) {}`;
const REM = JSON.parse(fs.readFileSync(__dirname + '/remote-pose.json', 'utf8')).dad;
(async () => {
  const dir = `out/film${WIDE ? '-wide' : ''}`; fs.mkdirSync(dir, { recursive: true });
  const { browser, page, errors } = await open('?nohint&nointro&three', { w: WIDE ? 1280 : 390, h: WIDE ? 800 : 844, init: save, clock: true, dpr: WIDE ? 1 : 1.5, seed: 7 });
  await page.clock.runFor(2600);
  await page.evaluate((REM) => {
    for (const el of document.body.children) if (el.id !== 'c' && el.tagName !== 'SCRIPT') el.style.display = 'none';
    const g = window.__game, THREE = window.__THREE, d = g.kids[4], R = window.__e20.ROOM_Y;
    const r = new THREE.Group(); const m = (geo, c) => new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -400000 }));
    r.add(m(new THREE.BoxGeometry(0.07, 0.03, 0.24), 0x2a2b30)); const b0 = m(new THREE.SphereGeometry(0.0126, 10, 8), 0xd8453c); b0.position.set(0, 0.016, 0.085); r.add(b0);
    for (let i = 0; i < 6; i++) { const b = m(new THREE.SphereGeometry(0.006, 8, 6), 0x9a9ea6); b.position.set(((i % 2) - 0.5) * 0.02, 0.011, 0.02 - Math.floor(i / 2) * 0.025); r.add(b); }
    r.visible = false; g.scene.add(r);
    const v = new THREE.Vector3(), rr = g.renderer, o = rr.render.bind(rr);
    rr.render = (s, c) => { if (r.visible) { d.nodes.Hand_L.getWorldPosition(v); r.position.copy(v); r.lookAt(0.8, R + 3.2, -0.5); } return o(s, c); };
    window.__r8.fam.sipT = 1e9; d.sip = 0;   // no sips: one thing at a time
    const NAP = { Head: [0.42, 0, 0.32], Neck: [0.15, 0, 0.1] };
    const ss = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
    window.__at = (t) => {   // the acting at film time t
      if (t < 2.6) { d.ov = null; r.visible = false; d.eyeShut = 0.5; return; }
      if (t < 4.0) { d.ov = REM; d.ovW = ss(2.6, 3.05, t) * (1 - ss(3.55, 4.0, t)); r.visible = t < 3.95; d.sip = 0; d.eyeShut = 0.5; return; }
      r.visible = false; d.ov = NAP;
      // nodding off: down, a jerk back up, then all the way
      const w = t < 4.6 ? ss(4.0, 4.6, t) * 0.55 : t < 4.8 ? 0.55 - ss(4.6, 4.8, t) * 0.4 : 0.15 + ss(4.8, 5.3, t) * 0.85;
      d.ovW = w + (t > 5.3 ? Math.sin((t - 5.3) * 2.4) * 0.04 : 0); d.eyeShut = 0.5 - 0.4 * Math.min(1, w * 1.3);
    };
  }, REM);
  const N = Math.round(DUR * FPS), t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const t = i / FPS;
    await page.evaluate((t) => window.__at(t), t);
    await page.clock.runFor(1000 / FPS);
    const url = await page.evaluate(() => window.__snap());   // draws, then reads the canvas (a bare read can catch a cleared buffer)
    fs.writeFileSync(`${dir}/f${String(i).padStart(4, '0')}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
    if (i % 24 === 0) console.log('frame', i, '/', N, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  // the girls' heights each frame, to pick a last frame with both on the cushion
  console.log(errors.slice(0, 3).join(' | ')); await browser.close();
})();
