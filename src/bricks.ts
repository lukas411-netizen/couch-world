// Round 19, take three (Luke: "he doesn't look like something you build with Lego. He looks like a drawing of Lego ...
// there's things on him that you wouldn't be able to get in a real build"). A small kit of real toy-brick shapes on a real
// stud grid, and creatures snapped together out of nothing else. Units: x and z in studs, y in plates (a brick is 3 plates
// tall). Every part sits on the grid with its studs showing, and there is a hairline seam between any two parts.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const U = 0.115;            // one stud, in world units
const PL = U * 0.4;                // one plate high
const SEAM = 0.006;
const mats = new Map<number, THREE.MeshPhysicalMaterial>();
const abs = (c: number) => { let m = mats.get(c); if (!m) { m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.12, emissive: c, emissiveIntensity: 0.16 }); mats.set(c, m); } return m; };
const STUD_G = new THREE.CylinderGeometry(U * 0.3, U * 0.3, U * 0.2, 14);
const boxes = new Map<string, THREE.BufferGeometry>();
const boxG = (w: number, h: number, d: number) => { const k = [w, h, d].join(); let g = boxes.get(k); if (!g) { g = new RoundedBoxGeometry(w * U - SEAM, h * PL - SEAM, d * U - SEAM, 2, 0.007); boxes.set(k, g); } return g; };
export const COL = { red: 0xd01f1f, blue: 0x1e5fc4, yellow: 0xf6c21c, green: 0x2a9c45, lime: 0xa5ca18, orange: 0xf57d20, white: 0xf4f4f0, black: 0x1b1d22, grey: 0x9a9da1, dgrey: 0x5f6368, purple: 0x7a3fb0, tan: 0xd9bb7b };

export class Build {
  g = new THREE.Group();
  constructor(public into: THREE.Object3D = new THREE.Group()) { this.into.add(this.g); }
  private studs(o: THREE.Object3D, w: number, d: number, top: number, c: number) {
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const s = new THREE.Mesh(STUD_G, abs(c)); s.position.set((i - (w - 1) / 2) * U, top + U * 0.1 - SEAM / 2, (j - (d - 1) / 2) * U); o.add(s); }
  }
  /** a brick or plate w x d studs, h plates tall (3 = a brick), its left-front-bottom corner at stud (x, z), plate y */
  brick(x: number, y: number, z: number, w: number, d: number, h: number, c: number, studs = true, into: THREE.Object3D = this.g) {
    const o = new THREE.Group(); o.add(new THREE.Mesh(boxG(w, h, d), abs(c)));
    if (studs) this.studs(o, w, d, h * PL / 2, c);
    o.position.set((x + w / 2) * U, (y + h / 2) * PL, (z + d / 2) * U); into.add(o); return o;
  }
  /** a slope brick: w studs wide, 2 deep, a brick tall; the high side at the back with its studs, sloping down to the front (or back if flip) */
  slope(x: number, y: number, z: number, w: number, c: number, flip = false, into: THREE.Object3D = this.g) {
    const o = new THREE.Group(), W = w * U - SEAM, H = 3 * PL - SEAM, D = 2 * U - SEAM, lip = PL * 0.6;
    const s = new THREE.Shape(); s.moveTo(-D / 2, -H / 2); s.lineTo(D / 2, -H / 2); s.lineTo(D / 2, -H / 2 + lip); s.lineTo(0, H / 2); s.lineTo(-D / 2, H / 2); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false }); geo.translate(0, 0, -W / 2); geo.rotateY(-Math.PI / 2);   // shape x -> +z (front), extrusion along x
    const m = new THREE.Mesh(geo, abs(c)); o.add(m);
    const st = new THREE.Group(); this.studs(st, w, 1, H / 2, c); st.position.z = -U / 2; o.add(st);
    if (flip) o.rotation.y = Math.PI;
    o.position.set((x + w / 2) * U, (y + 1.5) * PL, (z + 1) * U); into.add(o); return o;
  }
  /** a 1x1 round brick (h plates tall) */
  round(x: number, y: number, z: number, h: number, c: number, studs = true, into: THREE.Object3D = this.g) {
    const o = new THREE.Group(); o.add(new THREE.Mesh(new THREE.CylinderGeometry(U * 0.47, U * 0.47, h * PL - SEAM, 18), abs(c)));
    if (studs) this.studs(o, 1, 1, h * PL / 2, c);
    o.position.set((x + 0.5) * U, (y + h / 2) * PL, (z + 0.5) * U); into.add(o); return o;
  }
  /** a 1x1 cone */
  cone(x: number, y: number, z: number, c: number, into: THREE.Object3D = this.g) {
    const o = new THREE.Group(); o.add(new THREE.Mesh(new THREE.CylinderGeometry(U * 0.2, U * 0.47, 3 * PL - SEAM, 16), abs(c)));
    const s = new THREE.Mesh(STUD_G, abs(c)); s.scale.setScalar(0.62); s.position.y = 1.5 * PL + U * 0.04; o.add(s);
    o.position.set((x + 0.5) * U, (y + 1.5) * PL, (z + 0.5) * U); into.add(o); return o;
  }
  /** a 1x1 round tile printed with an eye, on the FRONT face of the stud at (x, y..y+3, z): the classic sideways-stud eye */
  eye(x: number, y: number, z: number, into: THREE.Object3D = this.g, look = 0) {
    const o = new THREE.Group();
    const t = new THREE.Mesh(new THREE.CylinderGeometry(U * 0.44, U * 0.44, PL * 0.8, 18), abs(COL.white)); t.rotation.x = Math.PI / 2; o.add(t);
    const p = new THREE.Mesh(new THREE.CircleGeometry(U * 0.2, 14), new THREE.MeshBasicMaterial({ color: 0x101014 })); p.position.set(look * U * 0.12, -U * 0.04, PL * 0.41); o.add(p);
    const gl = new THREE.Mesh(new THREE.CircleGeometry(U * 0.06, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); gl.position.set(look * U * 0.12 + U * 0.07, U * 0.04, PL * 0.42); o.add(gl);
    o.position.set((x + 0.5) * U, (y + 1.5) * PL, z * U + PL * 0.4); into.add(o); return o;
  }
  /** a sub-assembly that turns about stud point (x, y, z): parts added to it use coordinates relative to that point */
  hinge(x: number, y: number, z: number, into: THREE.Object3D = this.g) { const o = new THREE.Group(); o.position.set(x * U, y * PL, z * U); into.add(o); return o; }
}

