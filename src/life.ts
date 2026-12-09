// Round 19, the root story (Luke 2026-12-04: "Maybe he's escaping the prison of family life? He starts spending too much
// time down there. He's not even looking for the remote anymore." / "Yeah let's go with that."). Dad hides in the couch
// for five minutes of peace, and the enemies are FAMILY LIFE coming in after him. Not evil: they need him.
// Picture options first; nothing here is in the game until Luke picks.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { TUNE, onTune, printOf, applyLook } from './tuning';   // the Studio: Luke's own changes, saved in tuning.json

export interface Life { g: THREE.Group; parts: Record<string, THREE.Object3D>; h: number }
const pm = (c: number, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.4, clearcoat: 0.4, emissive: c, emissiveIntensity: 0.12, ...extra });
const flat = (c: number) => new THREE.MeshBasicMaterial({ color: c });
function print(w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, lit = false, res = 512) {
  const c = document.createElement('canvas'); c.width = res; c.height = Math.round(res * h / w); const g = c.getContext('2d')!; draw(g, c.width, c.height);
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
  // Luke 2026-12-04: "increase the detail on the bill and the todo list". Drawn at 1024 on a 512 grid (u = one old pixel).
  // Luke 2026-12-05: he could not read the list in the game. Two fat words and three fat jobs, nothing fine.
  const f = print(0.7, 0.92, (c, W, H) => {
    const u = W / 512, fat = '"Arial Black", Impact, Arial, sans-serif', q = printOf('honeyDo');
    c.fillStyle = q.paper; c.fillRect(0, 0, W, H);
    c.fillStyle = q.band; c.fillRect(0, 0, W, H * 0.06);
    c.fillStyle = q.ink; c.textAlign = 'center'; c.font = `900 ${112 * u}px ${fat}`;
    c.save(); c.translate(W / 2 + q.x * W, H * 0.43 + q.y * H); c.scale(q.size, q.size); c.fillText(q.line1, 0, -H * 0.07); c.fillText(q.line2, 0, H * 0.08); c.restore();
    c.fillRect(W * 0.08, H * 0.545, W * 0.84, 12 * u);
    for (let k = 0; k < 3; k++) { const y = H * (0.66 + k * 0.125);
      c.strokeStyle = q.ink; c.lineWidth = 12 * u; c.strokeRect(W * 0.1, y - 30 * u, 60 * u, 60 * u);
      c.fillStyle = q.ink; c.fillRect(W * 0.3, y - 12 * u, W * (k === 1 ? 0.46 : 0.6), 24 * u);
      if (k === 0) { c.strokeStyle = q.tick; c.lineWidth = 18 * u; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(W * 0.09, y - 6 * u); c.lineTo(W * 0.15, y + 22 * u); c.lineTo(W * 0.27, y - 52 * u); c.stroke(); } }
  }, false, 1024); f.position.set(0, 0.72, 0.027); body.add(f);
  void 0;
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
    const q = printOf('phone');
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, q.top); gr.addColorStop(1, q.bottom); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.fillStyle = '#9fb6cc'; c.textAlign = 'center'; c.font = '44px Arial, sans-serif'; c.fillText(q.small, W / 2, H * 0.13);
    c.fillStyle = q.ink; c.font = `bold ${120 * q.size}px Arial, sans-serif`; c.fillText(q.word, W / 2, H * 0.29);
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

// round 26 (Luke: "the garbage bag looks terrible. i think maybe a garbage can with stinky garbage in it.. medium sized").
// Three cans to pick from (?can=a|b|c): a, the dented metal can with its lid knocked sideways and the garbage piled out of
// the top; b, the green wheelie bin with the lid thrown back and a bag bulging out; c, the metal can with something looking out
// from under the lid. Stink lines and flies on all three (decoration: the collider leaves them out).
export const CAN_LOOK = ((): 'a' | 'b' | 'c' => { try { const q = new URLSearchParams(location.search).get('can'); if (q === 'a' || q === 'b') return q; } catch { /* no page */ } return 'c'; })();   // Luke 2026-12-04 picked the metal can ("metal with something sticking out"), read as c
function stink(body: THREE.Object3D, y: number, w: number) {
  for (const [x, ph] of [[-w, 0], [w * 1.05, 1.5], [-0.05, 3]] as [number, number][]) { const pts = []; for (let i = 0; i <= 12; i++) pts.push(new THREE.Vector3(x + Math.sin(i * 0.9 + ph) * 0.05, y + i * 0.03, 0)); body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.014, 5), flat(0x9ad06a))); }
  for (const [x, yy] of [[-w - 0.14, y - 0.3], [w + 0.16, y - 0.12]]) { const fly = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), flat(0x15121a)); fly.position.set(x, yy, 0.1); body.add(fly); for (const s of [-1, 1]) { const wg = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), flat(0xffffff)); wg.scale.set(1.3, 0.6, 0.2); wg.position.set(x + s * 0.04, yy + 0.035, 0.1); body.add(wg); } }
}
function metalCan(body: THREE.Object3D) {
  // round 34 (Luke: "yeah redo the garbage can"): the grey metal blended in. Bold glossy green with dark green ribs, like the vacuum's red and black.
  const steel = pm(0x35b53c, { roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08, emissiveIntensity: 0.25 }), dark = pm(0x14561f, { roughness: 0.25, clearcoat: 1 });
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.33, 0.7, 22), steel); can.position.y = 0.59; body.add(can);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, rib = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.56, 0.035), dark); rib.position.set(Math.sin(a) * 0.365, 0.59, Math.cos(a) * 0.365); rib.rotation.z = -Math.sin(a) * 0.1; rib.rotation.x = Math.cos(a) * 0.1; body.add(rib); }
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.03, 8, 24), steel); rim.rotation.x = Math.PI / 2; rim.position.y = 0.94; body.add(rim);
  const foot = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.025, 8, 24), dark); foot.rotation.x = Math.PI / 2; foot.position.y = 0.25; body.add(foot);
  return { steel, dark };
}
function canLid(steel: THREE.Material, dark: THREE.Material) {
  const lid = new THREE.Group();
  const d = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 0.09, 22), steel); lid.add(d);
  const e = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.025, 8, 24), dark); e.rotation.x = Math.PI / 2; e.position.y = -0.04; lid.add(e);
  const k = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.07, 10), dark); k.position.y = 0.08; lid.add(k);
  return lid;
}
function heap(body: THREE.Object3D, y: number) {
  const bag = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10), pm(0x2f3238, { roughness: 0.35, clearcoat: 0.8 })); bag.scale.set(1.15, 0.7, 1); bag.position.set(-0.06, y, 0); body.add(bag);
  const peel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 12, 2.4), pm(0xf5d21c, { emissiveIntensity: 0.35 })); peel.position.set(0.3, y - 0.07, 0.24); peel.rotation.z = -0.5; body.add(peel);
  const tin = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.17, 10), pm(0xe2574c)); tin.position.set(0.2, y + 0.15, 0.05); tin.rotation.z = -0.6; body.add(tin);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), pm(0xb7d36a)); core.scale.y = 1.3; core.position.set(-0.28, y + 0.1, 0.16); body.add(core);
  // a fish bone sticking up
  const bone = new THREE.Group(); bone.position.set(-0.02, y + 0.26, 0.1); bone.rotation.z = 0.35; body.add(bone);
  const sp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 0.02), flat(0xf4f1e6)); bone.add(sp);
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.15 - i * 0.03, 0.022, 0.02), flat(0xf4f1e6)); r.position.y = -0.06 + i * 0.07; bone.add(r); }
  const hd = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 3), flat(0xf4f1e6)); hd.position.y = 0.19; hd.scale.z = 0.3; bone.add(hd);
}
export function garbage(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  if (CAN_LOOK === 'b') {
    // the green wheelie bin
    const green = pm(0x58b947, { roughness: 0.35, clearcoat: 0.6, emissiveIntensity: 0.3 }), dk = pm(0x3c8a31);
    const bin = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.74, 0.5, 3, 0.06), green); bin.position.y = 0.6; body.add(bin);
    const lipB = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.07, 0.56, 2, 0.03), dk); lipB.position.y = 0.95; body.add(lipB);
    const lid = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.06, 0.56, 2, 0.03), dk); lid.position.set(0, 1.2, -0.3); lid.rotation.x = -1.15; body.add(lid);
    for (const s of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 14), pm(0x23262e)); wh.rotation.z = Math.PI / 2; wh.position.set(s * 0.33, 0.24, -0.1); body.add(wh); }
    const bagM = pm(0xf6f6f2, { roughness: 0.3, clearcoat: 0.8, emissiveIntensity: 0.45 });
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), bagM); bag.scale.set(1, 0.75, 0.8); bag.position.set(0, 1.08, 0); body.add(bag);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 0.12, 10), bagM); neck.position.y = 1.33; body.add(neck);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 8, 14), pm(0xe23b35)); tie.rotation.x = Math.PI / 2; tie.position.y = 1.35; body.add(tie);
    const peel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 12, 2.4), pm(0xf5d21c, { emissiveIntensity: 0.35 })); peel.position.set(0.25, 0.93, 0.27); peel.rotation.z = -0.5; body.add(peel);
    eyes(body, 0.66, 0.26, 0.14, 0.085); brows(body, 0.77, 0.27, 0.14);
    stink(body, 1.45, 0.42); legs(body, P, 0.16, 0.24);
    return { g, parts: P, h: 1.45 };
  }
  const { steel, dark } = metalCan(body);
  if (CAN_LOOK === 'c') {
    // something lives in it: the lid lifted on the dark, and two eyes looking out of the gap
    const gap = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.37, 0.2, 18), flat(0x15121a)); gap.position.y = 1.02; body.add(gap);
    const lid = canLid(steel, dark); lid.position.set(0, 1.17, 0); lid.rotation.z = -0.08; body.add(lid);
    eyes(body, 1.03, 0.34, 0.14, 0.1);
    const peel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.055, 8, 14, 2.4), shiny(0xffd91c)); peel.position.set(0.32, 0.9, 0.26); peel.rotation.z = -0.5; body.add(peel);
    // a fish bone sticking out the other side
    { const bone = shiny(0xffffff), f = new THREE.Group(); f.position.set(-0.4, 1.06, 0.2); f.rotation.z = 0.75; body.add(f);
      const sp = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.34, 4, 8), bone); sp.position.y = 0.15; f.add(sp);
      for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.16 - i * 0.03, 4, 6), bone); r.rotation.z = Math.PI / 2; r.position.y = 0.08 + i * 0.09; f.add(r); }
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.13, 3), bone); tail.scale.z = 0.3; tail.position.y = 0.4; tail.rotation.z = Math.PI; f.add(tail); }
    stink(body, 1.36, 0.42); legs(body, P, 0.16, 0.24);
    return { g, parts: P, h: 1.35 };
  }
  // a: lid knocked sideways like a hat, garbage piled out of the top, a cross face on the can
  heap(body, 1.02);
  const lid = canLid(steel, dark); lid.position.set(-0.3, 1.2, -0.05); lid.rotation.z = 0.6; body.add(lid);
  eyes(body, 0.66, 0.38, 0.14, 0.085); brows(body, 0.77, 0.4, 0.14);
  stink(body, 1.45, 0.45); legs(body, P, 0.16, 0.24);
  return { g, parts: P, h: 1.45 };
}

