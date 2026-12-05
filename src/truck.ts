// DAD'S OLD TRUCK: the body of the second boss (Luke 2026-12-05: "what about dad's old ford truck. carburator is dirty and
// shoots a fireball when it starts. puffs of black smoke. oil change is overdue!"). The first try was a turquoise toy with a
// tall hood: "make the truck red and make it look like an actual truck. like an old 70's 80's ford f150. that looks like a fire
// engine". So this one has a real pickup's shape: one straight beltline from nose to tail, a long flat hood, a square cab with a
// raked windshield, a long bed, small wheels in round arches, a flat full-width grille with a headlight at each end.
// No maker's badge on it. Nose to the left (-x), stood on y = 0, turned a little toward the camera. Moving parts are handed back by name.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { gloss } from './boss';

export interface Truck {
  g: THREE.Group; body: THREE.Group; hood: THREE.Group; tailgate: THREE.Group; wheels: THREE.Group[];
  lamps: THREE.Mesh[]; pipe: THREE.Object3D; engine: THREE.Group; carb: THREE.Mesh; filter: THREE.Mesh;
}
/** where things are along the truck (x, before the turn toward the camera) and how high its tops are */
export const TRUCK = { nose: -3.5, tail: 3.5, hoodX: [-3.5, -1.5], cabX: [-1.5, 0.5], bedX: [0.5, 3.5], beltY: 1.5, roofY: 2.45, bedY: 0.95, turn: 0.5, scale: 0.86 };