export interface BrickFoe { g: THREE.Group; parts: Record<string, THREE.Object3D>; h: number; w: number }
const done = (b: Build, parts: Record<string, THREE.Object3D>, wStuds: number, hPlates: number): BrickFoe => {
  // centre it on x and z, feet at y = 0
  b.g.position.set(-wStuds / 2 * U, 0, -U); return { g: b.into as THREE.Group, parts, h: hPlates * PL, w: wStuds * U };
};

/** A. THE CHOMPER: a wide head on two stumpy legs. The top of the head is hinged at the back and chomps; the teeth are
 *  white 1x1 round plates, studs showing; the eyes are printed round tiles on headlight bricks; cones for horns. */
export function chomper(main = COL.green, second = COL.lime): BrickFoe {
  const b = new Build(), P: Record<string, THREE.Object3D> = {};
  // legs: a 2x2 black plate foot, a 2x2 brick
  for (const [n, x] of [['legL', 0], ['legR', 4]] as [string, number][]) {
    const l = b.hinge(x + 1, 4, 1); P[n] = l;
    b.brick(-1, -4, -1, 2, 3, 1, COL.black, false, l); b.brick(-1, -3, -1, 2, 2, 3, second, true, l);
  }
  // hips and lower jaw
  b.brick(0, 4, 0, 6, 2, 1, COL.black); b.brick(0, 5, 0, 6, 2, 3, main);
  b.brick(0, 8, 0, 6, 3, 1, COL.red, true);                                         // the tongue plate, sticking out a stud
  for (const x of [0, 1.67, 3.33, 5]) b.round(x, 9, 2, 1, COL.white);               // bottom teeth
  // arms: a 1x2 brick out each side on a plate, with a yellow claw cone
  for (const [n, x, s] of [['armL', -1, -1], ['armR', 6, 1]] as [string, number, number][]) {
    const a = b.hinge(x + 0.5, 8, 1); P[n] = a;
    b.brick(-0.5, -3, -0.5, 1, 1, 3, second, true, a); b.brick(-0.5, -6, -0.5, 1, 1, 3, main, false, a); const c = b.cone(-0.5, -9, -0.5, COL.yellow, a); c.rotation.x = Math.PI; void s;
  }
  // the lid: hinged along the back
  const lid = b.hinge(3, 12, 0); P.jaw = lid;
  for (const x of [0, 1.67, 3.33, 5]) b.round(x - 3, -1, 2, 1, COL.white, false, lid);   // top teeth (hang under the lid)
  b.brick(-3, 0, 0, 6, 3, 1, main, false, lid); b.brick(-3, 1, 0, 6, 2, 3, main, true, lid);
  b.slope(-3, 4, 0, 2, second, false, lid); b.slope(1, 4, 0, 2, second, false, lid); b.brick(-1, 4, 0, 2, 2, 3, main, true, lid);
  b.eye(-2.5, 1, 2, lid, 0.6); b.eye(1.5, 1, 2, lid, -0.6);
  b.cone(-3, 7, 0, COL.yellow, lid); b.cone(2, 7, 0, COL.yellow, lid);
  return done(b, P, 6, 23);
}