/** THE VACUUM: Saturday morning. Round 21 (Luke: "the vacuum should stay on a platform and move its arm/hose around trying
 *  to get dad"): the canister sits on a seat and the hose is an arm with the floor head on the end, swinging over the top
 *  from one side to the other. parts.arm turns about the top of the canister. Decoration is marked userData.soft (no collider). */
export function vacuum(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const red = pm(0xd8342c, { roughness: 0.2, clearcoat: 1 }), dark = pm(0x2a2d36);
  const can = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.46, 0.5, 4, 0.16), red); can.position.y = 0.3; body.add(can);
  const band = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.1, 0.52, 2, 0.04), dark); band.position.y = 0.22; body.add(band);
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 16), dark); w.rotation.x = Math.PI / 2; w.position.set(sx * 0.27, 0.13, 0.26); body.add(w); }
  const port = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.1, 14), dark); port.position.y = 0.55; body.add(port);
  const arm = new THREE.Group(); arm.position.y = 0.55; body.add(arm); P.arm = arm;
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.09, 0.3, 0), new THREE.Vector3(-0.07, 0.62, 0), new THREE.Vector3(0, 0.9, 0)]);
  const hose = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.085, 12), pm(0x8a8f99)); arm.add(hose);
  for (let i = 0; i <= 13; i++) { const t = i / 13, p = curve.getPoint(t), d = curve.getTangent(t); const rib = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.014, 6, 16), pm(0x5d626c)); rib.position.copy(p); rib.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); arm.add(rib); }
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.18, 14), red); cuff.position.y = 0.96; arm.add(cuff);
  const head = new THREE.Group(); head.position.y = 1.16; arm.add(head); P.head = head;
  const top = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.24, 0.34, 3, 0.07), red); head.add(top);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.07, 0.3), flat(0x120c10)); mouth.position.y = 0.11; head.add(mouth);
  const lip = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.05, 0.36, 2, 0.02), dark); lip.position.y = 0.16; head.add(lip);
  // round 23 (Luke: "did the vacuum always have teeth?"): they were its brush, nine points under the head; with the head turned up they read as teeth. Now a soft flat brush.
  { const br = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.07, 0.1, 2, 0.03), pm(0x4a4e58)); br.position.set(0, 0.2, 0.12); head.add(br); }
  eyes(head, -0.01, 0.17, 0.2, 0.08);
  for (const sx of [-1, 1]) { const bw = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.035, 0.02), flat(0x15121a)); bw.position.set(sx * 0.2, 0.085, 0.19); bw.rotation.z = -sx * 0.3; head.add(bw); }
  // what it is sucking up
  for (const [x, y, r] of [[-0.3, 0.42, 0.05], [0.26, 0.5, 0.04], [0.05, 0.62, 0.035]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), pm(0xb9b3a8)); d.position.set(x, y, 0.1); d.userData.soft = true; head.add(d); }
  return { g, parts: P, h: 1.9 };
}

const brows = (g: THREE.Object3D, y: number, z: number, gap: number, w = 0.16) => { for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.034, 0.02), flat(0x15121a)); b.position.set(s * gap, y, z); b.rotation.z = -s * 0.3; g.add(b); } };

/** THE BILL: the envelope with the window. Red stamp. It floats about until somebody opens it. Nobody opens it. */
export function bill(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  body.rotation.z = -0.1;
  const env = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.62, 0.05, 2, 0.02), pm(0xf7f4ea)); env.position.y = 0.7; body.add(env);
  // Luke 2026-12-05: "i still cant see the writing ... maybe it should have PAST DUE on it". At game size only a couple
  // of fat words survive, so the whole face of the envelope is the stamp.
  const f = print(0.96, 0.58, (c, W, H) => {
    const u = W / 512, q = printOf('bill');
    c.fillStyle = q.paper; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#cfc8b2'; c.lineWidth = 5 * u; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(W / 2, H * 0.3); c.lineTo(W, 0); c.stroke();
    c.save(); c.translate(W / 2 + q.x * W, H * 0.6 + q.y * H); c.rotate(q.tilt); c.scale(q.size, q.size); c.strokeStyle = q.ink; c.fillStyle = q.ink; c.lineWidth = 16 * u; if (q.frame) c.strokeRect(-232 * u, -98 * u, 464 * u, 196 * u);
    c.textAlign = 'center'; c.font = `900 ${118 * u}px "Arial Black", Impact, Arial, sans-serif`; c.fillText(q.line1, 0, -8 * u); c.fillText(q.line2, 0, 88 * u); c.restore();
  }, false, 1024); f.position.set(0, 0.7, 0.027); body.add(f);
  void 0;
  eyes(body, 0.94, 0.04, 0.13, 0.07); brows(body, 1.03, 0.07, 0.13);
  // two little paper wings so it can hang in the air
  for (const [n, s] of [['wingL', -1], ['wingR', 1]] as [string, number][]) { const piv = new THREE.Group(); piv.position.set(s * 0.5, 0.78, -0.02); piv.rotation.z = s * 0.5; body.add(piv); P[n] = piv;
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(s * 0.36, 0.14); sh.lineTo(s * 0.3, -0.02); sh.lineTo(s * 0.34, -0.14); sh.lineTo(0, -0.1); sh.closePath();
    piv.add(new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }))); }
  return { g, parts: P, h: 1.1 };
}

