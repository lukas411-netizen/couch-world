import { SOLO } from './solo';
import { EXTRA } from './looks';
// Up to No Good: the weird, mysterious world around the climb. Stand-in set pieces built in
// code until the art studio's models arrive: floating monoliths with glowing runes, drifting
// jellyfish, lantern wisps, and a huge pale moon with an eye that follows you.
import * as THREE from 'three';
import { makeThing } from './stuff';
import { giantSpring, dustClump, giantCoin, thread, seamEye, lostPencil, lostCard, toyBrick, lostSock, popcorn, bigButton, frameSlat } from './couch';

const stone = new THREE.MeshStandardMaterial({ color: 0x2a2836, roughness: 0.9, metalness: 0.05 });
const runeM = new THREE.MeshBasicMaterial({ color: 0x5fffe0 });
const bellM = new THREE.MeshPhysicalMaterial({ color: 0xb48cff, transparent: true, opacity: 0.45, roughness: 0.1, emissive: 0x6a3cff, emissiveIntensity: 0.6, depthWrite: false, side: THREE.DoubleSide });
const tentM = new THREE.MeshBasicMaterial({ color: 0xd6b8ff, transparent: true, opacity: 0.5, depthWrite: false });
const wispM = new THREE.MeshBasicMaterial({ color: 0xffc66b, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
const haloM = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false });

export function monolith(): THREE.Group {
  const g = new THREE.Group();
  const h = 3 + Math.random() * 4;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(1.1, h, 0.5), stone);
  g.add(slab);
  // a column of runes down the face
  for (let i = 0; i < 5; i++) {
    const r = new THREE.Mesh(i % 2 ? new THREE.TorusGeometry(0.12, 0.025, 4, 12, Math.PI * 1.3) : new THREE.BoxGeometry(0.05, 0.26, 0.02), runeM);
    r.position.set((Math.random() - 0.5) * 0.3, h * 0.35 - i * h * 0.17, 0.26);
    r.rotation.z = Math.random() * 3;
    g.add(r);
  }
  // crumbling chunks orbiting underneath
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15 + Math.random() * 0.2, 0), stone);
    c.position.set((Math.random() - 0.5) * 1.4, -h / 2 - 0.4 - Math.random() * 1.2, (Math.random() - 0.5) * 0.6);
    g.add(c);
  }
  g.rotation.z = (Math.random() - 0.5) * 0.4;
  return g;
}

export function jellyfish(): THREE.Group {
  const g = new THREE.Group();
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.8, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), bellM);
  bell.name = 'bell';
  g.add(bell);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 8; k++) pts.push(new THREE.Vector3(Math.cos(a) * 0.5 + Math.sin(k + i) * 0.1, -k * 0.35, Math.sin(a) * 0.5));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.025, 4), tentM));
  }
  return g;
}

export function wisp(): THREE.Group {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), wispM));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), haloM));
  return g;
}

// A door standing on nothing, warm light leaking round its edges
const frameM = new THREE.MeshStandardMaterial({ color: 0x3a2c2a, roughness: 0.8 });
const doorM = new THREE.MeshStandardMaterial({ color: 0x5a3a2e, roughness: 0.7 });
const leakM = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
const knobM = new THREE.MeshStandardMaterial({ color: 0xd8b060, metalness: 0.8, roughness: 0.3 });
export function door(): THREE.Group {
  const g = new THREE.Group();
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.1), leakM); glow.position.z = -0.02;
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.4), new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.z = -0.05;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.0, 0.08), doorM); slab.name = 'slab';
  slab.geometry.translate(0.5, 0, 0); slab.position.x = -0.5; slab.rotation.y = -0.18;   // ajar
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), knobM); knob.position.set(0.85, 0, 0.07); slab.add(knob);
  for (const [w, h, x, y] of [[0.12, 2.3, -0.6, 0], [0.12, 2.3, 0.6, 0], [1.32, 0.14, 0, 1.08]] as const) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), frameM); f.position.set(x, y, 0); g.add(f);
  }
  // a little floating step of rock under it
  const step = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), stone); step.scale.set(1.6, 0.35, 0.8); step.position.y = -1.25;
  void halo;
  g.add(glow, slab, step);
  return g;
}

// A broken run of stairs going up to nowhere
export function stairs(): THREE.Group {
  const g = new THREE.Group();
  const n = 5 + Math.floor(Math.random() * 4);
  for (let i = 0; i < n; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 0.5), stone);
    st.position.set(i * 0.5 + (Math.random() - 0.5) * 0.08, i * 0.4 + (i > n - 3 ? (i - n + 3) * 0.25 : 0), 0);
    st.rotation.z = (Math.random() - 0.5) * (i > n - 3 ? 0.4 : 0.06);
    g.add(st);
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), runeM); lamp.position.set((n - 1) * 0.5, (n - 1) * 0.4 + 0.5, 0); g.add(lamp);
  return g;
}

