// Cartoon kids for the birthday edition: Keira and Mila, built from simple
// shapes in code (big head, t-shirt, shorts, rocket sneakers) and animated
// procedurally. Same interface the game uses for Bob, so they drop straight in.
import * as THREE from 'three';
import type { Pose } from './bob';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Small seeded random so the girls' hair looks the same every time.
function mulberry(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// A sphere of hair around the skull with the face zone (azimuth from the front and
// elevation, in radians) cut away, which leaves a clean hairline.
function hairShell(r: number, isFace: (az: number, el: number) => boolean): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(r, 160, 120);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const face: boolean[] = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    face.push(isFace(Math.atan2(v.x, v.z), Math.asin(THREE.MathUtils.clamp(v.y, -1, 1))));
  }
  const idx = g.index!.array;
  const keep: number[] = [];
  for (let i = 0; i < idx.length; i += 3) {
    if (!face[idx[i]] && !face[idx[i + 1]] && !face[idx[i + 2]]) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  g.setIndex(keep);
  return g;
}

// Fine streaks along the hair so it reads as hair rather than plastic.
function hairTexture(base: number, curly: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d')!;
  const col = new THREE.Color(base);
  g.fillStyle = '#' + col.getHexString(); g.fillRect(0, 0, 256, 256);
  const rnd = mulberry(3);
  for (let i = 0; i < 420; i++) {
    const x = rnd() * 256, w = 1 + rnd() * 2.5;
    const k = rnd() < 0.5 ? col.clone().multiplyScalar(0.55 + rnd() * 0.3) : col.clone().lerp(new THREE.Color(0x9a6338), 0.15 + rnd() * 0.3);
    g.strokeStyle = '#' + k.getHexString(); g.lineWidth = w; g.globalAlpha = 0.5;
    g.beginPath(); g.moveTo(x, 0);
    for (let y = 0; y <= 256; y += 16) g.lineTo(x + (curly ? Math.sin(y * 0.1) * 6 : Math.sin(y * 0.02 + i) * 1.5), y);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 1);
  return t;
}

export interface KidLook {
  name: string;
  hair: number; skin: number; shirt: number; shirtTrim: number; shorts: number;
  shoe: number; shoeStripe: number; flame: [number, number];
  style: 'straight' | 'wavy';
  eye: number;
  badge: 'bolt' | 'heart' | 'none';
  tee?: 'pixel' | 'tiedye';
}

// Looks taken from Luke's photos of the girls.
export const KEIRA: KidLook = {
  name: 'Keira', hair: 0x3f2416, skin: 0xf2c6a8, shirt: 0xff7a5c, shirtTrim: 0xffc93a, shorts: 0x4f8f3f,
  shoe: 0xb59cf0, shoeStripe: 0x9ff3ff, flame: [0xb36bff, 0x9ff3ff], style: 'straight', badge: 'none', eye: 0x7a5a2e, tee: 'pixel',
};
export const MILA: KidLook = {
  name: 'Mila', hair: 0x553519, skin: 0xe2a47c, shirt: 0xffffff, shirtTrim: 0xffffff, shorts: 0x3d6fd1,
  shoe: 0xff4fa3, shoeStripe: 0xfff36b, flame: [0xff5fb8, 0xffd0ec], style: 'wavy', badge: 'none', eye: 0x5a3a20, tee: 'tiedye',
};