/** THE PERMISSION SLIP: folded into a paper plane by one of the girls and sent down after him. It is due today. */
export function slip(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const plane = new THREE.Group(); plane.position.y = 0.7; plane.rotation.set(0.5, -0.35, 0.12); body.add(plane); P.plane = plane;
  const tri = (pts: number[], col: number) => { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); ge.computeVertexNormals(); return new THREE.Mesh(ge, new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.8, emissive: col, emissiveIntensity: 0.35 })); };
  // nose at +x. two wings, and the fold hanging under them
  plane.add(tri([0.62, 0, 0, -0.5, 0.02, 0.42, -0.5, 0, 0.04], 0xffffff));
  plane.add(tri([0.62, 0, 0, -0.5, 0, -0.04, -0.5, 0.02, -0.42], 0xf1efe8));
  plane.add(tri([0.62, 0, 0, -0.5, 0, 0.04, -0.5, -0.2, 0], 0xdedbd0));
  plane.add(tri([0.62, 0, 0, -0.5, -0.2, 0, -0.5, 0, -0.04], 0xd2cfc4));
  const lab = print(0.62, 0.2, (c, W, H) => { const q = printOf('slip'); c.fillStyle = q.paper; c.fillRect(0, 0, W, H); c.fillStyle = q.ink; c.font = `bold ${64 * q.size}px Arial, sans-serif`; c.fillText(q.word, 12, 62); c.fillStyle = '#1d2b6b'; c.font = 'bold 70px Arial, sans-serif'; c.fillText('✗', 14, 148); c.fillRect(90, 142, W - 110, 7); }, true);
  lab.rotation.x = -Math.PI / 2; lab.position.set(-0.12, 0.012, 0.2); lab.rotation.z = -0.32; plane.add(lab);
  const face = new THREE.Group(); face.position.set(0.1, -0.06, 0.03); face.rotation.y = 0.0; plane.add(face);
  // speed lines behind it
  for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.3 - i * 0.06, 0.02, 0.02), flat(0xffffff)); l.position.set(-0.85 - i * 0.03, 0.58 + i * 0.12, 0); l.rotation.z = 0.5; body.add(l); }
  eyes(body, 0.98, 0.3, 0.1, 0.075); brows(body, 1.08, 0.33, 0.1, 0.14);
  body.children.slice(-6).forEach((o) => { o.position.x -= 0.02; o.position.y -= 0.2; });
  return { g, parts: P, h: 1.1 };
}

/** THE ALARM CLOCK: it is 5:00. It is always 5:00. It hops along its seat ringing. */
export function alarm(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const red = pm(0xd8342c, { roughness: 0.2, clearcoat: 1 }), chrome = pm(0xd9dde2, { roughness: 0.15, metalness: 0.6, clearcoat: 1 });
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.26, 32), red); drum.rotation.x = Math.PI / 2; drum.position.y = 0.6; body.add(drum);
  const f = print(0.78, 0.78, (c, W, H) => {
    c.clearRect(0, 0, W, H); c.fillStyle = '#fbf7e8'; c.beginPath(); c.arc(W / 2, H / 2, W / 2, 0, 7); c.fill();
    c.fillStyle = '#15121a'; c.textAlign = 'center'; c.font = 'bold 58px Arial, sans-serif'; [['3', 1, 0], ['6', 0, 1], ['9', -1, 0]].forEach(([t, x, y]) => c.fillText(t as string, W / 2 + (x as number) * W * 0.38, H / 2 + (y as number) * H * 0.38 + 20));
    for (const s of [-1, 1]) { c.fillStyle = '#ffffff'; c.strokeStyle = '#15121a'; c.lineWidth = 6; c.beginPath(); c.ellipse(W / 2 + s * 78, H * 0.4, 50, 58, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#15121a'; c.beginPath(); c.arc(W / 2 + s * 70, H * 0.42, 22, 0, 7); c.fill(); c.save(); c.translate(W / 2 + s * 78, H * 0.26); c.rotate(s * 0.3); c.fillRect(-62, -10, 124, 20); c.restore(); }
    c.strokeStyle = '#15121a'; c.lineCap = 'round'; c.lineWidth = 16; c.beginPath(); c.moveTo(W / 2, H * 0.64); c.lineTo(W * 0.59, H * 0.8); c.stroke(); c.lineWidth = 10; c.beginPath(); c.moveTo(W / 2, H * 0.64); c.lineTo(W / 2, H * 0.14); c.stroke();
    c.fillStyle = '#d2201f'; c.beginPath(); c.arc(W / 2, H * 0.64, 14, 0, 7); c.fill();
  }, true); (f.material as THREE.MeshBasicMaterial).transparent = true; f.position.set(0, 0.6, 0.135); body.add(f);
  for (const s of [-1, 1]) {
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), chrome); bell.position.set(s * 0.3, 0.95, 0); bell.rotation.z = -s * 0.6; body.add(bell);
    const ft = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.14, 4, 8), chrome); ft.position.set(s * 0.3, 0.14, 0); ft.rotation.z = s * 0.45; body.add(ft);
    for (let i = 0; i < 2; i++) { const arc = new THREE.Mesh(new THREE.TorusGeometry(0.3 + i * 0.1, 0.018, 6, 14, 0.9), flat(0xffe14a)); arc.position.set(s * 0.3, 0.95, 0); arc.rotation.z = Math.PI / 2 - s * 0.6 - 0.45; body.add(arc); }
  }
  const ham = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.12, 4, 8), chrome); ham.position.y = 1.1; body.add(ham); P.hammer = ham;
  return { g, parts: P, h: 1.25 };
}

/** THE DOG'S BALL: slobbery, and it comes with the leash. Somebody has to take him out and it is not going to be the girls. */
export function dogBall(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const ball = new THREE.Group(); ball.position.y = 0.55; body.add(ball); P.ball = ball;
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const c = cv.getContext('2d')!; c.fillStyle = '#d4f02a'; c.fillRect(0, 0, 1024, 512); c.strokeStyle = '#ffffff'; c.lineWidth = 22; c.beginPath(); for (let i = 0; i <= 200; i++) { const u = i / 200, y = 256 + 150 * Math.sin(u * Math.PI * 4); i ? c.lineTo(u * 1024, y) : c.moveTo(0, y); } c.stroke();
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const sph = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.3 })); sph.rotation.set(0.5, 0.4, 0.3); ball.add(sph);
  eyes(ball, 0.1, 0.4, 0.14, 0.085);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), flat(0xf0607a)); tongue.scale.set(0.9, 1.4, 0.4); tongue.position.set(0.03, -0.24, 0.36); ball.add(tongue);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 6, 14, Math.PI), flat(0x15121a)); mouth.rotation.z = Math.PI; mouth.position.set(0, -0.06, 0.4); ball.add(mouth);
  for (const [x, y] of [[-0.36, -0.3], [0.3, -0.42], [-0.2, -0.5]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: 0xbfe6ff })); d.scale.y = 1.5; d.position.set(x, y, 0.2); ball.add(d); }
  // the leash, trailing behind with its clip
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.36, 0.7, -0.1), new THREE.Vector3(0.7, 0.95, 0), new THREE.Vector3(0.95, 0.6, 0), new THREE.Vector3(0.85, 0.25, 0), new THREE.Vector3(1.1, 0.08, 0)]);
  body.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.03, 8), pm(0xd8342c)));
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 18), pm(0xd8342c)); loop.position.set(1.2, 0.1, 0); body.add(loop);
  return { g, parts: P, h: 1.0 };
}

