// runs in the page: find arm angles that put both hands on a phone in front of the chest (a small search, no render)
(cfg) => {
  const g = window.__game, THREE = window.__THREE, names = ['iris', 'lulu', 'george', 'mom', 'dad'];
  const out = {};
  for (const who of cfg.who) {
    const k = g.kids[names.indexOf(who)], N = k.nodes, c = cfg[who] || {};
    const ov = Object.assign({}, c.base || {});
    // apply the base (head etc.) so the chest is where it will be
    const set = (b, e) => { if (N[b]) N[b].quaternion.setFromEuler(new THREE.Euler(e[0], e[1], e[2])); };
    k.ov = ov; k.update(0); k.root.updateMatrixWorld(true);
    const chest = N.Chest.getWorldPosition(new THREE.Vector3()), neck = N.Neck.getWorldPosition(new THREE.Vector3());
    const fw = new THREE.Vector3(0, 0, 1).applyQuaternion(k.root.getWorldQuaternion(new THREE.Quaternion()));
    const sz = neck.y - chest.y;
    for (const [sd, sg] of [['L', 1], ['R', -1]].filter(([sd]) => !c.hands || c.hands.includes(sd))) {
      const tgt = chest.clone().addScaledVector(fw, (c.fwd ?? 2.2) * sz).add(new THREE.Vector3(sg * (c.hands && c.hands.length === 1 ? 0 : (c.side ?? 0.35)) * sz * (cfg.mirror ? -1 : 1), (c.up ?? -0.6) * sz, 0)).add(new THREE.Vector3((c.dx ?? 0) * sz, 0, 0));
      const ua = 'UpperArm_' + sd, la = 'LowerArm_' + sd, hn = N['Hand_' + sd];
      let best = [-0.4, 0, sg * 0.2, -1.2, -sg * 0.8, 0], bestE = 1e9;
      const evalP = (p) => { ov[ua] = [p[0], p[1], p[2]]; ov[la] = [p[3], p[4], p[5]]; k.ov = ov; k.update(0); k.root.updateMatrixWorld(true); const h = hn.getWorldPosition(new THREE.Vector3()); const el = N[la].getWorldPosition(new THREE.Vector3());
        // elbows low and close to the body: penalise elbows sticking out sideways or up
        const sh = N[ua].getWorldPosition(new THREE.Vector3());
        return h.distanceTo(tgt) + 0.15 * Math.max(0, el.y - sh.y + 0.1 * sz) + (c.elbowK ?? 0.3) * Math.max(0, Math.abs(el.x - sh.x) - 0.05 * sz) + 0.02 * Math.hypot(p[1], p[5]); };
      bestE = evalP(best); let step = 0.4;
      for (let it = 0; it < 900; it++) { const p = best.map((v) => v + (Math.random() * 2 - 1) * step); const e = evalP(p); if (e < bestE) { bestE = e; best = p; } if (it % 150 === 149) step *= 0.6; }
      ov[ua] = best.slice(0, 3).map((v) => +v.toFixed(3)); ov[la] = best.slice(3).map((v) => +v.toFixed(3));
      evalP(best); out[who + sd + 'err'] = +hn.getWorldPosition(new THREE.Vector3()).distanceTo(tgt).toFixed(3);
    }
    out[who] = ov;
  }
  return out;
}
