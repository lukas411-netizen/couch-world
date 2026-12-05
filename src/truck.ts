// DAD'S OLD TRUCK: the body of the second boss (Luke 2026-12-05: "what about dad's old ford truck. carburator is dirty and
// shoots a fireball when it starts. puffs of black smoke. oil change is overdue!"). Luke on the looks, in order: a turquoise
// toy "looks like a fire engine ... make the truck red and make it look like an actual truck. like an old 70's 80's ford
// f150"; "its too big. scale it so it looks the size of a truck that he would have"; "can we display it so its not on an
// angle ... take a look at photos of a 1980 ford 150 and try to match it a little closer".
// So: a 1980 half-ton pickup seen side-on, built in metres from the real thing's sizes (5.2 long, 1.78 to the roof, 0.76
// tyres) and scaled so its roof is about level with Dad's head. Dark red with the wide white panel down the side, square
// front with rectangular headlights, round-topped wheel arches cut into the body, the dip in the front of the door glass.
// No maker's badge. Nose to the left (-x), stood on y = 0. Moving parts are handed back by name.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { gloss } from './boss';

export interface Truck {
  g: THREE.Group; body: THREE.Group; hood: THREE.Group; tailgate: THREE.Group; wheels: THREE.Group[];
  lamps: THREE.Mesh[]; pipe: THREE.Object3D; engine: THREE.Group; carb: THREE.Mesh; filter: THREE.Mesh;
}
/** game units per metre, and where things are along it in metres */
export const TRUCK = { scale: 0.92, nose: -2.6, tail: 2.6, hoodX: [-2.55, -1.15], cabX: [-1.15, 0.45], bedX: [0.47, 2.6], beltY: 1.2, roofY: 1.78 };

