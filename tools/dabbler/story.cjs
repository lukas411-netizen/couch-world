// node tools/dabbler/story.cjs : storyboard stills for the Dabbler World splash (letters land, Dad fixes the crooked one with the
// remote, Dad's nap is the loading bar). Pictures go to out/story-*.png
const { open } = require('../couch-round/lib.cjs'); const fs = require('fs');
const save = `try { const s = (k, v) => localStorage.setItem('cw.' + k, typeof v === 'string' ? v : JSON.stringify(v));
  s('km.intros.v1', { family: 1 }); s('ung_runs', '24'); s('entry.v1', '5'); } catch (e) {}`;
const L1 = `<i class="scr" data-n="3" style="--r:-7deg">D</i><i class="btn4" style="--r:4deg">A</i><i class="mag" style="color:#e2574c;--r:-3deg">B</i><i class="news" style="--r:6deg">B</i><i class="blk" style="--r:-5deg">L</i><i class="mag" style="color:#f2c14e;--r:5deg">E</i><i class="scr" data-n="7" style="--r:-4deg">R</i>`;
const L2 = `<i class="mag" style="color:#f2c14e;--r:5deg">W</i><i class="btn4 pink" style="--r:-6deg">O</i><i class="scr" data-n="1" style="--r:4deg">R</i><i class="news" style="--r:-4deg">L</i><i class="mag" style="color:#6fc3b6;--r:7deg">D</i>`;
const REM = JSON.parse(fs.readFileSync('/tmp/rem.json', 'utf8')).dad;
(async () => {
  const { browser, page, errors } = await open('?nohint&nointro&three', { w: 390, h: 844, init: save, clock: true, dpr: 2, seed: 7 });
  await page.clock.runFor(2600);
  await page.evaluate(([a, b]) => {
    for (const el of document.body.children) if (el.id !== 'c' && el.id !== 'title' && el.tagName !== 'SCRIPT') el.style.display = 'none';
    const h1 = document.querySelector('#title h1'); h1.querySelector('.l1').innerHTML = a; h1.querySelector('.l2').innerHTML = b;
    for (const an of document.getAnimations()) an.pause();
    document.querySelectorAll('#title i, #title span').forEach((i) => { i.style.animation = 'none'; });
    const st = document.createElement('style'); st.textContent = `.zz{position:fixed;font:400 28px 'Alfa Slab One',serif;color:#fff7e6;-webkit-text-stroke:2px #2b1d12;paint-order:stroke fill}
      .bub{position:fixed;background:#fbf3df;border:2.5px solid #2b1d12;border-radius:14px;padding:6px 12px;font:700 17px 'Nunito',sans-serif;color:#2b1d12;box-shadow:0 3px 0 #2b1d12}
      .air{filter:blur(.4px)} .mot{position:fixed;width:3px;background:linear-gradient(transparent,rgba(255,255,255,.8));border-radius:2px}`; document.head.appendChild(st);
  }, [L1, L2]);
  const tiles = (fn) => page.evaluate(fn);
  const shot = async (n) => { await page.clock.runFor(120); await page.screenshot({ path: `out/story-${n}.png` }); console.log('shot', n); };
  // 1: letters landing one at a time: D A B B L down, E in the air, R and WORLD to come
  await tiles(() => { const t = [...document.querySelectorAll('#title i')]; t.forEach((e, i) => { e.style.visibility = i <= 4 ? 'visible' : 'hidden'; });
    const e = t[5]; e.style.visibility = 'visible'; e.style.transform = 'translateY(-38px) rotate(18deg)'; e.classList.add('air');
    const r = e.getBoundingClientRect(); for (const dx of [8, 22, 36]) { const m = document.createElement('div'); m.className = 'mot sb1'; m.style.left = (r.left + dx) + 'px'; m.style.top = (r.top - 46) + 'px'; m.style.height = '40px'; document.body.appendChild(m); } });
  await shot('1-letters-land');
  // 2: all down, the last D lands crooked; Dad points the remote at it
  await tiles(() => { document.querySelectorAll('.sb1').forEach((m) => m.remove()); const t = [...document.querySelectorAll('#title i')]; t.forEach((e) => { e.style.visibility = 'visible'; e.style.transform = ''; e.classList.remove('air'); });
    t[11].style.transform = 'translateY(16px) rotate(38deg)'; const r = t[11].getBoundingClientRect(); const c = document.createElement('div'); c.className = 'zz sb2'; c.textContent = 'click'; c.style.fontSize = '18px'; c.style.left = (r.left - 30) + 'px'; c.style.top = (r.bottom + 6) + 'px'; document.body.appendChild(c); });
  await page.evaluate((ov) => { const g = window.__game, THREE = window.__THREE, d = g.kids[4]; d.ov = ov; d.ovW = 1; d.sip = 0; if (d.can) d.can.visible = false;
    const r = new THREE.Group(); const m = (geo, c) => new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -400000 }));
    const body = m(new THREE.BoxGeometry(0.07, 0.03, 0.24), 0x2a2b30); r.add(body);
    const btn = m(new THREE.SphereGeometry(0.009, 10, 8), 0xd8453c); btn.position.set(0, 0.016, 0.085); btn.scale.setScalar(1.4); r.add(btn);
    for (let i = 0; i < 6; i++) { const b = m(new THREE.SphereGeometry(0.006, 8, 6), 0x9a9ea6); b.position.set(((i % 2) - 0.5) * 0.02, 0.011, 0.02 - Math.floor(i / 2) * 0.025); r.add(b); }
    g.scene.add(r); const v = new THREE.Vector3();
    const R = window.__e20.ROOM_Y; const rr = g.renderer, o = rr.render.bind(rr);
    rr.render = (s, c) => { d.nodes.Hand_L.getWorldPosition(v); r.position.copy(v); r.lookAt(0.8, R + 3.2, -0.5); return o(s, c); };
  }, REM);
  await shot('2-crooked');
  // 3: Dad's nap is the loading bar: head back, eyes shut, zzz
  await tiles(() => { const t = [...document.querySelectorAll('#title i')]; t[11].style.transform = ''; document.querySelectorAll('.sb2').forEach((m) => m.remove()); });
  await page.evaluate(() => { window.__game.scene.children.filter((o) => o.isGroup && o.children.length === 8).forEach((o) => o.removeFromParent()); const d = window.__game.kids[4]; d.ov = { Head: [0.42, 0, 0.32], Neck: [0.15, 0, 0.1] }; d.eyeShut = 0.1; d.sip = 0;
    const p = window.__r9.spots().dad; [['z', -38, -40, 22], ['z', -62, -78, 28], ['Z', -92, -122, 36]].forEach(([c, dx, dy, fs]) => { const e = document.createElement('div'); e.className = 'zz'; e.textContent = c; e.style.left = (p.x + dx) + 'px'; e.style.top = (p.y + dy) + 'px'; e.style.fontSize = fs + 'px'; document.body.appendChild(e); }); });
  await shot('3-nap');
  console.log(errors.slice(0, 3).join(' | ')); await browser.close();
})();