// The sky whale: a huge, slow silhouette far behind everything, dotted with lights
const whaleM = new THREE.MeshBasicMaterial({ color: 0x050208, transparent: true, opacity: 0.45, depthWrite: false });
export function whale(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(4, 24, 14), whaleM); body.scale.set(2.6, 0.8, 0.6);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.5, 3), whaleM); tail.rotation.z = Math.PI / 2; tail.position.x = -12; tail.scale.z = 0.2; tail.name = 'tail';
  const fin = new THREE.Mesh(new THREE.ConeGeometry(1.2, 3.4, 3), whaleM); fin.position.set(2, -3, 0); fin.rotation.z = -2.4; fin.scale.z = 0.2; fin.name = 'fin';
  const dotM = new THREE.MeshBasicMaterial({ color: 0xffd8a0, transparent: true, opacity: 0.35, depthWrite: false });
  for (let i = 0; i < 14; i++) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.18, 8), dotM); d.position.set(-8 + i * 1.2, -1.2 + Math.sin(i * 0.9) * 0.6, 2.6); g.add(d); }
  g.add(body, tail, fin);
  g.traverse((o) => { o.renderOrder = -9; const mm = (o as THREE.Mesh).material as THREE.Material | undefined; if (mm) (mm as any).fog = false; });
  return g;
}

export function makeEyeMoon(): THREE.Group {
  const g = new THREE.Group();
  // hazy and a little see-through, so it reads as far away behind the sky's murk
  const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 48, 32), new THREE.MeshBasicMaterial({ color: 0xb9b4c8, transparent: true, opacity: 0.55, depthWrite: false, fog: false }));
  g.add(moon);
  const eye = new THREE.Group(); eye.name = 'eye';
  const iris = new THREE.Mesh(new THREE.CircleGeometry(3.2, 48), new THREE.MeshBasicMaterial({ color: 0x6a2a3e, transparent: true, opacity: 0.6, depthWrite: false, fog: false }));
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(1.4, 40), new THREE.MeshBasicMaterial({ color: 0x1a1020, transparent: true, opacity: 0.7, depthWrite: false, fog: false }));
  pupil.position.z = 0.01; pupil.scale.x = 0.45;   // a slit, like a cat
  iris.position.z = 0;
  eye.add(iris, pupil);
  eye.position.z = 9.05;
  g.add(eye);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(15, 48), new THREE.MeshBasicMaterial({ color: 0xcfc4ff, transparent: true, opacity: 0.05, depthWrite: false, fog: false }));
  halo.position.z = -1;
  g.add(halo);
  return g;
}

interface Piece { obj: THREE.Object3D; vx: number; vy: number; spin: number; kind: string; t: number; seen?: boolean }
/** Background things: flat, soft and greyed toward the haze, no shine, so they never read as the bright, solid, lit
 *  things in front that you land on or pick up. Materials are swapped for plain Lambert copies (cached), the fog does
 *  the rest (main.ts sets a nearer fog in the standalone). */
const farMats = new Map<THREE.Material, THREE.Material>();
const grey = new THREE.Color(0x6a5a66);
export function farAway(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const src = m.material as THREE.Material & { color?: THREE.Color; opacity?: number; transparent?: boolean; blending?: THREE.Blending };
    let f = farMats.get(src);
    if (!f) {
      const c = (src.color ?? new THREE.Color(0x888888)).clone().lerp(grey, 0.45).multiplyScalar(0.62);
      f = src.blending === THREE.AdditiveBlending
        ? new THREE.MeshBasicMaterial({ color: c.multiplyScalar(0.5), transparent: true, opacity: (src.opacity ?? 1) * 0.5, blending: THREE.AdditiveBlending, depthWrite: false })
        : new THREE.MeshLambertMaterial({ color: c, transparent: !!src.transparent, opacity: src.opacity ?? 1, depthWrite: !src.transparent });
      farMats.set(src, f);
    }
    m.material = f;
  });
}
/** The library book Grandpa borrowed in 1974 and dropped down the hole. It is The Book of Weird Things: the pages
 *  the girls keep finding fell out of it. It is far too far back to reach, and it is not coming home yet. */
export function overdueBook() {
  const g = makeThing('book', 'normal', 0, 0, 2.2, 0).group;
  g.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) (m as any).fog = false; });
  const halo = new THREE.Mesh(new THREE.CircleGeometry(1.9, 32), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  halo.position.z = -0.6; g.add(halo);
  return g;
}