/** THE LONE SOCK: a grey work sock with a red stripe and a hole in the toe. It wants its match. Dad swears the dryer ate it. */
// round 32 (Luke: "i like the shiny plastic look for stuff. the honey do list and the past due bill are out. they dont look
// right. replace them with a plastic trex toy and a cookie with bit out of it").
const shiny = (c: number) => pm(c, { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, emissiveIntensity: 0.22 });
/** THE TOY T-REX: left on the floor for a bare foot to find. Moulded green plastic, seen side on, stomping along its seat. */
export function trex(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const green = shiny(0x45c463), dk = shiny(0x2f9a4a), belly = shiny(0xd9ef9a);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.32, 6, 16), green); torso.rotation.z = -0.95; torso.position.set(0, 0.58, 0); body.add(torso);
  const tum = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), belly); tum.scale.set(1.1, 1.25, 0.9); tum.position.set(0.1, 0.5, 0.07); body.add(tum);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.6, 12), green); tail.rotation.z = 1.95; tail.position.set(-0.44, 0.45, 0); body.add(tail);
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.14, 4, 12), green); neck.rotation.z = -0.5; neck.position.set(0.2, 0.83, 0); body.add(neck);
  const head = new THREE.Group(); head.position.set(0.3, 0.98, 0); body.add(head); P.head = head;
  const skull = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.22, 0.24, 4, 0.09), green); skull.position.set(0.1, 0.03, 0); head.add(skull);
  const jaw = new THREE.Group(); jaw.position.set(-0.04, -0.07, 0); head.add(jaw); P.jaw = jaw;
  const chin = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.08, 0.2, 3, 0.035), dk); chin.position.set(0.15, -0.04, 0); jaw.add(chin);
  const gum = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.035, 0.21), flat(0xffffff)); gum.position.set(0.15, -0.085, 0); head.add(gum);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), flat(0xffffff)); eye.scale.z = 0.4; eye.position.set(0.05, 0.07, 0.115); head.add(eye);
  const pup = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), flat(0x15121a)); pup.scale.z = 0.4; pup.position.set(0.065, 0.065, 0.135); head.add(pup);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.03, 0.02), flat(0x15121a)); brow.position.set(0.05, 0.135, 0.125); brow.rotation.z = -0.35; head.add(brow);
  const nos = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), flat(0x1d6a32)); nos.position.set(0.26, 0.09, 0.1); head.add(nos);
  for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.11, 6), dk); sp.position.set(-0.3 + i * 0.13, 0.62 + i * 0.085, 0); sp.rotation.z = 0.55; body.add(sp); }
  for (const z of [-0.1, 0.12]) { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.1, 4, 8), dk); arm.position.set(0.27, 0.6, z); arm.rotation.z = -1.1; body.add(arm); }
  for (const [n, x] of [['legL', -0.12], ['legR', 0.08]] as [string, number][]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.42, n === 'legL' ? -0.1 : 0.1); body.add(piv); P[n] = piv;
    const th = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), green); th.scale.set(0.9, 1.2, 0.7); th.position.y = -0.06; piv.add(th);
    const sh = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.16, 4, 8), dk); sh.position.y = -0.27; piv.add(sh);
    const ft = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.07, 0.14, 2, 0.03), dk); ft.position.set(0.06, -0.39, 0); piv.add(ft);
  }
  return { g, parts: P, h: 1.15 };
}
/** THE COOKIE: somebody took one bite and left it on the couch. Chocolate chip, glazed shiny, crumbs coming off it. */
export function cookie(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const R0 = 0.44, bites: [number, number, number][] = [[0.3, 0.47, 0.15], [0.62, 0.46, 0.16], [0.95, 0.47, 0.14]];   // angle, how far out, radius
  const sh = new THREE.Shape();
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2, cx = Math.cos(a), cy = Math.sin(a); let r = R0 * (1 + Math.sin(a * 7) * 0.012);
    for (const [ba, bd, br] of bites) { const bx = Math.cos(ba) * bd, by = Math.sin(ba) * bd, t = cx * bx + cy * by, d2 = bx * bx + by * by - t * t; if (d2 < br * br) { const hit = t - Math.sqrt(br * br - d2); if (hit > 0 && hit < r) r = hit; } }
    if (i === 0) sh.moveTo(cx * r, cy * r); else sh.lineTo(cx * r, cy * r);
  }
  const dough = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 3, curveSegments: 8 }), shiny(0xdba55a)); dough.position.set(0, 0.7, -0.05); body.add(dough);
  const chip = shiny(0x4a2a17);
  for (const [x, y, r] of [[-0.24, 0.2, 0.065], [-0.05, -0.27, 0.07], [0.2, -0.16, 0.06], [-0.3, -0.1, 0.055], [0.02, 0.3, 0.06], [0.26, -0.32, 0.052], [-0.16, -0.33, 0.052]]) { const c = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), chip); c.scale.z = 0.55; c.position.set(x, 0.7 + y, 0.095); body.add(c); }
  eyes(body, 0.74, 0.1, 0.12, 0.085); brows(body, 0.86, 0.11, 0.12);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 6, 12, Math.PI), flat(0x15121a)); mouth.position.set(0, 0.55, 0.1); body.add(mouth);
  for (const [x, y, r] of [[0.52, 1.0, 0.04], [0.6, 0.86, 0.03], [0.47, 0.82, 0.025], [0.58, 1.12, 0.022]]) { const cr = new THREE.Mesh(new THREE.SphereGeometry(r, 6, 5), pm(0xdba55a)); cr.position.set(x, y, 0.05); cr.userData.soft = true; body.add(cr); }
  // round 33 (Luke: "cookie should be on a platform and have arms and legs")
  legs(body, P, 0.15, 0.32, 0x4a2a17);
  for (const [n, sd] of [['armL', -1], ['armR', 1]] as [string, number][]) {
    const piv = new THREE.Group(); piv.position.set(sd * 0.4, 0.68, 0); piv.rotation.z = sd * 0.9; body.add(piv); P[n] = piv;
    const am = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.18, 4, 8), pm(0x4a2a17)); am.position.y = -0.12; piv.add(am);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), shiny(0xffffff)); hd.position.y = -0.25; hd.userData.soft = true; piv.add(hd);
  }
  return { g, parts: P, h: 1.2 };
}
// round 31 (Luke: "i liked our old caterpiller sock better than the new one. can we swap it back"): the inchworm sock from
// before the hassles (stuff.ts makeSockWorm), as the sock hassle. Two halves that bunch up and reach out; it only gets
// anywhere while it is reaching. A little bigger than it was built so it reads next to the others. parts.back / parts.front.
const WORM_L = 0.34, WORM_R = 0.13, WORM_K = 1.55;
const WORM_COL: [number, number][] = [[0xf2ead6, 0xe23b35], [0x4a8ad8, 0xfbf8f0], [0xf5c531, 0x39b86a]];
export function sockWorm(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); body.scale.setScalar(WORM_K); body.position.y = WORM_R * WORM_K; g.add(body);
  const [c, st] = WORM_COL[Math.floor(Math.random() * WORM_COL.length)];
  const wool = pm(c, { roughness: 1, clearcoat: 0, emissiveIntensity: 0.2 }), stripe = pm(st, { roughness: 1, clearcoat: 0, emissiveIntensity: 0.22 });
  const half = (front: boolean) => {
    const h = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CapsuleGeometry(WORM_R, WORM_L, 4, 10), wool); tube.rotation.z = Math.PI / 2; tube.position.x = (front ? -1 : 1) * WORM_L / 2; h.add(tube);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(WORM_R + 0.012, WORM_R + 0.012, 0.07, 12), stripe); band.rotation.z = Math.PI / 2; band.position.x = (front ? -1 : 1) * WORM_L * 0.55; h.add(band);
    if (front) { const toe = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), stripe); toe.scale.set(WORM_R * 0.9, WORM_R * 1.02, WORM_R * 1.02); toe.position.x = 0.07; h.add(toe);
      const face = new THREE.Group(); face.position.x = -0.02; h.add(face); eyes(face, 0.1, WORM_R * 0.8, 0.07, 0.05); }
    else { const cuff = new THREE.Mesh(new THREE.CylinderGeometry(WORM_R + 0.02, WORM_R + 0.02, 0.1, 12), stripe); cuff.rotation.z = Math.PI / 2; cuff.position.x = -0.06; h.add(cuff); }
    return h;
  };
  const back = half(false), front = half(true); back.position.x = -WORM_L; front.position.x = WORM_L; body.add(back, front);
  return { g, parts: { body, back, front }, h: 0.45 };
}
export function sock(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const wool = pm(0x9aa0a8, { roughness: 1, clearcoat: 0 }), cream = pm(0xf2ecdc, { roughness: 1, clearcoat: 0 });
  const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.55, 6, 16), wool); leg.position.set(-0.12, 0.62, 0); leg.rotation.z = -0.08; body.add(leg);
  const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.42, 6, 16), wool); foot.rotation.z = Math.PI / 2 - 0.15; foot.position.set(0.14, 0.22, 0); body.add(foot);
  const heel = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), cream); heel.position.set(-0.2, 0.24, 0); body.add(heel);
  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.195, 14, 10), cream); toe.position.set(0.4, 0.26, 0); body.add(toe);
  const hole = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), flat(0x15121a)); hole.scale.z = 0.3; hole.position.set(0.46, 0.3, 0.17); body.add(hole);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.2, 18), cream); cuff.position.set(-0.09, 1.0, 0); cuff.rotation.z = -0.08; body.add(cuff);
  for (const y of [0.97, 1.04]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.035, 18), pm(0xd8342c, { roughness: 1 })); st.position.set(-0.09 + (y - 1.0) * 0.08, y, 0); st.rotation.z = -0.08; body.add(st); }
  const open = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 18), flat(0x2a1d24)); open.position.set(-0.082, 1.103, 0); open.rotation.z = -0.08; body.add(open);
  const face = new THREE.Group(); face.position.set(-0.13, 0, 0); body.add(face);
  eyes(face, 0.72, 0.2, 0.09, 0.07);
  // worried brows (tilted the other way) and a small frown: it is lonely, not mean
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.02), flat(0x15121a)); b.position.set(s * 0.09, 0.82, 0.21); b.rotation.z = -s * 0.35; face.add(b); }
  const fr = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 6, 12, Math.PI), flat(0x15121a)); fr.position.set(0, 0.52, 0.2); face.add(fr);
  return { g, parts: P, h: 1.15 };
}