// Shirt prints drawn on a canvas. The torso is turned so the texture's centre (u = 0.5) faces front.
function teeTexture(kind: 'pixel' | 'tiedye', base: number): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d')!;
  if (kind === 'pixel') c.width = c.height = 256;
  else { g.fillStyle = '#' + new THREE.Color(base).getHexString(); g.fillRect(0, 0, 512, 256); }
  if (kind === 'tiedye') {
    // spiral tie-dye: rainbow bands swirling out from the chest
    const cols = ['#ff4f9a', '#ffb13d', '#ffe94a', '#5fe07a', '#3fc6ff', '#8a6bff'];
    const cx = 256, cy = 120;
    for (let r = 420; r > 4; r -= 3) {
      for (let a = 0; a < Math.PI * 2; a += 0.05) {
        const band = Math.floor((r / 22 + a * 1.6 / Math.PI * 3) % cols.length);
        g.fillStyle = cols[(band + cols.length) % cols.length];
        g.globalAlpha = 0.9;
        g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9, 4, 0, Math.PI * 2); g.fill();
      }
    }
    g.globalAlpha = 1;
  } else {
    // a blocky pixel buddy and a pixel heart
    const px = 15, ox = 128 - px * 8 - 2, oy = 64;
    const face = ['GGGGGGGG', 'GgGGGGgG', 'GWKGGWKG', 'GKKGGKKG', 'GGGGGGGG', 'GKGGGGKG', 'GGKKKKGG', 'GgGGGGgG'];  // a smiley pixel block
    const col: Record<string, string> = { G: '#5bbf4a', g: '#3f9a35', K: '#1f2a1d', W: '#ffffff' };
    face.forEach((row, y) => [...row].forEach((ch, x) => { g.fillStyle = col[ch]; g.fillRect(ox + x * px, oy + y * px, px, px); }));
    const heart = ['.RR.RR.', 'RRRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'];
    heart.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'R') { g.fillStyle = (x + y) % 3 ? '#e8343f' : '#ff6a6a'; g.fillRect(128 + 8 + x * px, oy + 16 + y * px, px, px); } }));
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const mat = (c: number, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) =>
  new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, metalness: 0, clearcoat: 0.3, ...extra });

const DUR: Partial<Record<Pose, number>> = { flip: 0.7, land: 0.35, crouch: 0.16 };

export class Kid {
  root = new THREE.Group();
  squashG = new THREE.Group();
  body = new THREE.Group();
  head = new THREE.Group();
  armL = new THREE.Group(); armR = new THREE.Group();
  legL = new THREE.Group(); legR = new THREE.Group();
  flames: THREE.Group[] = [];
  flameLight = new THREE.PointLight(0xff8ad0, 0, 3, 2);
  blinkers: THREE.Object3D[] = [];
  pose: Pose = 'idle';
  poseT = 0;
  squash = 0; squashV = 0;
  thrust = 0; lean = 0; spin = 0; twirl = 0; idle = true; showRockets = true; time = Math.random() * 5;
  cartwheel = 0;   // Mila's party trick
  splits = false;  // Mila's title-screen pose
  // smoothed joint angles
  private j = { aLz: 0.15, aRz: -0.15, aLx: 0, aRx: 0, lLz: 0, lRz: 0, lLx: 0, lRx: 0, by: 0 };

  constructor(public look: KidLook) {
    this.build();
    this.root.scale.setScalar(1.0);
  }