export class WeirdScenery {
  pieces: Piece[] = [];
  nextY = 4;
  stare = 0;                 // set by the game: the Eye opening to sweep its gaze
  private stareS = 0;
  onSpot?: (id: string) => void;   // tells the Book of Weird Things what drifted past
  whaleObj?: THREE.Group; whaleNext = 60;
  constructor(public scene: THREE.Object3D) {
    // inside the couch there is no moon: the Eye looks in through a rip in the fabric wall,
    // and the rip is only there while it is looking
    scene.add(this.eye); }
  eye = seamEye();
  private slatY = 14; private slatN = 0;
  private eyeSide = 1; private eyeY = 0;
  private bookNext = 150;
  /** round 7: what this floor has far back (kind -> weight), and how thickly (1 = as before, smaller = more) */
  mix: Record<string, number> | null = null; every = 1;    // metres: where the overdue book next drifts past

  reset() {
    if (this.whaleObj) { this.scene.remove(this.whaleObj); this.whaleObj = undefined; }
    this.whaleNext = 40 + Math.random() * 40;
    for (const p of this.pieces) this.scene.remove(p.obj);
    this.pieces = []; this.nextY = 2; this.slatY = 14; this.slatN = 0; this.bookNext = 150 + Math.random() * 60;
  }

  spawn(y: number, metres: number) {
    // down inside the couch: huge springs, crumbs, lost coins, threads, drifting dust,
    // and, higher up, things that shouldn't be here at all (a door, stairs)
    if (!SOLO && metres >= this.bookNext) {
      this.bookNext = metres + 320 + Math.random() * 160;
      const b = overdueBook(), sd = Math.random() < 0.5 ? -1 : 1;
      b.scale.setScalar(2.4); b.position.set(sd * (2.2 + Math.random() * 1.6), y, -13); b.rotation.set(0.25, sd * -0.35, sd * 0.2);
      this.pieces.push({ obj: b, vx: 0, vy: 0, spin: 0, kind: 'overdue', t: Math.random() * 6 }); this.scene.add(b);
    }
    const r = Math.random();
    const high = metres > 100;
    // springs belong to The Springs; the lost things thin out the deeper you go
    const springy = metres > 130 && metres < 420;
    let kind = high && r < 0.07 ? 'door' : high && r < 0.13 ? 'stairs'
      : r < (springy ? 0.5 : 0.2) ? 'spring' : r < 0.58 ? 'jelly' : r < 0.66 ? 'pencil' : r < 0.72 ? 'card' : r < 0.79 ? 'brick' : r < 0.85 ? 'sock'
      : r < 0.9 ? 'popcorn' : r < 0.94 ? 'button' : r < 0.97 ? 'coin' : 'thread';
    // Luke 2026-12-01: nothing far back may look like something you can land on or pick up. The giant coin read as a
    // penny and the far popcorn as a kernel seat, so the standalone swaps them for a pencil and a button.
    if (SOLO && (kind === 'door' || kind === 'stairs')) kind = r < 0.1 ? 'card' : 'jelly';   // leftovers from the old eerie world
    if (SOLO && kind === 'coin') kind = 'pencil';
    if (SOLO && kind === 'popcorn') kind = 'sock';
    if (SOLO && this.mix) { let tot = 0; for (const k in this.mix) tot += this.mix[k]; let pick = Math.random() * tot; for (const k in this.mix) { pick -= this.mix[k]; if (pick <= 0) { kind = k; break; } } }
    // Luke 2026-12-07: no giant background buttons or cheese puffs: the only button is the red one you pick up, the only puff the one you keep
    if (SOLO && (kind === 'button' || kind === 'puff' || kind === 'coin')) kind = 'thread';
    const make: Record<string, () => THREE.Object3D> = { spring: giantSpring, jelly: dustClump, pencil: lostPencil, card: lostCard, brick: toyBrick, sock: lostSock, popcorn, button: bigButton, coin: giantCoin, thread, door, stairs, ...EXTRA };
    const obj = make[kind]();
    if (['jelly', 'pencil', 'door', 'stairs'].includes(kind)) this.onSpot?.(kind);
    if (!SOLO && Math.random() < 0.3) { const w = wisp(); w.position.set((Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 3), y + 4, -3 - Math.random() * 6); this.pieces.push({ obj: w, vx: (Math.random() - 0.5) * 0.4, vy: 0, spin: 0, kind: 'wisp', t: Math.random() * 6 }); this.scene.add(w); this.onSpot?.('wisp'); }
    const side = Math.random() < 0.5 ? -1 : 1;
    const z = SOLO ? -17 - Math.random() * 12 : -14 - Math.random() * 20;
    obj.position.set(side * (4 + Math.random() * Math.abs(z) * 0.45), y, z);
    if (SOLO) farAway(obj);
    if (kind === 'door' || kind === 'stairs') obj.rotation.y = (Math.random() - 0.5) * 0.6 - side * 0.3;
    this.pieces.push({ obj, vx: 0, vy: kind === 'jelly' ? 0.35 : kind === 'puff' ? 0.12 : 0, spin: ['brick', 'card', 'button', 'popcorn'].includes(kind) ? (Math.random() - 0.5) * 0.12 : 0, kind, t: Math.random() * 6 });
    this.scene.add(obj);
  }