/** THE REMOTE CONTROL CAR: "Dad! Dad! Watch this!" One of the girls is driving. She is not looking where it is going. */
export function rcCar(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const paint = pm(0x2f7fe0, { roughness: 0.2, clearcoat: 1 }), dark = pm(0x23262e);
  const chassis = new THREE.Mesh(new RoundedBoxGeometry(1.05, 0.22, 0.5, 3, 0.06), paint); chassis.position.y = 0.42; body.add(chassis);
  const cab = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.26, 0.44, 3, 0.08), paint); cab.position.set(-0.12, 0.64, 0); body.add(cab);
  const glass = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.17, 0.46, 2, 0.04), pm(0xbfe6ff, { roughness: 0.1 })); glass.position.set(-0.12, 0.65, 0); body.add(glass);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.05, 0.51), pm(0xffe14a)); stripe.position.y = 0.42; body.add(stripe);
  for (const x of [-0.34, 0.34]) for (const z of [-0.27, 0.27]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 18), dark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.2, z); body.add(w); const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.17, 10), pm(0xffe14a)); hub.rotation.x = Math.PI / 2; hub.position.set(x, 0.2, z); body.add(hub); }
  // headlight eyes on the front corner, so it looks at you from the side view too
  const face = new THREE.Group(); face.position.set(0.3, 0, 0); body.add(face);
  eyes(face, 0.47, 0.26, 0.11, 0.075); brows(face, 0.56, 0.28, 0.11, 0.14);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 6), dark); ant.position.set(-0.44, 0.82, 0); ant.rotation.z = 0.12; body.add(ant);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.13), new THREE.MeshBasicMaterial({ color: 0xff5fa2, side: THREE.DoubleSide })); flag.position.set(-0.37, 1.06, 0); body.add(flag);
  for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.07 + i * 0.025, 8, 6), pm(0xb9b3a8)); p.position.set(-0.68 - i * 0.17, 0.12 + i * 0.05, 0.1); body.add(p); }
  return { g, parts: P, h: 1.1 };
}

/** GARBAGE NIGHT: the bag that should have gone out Tuesday. It waddles. Flies come with it. */
export function garbageBag(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const bagM = pm(0xf6f6f2, { roughness: 0.3, clearcoat: 0.8, emissiveIntensity: 0.45 });   // a white kitchen bag: Luke, "they need to pop against a dark background"
  const geo = new THREE.SphereGeometry(0.46, 24, 18); const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), a = Math.atan2(z, x); const k = 1 + Math.sin(a * 5 + y * 6) * 0.05 + (y < 0 ? 0.12 : -0.12 * y); pos.setXYZ(i, x * k, Math.max(y, -0.36) * 1.12, z * k * 0.85); }
  geo.computeVertexNormals();
  const bag = new THREE.Mesh(geo, bagM); bag.position.y = 0.5; body.add(bag);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.16, 12), bagM); neck.position.y = 1.03; body.add(neck);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.025, 8, 16), pm(0xe23b35)); tie.rotation.x = Math.PI / 2; tie.position.y = 1.07; body.add(tie);
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 8), bagM); ear.position.set(s * 0.12, 1.24, 0); ear.rotation.z = -s * 0.55; ear.scale.z = 0.5; body.add(ear); }
  eyes(body, 0.66, 0.36, 0.14, 0.085); brows(body, 0.77, 0.38, 0.14);
  // a banana peel and a tin poking out, stink lines, two flies
  const peel = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 6, 12, 2.2), pm(0xf5d21c)); peel.position.set(0.36, 0.42, 0.2); peel.rotation.z = 0.4; body.add(peel);
  for (const [x, ph] of [[-0.5, 0], [0.55, 1.5], [-0.1, 3]] as [number, number][]) { const pts = []; for (let i = 0; i <= 12; i++) pts.push(new THREE.Vector3(x + Math.sin(i * 0.9 + ph) * 0.05, 1.3 + i * 0.03, 0)); body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.014, 5), flat(0x9ad06a))); }
  for (const [x, y] of [[-0.62, 0.95], [0.68, 1.1]]) { const fly = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), flat(0x15121a)); fly.position.set(x, y, 0.1); body.add(fly); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), flat(0xffffff)); w.scale.set(1.3, 0.6, 0.2); w.position.set(x + s * 0.04, y + 0.035, 0.1); body.add(w); } }
  legs(body, P, 0.16, 0.24);
  return { g, parts: P, h: 1.3 };
}

/** THE SMOKE DETECTOR: low battery. It chirps once a minute, at night, and you can never tell which one. */
export function chirper(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const white = pm(0xf4f2ea, { roughness: 0.35 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.2, 32), white); disc.rotation.x = Math.PI / 2; disc.position.y = 0.7; body.add(disc);
  const f = print(0.9, 0.9, (c, W, H) => {
    c.clearRect(0, 0, W, H); c.fillStyle = '#f4f2ea'; c.beginPath(); c.arc(W / 2, H / 2, W / 2, 0, 7); c.fill();
    c.strokeStyle = '#c9c5b6'; c.lineWidth = 9; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(W / 2, H / 2, W * 0.46 - i * 4, Math.PI * (0.15 + i * 0.0), Math.PI * 0.85); c.stroke(); } for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(W * (0.25 + i * 0.1), H * 0.74); c.lineTo(W * (0.25 + i * 0.1), H * 0.9 - Math.abs(i - 2.5) * 14); c.stroke(); }
    for (const s of [-1, 1]) { c.fillStyle = '#ffffff'; c.strokeStyle = '#15121a'; c.lineWidth = 6; c.beginPath(); c.ellipse(W / 2 + s * 84, H * 0.47, 52, 60, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#15121a'; c.beginPath(); c.arc(W / 2 + s * 78, H * 0.49, 23, 0, 7); c.fill(); c.save(); c.translate(W / 2 + s * 84, H * 0.32); c.rotate(s * 0.3); c.fillRect(-64, -11, 128, 22); c.restore(); }
    c.fillStyle = '#e23b35'; c.beginPath(); c.arc(W / 2, H * 0.17, 20, 0, 7); c.fill(); c.fillStyle = 'rgba(226,59,53,.3)'; c.beginPath(); c.arc(W / 2, H * 0.17, 38, 0, 7); c.fill();
    c.fillStyle = '#15121a'; c.beginPath(); c.ellipse(W / 2, H * 0.66, 26, 18, 0, 0, 7); c.fill();
  }, true); (f.material as THREE.MeshBasicMaterial).transparent = true; f.position.set(0, 0.7, 0.105); body.add(f);
  // CHIRP marks and a dangling dead battery on its wires
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const arc = new THREE.Mesh(new THREE.TorusGeometry(0.62 + i * 0.1, 0.02, 6, 14, 0.7), flat(0xffe14a)); arc.position.y = 0.7; arc.rotation.z = s > 0 ? -0.35 : Math.PI - 0.35; body.add(arc); }
  const wire = new THREE.CatmullRomCurve3([new THREE.Vector3(0.2, 0.3, 0), new THREE.Vector3(0.28, 0.12, 0), new THREE.Vector3(0.2, -0.02, 0)]);
  body.add(new THREE.Mesh(new THREE.TubeGeometry(wire, 10, 0.014, 5), flat(0xd8342c)));
  const bat = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.3, 0.12, 2, 0.02), pm(0x23262e)); bat.position.set(0.2, -0.15, 0); bat.rotation.z = 0.25; body.add(bat);
  const cap = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.1, 0.125, 2, 0.02), pm(0xd9a53a)); cap.position.set(0.235, -0.02, 0); cap.rotation.z = 0.25; body.add(cap);
  return { g, parts: P, h: 1.2 };
}