export function makeTruck(): Truck {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const paint = gloss(0xb8100c, { emissive: 0x2c0403, roughness: 0.16, clearcoat: 1 }), white = gloss(0xf3ecdc, { emissive: 0x2a261c }), chrome = gloss(0xe6ecf2, { metalness: 0.85, roughness: 0.12 });
  const ink = gloss(0x17161a, { roughness: 0.55, clearcoat: 0.15 }), dark = gloss(0x26211f, { roughness: 0.7, clearcoat: 0.05 }), rust = gloss(0x8f4a22, { roughness: 0.85, clearcoat: 0 });
  const glass = gloss(0x6fa9c2, { emissive: 0x122a34, roughness: 0.04, clearcoat: 1, side: THREE.DoubleSide }), tail = gloss(0xb0120e, { emissive: 0x500604 }), amber = new THREE.MeshBasicMaterial({ color: 0xffa62a });
  const D = 2.5, H0 = 0.62, BELT = 1.42;   // how deep it is (z), the bottom of the body, the beltline
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z = 0, r = 0.06, to: THREE.Object3D = body) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), m); b.position.set(x, y, z); to.add(b); return b; };
  const side = (pts: [number, number][], m: THREE.Material, z: number) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); const me = new THREE.Mesh(new THREE.ShapeGeometry(s), m); me.position.z = z; body.add(me); return me; };

  // frame, axles, wheels (steel rims, small chrome caps)
  box(6.6, 0.22, D - 0.9, dark, 0, 0.58, 0, 0.05);
  const wheels: THREE.Group[] = [];
  for (const wx of [-2.35, 2.05]) for (const wz of [1, -1]) {
    const w = new THREE.Group(); w.position.set(wx, 0.52, wz * (D / 2 + 0.02));
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.185, 12, 26), ink); w.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.3, 20), white); rim.rotation.x = Math.PI / 2; w.add(rim);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), chrome); cap.scale.z = 0.5; cap.position.z = wz * 0.16; w.add(cap);
    g.add(w); wheels.push(w);
    // the wheel arch: a dark well in the body's side, with a chrome lip
    const well = new THREE.Mesh(new THREE.CircleGeometry(0.66, 26), ink); well.position.set(wx, 0.56, wz * (D / 2 + 0.024)); if (wz < 0) well.rotation.y = Math.PI; body.add(well);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.67, 0.035, 6, 26, Math.PI), chrome); lip.position.set(wx, 0.56, wz * (D / 2 + 0.045)); body.add(lip);
  }

  // the body: one slab from nose to tail, square at the corners like they made them then
  box(7.0, BELT - H0, D, paint, 0, (BELT + H0) / 2, 0, 0.07);
  // two-tone: a white band down the side between two chrome strips, and rust creeping up from the rockers
  for (const s of [1, -1]) {
    box(6.9, 0.26, 0.03, white, 0, 1.02, s * (D / 2 + 0.005), 0.01);
    box(6.96, 0.035, 0.05, chrome, 0, 1.165, s * (D / 2 + 0.01), 0.01); box(6.96, 0.035, 0.05, chrome, 0, 0.875, s * (D / 2 + 0.01), 0.01);
  }
  for (const [rx, ry, rs] of [[1.15, 0.72, 0.2], [2.95, 0.74, 0.24], [-1.45, 0.7, 0.15], [0.3, 0.68, 0.12]] as const) { const p = new THREE.Mesh(new THREE.CircleGeometry(rs, 12), rust); p.scale.y = 0.55; p.position.set(rx, ry, D / 2 + 0.012); body.add(p); }

  // the hood: a flat lid hinged at the cab end, the engine under it shows only when it is up
  const hood = new THREE.Group(); hood.position.set(-1.5, BELT, 0); body.add(hood);
  box(2.04, 0.11, D - 0.04, paint, -1.0, 0.045, 0, 0.04, hood);
  box(1.3, 0.05, 0.5, paint, -1.0, 0.11, 0, 0.02, hood);                 // the raised strip down its middle
  const engine = new THREE.Group(); engine.position.set(-2.5, BELT, 0); engine.visible = false; body.add(engine);
  box(1.75, 0.04, D - 0.5, ink, 0, 0.0, 0, 0.01, engine);                // the dark of the engine bay
  box(1.0, 0.34, 0.8, dark, 0.05, 0.17, 0, 0.06, engine);
  const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 22), chrome); filter.position.set(0.05, 0.46, 0); engine.add(filter);
  const carb = box(0.36, 0.2, 0.36, gloss(0xb8853a, { metalness: 0.6, roughness: 0.3 }), 0.05, 0.32, 0, 0.04, engine);
  box(0.4, 0.3, 0.5, ink, 0.6, 0.16, -0.75, 0.04, engine);               // battery

  // the front: a flat grille the whole width with a round headlight in a square bezel at each end, chrome bumper
  const fx = -3.5;
  box(0.1, 0.56, D - 0.1, chrome, fx - 0.01, 1.08, 0, 0.03);
  box(0.1, 0.44, D - 1.1, ink, fx - 0.03, 1.08, 0, 0.02);
  for (let i = -3; i <= 3; i++) box(0.06, 0.42, 0.035, chrome, fx - 0.07, 1.08, i * 0.17, 0.01);
  for (const y of [0.97, 1.08, 1.19]) box(0.06, 0.03, D - 1.14, chrome, fx - 0.07, y, 0, 0.01);
  const lamps: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    box(0.1, 0.46, 0.46, ink, fx - 0.035, 1.08, s * 0.96, 0.04);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14), new THREE.MeshBasicMaterial({ color: 0xfff3cf })); lamp.scale.x = 0.35; lamp.position.set(fx - 0.08, 1.08, s * 0.96); body.add(lamp); lamps.push(lamp);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.03, 8, 20), chrome); ring.rotation.y = Math.PI / 2; ring.position.set(fx - 0.09, 1.08, s * 0.96); body.add(ring);
    const park = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.3), amber); park.position.set(fx - 0.05, 0.74, s * 0.9); body.add(park);
  }
  box(0.26, 0.26, D + 0.24, chrome, fx - 0.2, 0.68, 0, 0.06);
  box(0.06, 0.14, 0.4, white, fx - 0.34, 0.68, 0, 0.01);                  // number plate

  // the cab: a square greenhouse with a raked windshield, glass all round, thin pillars
  {
    const s = new THREE.Shape(); s.moveTo(-1.5, BELT); s.lineTo(-0.92, 2.38); s.lineTo(0.4, 2.38); s.lineTo(0.5, BELT); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: D - 0.3, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 }); geo.translate(0, 0, -(D - 0.3) / 2);
    body.add(new THREE.Mesh(geo, paint));
  }
  for (const s of [1, -1]) {
    side([[-1.3, BELT + 0.07], [-0.86, 2.26], [0.3, 2.26], [0.37, BELT + 0.07]], glass, s * (D / 2 - 0.095));
    box(0.05, 0.84, 0.03, paint, -0.72, 1.88, s * (D / 2 - 0.09), 0.01).rotation.z = -0.12;    // the vent window's post
    box(0.24, 0.06, 0.06, chrome, 0.2, 1.3, s * (D / 2 + 0.03), 0.02);                          // door handle
    box(0.015, BELT - H0 - 0.1, 0.02, ink, 0.42, (BELT + H0) / 2, s * (D / 2 + 0.008), 0.004); box(0.015, BELT - H0 - 0.1, 0.02, ink, -1.42, (BELT + H0) / 2, s * (D / 2 + 0.008), 0.004);   // door seams
    box(0.05, 0.05, 0.3, chrome, -1.25, 1.62, s * (D / 2 + 0.12), 0.02); box(0.06, 0.34, 0.2, chrome, -1.25, 1.78, s * (D / 2 + 0.3), 0.03);   // big square mirror on an arm
  }
  const ws = box(0.04, 1.0, D - 0.56, glass, -1.235, 1.92, 0, 0.01); ws.rotation.z = -0.545;
  box(0.04, 0.5, D - 1.0, glass, 0.5, 1.98, 0, 0.01).rotation.z = 0.1;    // back window
  for (const s of [1, -1]) { const wp = box(0.03, 0.03, 0.7, ink, -1.42, 1.56, s * 0.5, 0.01); wp.rotation.y = s * 0.2; }   // wipers
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.1, 6), chrome); ant.position.set(-1.6, 1.95, -D / 2 + 0.15); body.add(ant);

  // the bed: open, with two rails, a dark hollow and a tailgate on a hinge, and what he never took out of it
  box(2.86, 0.06, D - 0.3, ink, 2.02, BELT - 0.02, 0, 0.02);              // the hollow of the bed, dark
  for (const s of [1, -1]) box(3.0, 0.1, 0.16, paint, 2.0, BELT + 0.03, s * (D / 2 - 0.08), 0.03);   // the rails
  box(0.14, 0.1, D, paint, 0.57, BELT + 0.03, 0, 0.03);
  const tailgate = new THREE.Group(); tailgate.position.set(3.5, H0 + 0.12, 0); body.add(tailgate);
  box(0.12, BELT - H0 - 0.04, D - 0.36, paint, 0.0, (BELT - H0) / 2 - 0.1, 0, 0.03, tailgate); box(0.03, 0.2, 1.4, white, 0.065, 0.42, 0, 0.01, tailgate);
  for (const s of [1, -1]) box(0.08, 0.5, 0.16, tail, 3.5, 1.05, s * (D / 2 - 0.09), 0.02);    // tail lights
  box(0.24, 0.24, D + 0.2, chrome, 3.66, 0.66, 0, 0.06);
  box(0.8, 0.36, D - 0.5, gloss(0x8d95a3, { metalness: 0.5, roughness: 0.3 }), 1.1, BELT + 0.16, 0, 0.05);   // toolbox across the front of the bed
  box(0.6, 0.4, 0.5, gloss(0x2f6fc0), 2.6, BELT + 0.18, -0.5, 0.06); box(0.64, 0.1, 0.54, white, 2.6, BELT + 0.42, -0.5, 0.04);   // cooler
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 12), chrome); pipe.rotation.z = Math.PI / 2; pipe.position.set(3.3, 0.5, D / 2 - 0.4); body.add(pipe);
  for (const s of [1, -1]) box(0.04, 0.4, 0.5, ink, 2.6, 0.42, s * (D / 2 - 0.3), 0.01);   // mud flaps

  g.rotation.y = TRUCK.turn; g.scale.setScalar(TRUCK.scale);
  return { g, body, hood, tailgate, wheels, lamps, pipe, engine, carb, filter };
}