  update(dt: number, camY: number, metres: number, time: number, lookX: number) {
    while (this.slatY < camY + 40) {
      const sd = (this.slatN++ % 2) ? 1 : -1, sl = frameSlat(sd);
      sl.position.set(sd * (2.5 + Math.random() * 3), this.slatY, -22); this.scene.add(sl);
      // a level board far back read as a seat: in the standalone the frame boards slope steeply and sit deep in the haze
      if (SOLO) { sl.rotation.z = sd * -(0.42 + Math.random() * 0.2); sl.position.z = -27; farAway(sl); }
      this.pieces.push({ obj: sl, vx: 0, vy: 0, spin: 0, kind: 'slat', t: 0 });
      this.slatY += 20 + Math.random() * 10;
    }
    while (this.nextY < camY + 30) {
      this.spawn(this.nextY + 10, metres);
      this.nextY += (6 + Math.random() * 6) * (SOLO ? this.every : 1);
    }
    this.pieces = this.pieces.filter((p) => {
      if (p.obj.position.y < camY - (p.kind === 'slat' ? 60 : 40)) { this.scene.remove(p.obj); return false; }
      p.t += dt;
      p.obj.position.x += p.vx * dt;
      p.obj.position.y += p.vy * dt;
      p.obj.rotation.y += p.spin * dt;
      if (p.kind === 'jelly') {
        // dust clumps drift slowly upward, turning over
        p.vy = 0.25; p.obj.rotation.z += dt * 0.1; p.obj.rotation.x += dt * 0.07;
      }
      if (p.kind === 'overdue') {
        p.obj.rotation.z += Math.sin(p.t * 0.5) * dt * 0.03; p.obj.position.y += Math.sin(p.t * 0.8) * dt * 0.12;
        if (!p.seen && Math.abs(p.obj.position.y - camY) < 5) { p.seen = true; this.onSpot?.('overdue'); }
      }
      if (p.kind === 'wisp') { p.obj.position.y += Math.sin(p.t * 1.5) * 0.004; p.obj.scale.setScalar(0.8 + Math.sin(p.t * 3) * 0.2); }
      return true;
    });
    // now and then, high up, a sky whale glides past far behind everything
    if (metres > 500 && !this.whaleObj) {
      this.whaleNext -= dt;
      if (this.whaleNext <= 0) { this.whaleObj = whale(); this.whaleObj.scale.setScalar(0.9); this.whaleObj.position.set(-40, camY + 4, -46.5); this.scene.add(this.whaleObj); this.onSpot?.('whale'); }
    }
    if (this.whaleObj) {
      const w = this.whaleObj;
      w.position.x += dt * 2.2; w.position.y += (camY + 6 - w.position.y) * Math.min(1, dt * 0.2);
      w.getObjectByName('tail')!.rotation.y = Math.sin(time * 0.8) * 0.4;
      w.getObjectByName('fin')!.rotation.x = Math.sin(time * 0.6) * 0.3;
      if (w.position.x > 45) { this.scene.remove(w); this.whaleObj = undefined; this.whaleNext = 70 + Math.random() * 60; }
    }
    // The Eye in the Seam. Asleep: no rip at all. When it wakes, the fabric tears open
    // high on one side, the eye opens, watches you, then the seam closes again.
    if (this.stare > 0 && this.stareS < 0.01) { this.eyeSide = Math.random() < 0.5 ? -1 : 1; this.eyeY = camY; }
    this.stareS += (this.stare - this.stareS) * Math.min(1, dt * (this.stare > this.stareS ? 2.2 : 3.5));
    const st = this.stareS < 0.004 ? 0 : this.stareS;
    this.eye.position.set(this.eyeSide * 4.2, camY + 12.5 - (camY - this.eyeY) * 0.35, -43);
    this.eye.rotation.z = this.eyeSide * -0.12;
    const blink = st > 0.9 && (time % 2.7) < 0.12 ? 0.35 : 1;
    this.eye.userData.setOpen(st * blink + (blink < 1 ? 0.3 : 0), THREE.MathUtils.clamp((lookX - this.eye.position.x * 0.3) * 0.35, -1, 1), -0.8);
  }
}
