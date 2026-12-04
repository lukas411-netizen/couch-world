// Round 19, the root story (Luke 2026-12-04: "Maybe he's escaping the prison of family life? He starts spending too much
// time down there. He's not even looking for the remote anymore." / "Yeah let's go with that."). Dad hides in the couch
// for five minutes of peace, and the enemies are FAMILY LIFE coming in after him. Not evil: they need him.
// Picture options first; nothing here is in the game until Luke picks.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export interface Life { g: THREE.Group; parts: Record<string, THREE.Object3D>; h: number }
const pm = (c: number, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.4, clearcoat: 0.4, emissive: c, emissiveIntensity: 0.12, ...extra });
const flat = (c: number) => new THREE.MeshBasicMaterial({ color: c });
function print(w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, lit = false) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d')!; draw(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.55 }));
}
function eyes(g: THREE.Object3D, y: number, z: number, gap: number, r: number) {
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), flat(0xffffff)); w.scale.z = 0.35; w.position.set(s * gap, y, z); g.add(w);
    const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 10, 8), flat(0x15121a)); p.scale.z = 0.35; p.position.set(s * gap * 0.9, y - r * 0.15, z + r * 0.3); g.add(p);
  }
}
function legs(body: THREE.Object3D, P: Record<string, THREE.Object3D>, gap: number, y: number, col = 0x2a2d36) {
  for (const [n, s] of [['legL', -1], ['legR', 1]] as [string, number][]) {
    const piv = new THREE.Group(); piv.position.set(s * gap, y, 0); body.add(piv); P[n] = piv;
    const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.14, 4, 8), pm(col)); l.position.y = -0.09; piv.add(l);
    const f = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.06, 0.2, 2, 0.025), pm(col)); f.position.set(0, -0.2, 0.04); piv.add(f);
  }
}

/** THE HONEY-DO LIST: a page off the yellow pad on the fridge, in Mom's handwriting. One job ticked. It has a pencil. */
export function honeyDo(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const page = new THREE.Mesh(new RoundedBoxGeometry(0.74, 0.96, 0.05, 2, 0.02), pm(0xffe566)); page.position.y = 0.72; body.add(page);
  const f = print(0.7, 0.92, (c, W, H) => {
    c.fillStyle = '#ffe566'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#c0392b'; c.fillRect(0, 0, W, H * 0.035);
    c.strokeStyle = '#7fb2e0'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { const y = H * (0.47 + i * 0.15); c.beginPath(); c.moveTo(W * 0.06, y); c.lineTo(W * 0.94, y); c.stroke(); }
    c.strokeStyle = '#e07f7f'; c.beginPath(); c.moveTo(W * 0.2, H * 0.3); c.lineTo(W * 0.2, H); c.stroke();
    c.fillStyle = '#1d2b6b'; c.textAlign = 'center'; c.font = 'bold 76px "Comic Sans MS", "Marker Felt", cursive, sans-serif'; c.fillText('HONEY-DO', W / 2, H * 0.3);
    c.textAlign = 'left'; c.font = 'bold 60px "Comic Sans MS", "Marker Felt", cursive, sans-serif'; c.lineWidth = 6; c.strokeStyle = '#1d2b6b';
    ['Gutters', 'Fix tap', 'Garbage', 'GUTTERS!'].forEach((t, i) => { const y = H * (0.45 + i * 0.15); c.strokeRect(W * 0.06, y - 46, 46, 46); c.fillText(t, W * 0.24, y); if (i === 2) { c.strokeStyle = '#c0392b'; c.lineWidth = 8; c.beginPath(); c.moveTo(W * 0.07, y - 26); c.lineTo(W * 0.1, y - 4); c.lineTo(W * 0.18, y - 62); c.stroke(); c.strokeStyle = '#1d2b6b'; c.lineWidth = 5; } });
  }); f.position.set(0, 0.72, 0.027); body.add(f);
  eyes(body, 1.1, 0.03, 0.13, 0.085);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.02), flat(0x15121a)); b.position.set(s * 0.13, 1.2, 0.06); b.rotation.z = -s * 0.3; body.add(b); }
  // top corner curling over
  const curl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 10, 1, false, 0, Math.PI), pm(0xf3d44a, { side: THREE.DoubleSide })); curl.rotation.set(0, 0, Math.PI / 2 + 0.6); curl.position.set(0.27, 0.3, 0.04); body.add(curl);
  legs(body, P, 0.16, 0.25);
  // arms: one on the hip, one holding the pencil up
  for (const [n, s] of [['armL', -1], ['armR', 1]] as [string, number][]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.37, 0.75, 0); piv.rotation.z = s < 0 ? -0.5 : 2.3; body.add(piv); P[n] = piv;
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.2, 4, 8), pm(0x2a2d36)); a.position.y = -0.13; piv.add(a);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), flat(0xffffff)); h.position.y = -0.27; piv.add(h);
    if (s > 0) { const pen = new THREE.Group(); pen.position.y = -0.27; pen.rotation.z = 1.0; piv.add(pen); P.weapon = pen;
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), pm(0xf5b21c)); pen.add(sh);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 6), pm(0xe8c9a0)); tip.position.y = -0.295; tip.rotation.x = Math.PI; pen.add(tip);
      const lead = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.035, 6), flat(0x15121a)); lead.position.y = -0.325; lead.rotation.x = Math.PI; pen.add(lead);
      const rub = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.07, 8), pm(0xf08aa0)); rub.position.y = 0.285; pen.add(rub); }
  }
  return { g, parts: P, h: 1.25 };
}

