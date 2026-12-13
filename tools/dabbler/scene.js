// runs in the page (game opened with ?dabbler&nointro&nohint): everybody on the couch, each on their own phone.
// opts: { mood: 'eve' | 'day', poses: {who: ov}, glow }
(opts) => {
  const g = window.__game, T = g.scene.constructor; const THREE = window.__THREE;
  for (const el of document.body.children) if (el.id !== 'c' && el.tagName !== 'SCRIPT') el.style.display = 'none';
  const [iris, lulu, george, mom, dad] = g.kids;
  george.root.visible = false;
  // poses: bone -> euler (absolute, same as CastHero.ov)
  const P = opts.poses;
  for (const [k, who] of [[iris, 'iris'], [lulu, 'lulu'], [mom, 'mom'], [dad, 'dad']]) { k.ov = P[who]; k.ovW = 1; k.lookAt = 0; k.eyeShut = P[who + 'Eye'] ?? 0.55; k.sip = 0; if (k.can) k.can.visible = false; }
  // lights: evening, the room lamp low, the phones do the work
  const L = []; g.scene.traverse((o) => { if (o.isLight) L.push(o); });
  const mood = opts.mood || 'eve';
  if (!window.__L0) window.__L0 = L.slice(0, 5).map((l) => l.intensity).concat([g.scene.environmentIntensity ?? 1]);
  const M = opts.light || (mood === 'day' ? window.__L0 : null) || (mood === 'eve' ? [0.25, 0.3, 0.2, 1.2, 0.5, 0.35] : null);
  const R = window.__e20.ROOM_Y, cam = opts.cam;
  window.__mood = () => { if (cam) { g.camera.position.set(cam[0], R + cam[1], cam[2]); g.camera.fov = cam[6]; g.camera.updateProjectionMatrix(); g.camera.lookAt(cam[3], R + cam[4], cam[5]); }
    if (!M) return; for (let i = 0; i < 5; i++) L[i].intensity = M[i]; g.scene.environmentIntensity = M[5]; };
  // the phone: a dark slab, a lit screen with an app on it, and a soft blue light on the face
  const mk = (i) => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
    const bg = ['#bfe3ff', '#ffd9ef', '#d8f5d0', '#fff1c4'][i]; x.fillStyle = bg; x.fillRect(0, 0, 64, 128);
    x.fillStyle = 'rgba(0,0,0,.18)'; for (let r = 0; r < 5; r++) x.fillRect(8, 14 + r * 22, 48, 14);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const grp = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.17, 0.01), new THREE.MeshStandardMaterial({ color: 0x1c1d22, roughness: 0.6 }));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.076, 0.156), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
    scr.position.z = 0.0048; grp.add(body, scr);
    const li = new THREE.PointLight(opts.glowCol ?? 0xa9d0ff, opts.glow ?? 0.4, opts.glowDist ?? 0.7, 2); li.position.set(0, 0.02, 0.14); grp.add(li);
    if (opts.halo) { const hc = document.createElement('canvas'); hc.width = hc.height = 64; const hx = hc.getContext('2d'); const gr = hx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(190,225,255,.9)'); gr.addColorStop(0.35, 'rgba(150,200,255,.35)'); gr.addColorStop(1, 'rgba(120,180,255,0)'); hx.fillStyle = gr; hx.fillRect(0, 0, 64, 64);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(hc), blending: THREE.AdditiveBlending, depthWrite: false, opacity: opts.halo, toneMapped: false })); sp.scale.setScalar(0.32); sp.position.z = 0.03; grp.add(sp); }
    return grp;
  };
  const ppl = [iris, lulu, mom, dad], v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), hd = new THREE.Vector3();
  for (const p of window.__phones || []) p.removeFromParent();
  window.__phones = ppl.map((k, i) => {
    const p = mk(i); g.scene.add(p);
    const off = (opts.off || {})[['iris', 'lulu', 'mom', 'dad'][i]] || [0, 0, 0];
    p.onBeforeRender = () => {};
    const place = () => {
      const a = k.nodes.Hand_L, b = k.nodes.Hand_R, h = k.nodes.Head;
      a.getWorldPosition(v1); b.getWorldPosition(v2); h.getWorldPosition(hd);
      const one = (opts.one || {})[['iris', 'lulu', 'mom', 'dad'][i]]; if (one) (one === 'L' ? a : b).getWorldPosition(p.position); else p.position.copy(v1).add(v2).multiplyScalar(0.5); p.position.x += off[0]; p.position.y += off[1] + 0.03; p.position.z += off[2];
      const cp = g.camera.position, f = opts.toCam ?? 0.25; p.lookAt(hd.x + (cp.x - hd.x) * f * 0.1, hd.y + 0.05 + (cp.y - hd.y) * f * 0.1, hd.z + (cp.z - hd.z) * f * 0.1);
    };
    let units = null; k.root.traverse((o) => { if (o.isMesh && units === null) { const m = Array.isArray(o.material) ? o.material[0] : o.material; units = m.polygonOffset ? m.polygonOffsetUnits : 0; } });
    p.traverse((o) => { if (o.material) { o.material.polygonOffset = true; o.material.polygonOffsetFactor = 0; o.material.polygonOffsetUnits = (units || 0) - (opts.phoneUnits ?? 20000); } });
    p.userData.place = place; return p;
  });
  const r = g.renderer, orig = r.render.bind(r);
  if (!window.__wrapped) { window.__wrapped = true; r.render = (s, c) => { window.__mood?.(); for (const p of window.__phones || []) p.userData.place(); return orig(s, c); }; }
  return 'ok';
}
