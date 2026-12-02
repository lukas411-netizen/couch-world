// Background set pieces that drift past as you climb: hot-air balloons,
// floating islands, a big rainbow, blimps, then planets once you reach space.
import * as THREE from 'three';

const shiny = (c: number, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) =>
  new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, metalness: 0, clearcoat: 0.8, ...extra });

function stripeTexture(colors: string[], n = 12) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 8;
  const g = c.getContext('2d')!;
  for (let i = 0; i < n; i++) { g.fillStyle = colors[i % colors.length]; g.fillRect((i / n) * 256, 0, 256 / n + 1, 8); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const BALLOON_SETS = [
  ['#ff3d8b', '#ffe14a'], ['#2fd4ff', '#ffffff'], ['#8cff3d', '#a86bff'], ['#ff8a1f', '#ff3d8b', '#ffe14a'], ['#7a3cff', '#2fd4ff'],
];

export function makeBalloon(): THREE.Group {
  const g = new THREE.Group();
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const a = t * Math.PI;
    const r = Math.sin(a) * (1 - 0.45 * Math.pow(1 - t, 3)) * 1.1;
    pts.push(new THREE.Vector2(Math.max(0.12, r), -Math.cos(a) * 1.3));
  }
  const env = new THREE.Mesh(new THREE.LatheGeometry(pts, 24),
    shiny(0xffffff, { map: stripeTexture(BALLOON_SETS[(Math.random() * BALLOON_SETS.length) | 0]), roughness: 0.35 }));
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.25, 10), shiny(0x9a5b2b, { clearcoat: 0.2 }));
  basket.position.y = -1.85;
  const ropes = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.5, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0x5a3a20, wireframe: true }));
  ropes.position.y = -1.5;
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc040 }));
  flame.position.y = -1.6;
  g.add(env, basket, ropes, flame);
  return g;
}

const rock = shiny(0x9a6a45, { roughness: 0.8, clearcoat: 0 });
const grass = shiny(0x5fe06a, { roughness: 0.6, clearcoat: 0.3 });
const trunk = shiny(0x7a4a22, { roughness: 0.7 });
const leafMats = [0x3fd17a, 0xff7ab8, 0xffd23f, 0x4fd8ff].map((c) => shiny(c, { roughness: 0.4 }));

export function makeIsland(): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.2, 7), rock);
  base.rotation.x = Math.PI; base.position.y = -1.15;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.6, 0.35, 14), grass);
  g.add(base, top);
  const n = 2 + ((Math.random() * 3) | 0);
  for (let i = 0; i < n; i++) {
    const t = new THREE.Group();
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.8, 6), trunk);
    s.position.y = 0.4;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), leafMats[(Math.random() * leafMats.length) | 0]);
    crown.position.y = 0.95;
    t.add(s, crown);
    const a = Math.random() * Math.PI * 2, r = Math.random() * 1.1;
    t.position.set(Math.cos(a) * r, 0.17, Math.sin(a) * r);
    t.scale.setScalar(0.7 + Math.random() * 0.6);
    g.add(t);
  }
  // a tiny waterfall
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 2.2), new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0.7 }));
  fall.position.set(0.9, -1.0, 1.0);
  g.add(fall);
  return g;
}

export function makeRainbow(): THREE.Group {
  const g = new THREE.Group();
  const cols = [0xff3b3b, 0xff9f1a, 0xffe14a, 0x5fe06a, 0x2fd4ff, 0x4a5bff, 0xa86bff];
  cols.forEach((c, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(14 - i * 0.7, 0.36, 8, 64, Math.PI),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.75 }));
    g.add(m);
  });
  return g;
}

export function makeBlimp(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), shiny(0xffffff, { map: stripeTexture(['#ff3d8b', '#ffffff'], 2), metalness: 0.2 }));
  body.scale.set(2.6, 1, 1);
  body.rotation.z = Math.PI / 2;
  body.rotation.y = Math.PI / 2;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1, 0.35, 0.4), shiny(0x3a0b63));
  cab.position.y = -1.05;
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 0.08), shiny(0xffe14a));
  fin.position.x = -2.4;
  g.add(body, cab, fin);
  return g;
}

export function makePlanet(): THREE.Group {
  const g = new THREE.Group();
  const cols = [0xff7ab8, 0x7af0ff, 0xffb347, 0xa86bff, 0x8cff3d];
  const c = cols[(Math.random() * cols.length) | 0];
  const r = 2 + Math.random() * 3;
  const p = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), shiny(c, { roughness: 0.5, emissive: c, emissiveIntensity: 0.15, map: stripeTexture(['#ffffff', '#dddddd', '#eeeeee'], 9) }));
  p.rotation.z = Math.PI / 2 + 0.3;
  g.add(p);
  if (Math.random() < 0.6) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.6, r * 0.12, 4, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }));
    ring.rotation.x = Math.PI / 2 - 0.35;
    ring.scale.z = 0.15;
    g.add(ring);
  }
  return g;
}

interface Piece { obj: THREE.Object3D; vx: number; spin: number; kind: string }

// Keeps a handful of set pieces around the camera, picked by altitude.
export class Scenery {
  pieces: Piece[] = [];
  nextY = 6;
  rainbowDone = false;
  constructor(public scene: THREE.Object3D) {}

  reset() {
    for (const p of this.pieces) this.scene.remove(p.obj);
    this.pieces = []; this.nextY = 4; this.rainbowDone = false;
  }

  spawn(y: number, metres: number) {
    let kind: string;
    const r = Math.random();
    if (metres > 900) kind = r < 0.8 ? 'planet' : 'balloon';
    else if (metres > 450) kind = r < 0.4 ? 'blimp' : r < 0.7 ? 'balloon' : 'planet';
    else kind = r < 0.5 ? 'balloon' : r < 0.85 ? 'island' : 'blimp';
    if (!this.rainbowDone && metres > 60) { kind = 'rainbow'; this.rainbowDone = true; }
    const obj = kind === 'balloon' ? makeBalloon() : kind === 'island' ? makeIsland() : kind === 'blimp' ? makeBlimp()
      : kind === 'planet' ? makePlanet() : makeRainbow();
    const side = Math.random() < 0.5 ? -1 : 1;
    const z = kind === 'planet' ? -40 - Math.random() * 30 : kind === 'rainbow' ? -45 : -9 - Math.random() * 16;
    const x = kind === 'rainbow' ? 0 : side * (4 + Math.random() * (Math.abs(z) * 0.45));
    obj.position.set(x, y, z);
    obj.rotation.y = Math.random() * Math.PI;
    if (kind === 'island') obj.scale.setScalar(0.8 + Math.random() * 0.7);
    const vx = kind === 'blimp' ? 0.6 * -side : kind === 'balloon' ? 0.2 * -side : 0;
    this.pieces.push({ obj, vx, spin: kind === 'island' ? 0.1 : kind === 'planet' ? 0.05 : 0, kind });
    this.scene.add(obj);
  }

  update(dt: number, camY: number, metres: number, time: number, _lookX = 0) {
    while (this.nextY < camY + 30) {
      this.spawn(this.nextY + 12, metres);
      this.nextY += 9 + Math.random() * 7;
    }
    this.pieces = this.pieces.filter((p) => {
      if (p.obj.position.y < camY - 40) { this.scene.remove(p.obj); return false; }
      p.obj.position.x += p.vx * dt;
      p.obj.rotation.y += p.spin * dt;
      if (p.kind === 'balloon') p.obj.position.y += Math.sin(time + p.obj.id) * 0.004;
      return true;
    });
  }
}