export function makeTruck(): Truck {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const paint = gloss(0xa3110d, { emissive: 0x2a0403, roughness: 0.16, clearcoat: 1 }), white = gloss(0xf4efe4, { emissive: 0x2c2a24 }), chrome = gloss(0xe6ecf2, { metalness: 0.85, roughness: 0.12 });
  const ink = gloss(0x17161a, { roughness: 0.55, clearcoat: 0.15 }), dark = gloss(0x221d1c, { roughness: 0.7, clearcoat: 0.05 }), rust = gloss(0x7a3d1c, { roughness: 0.85, clearcoat: 0 });
  const glass = gloss(0x7fb4c9, { emissive: 0x14303a, roughness: 0.04, clearcoat: 1, side: THREE.DoubleSide }), tail = gloss(0xc0140f, { emissive: 0x600806 }), amber = new THREE.MeshBasicMaterial({ color: 0xffa62a });
  const W = 1.96, Z = W / 2, H0 = 0.5, BELT = 1.2, AX = [-1.72, 1.5], WR = 0.38, AR = 0.5, AY = 0.44;   // width, bottom of the body, beltline, axles, tyre and arch radius
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z = 0, r = 0.03, to: THREE.Object3D = body) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), m); b.position.set(x, y, z); to.add(b); return b; };
  const flat = (pts: [number, number][], m: THREE.Material, z: number) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); const me = new THREE.Mesh(new THREE.ShapeGeometry(s), m); me.position.z = z; body.add(me); return me; };
  const extrude = (s: THREE.Shape, depth: number, m: THREE.Material, bevel = 0.025) => { const geo = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 18 }); geo.translate(0, 0, -(depth - bevel * 2) / 2); const me = new THREE.Mesh(geo, m); body.add(me); return me; };

  // the body side: one piece from nose to tail with the two wheel arches cut out of it, the hood falling a little to the nose
  {
    const s = new THREE.Shape(), a0 = Math.asin((H0 - AY) / AR);
    s.moveTo(-2.6, H0 + 0.06); s.lineTo(-2.6, 1.14); s.lineTo(-2.56, 1.175); s.lineTo(-1.15, BELT); s.lineTo(2.6, BELT); s.lineTo(2.6, H0);
    s.lineTo(AX[1] + AR * Math.cos(a0), H0); s.absarc(AX[1], AY, AR, a0, Math.PI - a0, false);
    s.lineTo(AX[0] + AR * Math.cos(a0), H0); s.absarc(AX[0], AY, AR, a0, Math.PI - a0, false);
    s.lineTo(-2.5, H0); s.closePath();
    extrude(s, W, paint);
  }
  box(4.9, 0.5, W - 0.5, ink, 0, 0.72, 0, 0.02);            // the dark inside the arches
  box(4.9, 0.14, W - 0.9, dark, 0, 0.42, 0, 0.03);          // the frame under it
  const wheels: THREE.Group[] = [];
  for (const wx of AX) for (const wz of [1, -1]) {
    const w = new THREE.Group(); w.position.set(wx, WR, wz * (Z - 0.13));
    w.add(new THREE.Mesh(new THREE.TorusGeometry(WR - 0.13, 0.13, 12, 28), ink));
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.2, 22), white); rim.rotation.x = Math.PI / 2; w.add(rim);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), chrome); cap.scale.z = 0.45; cap.position.z = wz * 0.1; w.add(cap);
    for (let i = 0; i < 8; i++) { const hole = new THREE.Mesh(new THREE.CircleGeometry(0.022, 8), ink); hole.position.set(Math.cos(i * Math.PI / 4) * 0.175, Math.sin(i * Math.PI / 4) * 0.175, wz * 0.102); if (wz < 0) hole.rotation.y = Math.PI; w.add(hole); }
    g.add(w); wheels.push(w);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(AR + 0.012, 0.022, 6, 28, Math.PI - 0.24), chrome); lip.rotation.z = 0.12; lip.position.set(wx, AY, wz * (Z + 0.004)); body.add(lip);
  }
  // two-tone: the wide white panel down the side between two chrome strips, above the arches; a chrome strip along the rocker
  for (const s of [1, -1]) {
    box(5.06, 0.2, 0.02, white, 0.02, 1.03, s * (Z + 0.002), 0.005);
    box(5.1, 0.022, 0.03, chrome, 0.02, 1.135, s * (Z + 0.006), 0.005); box(5.1, 0.022, 0.03, chrome, 0.02, 0.925, s * (Z + 0.006), 0.005);
    box(2.2, 0.03, 0.03, chrome, -0.11, 0.535, s * (Z + 0.004), 0.005);
    box(0.012, BELT - H0 - 0.04, 0.012, ink, -1.1, (BELT + H0) / 2, s * (Z + 0.016), 0.003); box(0.012, BELT - H0 - 0.04, 0.012, ink, 0.44, (BELT + H0) / 2, s * (Z + 0.016), 0.003);   // door seams
    box(0.14, 0.035, 0.04, chrome, 0.26, 1.1, s * (Z + 0.03), 0.01);                                 // door handle
    box(0.1, 0.05, 0.02, amber, -2.42, 0.86, s * (Z + 0.004), 0.005); box(0.1, 0.05, 0.02, tail, 2.44, 0.86, s * (Z + 0.004), 0.005);   // side marker lights
    const cap = new THREE.Mesh(new THREE.CircleGeometry(0.06, 14), chrome); cap.position.set(0.72, 0.78, s * (Z + 0.004)); if (s < 0) cap.rotation.y = Math.PI; body.add(cap);   // fuel cap
    box(0.03, 0.03, 0.2, chrome, -0.98, 1.3, s * (Z + 0.08), 0.01); box(0.03, 0.26, 0.15, chrome, -0.98, 1.4, s * (Z + 0.2), 0.02);   // square mirror on an arm
    box(0.03, 0.3, 0.34, ink, 1.98, 0.3, s * (Z - 0.2), 0.005);                                       // mud flap
  }
  for (const [rx, ry, rw] of [[1.02, 0.56, 0.2], [2.1, 0.6, 0.26], [-1.2, 0.56, 0.14], [0.3, 0.55, 0.12]] as const) { const p = new THREE.Mesh(new THREE.CircleGeometry(rw, 12), rust); p.scale.y = 0.4; p.position.set(rx, ry, Z + 0.004); body.add(p); }

  // the hood: a flat lid hinged at the cab end, the engine under it shows only when it is up
  const hood = new THREE.Group(); hood.position.set(-1.15, BELT, 0); body.add(hood);
  const lid = box(1.43, 0.05, W - 0.02, paint, -0.7, 0.012, 0, 0.02, hood); lid.rotation.z = 0.018;
  const engine = new THREE.Group(); engine.position.set(-1.85, BELT - 0.03, 0); engine.visible = false; body.add(engine);
  box(1.2, 0.03, W - 0.3, ink, 0, 0, 0, 0.01, engine);
  box(0.7, 0.22, 0.6, dark, 0.05, 0.11, 0, 0.04, engine);
  const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.11, 22), chrome); filter.position.set(0.05, 0.31, 0); engine.add(filter);
  const carb = box(0.24, 0.1, 0.24, gloss(0xb8853a, { metalness: 0.6, roughness: 0.3 }), 0.05, 0.24, 0, 0.02, engine);
  box(0.26, 0.2, 0.34, ink, 0.42, 0.1, -0.6, 0.03, engine);

  // the front: square, a chrome grille the whole width with a rectangular headlight at each end, straight chrome bumper
  const fx = -2.6;
  box(0.05, 0.36, W - 0.06, chrome, fx - 0.005, 0.9, 0, 0.02);
  box(0.05, 0.28, W - 0.76, ink, fx - 0.02, 0.9, 0, 0.01);
  for (let i = -4; i <= 4; i++) box(0.04, 0.27, 0.02, chrome, fx - 0.04, 0.9, i * 0.125, 0.005);
  for (const y of [0.83, 0.9, 0.97]) box(0.04, 0.018, W - 0.8, chrome, fx - 0.04, y, 0, 0.005);
  const lamps: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.17, 0.27), new THREE.MeshBasicMaterial({ color: 0xfff3cf })); lamp.position.set(fx - 0.035, 0.94, s * 0.8); body.add(lamp); lamps.push(lamp);
    const park = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.27), amber); park.position.set(fx - 0.035, 0.8, s * 0.8); body.add(park);
  }
  box(0.16, 0.17, W + 0.14, chrome, fx - 0.1, 0.56, 0, 0.04);
  box(0.03, 0.1, 0.3, white, fx - 0.185, 0.56, 0, 0.005);

  // the cab: raked windshield, flat roof, upright back; glass all round, and the dip in the front of the door window
  {
    const s = new THREE.Shape(); s.moveTo(-1.15, BELT - 0.02); s.lineTo(-0.72, 1.74); s.lineTo(-0.62, 1.78); s.lineTo(0.34, 1.78); s.lineTo(0.42, 1.73); s.lineTo(0.47, BELT - 0.02); s.closePath();
    extrude(s, W - 0.16, paint, 0.035);
  }
  for (const s of [1, -1]) {
    flat([[-1.0, 1.19], [-0.66, 1.68], [0.3, 1.68], [0.36, 1.25], [-0.36, 1.25], [-0.46, 1.19]], glass, s * (Z - 0.076));
    box(0.03, 0.5, 0.02, paint, -0.6, 1.44, s * (Z - 0.072), 0.005).rotation.z = -0.1;   // the vent window's post
    box(1.12, 0.022, 0.03, chrome, -0.15, 1.71, s * (Z - 0.07), 0.005);                  // drip rail
  }
  const ws = box(0.025, 0.6, W - 0.36, glass, -0.955, 1.47, 0, 0.005); ws.rotation.z = -0.66;
  box(0.025, 0.34, W - 0.6, glass, 0.455, 1.5, 0, 0.005).rotation.z = 0.09;
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.8, 6), chrome); ant.position.set(-1.25, 1.6, Z - 0.1); body.add(ant);

  // the bed: rails, a dark hollow, a tailgate on a hinge, wrap-round tail lights, the bumper, and what he never took out of it
  box(2.06, 0.03, W - 0.2, ink, 1.54, BELT - 0.005, 0, 0.01);
  for (const s of [1, -1]) box(2.13, 0.05, 0.1, paint, 1.535, BELT + 0.012, s * (Z - 0.05), 0.02);
  box(0.09, 0.05, W, paint, 0.52, BELT + 0.012, 0, 0.02);
  const tailgate = new THREE.Group(); tailgate.position.set(2.58, H0 + 0.1, 0); body.add(tailgate);
  box(0.07, BELT - H0 - 0.08, W - 0.3, paint, 0, (BELT - H0) / 2 - 0.06, 0, 0.02, tailgate); box(0.02, 0.14, 1.1, white, 0.04, 0.34, 0, 0.005, tailgate);
  for (const s of [1, -1]) box(0.09, 0.36, 0.14, tail, 2.565, 0.98, s * (Z - 0.065), 0.015);
  box(0.15, 0.16, W + 0.12, chrome, 2.7, 0.55, 0, 0.04);
  box(0.5, 0.22, W - 0.3, gloss(0x8d95a3, { metalness: 0.5, roughness: 0.3 }), 0.84, BELT + 0.11, 0, 0.03);   // toolbox across the front of the bed
  box(0.4, 0.26, 0.3, gloss(0x2f6fc0), 1.9, BELT + 0.13, 0.3, 0.04); box(0.43, 0.06, 0.33, white, 1.9, BELT + 0.28, 0.3, 0.02);   // cooler
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 12), chrome); pipe.rotation.z = Math.PI / 2; pipe.position.set(2.45, 0.36, Z - 0.3); body.add(pipe);

  g.scale.setScalar(TRUCK.scale);
  return { g, body, hood, tailgate, wheels, lamps, pipe, engine, carb, filter };
}