/** THE CHECK ENGINE LIGHT: it came on in March. Dad put tape over it. It followed him home. */
export function checkEngine(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const amber = new THREE.MeshPhysicalMaterial({ color: 0xffa51e, roughness: 0.3, clearcoat: 0.6, emissive: 0xff8a00, emissiveIntensity: 0.75 });
  const blk = (w: number, h: number, x: number, y: number, d = 0.2) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.03), amber); m.position.set(x, y, 0); body.add(m); return m; };
  blk(0.78, 0.5, 0, 0.62);                 // the block
  blk(0.5, 0.12, -0.02, 0.93);             // the head
  blk(0.12, 0.1, -0.02, 1.03); blk(0.34, 0.07, -0.02, 1.1);   // filler cap
  blk(0.14, 0.26, -0.5, 0.62); blk(0.08, 0.4, -0.62, 0.62);   // fan side
  blk(0.2, 0.14, 0.5, 0.74); blk(0.16, 0.34, 0.66, 0.64);     // outlet side
  blk(0.3, 0.1, 0.1, 0.33);                // sump
  eyes(body, 0.68, 0.11, 0.15, 0.09); brows(body, 0.8, 0.13, 0.15);
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.02), flat(0x15121a)); m.position.set(0, 0.47, 0.11); body.add(m);
  // the bit of tape Dad put over it, peeling
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.13), new THREE.MeshBasicMaterial({ color: 0x9aa0a8, side: THREE.DoubleSide })); tape.position.set(-0.2, 0.92, 0.12); tape.rotation.z = 0.5; body.add(tape);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.8, 32), new THREE.MeshBasicMaterial({ color: 0xff8a00, transparent: true, opacity: 0.07 })); glow.position.set(0, 0.66, -0.15); body.add(glow);
  return { g, parts: P, h: 1.2 };
}

/** THE DISHES: "They're soaking." A stack of plates with a mug on top, wobbling along. */
export function dishes(): Life {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P: Record<string, THREE.Object3D> = { body };
  const china = pm(0xffffff, { roughness: 0.3, clearcoat: 0.6, emissiveIntensity: 0.6 });
  const offs = [0, 0.05, -0.04, 0.06, -0.02];
  offs.forEach((o, i) => { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.34, 0.085, 28), china); pl.position.set(o, 0.3 + i * 0.1, 0); pl.rotation.z = (i % 2 ? 1 : -1) * 0.04; body.add(pl); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.475, 0.012, 6, 28), pm(0x4f8cff, { emissiveIntensity: 0.5 })); rim.rotation.x = Math.PI / 2; rim.position.set(o, 0.345 + i * 0.1, 0); rim.rotation.y = pl.rotation.z; body.add(rim);
    if (i === 1 || i === 3) { const goo = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), pm(i === 1 ? 0xc0392b : 0xd9a53a)); goo.scale.set(1.3, 0.8, 0.6); goo.position.set(o + (i === 1 ? 0.3 : -0.28), 0.28 + i * 0.1, 0.3); body.add(goo); } });
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.34, 20), pm(0xd8342c, { roughness: 0.2, clearcoat: 1 })); mug.position.set(0, 0.94, 0); body.add(mug);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 14, Math.PI), pm(0xd8342c)); handle.rotation.z = -Math.PI / 2; handle.position.set(0.2, 0.94, 0); body.add(handle);
  const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.01, 18), flat(0x3a2418)); coffee.position.y = 1.112; body.add(coffee);
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.02), pm(0xd9dde2, { metalness: 0.6 })); fork.position.set(-0.08, 1.22, 0); fork.rotation.z = 0.3; body.add(fork);
  for (let i = -1; i <= 1; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.12, 0.02), pm(0xd9dde2, { metalness: 0.6 })); t.position.set(-0.155 + i * 0.03, 1.46 + i * 0.01, 0); t.rotation.z = 0.3; body.add(t); }
  eyes(body, 0.96, 0.2, 0.08, 0.065); brows(body, 1.05, 0.215, 0.08, 0.12);
  for (const [x, y, r] of [[0.52, 0.9, 0.05], [0.6, 1.08, 0.035], [-0.5, 1.0, 0.045]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: 0xcfeeff, transparent: true, opacity: 0.8 })); b.position.set(x, y, 0.1); body.add(b); }
  legs(body, P, 0.16, 0.24);
  return { g, parts: P, h: 1.5 };
}

// ---------------------------------------------------------------------------------------------------------------------
// IN THE GAME. Luke 2026-12-04: "Yeah they're all good." Ten everyday hassles, a new one every couple of floors.
// from = world units (metres / 2). mode: walk/hop live on a seat, float/hang have a lane of air to themselves.
import type { Hazard, Platform } from './world';
type Mode = 'inch' | 'walk' | 'hop' | 'float' | 'hang' | 'sit';
/** lives on a seat (the others have a lane of air to themselves) */
// LEVEL 2 hassles (Luke 2026-12-08, "our new enemies in and old ones out"): flat pictures like the mini bosses, made by
// art/pipeline/minis/don/prep.py. The sweet onion (locked 3D look, drawn flat) and the pig in a blanket.
const LBASE = (() => { try { return (import.meta as any).env?.BASE_URL ?? '/'; } catch { return '/'; } })();
const flatTex: Record<string, THREE.Texture> = {};
function flatLife(name: string, w: number, h: number, tall: number): () => Life {
  return () => {
    const t = (flatTex[name] ??= (() => { const x = new THREE.TextureLoader().load(`${LBASE}boss2/${name}.png`); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x; })());
    const g = new THREE.Group(), body = new THREE.Group(), geo = new THREE.PlaneGeometry(tall * w / h, tall); geo.translate(0, tall / 2, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.04, depthWrite: false, fog: false, toneMapped: false })); m.renderOrder = 30;
    body.add(m); g.add(body); return { g, parts: { body, pic: m }, h: tall };
  };
}
export const sweetOnion = flatLife('onion', 483, 560, 1.15), pigBlanket = flatLife('pig', 368, 560, 1.25);
export const isRider = (d: LifeDef) => d.mode === 'inch' || d.mode === 'walk' || d.mode === 'hop' || d.mode === 'sit';
export interface LifeDef { id: string; make: () => Life; mode: Mode; from: number; word: string; speed: number; mid: number; k?: number; lv?: number }
export const LIFE: LifeDef[] = [
  { id: 'sock', make: sockWorm, mode: 'inch', from: 0, word: 'SOCKED!', speed: 0.3, mid: 0.2 },
  { id: 'trex', make: trex, mode: 'walk', from: 0, word: 'TOYS EVERYWHERE!', speed: 0.5, mid: 0.55 },
  { id: 'cookie', make: cookie, mode: 'walk', from: 0, word: 'CRUMBS!', speed: 0.4, mid: 0.6 },
  { id: 'phone', make: buzzPhone, mode: 'walk', from: 75, word: "IT'S WORK!", speed: 0.85, mid: 0.62 },
  { id: 'garbage', make: garbage, mode: 'walk', from: 150, word: 'GARBAGE NIGHT!', speed: 0.4, mid: 0.6 },
  { id: 'vacuum', make: vacuum, mode: 'sit', from: 250, word: 'VACUUMED!', speed: 0.8, mid: 0.3 },
  { id: 'alarm', make: alarm, mode: 'hop', from: 350, word: 'RISE AND SHINE!', speed: 0.7, mid: 0.6 },
  { id: 'chirper', make: chirper, mode: 'float', from: 450, word: 'CHIRP!', speed: 0.7, mid: 0.7 },
  { id: 'dishes', make: dishes, mode: 'walk', from: 575, word: 'YOUR TURN!', speed: 0.45, mid: 0.62, k: 0.85 },
  { id: 'engine', make: checkEngine, mode: 'float', from: 700, word: 'CHECK ENGINE!', speed: 1.0, mid: 0.66 },
  // level 2 only
  { id: 'onion', make: sweetOnion, mode: 'walk', from: 0, word: 'TOO SWEET!', speed: 0.4, mid: 0.5, lv: 2 },
  { id: 'pig', make: pigBlanket, mode: 'hop', from: 0, word: 'TUCKED IN!', speed: 0.6, mid: 0.5, lv: 2 },
];
/** how often each one makes its noise while it is on screen (seconds) */
export const LIFE_EVERY: Record<string, number> = { sock: 1.26, trex: 1.9, cookie: 2.6, honeyDo: 1.7, bill: 2.8, phone: 2.2, garbage: 2.4, vacuum: 1.7, alarm: 1.7, chirper: 2.4, dishes: 1.5, engine: 2.8 };
export const LIFE_WORD: Record<string, string> = Object.fromEntries(LIFE.map((d) => [d.id, d.word]));
/** which hassle turns up at this height. The newest one that fits is twice as likely, so each floor has its own face.
 *  Round 21 (Luke: "dont spawn the same hassle close together"): never one of the last two, while there is anything else to send. */