/** B. THE ROBOT: square head with an aerial, a chest with a red button, block arms with grey claws, flat feet. */
export function robot(main = COL.blue, second = COL.grey): BrickFoe {
  const b = new Build(), P: Record<string, THREE.Object3D> = {};
  for (const [n, x] of [['legL', 0], ['legR', 2]] as [string, number][]) {
    const l = b.hinge(x + 1, 7, 1); P[n] = l;
    b.brick(-1, -7, -1, 2, 3, 1, COL.dgrey, false, l); b.brick(-0.5, -6, -1, 1, 2, 3, second, false, l); b.brick(-0.5, -3, -1, 1, 2, 3, second, true, l);
  }
  b.brick(0, 7, 0, 4, 2, 1, COL.dgrey); b.brick(0, 8, 0, 4, 2, 3, main); b.brick(0, 11, 0, 4, 2, 3, main);
  b.round(1.5, 9.5, 1.6, 1, COL.red, false).rotation.x = Math.PI / 2;                 // the button on his chest (a 1x1 round plate on a side stud)
  b.brick(0, 14, 0, 4, 2, 1, COL.yellow);
  for (const [n, x] of [['armL', -1], ['armR', 4]] as [string, number][]) {
    const a = b.hinge(x + 0.5, 14, 1); P[n] = a;
    b.brick(-0.5, -3, -0.5, 1, 1, 3, second, true, a); b.brick(-0.5, -6, -0.5, 1, 1, 3, main, false, a); b.brick(-0.5, -7, -1, 1, 2, 1, COL.dgrey, false, a);
  }
  const head = b.hinge(2, 15, 1); P.jaw = head;
  b.brick(-1.5, 0, -1, 3, 2, 3, second, false, head); b.brick(-1.5, 3, -1, 3, 2, 1, main, true, head);
  b.eye(-1.5, 0, 1, head, 0.4); b.eye(0.5, 0, 1, head, -0.4);
  b.round(-0.5, 4, -0.5, 3, COL.dgrey, false, head).scale.set(0.4, 1, 0.4); b.round(-0.5, 7, -0.5, 1, COL.red, false, head);
  return done(b, P, 4, 23);
}

/** C. THE LITTLE BRICK GUY: legs, a body, two arms and a round yellow head with a stud on top, the way a kid builds a person. */
export function guy(main = COL.red, second = COL.blue): BrickFoe {
  const b = new Build(), P: Record<string, THREE.Object3D> = {};
  for (const [n, x] of [['legL', 0], ['legR', 2]] as [string, number][]) {
    const l = b.hinge(x + 1, 7, 1); P[n] = l;
    b.brick(-1, -7, -1, 2, 3, 1, COL.black, false, l); b.brick(-1, -6, -1, 2, 2, 3, second, false, l); b.brick(-1, -3, -1, 2, 2, 3, second, true, l);
  }
  b.brick(0, 7, 0, 4, 2, 1, COL.black); b.brick(0, 8, 0, 4, 2, 3, main); b.brick(0, 11, 0, 4, 2, 3, main);
  b.slope(0, 14, 0, 4, main, false);
  for (const [n, x] of [['armL', -1], ['armR', 4]] as [string, number][]) {
    const a = b.hinge(x + 0.5, 14, 1); P[n] = a;
    b.brick(-0.5, -3, -0.5, 1, 1, 3, main, true, a); b.brick(-0.5, -6, -0.5, 1, 1, 3, main, false, a); b.round(-0.5, -8, -0.5, 2, COL.yellow, false, a);
  }
  const head = b.hinge(2, 17, 1); P.jaw = head;
  b.brick(-1, 0, -1, 2, 2, 3, COL.yellow, false, head); b.brick(-1, 3, -1, 2, 2, 3, COL.yellow, true, head);
  b.eye(-1, 2.5, 1, head, 0.3); b.eye(0, 2.5, 1, head, -0.3);
  b.brick(-0.5, 0.6, 0.98, 1, 0.1, 1, COL.black, false, head);                       // a printed mouth
  return done(b, P, 4, 23);
}
