// THE BIG CHEESE: the body of the second boss (Luke 2026-12-05, after a vacuum, a remote and a truck: "a stinky block of
// cheese boss ... he's been down there for a long time. put some effort into the look and how to beat him").
// A great wedge of holey yellow cheese that fell down the back of the couch at a party in 1998 and has been ripening since.
// Glossy and sweating, his point toward Dad (-x), a waxy red rind up his tall back, real holes you can see into. His eyes
// live in two of the holes, his brows are tufts of blue mould, his mouth is a crooked crack with odd teeth. A bite is gone
// from his top edge, the party toothpick is still in him, and things the couch ate are stuck to him: a penny, lint, a hair.
// Stood on y = 0, the middle of his base at x = 0. Parts that move are handed back by name.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { gloss } from './boss';

export interface Cheese {
  g: THREE.Group; body: THREE.Group; pupils: THREE.Mesh[]; lids: THREE.Mesh[]; brows: THREE.Group[]; jaw: THREE.Mesh; teeth: THREE.Group;
  flies: THREE.Group[]; stink: THREE.Mesh[]; flag: THREE.Group; mould: THREE.Group;
}
export const CHEESE = { w: 5.0, h: 3.3, tipX: -2.6, backX: 2.4, eyeY: 1.55 };

export function makeCheese(): Cheese {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const D = 2.2;
  const yel = gloss(0xffb400, { emissive: 0x6a3a00, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.08 }), deep = gloss(0xc47a08, { emissive: 0x3a1c00, roughness: 0.5, clearcoat: 0.3 });
  const rind = gloss(0xc3271d, { emissive: 0x3a0806, roughness: 0.2, clearcoat: 1 }), ink = new THREE.MeshBasicMaterial({ color: 0x2a1404 }), white = gloss(0xfff7e0, { emissive: 0x55503c });
  const mouldA = gloss(0x3f9a86, { emissive: 0x0c2a24, roughness: 0.9, clearcoat: 0 }), mouldB = gloss(0x7cc7a2, { emissive: 0x16382a, roughness: 0.9, clearcoat: 0 }), fuzz = gloss(0xe9efe6, { emissive: 0x3a3e38, roughness: 1, clearcoat: 0 });
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z = 0, r = 0.03, to: THREE.Object3D = body) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), m); b.position.set(x, y, z); to.add(b); return b; };

  // the wedge, side on: a blunt point at the left, a tall back at the right, a bite out of the top edge
  const outline = () => {
    const s = new THREE.Shape();
    s.moveTo(-2.55, 0.06); s.quadraticCurveTo(-2.62, 0.06, -2.62, 0.14); s.lineTo(-2.62, 0.5); s.quadraticCurveTo(-2.62, 0.62, -2.5, 0.68);
    s.lineTo(-0.55, 1.86); s.absarc(-0.3, 2.06, 0.32, Math.PI + 0.55, 0.55 - 0.02, false);          // the bite (two scoops)
    s.absarc(0.22, 2.36, 0.3, Math.PI + 0.55, 0.5, false);
    s.lineTo(2.2, 3.26); s.quadraticCurveTo(2.4, 3.36, 2.4, 3.14); s.lineTo(2.4, 0.14); s.quadraticCurveTo(2.4, 0.06, 2.32, 0.06); s.closePath();
    return s;
  };
  // holes: [x, y, r]. The first two are his eye sockets, the rest are just holes
  const HOLES: [number, number, number][] = [[-0.3, 1.42, 0.32], [0.9, 1.72, 0.42], [1.8, 2.55, 0.26], [1.85, 0.62, 0.3], [-2.05, 0.36, 0.14], [1.25, 2.52, 0.13], [-1.05, 1.22, 0.1], [2.05, 1.5, 0.15], [0.3, 2.05, 0.11]];
  const face = outline();
  for (const [x, y, r] of HOLES) { const h = new THREE.Path(); h.absellipse(x, y, r, r * 0.92, 0, Math.PI * 2, true); face.holes.push(h); }
  // his mouth: a crooked crack, cut right through the face
  { const m = new THREE.Path(); m.moveTo(-1.5, 0.62); m.lineTo(-1.5, 0.74); m.lineTo(-1.05, 0.72); m.lineTo(-0.5, 0.9); m.lineTo(0.1, 0.76); m.lineTo(0.7, 0.92); m.lineTo(1.25, 0.84); m.lineTo(1.2, 0.6); m.lineTo(0.75, 0.56); m.lineTo(0.1, 0.36); m.lineTo(-0.5, 0.5); m.lineTo(-1.05, 0.36); m.closePath(); face.holes.push(m); }
  const skin = new THREE.ExtrudeGeometry(face, { depth: 0.5, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 20 }); skin.translate(0, 0, D / 2 - 0.55);
  body.add(new THREE.Mesh(skin, yel));
  const core = new THREE.ExtrudeGeometry(outline(), { depth: D - 0.62, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 16 }); core.translate(0, 0, -D / 2 + 0.04);
  body.add(new THREE.Mesh(core, deep));                                             // what you see down the holes
  box(0.16, 3.16, D + 0.06, rind, 2.42, 1.62, 0, 0.07);                            // the wax rind up his back
  box(0.5, 0.1, D + 0.06, rind, 2.2, 3.3, 0, 0.05).rotation.z = 0.5;

  // eyes down in the two big holes, lids to squint with, brows of mould
  const pupils: THREE.Mesh[] = [], lids: THREE.Mesh[] = [], brows: THREE.Group[] = [];
  HOLES.slice(0, 2).forEach(([x, y, r], i) => {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r * 0.86, 22, 16), white); ball.scale.z = 0.5; ball.position.set(x, y, D / 2 - 0.42); body.add(ball);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(r * 0.36, 14, 10), gloss(0x241405, { roughness: 0.1 })); pu.scale.z = 0.5; pu.position.set(x - r * 0.25, y - r * 0.05, D / 2 - 0.2); body.add(pu); pupils.push(pu);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 0.98, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), deep); lid.scale.z = 0.6; lid.position.set(x, y + r * 0.08, D / 2 - 0.38); lid.rotation.z = i ? -0.28 : 0.28; body.add(lid); lids.push(lid);
    const br = new THREE.Group(); br.position.set(x, y + r + 0.16, D / 2 + 0.02); br.rotation.z = i ? -0.34 : 0.4;
    for (let k = -3; k <= 3; k++) { const t = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1 + (3 - Math.abs(k)) * 0.018, 1), k % 2 ? mouldA : mouldB); t.position.set(k * 0.115 * (r / 0.38), Math.sin(k * 1.7) * 0.025, Math.cos(k * 2.3) * 0.03); br.add(t); }
    body.add(br); brows.push(br);
  });
  const jaw = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.62), ink); jaw.position.set(-0.12, 0.64, D / 2 - 0.5); body.add(jaw);
  const teeth = new THREE.Group(); teeth.position.set(0, 0, D / 2 - 0.3); body.add(teeth);
  for (const [tx, ty, tw, th, rz] of [[-1.0, 0.66, 0.2, 0.22, 0.15], [-0.45, 0.82, 0.17, 0.19, -0.1], [0.2, 0.44, 0.2, 0.2, 0.08], [0.74, 0.84, 0.17, 0.18, -0.18], [-0.1, 0.72, 0.15, 0.16, 0.2]] as const) { const t = box(tw, th, 0.14, white, tx, ty, 0, 0.04, teeth); t.rotation.z = rz; }

  // mould: a furry blue-green patch over his top back corner and one low on his side, white fuzz at the edges
  const mould = new THREE.Group(); body.add(mould);
  const patch = (cx: number, cy: number, n: number, sp: number, seed: number) => { let s = seed; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, d = Math.sqrt(R()) * sp, r = 0.07 + R() * 0.1 * (1 - d / sp * 0.6); const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), d > sp * 0.72 ? fuzz : R() < 0.5 ? mouldA : mouldB); m.position.set(cx + Math.cos(a) * d * 1.25, cy + Math.sin(a) * d * 0.8, D / 2 - 0.02 + R() * 0.05); mould.add(m); } };
  patch(1.6, 2.1, 40, 0.42, 7); patch(-1.6, 0.26, 16, 0.2, 3); patch(1.15, 0.26, 14, 0.18, 11);
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09 + (i % 3) * 0.03, 1), i % 4 === 0 ? fuzz : i % 2 ? mouldA : mouldB); const x = 0.9 + i * 0.085; m.position.set(x, 2.68 + (x - 0.9) * 0.44 + (i % 2) * 0.04, D / 2 - 0.2 - (i % 3) * 0.3); mould.add(m); }   // along his top edge
  // cracks of age, and the sweat on him
  for (const [cx, cy, len, rz] of [[1.9, 1.05, 0.5, 0.9], [2.0, 1.2, 0.28, -0.3], [-1.9, 0.82, 0.4, 0.55], [0.5, 2.0, 0.34, 1.2], [-0.2, 0.36, 0.3, -0.2]] as const) { const c = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.025), ink); c.position.set(cx, cy, D / 2 + 0.006); c.rotation.z = rz; body.add(c); }
  const drop = gloss(0xfff0b0, { emissive: 0x6a5a20, roughness: 0.02, transparent: true, opacity: 0.85 });
  for (const [dx, dy, ds] of [[-0.9, 1.5, 0.07], [0.45, 2.3, 0.06], [1.5, 1.2, 0.08], [-1.9, 0.75, 0.05], [2.1, 2.1, 0.06]] as const) { const d = new THREE.Mesh(new THREE.SphereGeometry(ds, 10, 8), drop); d.scale.y = 1.5; d.position.set(dx, dy, D / 2 + 0.02); body.add(d); }

  // the party toothpick with its little flag, still in him since 1998
  const flag = new THREE.Group(); flag.position.set(1.35, 2.86, 0.3); flag.rotation.z = -0.22;
  const pick = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.1, 6), gloss(0xe6c88a, { roughness: 0.6, clearcoat: 0.1 })); pick.position.y = 0.4; flag.add(pick);
  const pennant = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.95, 0), new THREE.Vector3(0, 0.62, 0), new THREE.Vector3(0.5, 0.78, 0)]), new THREE.MeshBasicMaterial({ color: 0x2f7fd6, side: THREE.DoubleSide })); flag.add(pennant);
  body.add(flag);
  // what the couch stuck to him: a penny, a wad of lint, a long hair
  const penny = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 20), gloss(0xc97a3a, { metalness: 0.8, roughness: 0.25 })); penny.rotation.x = Math.PI / 2; penny.rotation.z = 0.3; penny.position.set(-2.0, 0.3, D / 2 + 0.02); body.add(penny);
  for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08 + (i % 3) * 0.03, 1), gloss(0xa9a4b4, { roughness: 1, clearcoat: 0 })); l.position.set(2.0 + Math.cos(i * 2.1) * 0.14, 0.24 + Math.sin(i * 1.3) * 0.08, D / 2 + 0.03); body.add(l); }
  { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 14; i++) pts.push(new THREE.Vector3(1.3 + i * 0.06 + Math.sin(i * 0.9) * 0.05, 1.15 + Math.sin(i * 0.5) * 0.12 - i * 0.02, D / 2 + 0.012)); body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.008, 4), new THREE.MeshBasicMaterial({ color: 0x2a1c14 }))); }

  // the smell: wavy green ribbons coming off him, and his flies
  const stink: THREE.Mesh[] = [];
  for (const [sx, sy, hgt] of [[-1.3, 1.5, 1.5], [0.4, 2.7, 1.7], [1.9, 3.5, 1.3]] as const) {
    const pts: THREE.Vector3[] = []; for (let i = 0; i <= 16; i++) pts.push(new THREE.Vector3(Math.sin(i * 0.8) * 0.16, (i / 16) * hgt, 0));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.07, 6), new THREE.MeshBasicMaterial({ color: 0xb6f25a, transparent: true, opacity: 0.8, depthWrite: false })); m.position.set(sx, sy, D / 2 - 0.3); g.add(m); stink.push(m);
  }
  const flies: THREE.Group[] = [];
  for (const [fx, fy] of [[-0.9, 2.6], [1.2, 4.0], [2.9, 2.9]] as const) {
    const f = new THREE.Group(); f.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1a1a1e })));
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.08, 8), new THREE.MeshBasicMaterial({ color: 0xdfeaf2, transparent: true, opacity: 0.7, side: THREE.DoubleSide })); w.scale.x = 0.55; w.position.set(s * 0.05, 0.09, 0); w.rotation.z = -s * 0.6; f.add(w); }
    f.position.set(fx, fy, D / 2); g.add(f); flies.push(f);
  }
  return { g, body, pupils, lids, brows, jaw, teeth, flies, stink, flag, mould };
}
