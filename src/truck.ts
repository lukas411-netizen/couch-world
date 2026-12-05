// DAD'S OLD TRUCK: the body of the second boss (Luke 2026-12-05: "what about dad's old ford truck. carburator is dirty and
// shoots a fireball when it starts. puffs of black smoke. oil change is overdue!"). No maker's badge on it: it is just Dad's truck.
// A chunky shiny toy pickup, nose to the left (-x), stood on y = 0, turned a little toward the camera so its face shows:
// the headlights are its eyes and the grille is its mouth. The parts that move are handed back by name.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { gloss } from './boss';

export interface Truck {
  g: THREE.Group; body: THREE.Group; hood: THREE.Group; tailgate: THREE.Group; wheels: THREE.Group[];
  pupils: THREE.Mesh[]; lids: THREE.Mesh[]; lamps: THREE.Mesh[]; jaw: THREE.Mesh; pipe: THREE.Object3D; engine: THREE.Group; carb: THREE.Mesh; filter: THREE.Mesh;
}
/** where things are along the truck (x, before the turn toward the camera) and how high its three tops are */
export const TRUCK = { nose: -3.6, tail: 3.6, hoodX: [-3.5, -1.25], cabX: [-1.25, 0.95], bedX: [0.95, 3.55], hoodY: 2.45, roofY: 3.08, bedY: 1.2, railY: 1.88, turn: 0.6, scale: 0.84 };