  private build() {
    const L = this.look;
    const skin = mat(L.skin, { roughness: 0.6, clearcoat: 0.1 });
    const hairDark = mat(new THREE.Color(L.hair).multiplyScalar(0.6).getHex(), { roughness: 0.5 });
    const shirt = mat(L.shirt, { roughness: 0.75, clearcoat: 0, map: L.tee === 'tiedye' ? teeTexture('tiedye', L.shirt) : null });
    const trim = mat(L.shirtTrim, { roughness: 0.4, metalness: 0.3, clearcoat: 0.6 });
    const shorts = mat(L.shorts, { roughness: 0.85, clearcoat: 0 });
    const shoeUpper = mat(L.shoe, { roughness: 0.35, clearcoat: 1 });
    const sole = mat(0xffffff, { roughness: 0.3, clearcoat: 1 });
    const glowSole = new THREE.MeshBasicMaterial({ color: L.shoeStripe });
    const chrome = mat(0xe8eef5, { metalness: 1, roughness: 0.12, clearcoat: 1 });
    const dark = new THREE.MeshBasicMaterial({ color: 0x24161a });
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const iris = new THREE.MeshBasicMaterial({ color: L.eye });
    const lip = mat(0xd9786f, { roughness: 0.5 });
    const blush = new THREE.MeshBasicMaterial({ color: 0xff8f8f, transparent: true, opacity: L.style === 'straight' ? 0.4 : 0.25 });

    this.root.add(this.squashG);
    this.squashG.add(this.body);

    // ---- body: older-kid proportions (head ≈ 1/4 of height) ----
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.2, 6, 18), shirt);
    torso.position.y = 0.99; torso.scale.set(1.08, 1, 0.72); torso.rotation.y = Math.PI;
    const pants = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.165, 0.12, 18), shorts);
    pants.position.y = 0.79; pants.scale.z = 0.8;
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.012, 6, 24), shorts);
    belt.rotation.x = Math.PI / 2; belt.position.y = 0.845; belt.scale.set(1, 0.8, 1);
    this.body.add(torso, pants, belt);
    if (L.tee === 'pixel') {
      // chest print as a curved decal hugging the front of the shirt
      const print = new THREE.Mesh(new THREE.CylinderGeometry(0.1415, 0.1415, 0.26, 24, 1, true, -0.95, 1.9),
        new THREE.MeshPhysicalMaterial({ map: teeTexture('pixel', L.shirt), transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }));
      print.position.y = 0.99; print.scale.set(1.08, 1, 0.72);
      this.body.add(print);
    }
    if (L.badge !== 'none') {
      const badge = new THREE.Mesh(this.badgeGeo(L.badge), trim);
      badge.position.set(0, 1.02, 0.112); badge.scale.setScalar(0.06);
      this.body.add(badge);
    }
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.12, 12), skin);
    neck.position.y = 1.23;
    this.body.add(neck);

    // ---- head ----
    this.head.position.y = 1.42;
    this.body.add(this.head);
    // Simple toy-style face: round head, dot eyes, a smile, rosy cheeks. Hair does the talking.
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 40, 30), skin);
    skull.scale.set(0.97, 1.02, 0.98);
    this.head.add(skull);
    for (const s of [-1, 1]) {
      const eye = new THREE.Group();
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), dark);
      dot.scale.set(0.85, 1.25, 0.45);
      const hl = new THREE.Mesh(new THREE.CircleGeometry(0.0065, 10), white);
      hl.position.set(0.006, 0.01, 0.0095);
      eye.add(dot, hl);
      eye.position.set(s * 0.058, 0.0, 0.158);
      eye.rotation.y = s * 0.33;
      this.head.add(eye);
      this.blinkers.push(eye);
      const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.028, 16), blush);
      cheek.position.set(s * 0.088, -0.042, 0.142); cheek.rotation.y = s * 0.55;
      this.head.add(cheek);
    }
    if (L.style === 'straight') {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0055, 6, 16, Math.PI * 0.8), dark);
      m.rotation.z = Math.PI * 1.1; m.position.set(0, -0.058, 0.158);
      this.head.add(m);
    } else {
      const open = new THREE.Mesh(new THREE.CircleGeometry(0.028, 20, Math.PI, Math.PI), dark);
      open.position.set(0, -0.05, 0.162); open.scale.set(1.1, 1, 1);
      this.head.add(open);
    }

    // ---- hair: smooth, soft shapes that frame the face ----
    if (L.style === 'straight') {
      // Keira: sleek dark hair, centre part, long sheets down both sides past the shoulders
      const hm = mat(L.hair, { map: hairTexture(L.hair, false), roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.25 });
      hm.color.set(0xffffff);
      const hmIn = mat(new THREE.Color(L.hair).multiplyScalar(0.6).getHex(), { roughness: 0.7, side: THREE.BackSide });
      const shell = new THREE.Mesh(hairShell(0.193, (az, el) => {
        const a = Math.abs(az);
        return a < 0.95 && el < 0.95 - 0.95 * Math.pow(a / 0.95, 0.85);
      }), hm);
      shell.scale.set(1.02, 1.04, 1.0);
      const part = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.003, 0.1), mat(new THREE.Color(L.hair).multiplyScalar(0.5).getHex()));
      part.position.set(0, 0.197, 0.06); part.rotation.x = 0.36;
      this.head.add(shell, part);
      const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.27, 0.42, 56, 4, true, 0.85, Math.PI * 2 - 1.7), hm);
      drape.position.set(0, -0.19, -0.01); drape.scale.set(1.0, 1, 0.88);
      const drapeIn = new THREE.Mesh(drape.geometry, hmIn);
      drapeIn.position.copy(drape.position); drapeIn.scale.copy(drape.scale);
      this.head.add(drape, drapeIn);
      // rounded ends so the sheets don't stop like a cut cylinder
      const ends = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.022, 8, 48, Math.PI * 2 - 1.7), hm);
      ends.rotation.set(Math.PI / 2, 0, Math.PI / 2 + 0.85); ends.position.set(0, -0.4, -0.01); ends.scale.set(1, 0.88, 1);
      this.head.add(ends);
      const clip = new THREE.Mesh(this.badgeGeo('bolt'), mat(0xffd23f, { metalness: 0.9, roughness: 0.2, emissive: 0x553300 }));
      clip.scale.setScalar(0.035); clip.position.set(0.155, 0.085, 0.08); clip.rotation.set(0, 1.1, -0.4);
      this.head.add(clip);
    } else {
      // Mila: one big soft cloud of hair, built from smooth round puffs (no strands)
      const c1 = new THREE.Color(L.hair).lerp(new THREE.Color(0xd9a55a), 0.3);
      const c2 = new THREE.Color(L.hair).lerp(new THREE.Color(0xe8bd72), 0.55);
      const m1 = mat(c1.getHex(), { roughness: 0.5, clearcoat: 0.35 });
      const m2 = mat(c2.getHex(), { roughness: 0.5, clearcoat: 0.35 });
      const shell = new THREE.Mesh(hairShell(0.198, (az, el) => {
        const a = Math.abs(az);
        return a < 0.95 && el < 0.8 - 0.75 * Math.pow(a / 0.95, 0.85);
      }), m1);
      shell.scale.set(1.04, 1.05, 1.02);
      this.head.add(shell);
      const g1: THREE.BufferGeometry[] = [], g2: THREE.BufferGeometry[] = [];
      const puff = (x: number, y: number, z: number, r: number, k: number) => {
        const g = new THREE.SphereGeometry(r, 28, 20); g.translate(x, y, z); (k ? g2 : g1).push(g);
      };
      // crown
      puff(0, 0.15, -0.03, 0.13, 0); puff(-0.11, 0.12, 0.0, 0.11, 1); puff(0.11, 0.12, 0.0, 0.11, 1);
      puff(-0.07, 0.13, 0.08, 0.085, 0); puff(0.07, 0.13, 0.08, 0.085, 0); puff(0, 0.1, -0.12, 0.13, 1);
      for (const s of [-1, 1]) {
        // sides, framing the cheeks
        puff(s * 0.17, 0.03, 0.05, 0.095, 1); puff(s * 0.19, -0.07, 0.03, 0.1, 0);
        // the big mass falling to the shoulders, widening as it goes
        puff(s * 0.2, -0.17, -0.02, 0.11, 1); puff(s * 0.22, -0.28, -0.04, 0.115, 0); puff(s * 0.21, -0.38, -0.07, 0.1, 1);
        puff(s * 0.12, -0.12, -0.12, 0.12, 0); puff(s * 0.13, -0.3, -0.12, 0.12, 1);
        puff(s * 0.17, 0.08, -0.1, 0.11, 0);
      }
      puff(0, -0.18, -0.14, 0.13, 1); puff(0, -0.33, -0.13, 0.12, 0);
      this.head.add(new THREE.Mesh(mergeGeometries(g1), m1), new THREE.Mesh(mergeGeometries(g2), m2));
    }

    // ---- arms ----
    for (const [g, s] of [[this.armL, 1], [this.armR, -1]] as const) {
      g.position.set(s * 0.19, 1.15, 0);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.066, 0.14, 14), shirt);
      sleeve.position.y = -0.04;
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.34, 4, 10), skin);
      arm.position.y = -0.23;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), skin);
      hand.position.y = -0.45; hand.scale.set(0.85, 1.1, 0.7);
      g.add(sleeve, arm, hand);
      this.body.add(g);
    }

    // ---- legs + chunky high-top rocket sneakers ----
    for (const [g, s] of [[this.legL, 1], [this.legR, -1]] as const) {
      g.position.set(s * 0.085, 0.74, 0);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.46, 4, 10), skin);
      leg.position.y = -0.3;
      const sneaker = new THREE.Group();
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.1, 4, 14), shoeUpper);
      upper.rotation.x = Math.PI / 2; upper.position.set(0, 0.035, 0.03); upper.scale.set(1.05, 1, 0.9);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.062, 0.08, 14), shoeUpper);
      collar.position.set(0, 0.08, -0.01);
      const soleM = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.12, 4, 14), sole);
      soleM.rotation.x = Math.PI / 2; soleM.position.set(0, -0.012, 0.03); soleM.scale.set(1.08, 1, 0.42);
      const glow = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.12, 4, 14), glowSole);
      glow.rotation.x = Math.PI / 2; glow.position.set(0, 0.006, 0.03); glow.scale.set(1.09, 1.01, 0.12);
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.04, 0.06, 12, 1, true), chrome);
      nozzle.material.side = THREE.DoubleSide;
      nozzle.position.set(0, -0.05, -0.03);
      sneaker.add(upper, collar, soleM, glow, nozzle);
      sneaker.position.y = -0.64;
      const flame = new THREE.Group();
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: L.flame[0], transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
      outer.rotation.x = Math.PI; outer.position.y = -0.15;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.17, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: L.flame[1], transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
      inner.rotation.x = Math.PI; inner.position.y = -0.085;
      flame.add(outer, inner);
      flame.position.set(0, -0.08, -0.03);
      sneaker.add(flame);
      this.flames.push(flame);
      const shortLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.084, 0.16, 14), shorts);
      shortLeg.position.y = -0.06;
      g.add(leg, shortLeg, sneaker);
      this.body.add(g);
    }
    this.body.position.y = 0.04;
    this.flameLight.color.set(L.flame[0]);
    this.root.add(this.flameLight);
    this.root.traverse((o) => { o.frustumCulled = false; });
  }

  private badgeGeo(kind: 'bolt' | 'heart' | 'none') {
    const s = new THREE.Shape();
    if (kind === 'bolt') {
      s.moveTo(0.2, 1); s.lineTo(-0.5, -0.05); s.lineTo(0, -0.05); s.lineTo(-0.25, -1); s.lineTo(0.55, 0.15); s.lineTo(0.05, 0.15); s.closePath();
    } else {
      s.moveTo(0, -0.8);
      s.bezierCurveTo(-1.1, 0, -0.6, 1, 0, 0.45);
      s.bezierCurveTo(0.6, 1, 1.1, 0, 0, -0.8);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 });
    g.center();
    return g;
  }

  setPalette(_id: string) { /* kids keep their own outfits */ }

  play(name: Pose, _fade = 0.15) {
    if (this.pose === name) return;
    this.pose = name; this.poseT = 0;
  }
  busy(name: Pose) { return this.pose === name && this.poseT < (DUR[name] ?? 0); }
  kick(amount: number) { this.squashV -= amount; }

  update(dt: number) {
    this.time += dt; this.poseT += dt;
    const t = this.time, p = this.pose, mila = this.look.style === 'wavy';
    // target joint angles for this pose
    const T = { aLz: 0.15, aRz: -0.15, aLx: 0, aRx: 0, lLz: 0, lRz: 0, lLx: 0, lRx: 0, by: 0 };
    const sw = Math.sin(t * 2.2);
    switch (p) {
      case 'idle':
        T.aLz = 0.15 + sw * 0.05; T.aRz = -0.15 - sw * 0.05; T.by = Math.sin(t * 2.6) * 0.01;
        if (mila && this.splits) {
          // full splits on the cloud, arms up in a V, bobbing her head
          T.lLz = 1.5; T.lRz = -1.5; T.aLz = 2.5 + Math.sin(t * 3) * 0.08; T.aRz = -2.5 - Math.sin(t * 3) * 0.08; T.by = -0.63;
        } else if (mila) { T.lLz = 0.06 + Math.max(0, Math.sin(t * 1.3)) * 0.1; T.aLz += 0.2; T.aRz -= 0.2; }
        else { T.aLz = 0.12; T.aRz = -0.12; T.lRz = -0.08; } // Keira: cool and still, weight on one leg
        break;
      case 'crouch': T.aLx = 0.6; T.aRx = 0.6; T.lLx = -0.4; T.lRx = -0.4; T.by = -0.08; break;
      case 'jump': T.aLz = 2.5; T.aRz = -2.5; T.lLx = 0.4; T.lRx = -0.3; break;
      case 'boost':
        if (mila) { T.aLz = 2.7; T.aRz = -2.7; T.lLz = 1.35; T.lRz = -1.35; }     // the splits!
        else { T.aRx = -2.6; T.aRz = -0.2; T.aLz = 0.9; T.lLx = 0.25; T.lRx = 0.05; } // Keira points like she's casting a spell
        break;
      case 'fall': T.aLz = 1.7 + Math.sin(t * 16) * 0.35; T.aRz = -1.7 - Math.sin(t * 16 + 1) * 0.35; T.lLx = Math.sin(t * 12) * 0.4; T.lRx = -Math.sin(t * 12) * 0.4; break;
      case 'land': T.aLz = 0.7; T.aRz = -0.7; T.lLx = -0.2; T.lRx = -0.2; break;
      case 'wave': T.aRz = -2.6 + Math.sin(t * 10) * 0.35; T.aLz = 0.15; break;
      case 'cheer': { const pump = Math.abs(Math.sin(t * 7)); T.aLz = 2.2 + pump * 0.5; T.aRz = -2.2 - pump * 0.5; T.by = pump * 0.08; break; }
      case 'flip': T.aLz = 2.8; T.aRz = -2.8; T.lLx = -1.2; T.lRx = -1.2; if (mila) { T.lLz = 0.9; T.lRz = -0.9; T.lLx = 0; T.lRx = 0; } break;
    }
    const k = Math.min(1, dt * 14);
    for (const key of Object.keys(T) as (keyof typeof T)[]) this.j[key] += (T[key] - this.j[key]) * k;
    const j = this.j;
    this.armL.rotation.set(j.aLx, 0, j.aLz);
    this.armR.rotation.set(j.aRx, 0, j.aRz);
    this.legL.rotation.set(j.lLx, 0, j.lLz);
    this.legR.rotation.set(j.lRx, 0, j.lRz);
    this.body.position.y = 0.04 + j.by;
    this.head.rotation.set(p === 'idle' && !mila ? 0.04 : Math.sin(t * 1.3) * 0.05, Math.sin(t * 0.9) * 0.15, mila ? Math.sin(t * 3) * 0.1 : 0);

    // blink every few seconds
    const blink = (t % 3.7) < 0.12 ? 0.1 : 1;
    for (const e of this.blinkers) e.scale.y = blink;

    // squash & stretch
    const ks = 260, damp = 14;
    this.squashV += (-ks * this.squash - damp * this.squashV) * dt;
    this.squash += this.squashV * dt;
    const sq = THREE.MathUtils.clamp(this.squash, -0.4, 0.55);
    this.squashG.scale.set(1 - sq * 0.4, 1 + sq, 1 - sq * 0.4);

    // flips: Keira somersaults, Mila cartwheels
    let flipX = 0, flipZ = 0;
    if (p === 'flip' && this.poseT < 0.7) {
      const a = (this.poseT / 0.7) * Math.PI * 2;
      if (mila) flipZ = a; else flipX = a;
    }
    if (this.cartwheel > 0) { flipZ += (1 - this.cartwheel) * Math.PI * 2; this.cartwheel = Math.max(0, this.cartwheel - dt / 0.6); }
    // spin around the middle of the body
    this.squashG.position.y = 0;
    this.body.rotation.set(flipX, 0, flipZ);
    this.body.position.y += 0; // pivot near the hips is fine for a cartoon
    this.root.rotation.set(this.spin, this.twirl, -this.lean * 0.3);

    // flames
    const on = this.showRockets && this.thrust > 0.03;
    const f = THREE.MathUtils.clamp(this.thrust, 0, 1.3);
    for (const fl of this.flames) {
      fl.visible = on;
      const flick = 0.8 + Math.random() * 0.45;
      fl.scale.set(0.7 + f * 0.5, Math.max(0.001, f * 1.8 * flick), 0.7 + f * 0.5);
    }
    this.flameLight.intensity = on ? f * 5 : 0;
    this.thrust = Math.max(0, this.thrust - dt * 2.2);
  }
}

// Keira's owl, who flies along beside her.
export function makeOwl(): THREE.Group {
  const g = new THREE.Group();
  const brown = mat(0x8a5a33, { roughness: 0.6 });
  const cream = mat(0xf5e6c8, { roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), brown);
  body.scale.set(1, 1.15, 0.9);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), cream);
  belly.position.set(0, -0.03, 0.07); belly.scale.set(1, 1.1, 0.6);
  g.add(body, belly);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    eye.position.set(s * 0.06, 0.07, 0.12);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1a1020 }));
    pupil.position.set(s * 0.06, 0.07, 0.165);
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 6), brown);
    tuft.position.set(s * 0.09, 0.19, 0); tuft.rotation.z = -s * 0.4;
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), brown);
    wing.scale.set(0.35, 0.9, 0.7); wing.position.set(s * 0.15, 0, 0);
    wing.name = s < 0 ? 'wingL' : 'wingR';
    g.add(eye, pupil, tuft, wing);
  }
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 6), mat(0xffb31a));
  beak.rotation.x = Math.PI / 2 + 0.6; beak.position.set(0, 0.02, 0.15);
  g.add(beak);
  return g;
}