/** THE PHONE: it's work. It is always work. It buzzes its way along the seat and will not stop. */
export function buzzPhone(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const tilt = new THREE.Group(); tilt.position.y = 0.72; tilt.rotation.z = 0.14; body.add(tilt); P.tilt = tilt;
  const shell = new THREE.Mesh(new RoundedBoxGeometry(0.56, 1.0, 0.09, 4, 0.045), pm(0x23262e, { roughness: 0.2, clearcoat: 1 })); tilt.add(shell);
  const scr = print(0.5, 0.92, (c, W, H) => {
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1b3a5c'); gr.addColorStop(1, '#0c1626'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.fillStyle = '#9fb6cc'; c.textAlign = 'center'; c.font = '44px Arial, sans-serif'; c.fillText('incoming call', W / 2, H * 0.13);
    c.fillStyle = '#ffffff'; c.font = 'bold 120px Arial, sans-serif'; c.fillText('WORK', W / 2, H * 0.29);
    // the face of the call: two tired eyes
    for (const s of [-1, 1]) { c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(W / 2 + s * 90, H * 0.48, 58, 66, 0, 0, 7); c.fill(); c.fillStyle = '#15121a'; c.beginPath(); c.arc(W / 2 + s * 82, H * 0.5, 26, 0, 7); c.fill(); c.fillRect(W / 2 + s * 90 - 75, H * 0.48 - 92, 150, 22); }
    c.fillStyle = '#e23b35'; c.beginPath(); c.arc(W * 0.26, H * 0.8, 70, 0, 7); c.fill(); c.fillStyle = '#35b06a'; c.beginPath(); c.arc(W * 0.74, H * 0.8, 70, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = 'bold 76px Arial, sans-serif'; c.fillText('✕', W * 0.26, H * 0.8 + 27); c.fillText('✓', W * 0.74, H * 0.8 + 27);
  }, true); scr.position.z = 0.047; tilt.add(scr);
  // buzz marks either side
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const arc = new THREE.Mesh(new THREE.TorusGeometry(0.16 + i * 0.09, 0.018, 6, 14, 1.1), flat(0xffe14a)); arc.position.set(s * 0.33, 0.95 - 0.0, 0); arc.rotation.z = s > 0 ? -0.55 : Math.PI - 0.55; arc.position.y = 0.72; body.add(arc); }
  legs(body, P, 0.14, 0.24);
  return { g, parts: P, h: 1.25 };
}

/** THE VACUUM: Saturday morning comes down the crack. A ribbed hose from above with the floor head on the end. */
export function vacuum(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.55, 2.3, -0.1), new THREE.Vector3(0.5, 1.7, 0), new THREE.Vector3(0.1, 1.25, 0), new THREE.Vector3(-0.05, 0.85, 0), new THREE.Vector3(0, 0.52, 0)]);
  const hose = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.085, 12), pm(0x8a8f99)); body.add(hose);
  for (let i = 0; i <= 30; i++) { const t = i / 30, p = curve.getPoint(t), d = curve.getTangent(t); const rib = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.014, 6, 16), pm(0x5d626c)); rib.position.copy(p); rib.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); body.add(rib); }
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 14), pm(0xd8342c)); cuff.position.y = 0.45; body.add(cuff);
  const head = new THREE.Group(); head.position.y = 0.22; body.add(head); P.head = head;
  const top = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.24, 0.34, 3, 0.07), pm(0xd8342c, { roughness: 0.2, clearcoat: 1 })); head.add(top);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.07, 0.3), flat(0x120c10)); mouth.position.y = -0.11; head.add(mouth);
  const lip = new THREE.Mesh(new RoundedBoxGeometry(0.97, 0.05, 0.36, 2, 0.02), pm(0x2a2d36)); lip.position.y = -0.16; head.add(lip);
  for (let i = 0; i < 9; i++) { const br = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.11, 5), pm(0x2a2d36)); br.rotation.x = Math.PI; br.position.set(-0.4 + i * 0.1, -0.23, 0.14); head.add(br); }
  eyes(head, 0.03, 0.17, 0.2, 0.08);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.035, 0.02), flat(0x15121a)); b.position.set(s * 0.2, 0.12, 0.19); b.rotation.z = -s * 0.3; head.add(b); }
  // what it is sucking up
  for (const [x, y, r] of [[-0.55, 0.12, 0.05], [0.6, 0.2, 0.04], [-0.38, -0.02, 0.035], [0.42, 0.02, 0.05], [0.7, 0.02, 0.03]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), pm(0xb9b3a8)); d.position.set(x, y, 0.1); body.add(d); }
  return { g, parts: P, h: 2.3 };
}