export function makeTruck(): Truck {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const paint = gloss(0x0a9cc0, { emissive: 0x064e60 }), cream = gloss(0xf6eeda, { emissive: 0x2a261c }), chrome = gloss(0xe6ecf2, { metalness: 0.8, roughness: 0.14 }), ink = gloss(0x1c1a1e, { roughness: 0.5, clearcoat: 0.2 });
  const primer = gloss(0xa9a59c, { roughness: 0.6, clearcoat: 0.1 }), rust = gloss(0xb5562a, { roughness: 0.8, clearcoat: 0 }), glass = gloss(0x8fd4e8, { emissive: 0x16323a, roughness: 0.05 }), dark = gloss(0x2a2326, { roughness: 0.6, clearcoat: 0.1 });
  const red = gloss(0xe0352f, { emissive: 0x3a0c0a }), amber = new THREE.MeshBasicMaterial({ color: 0xffb02e });
  const D = 2.3;   // how deep it is (z)
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z = 0, r = 0.12, to: THREE.Object3D = body) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), m); b.position.set(x, y, z); to.add(b); return b; };

  // frame and wheels
  box(6.7, 0.3, D - 0.5, dark, 0, 0.78, 0, 0.08);
  const wheels: THREE.Group[] = [];
  for (const wx of [-2.35, 2.2]) for (const wz of [1, -1]) {
    const w = new THREE.Group(); w.position.set(wx, 0.66, wz * (D / 2 - 0.12));
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.23, 12, 24), ink); w.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.3, 20), cream); rim.rotation.x = Math.PI / 2; w.add(rim);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), chrome); cap.scale.z = 0.5; cap.position.z = wz * 0.16; w.add(cap);
    g.add(w); wheels.push(w);
  }

  // the front: fenders and the engine bay, the hood is a lid on a hinge at the cab end
  box(2.3, 1.0, D, paint, -2.35, 1.42, 0, 0.3);
  box(1.05, 0.5, 0.1, primer, -2.35, 1.5, D / 2, 0.2);                    // the one fender that never got painted
  const engine = new THREE.Group(); engine.position.set(-2.35, 1.9, 0); body.add(engine);
  box(1.5, 0.5, 1.3, dark, 0, 0.1, 0, 0.1, engine);
  const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 20), gloss(0xffc928, { emissive: 0x4a3200 })); filter.position.set(0.25, 0.4, 0.1); engine.add(filter);
  const carb = box(0.5, 0.4, 0.5, chrome, -0.4, 0.5, 0.2, 0.1, engine);
  const hood = new THREE.Group(); hood.position.set(-1.25, 1.94, 0); body.add(hood);
  box(2.32, 0.56, D - 0.04, paint, -1.15, 0.24, 0, 0.22, hood);
  box(0.5, 0.06, 0.5, rust, -1.5, 0.5, 0.5, 0.02, hood);

  // its face: grille mouth, headlight eyes, a chrome bumper for a chin
  const fx = -3.5;
  const jaw = box(0.14, 0.52, 1.25, dark, fx - 0.02, 1.22, 0, 0.06);
  for (let i = -2; i <= 2; i++) box(0.06, 0.4, 0.1, chrome, fx - 0.1, 1.24, i * 0.25, 0.03);
  box(0.1, 0.07, 1.3, chrome, fx - 0.1, 1.47, 0, 0.03); box(0.1, 0.07, 1.3, chrome, fx - 0.1, 0.98, 0, 0.03);
  const pupils: THREE.Mesh[] = [], lids: THREE.Mesh[] = [], lamps: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 8, 22), chrome); ring.rotation.y = Math.PI / 2; ring.position.set(fx - 0.04, 1.58, s * 0.78); body.add(ring);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.29, 18, 14), new THREE.MeshBasicMaterial({ color: 0xfff6d8 })); lamp.scale.x = 0.45; lamp.position.set(fx - 0.04, 1.58, s * 0.78); body.add(lamp); lamps.push(lamp);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), ink); pu.scale.x = 0.4; pu.position.set(fx - 0.17, 1.56, s * 0.78); body.add(pu); pupils.push(pu);
    const lid = box(0.16, 0.2, 0.74, paint, fx - 0.06, 1.86, s * 0.78, 0.07); lid.rotation.x = s * 0.3; lids.push(lid);
    const turn = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), amber); turn.scale.x = 0.5; turn.position.set(fx - 0.03, 1.12, s * 0.9); body.add(turn);
  }
  box(0.3, 0.34, D + 0.2, chrome, fx - 0.22, 0.82, 0, 0.12);

  // the cab: doors below, a cream roof and glass above
  box(2.2, 1.05, D, paint, -0.15, 1.42, 0, 0.2);
  box(2.0, 1.15, D - 0.2, cream, -0.1, 2.5, 0, 0.32);
  box(1.5, 0.7, 0.06, glass, -0.1, 2.5, D / 2 - 0.09, 0.14);              // side window
  const ws = box(0.08, 0.72, D - 0.6, glass, -1.11, 2.48, 0, 0.03); ws.rotation.z = 0.1;   // windshield
  box(0.26, 0.07, 0.07, chrome, 0.35, 1.72, D / 2 + 0.02, 0.02);         // door handle
  box(0.02, 1.0, 0.02, dark, 0.78, 1.42, D / 2 + 0.01, 0.005); box(0.02, 1.0, 0.02, dark, -1.0, 1.42, D / 2 + 0.01, 0.005);   // the door's seams
  const mirror = box(0.1, 0.3, 0.24, chrome, -1.15, 2.2, D / 2 + 0.22, 0.05); void mirror;
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.3, 6), chrome); ant.position.set(-1.3, 2.6, -D / 2 + 0.2); ant.rotation.z = 0.12; body.add(ant);

  // the bed: a floor, two walls, a tailgate on a hinge, and what he never took out of it
  box(2.65, 0.3, D, paint, 2.25, 1.05, 0, 0.1);
  for (const s of [-1, 1]) box(2.65, 0.75, 0.2, paint, 2.25, 1.5, s * (D / 2 - 0.1), 0.09);
  box(0.2, 0.75, D, paint, 1.03, 1.5, 0, 0.09);
  const tailgate = new THREE.Group(); tailgate.position.set(3.52, 1.15, 0); body.add(tailgate);
  box(0.2, 0.72, D - 0.04, paint, 0, 0.36, 0, 0.09, tailgate); box(0.03, 0.3, 1.3, cream, 0.11, 0.38, 0, 0.01, tailgate);
  box(0.7, 0.45, 0.5, red, 1.7, 1.5, 0.3, 0.08); box(0.3, 0.06, 0.1, chrome, 1.7, 1.76, 0.3, 0.02);    // toolbox
  box(0.7, 0.55, 0.6, gloss(0x3a8dee), 2.7, 1.55, -0.25, 0.08); box(0.74, 0.14, 0.64, cream, 2.7, 1.88, -0.25, 0.05);   // cooler
  // a cream stripe down its side, rust at the wheel arches, a chrome back bumper, the tailpipe
  box(6.9, 0.14, 0.06, cream, 0.02, 1.28, D / 2 + 0.01, 0.03);
  for (const [rx, ry, rs] of [[1.5, 1.05, 0.34], [3.1, 1.0, 0.28], [-0.9, 0.98, 0.22]] as const) { const p = new THREE.Mesh(new THREE.CircleGeometry(rs, 14), rust); p.scale.y = 0.6; p.position.set(rx, ry, D / 2 + 0.012); body.add(p); }
  box(0.28, 0.3, D + 0.2, chrome, 3.72, 0.85, 0, 0.1);
  const lightR = box(0.06, 0.34, 0.2, red, 3.63, 1.5, D / 2 - 0.12, 0.03); void lightR;
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 12), chrome); pipe.rotation.z = Math.PI / 2; pipe.position.set(3.5, 0.6, D / 2 - 0.35); body.add(pipe);

  g.rotation.y = TRUCK.turn; g.scale.setScalar(TRUCK.scale);
  return { g, body, hood, tailgate, wheels, pupils, lids, lamps, jaw, pipe, engine, carb, filter };
}