export function pickLife(h: number, avoid: string[], r: number, lv = 1): LifeDef {
  const all = LIFE.filter((d) => d.from <= h && (d.lv ?? 1) === (lv === 2 ? 2 : 1));   // each level has its own hassles (levels 3+ keep level 1's until they get theirs)
  let ok = all.filter((d) => !avoid.includes(d.id));
  if (!ok.length) ok = all.filter((d) => d.id !== avoid[avoid.length - 1]);
  if (!ok.length) ok = all;
  const wt = ok.map((d) => (d === all[all.length - 1] && all.length > 1 ? 2 : 1)); let k = r * wt.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ok.length; i++) { k -= wt[i]; if (k <= 0) return ok[i]; }
  return ok[ok.length - 1];
}
// ---- round 21, colliders that follow the shape (Luke: "sometimes when i hit the side of a hassle nothing happens. they need
// proper colliders that follow their mesh"). Each hassle is cut into BANDS slices from feet to top, and each slice is as wide as
// the model really is there. Worked out once from the meshes when it is made (decoration marked userData.soft is left out:
// flies, buzz marks, dust), kept relative to the hazard's own middle, and moved with it. The vacuum's arm is done as a row of
// small squares along the hose and across the head, turned with the arm every frame.
export type Box = [number, number, number, number];   // x0, y0, x1, y1
const BANDS = 6, TRIM = 0.9;
function shapeOf(root: THREE.Object3D, skip?: THREE.Object3D): Box[] {
  root.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), bs: THREE.Box3[] = [], all = new THREE.Box3();
  const walk = (o: THREE.Object3D) => {
    if (o === skip || o.userData.soft || (o as THREE.Sprite).isSprite) return;
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      // marks drawn around it are not it: buzz and ring arcs, stink lines, flies, dust, bubbles, the dash light's halo
      const gp = m.geometry as unknown as { type: string; parameters?: Record<string, number> }, par = gp.parameters ?? {}, mat = m.material as THREE.Material;
      if ((gp.type === 'TorusGeometry' && par.arc < 6) || (gp.type === 'TubeGeometry' && par.radius < 0.02) || (gp.type === 'SphereGeometry' && par.radius <= 0.05) || (gp.type === 'CircleGeometry' && mat.transparent) || (mat.transparent && mat.opacity < 0.9)) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox!.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); bs.push(bb); all.union(bb);
    }
    for (const c of o.children) walk(c);
  };
  walk(root);
  const out: Box[] = [], y0 = all.min.y, dy = (all.max.y - all.min.y) / BANDS;
  for (let i = 0; i < BANDS; i++) {
    const a = y0 + i * dy, b = a + dy; let x0 = 1e9, x1 = -1e9;
    for (const bb of bs) if (bb.max.y > a + dy * 0.15 && bb.min.y < b - dy * 0.15) { x0 = Math.min(x0, bb.min.x); x1 = Math.max(x1, bb.max.x); }
    if (x1 > x0) { const c = (x0 + x1) / 2, w = (x1 - x0) / 2 * TRIM; out.push([c - w, a, c + w, b]); }
  }
  return out;
}
const ARM_PTS: [number, number, number][] = [[0, 0.25, 0.1], [0, 0.55, 0.1], [0, 0.85, 0.1], [-0.3, 1.2, 0.17], [0, 1.2, 0.17], [0.3, 1.2, 0.17]];   // x, y along the arm, half size (model units)
const V = new THREE.Vector3();
/** where this hassle is solid right now, in world units */
export function lifeBoxes(h: Hazard): Box[] {
  const sh = h.shape; if (!sh) return [];
  const x = h.m.position.x, y = h.m.position.y, flip = h.parts?.model && h.parts.model.scale.x < 0;
  const out: Box[] = sh.map((b) => (flip ? [x - b[2], y + b[1], x - b[0], y + b[3]] : [x + b[0], y + b[1], x + b[2], y + b[3]]));
  const arm = h.life === 'vacuum' ? h.parts?.arm : null;
  if (arm) { arm.updateWorldMatrix(true, false); const k = kOf(DEF.vacuum) * (h.big ?? 1);
    for (const [ax, ay, r] of ARM_PTS) { V.set(ax, ay, 0); arm.localToWorld(V); out.push([V.x - r * k, V.y - r * k, V.x + r * k, V.y + r * k]); } }
  return out;
}
/** r picks how a floating one drifts: a little side to side, or a little up and down (never across the whole screen) */
// Luke 2026-12-07 ("what makes that red button look so good ... the light just bouncing right off it. can we give the enemies that
// makeover too?"): the red button's trick, minus its halo (a halo says "pick me up"). Glossy lacquer so the room's light makes a
// hot spot and a bright edge, a little light of its own so it never sinks into the dark wall, and a star glint that winks now and
// then. Painted faces and printed words (anything with a picture on it) and the flat eyes are left as they are, so they stay readable.
const shined = new WeakMap<THREE.Material, THREE.Material>();
let starT: THREE.Texture | undefined;
export function shine(g: THREE.Object3D) {
  g.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const swap = (mt: THREE.Material) => {
      const sm = mt as THREE.MeshStandardMaterial; if (!sm.isMeshStandardMaterial || sm.map) return mt;
      let n = shined.get(mt); if (n) return n;
      const c = sm.color.clone();
      const pm2 = new THREE.MeshPhysicalMaterial({ color: c, roughness: Math.min(sm.roughness, 0.12), metalness: sm.metalness, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.6,
        emissive: c, emissiveIntensity: Math.max(0.22, (sm.emissiveIntensity ?? 0) * (sm.emissive.equals(c) ? 1 : 0)), side: sm.side, transparent: sm.transparent, opacity: sm.opacity });
      // the edge catches the light: a thin bright rim where the surface turns away from you (what makes the button read as lit)
      pm2.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n  float rimK = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.6);\n  totalEmissiveRadiance += vec3(1.0, 0.97, 0.9) * rimK * 0.95;'); };
      pm2.customProgramCacheKey = () => 'shine-rim';
      n = pm2; shined.set(mt, n); return n;
    };
    m.material = Array.isArray(m.material) ? m.material.map(swap) : swap(m.material);
  });
  starT ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; x.translate(32, 32); x.fillStyle = '#fff';
    for (let k = 0; k < 2; k++) { x.rotate(Math.PI / 2 * k); x.beginPath(); x.moveTo(0, -30); x.quadraticCurveTo(2.5, -2.5, 30, 0); x.quadraticCurveTo(2.5, 2.5, 0, 30); x.quadraticCurveTo(-2.5, 2.5, -30, 0); x.quadraticCurveTo(-2.5, -2.5, 0, -30); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const b = new THREE.Box3().setFromObject(g), st = new THREE.Sprite(new THREE.SpriteMaterial({ map: starT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0 }));
  st.name = 'star'; st.userData.box = [b.min.x, b.max.x, b.min.y, b.max.y, b.max.z]; st.userData.t = Math.random() * 3; st.position.set(b.min.x + (b.max.x - b.min.x) * 0.3, b.min.y + (b.max.y - b.min.y) * 0.8, b.max.z + 0.02); g.add(st);
}
/** the glint: every couple of seconds a star flares on an upper corner of the hassle and is gone */
export function shineStep(g: THREE.Object3D, dt: number) {
  const st = g.getObjectByName('star') as THREE.Sprite | undefined; if (!st) return;
  const t = (st.userData.t += dt), P = 2.3, u = (t % P) / 0.45, on = u < 1 ? Math.sin(Math.PI * u) : 0, [x0, x1, y0, y1, z] = st.userData.box;
  (st.material as THREE.SpriteMaterial).opacity = on * 0.9; (st.material as THREE.SpriteMaterial).rotation = t * 1.4; st.scale.setScalar(0.08 + on * 0.3);
  if (u < 0.05) { const k = (Math.floor(t / P) * 0.61) % 1; st.position.set(x0 + (x1 - x0) * (0.2 + 0.6 * k), y0 + (y1 - y0) * (0.62 + 0.3 * ((k * 1.7) % 1)), z + 0.02); }
}
const SHINE = typeof location !== 'undefined' && new URLSearchParams(location.search).has('shine');   // picture test first: ?shine turns it on
export function makeLife(d: LifeDef, p: Platform | null, x: number, y: number, range: [number, number], r = Math.random()): Hazard {
  const t = d.make(), m = new THREE.Group(), k = kOf(d);
  if (SHINE) shine(t.g);
  t.g.scale.setScalar(k); t.g.position.y = -d.mid * k; m.add(t.g);
  const P = t.parts; P.model = t.g;
  if (p) { x = p.x; y = p.y + 0.17 + d.mid * k; }
  m.position.set(x, y, 0.15);
  const hz: Hazard = { kind: 'life', life: d.id, x, y, vx: (Math.random() < 0.5 ? -1 : 1) * d.speed, m, alive: true, t: Math.random() * 5, range, plat: p ?? undefined, parts: P };
  hz.shape = shapeOf(m, P.arm);
  if (!p) hz.home = [x, y, r < 0.5 ? 0 : 1];
  return hz;
}
const SIZE = 1.0, kOf = (d: LifeDef) => (d.k ?? 1) * SIZE;   // round 26 (Luke: "take all the hassles down about 20 percent in size"): was 1.25
const DEF: Record<string, LifeDef> = Object.fromEntries(LIFE.map((d) => [d.id, d]));
export function updateLife(h: Hazard, dt: number): boolean {
  if (h.kind !== 'life' || !h.life || !h.parts) return false;
  if (h.parts.model) shineStep(h.parts.model, dt);
  const d = DEF[h.life], P = h.parts, dir = Math.sign(h.vx) || 1; let lift = 0;
  if (d.mode === 'sit') {
    // the vacuum: the canister shudders on its seat, the hose swings over the top from side to side like a wiper
    const pl = h.plat;
    if (pl) { if (pl.broken || !pl.alive) { h.alive = false; return true; } h.x = pl.x; h.y = pl.y + 0.17 + d.mid * kOf(d); }
    if (P.arm) P.arm.rotation.z = Math.sin(h.t * 1.5) * 1.2;
    if (P.head) P.head.rotation.z = Math.sin(h.t * 1.5 + 0.9) * 0.25;
    P.body.position.x = Math.sin(h.t * 55) * 0.008;
  } else if (d.mode === 'inch') {
    // the inchworm sock: bunch up, reach out. It only gets anywhere while it is reaching.
    const pl = h.plat, ph = (h.t * 0.9) % 1, th = 0.95 * Math.sin(ph * Math.PI) ** 2, moving = ph > 0.5 ? 1.8 : 0.2;
    if (pl) {
      if (pl.broken || !pl.alive) { h.alive = false; return true; }
      const half = Math.min(0.5, Math.max(0.05, pl.w / 2 - 0.6));
      let off = h.x - pl.x + h.vx * moving * dt;
      if (off > half) { off = half; h.vx = -Math.abs(h.vx); }
      if (off < -half) { off = -half; h.vx = Math.abs(h.vx); }
      h.x = pl.x + off; h.y = pl.y + 0.17 + d.mid * kOf(d);
    }
    const c = Math.cos(th), sx = P.body.scale.y;
    P.back.position.set(-WORM_L * c, 0, 0); P.back.rotation.z = th;
    P.front.position.set(WORM_L * c, 0, 0); P.front.rotation.z = -th;
    P.body.scale.x += (dir * sx - P.body.scale.x) * Math.min(1, dt * 10);
  } else if (d.mode === 'walk' || d.mode === 'hop') {
    const pl = h.plat;
    if (pl) {
      if (pl.broken || !pl.alive) { h.alive = false; return true; }
      const half = Math.min(0.5, Math.max(0.05, pl.w / 2 - 0.45));   // round 21 (Luke: "move only a little bit"): a short walk about the middle of the seat
      const hopping = d.mode === 'hop', air = hopping ? Math.max(0, Math.sin(h.t * 5)) : 1;
      let off = h.x - pl.x + (air > 0 ? h.vx * dt * (hopping ? 1.6 : 1) : 0);
      if (off > half) { off = half; h.vx = -Math.abs(h.vx); }
      if (off < -half) { off = -half; h.vx = Math.abs(h.vx); }
      h.x = pl.x + off; h.y = pl.y + 0.17 + d.mid * kOf(d);
      if (hopping) lift = air * 0.32;
    }
    const s = Math.sin(h.t * 7);
    if (P.pic) { P.model.scale.x = Math.abs(P.model.scale.x) * (h.vx < 0 ? -1 : 1); P.pic.scale.set(1 + Math.sin(h.t * 6) * 0.04, 1 - Math.sin(h.t * 6) * 0.05 + (d.mode === 'hop' ? Math.max(0, Math.sin(h.t * 5)) * 0.08 : 0), 1); }   // flat ones: face the way they walk, and breathe
    if (P.legL && P.legR) { P.legL.rotation.x = s * 0.6; P.legR.rotation.x = -s * 0.6; }
    P.body.rotation.z = d.mode === 'hop' ? Math.sin(h.t * 5) * 0.12 : s * 0.06;
    if (h.life === 'trex') { P.model.scale.x = dir * Math.abs(P.model.scale.y); if (P.jaw) P.jaw.rotation.z = -0.12 - Math.max(0, Math.sin(h.t * 3)) * 0.3; if (P.head) P.head.rotation.z = Math.sin(h.t * 3) * 0.08; }
    else P.body.rotation.y += (dir * 0.35 - P.body.rotation.y) * Math.min(1, dt * 5);
    if (h.life === 'phone') { P.tilt.rotation.z = 0.14 * Math.sign(Math.sin(h.t * 3)) + Math.sin(h.t * 60) * 0.035; P.body.position.x = Math.sin(h.t * 70) * 0.012; }
    if (h.life === 'alarm') { P.hammer.rotation.z = Math.sin(h.t * 40) * 0.5; P.body.rotation.z += Math.sin(h.t * 45) * 0.03; }
    if (h.life === 'honeyDo' && P.armR) P.armR.rotation.z = 2.3 + Math.sin(h.t * 4) * 0.25;
    if (h.life === 'dishes') P.body.rotation.z = Math.sin(h.t * 3.2) * 0.1;
  } else {
    // round 21 (Luke: "they should move only a little bit, either small up down or left and right motions. not across the whole screen")
    const hm = h.home ?? (h.home = [h.x, h.y, 0]), w = 0.9 + d.speed * 0.5, s = Math.sin(h.t * w);
    if (hm[2] === 0) { h.x = THREE.MathUtils.clamp(hm[0] + s * 0.7, h.range[0], h.range[1]); h.vx = (Math.cos(h.t * w) >= 0 ? 1 : -1) * d.speed; }
    else { h.x = hm[0]; lift = s * 0.45; }
    {
      lift += Math.sin(h.t * 2.4) * (hm[2] === 0 ? 0.12 : 0.04); P.body.rotation.z = (h.life === 'bill' ? -0.1 : 0) + Math.sin(h.t * 2.4 + 1) * 0.07;
      if (P.wingL && P.wingR) { const f = Math.sin(h.t * 14) * 0.5; P.wingL.rotation.z = -0.5 - f; P.wingR.rotation.z = 0.5 + f; }
      if (h.life === 'chirper') { const c = (h.t % 2.2) < 0.18 ? 1.12 : 1; P.body.scale.setScalar(c); }
    }
  }
  h.m.position.set(h.x, h.y + lift, 0.15);
  return true;
}

// ---- THE STUDIO (Luke 2026-12-05). Every hassle is made as it was built, then Luke's saved changes go on top (tuning.json):
// colours, places and sizes of its parts, the writing on it (printOf, above), how big it is and how fast it moves.
{
  const built = LIFE.map((d) => ({ k: d.k ?? 1, speed: d.speed, make: d.make, every: LIFE_EVERY[d.id] ?? 2 }));
  LIFE.forEach((d, i) => { d.make = () => { const l = built[i].make(); applyLook(d.id, l.g); l.g.userData.studio = { kind: 'hassle', id: d.id }; return l; }; });
  const retune = () => LIFE.forEach((d, i) => { const t = TUNE.hassles[d.id]; d.k = built[i].k * (t?.size ?? 1); d.speed = built[i].speed * (t?.speed ?? 1); LIFE_EVERY[d.id] = built[i].every * (TUNE.sounds[d.id]?.every ?? 1); });
  retune(); onTune(retune);
}
