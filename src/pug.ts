// George the pug: super lazy, tongue always out. Built from simple shapes like the
// girls, with the same interface the game drives (pose, thrust, squash, flames).
import * as THREE from 'three';
import type { Pose } from './bob';

const mat = (c: number, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) =>
  new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.6, metalness: 0, clearcoat: 0.15, ...extra });

const DUR: Partial<Record<Pose, number>> = { flip: 0.7, land: 0.35, crouch: 0.16 };

export class Pug {
  readonly look = { name: 'George' };
  root = new THREE.Group();
  squashG = new THREE.Group();
  dog = new THREE.Group();     // pivots around the belly so he can roll onto his back
  head = new THREE.Group();
  tongue = new THREE.Group();
  tail = new THREE.Group();
  ears: THREE.Object3D[] = [];
  legs: THREE.Group[] = [];
  flames: THREE.Group[] = [];
  lids: THREE.Object3D[] = [];
  flameLight = new THREE.PointLight(0xffa040, 0, 3, 2);
  pose: Pose = 'idle';
  poseT = 0;
  squash = 0; squashV = 0;
  thrust = 0; lean = 0; spin = 0; twirl = 0; idle = true; showRockets = true; time = Math.random() * 5;
  cartwheel = 0;
  napping = true;       // on the title cloud he sleeps belly-up
  private roll = Math.PI; private legA = 0;

  constructor() { this.build(); }

  private build() {
    const fawn = mat(0xd9ab72);
    const fawnLight = mat(0xeccb98);
    const black = mat(0x2a2220, { roughness: 0.5, clearcoat: 0.3 });
    const nose = mat(0x111111, { roughness: 0.25, clearcoat: 1 });
    const pink = mat(0xff7a96, { roughness: 0.35, clearcoat: 0.8 });
    const eyeM = mat(0x1a1210, { roughness: 0.05, clearcoat: 1 });
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const shoe = mat(0xff8a1a, { roughness: 0.35, clearcoat: 1 });
    const sole = mat(0xffffff, { roughness: 0.3, clearcoat: 1 });
    const collar = mat(0x2f8bff, { roughness: 0.4, clearcoat: 0.8 });
    const gold = mat(0xffd23f, { metalness: 0.9, roughness: 0.2 });

    this.root.add(this.squashG);
    this.squashG.add(this.dog);
    this.dog.position.y = 0.32;
    const o = -0.32; // children are laid out from the feet, then shifted to the pivot

    // chunky barrel body
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 18), fawn);
    body.scale.set(1.05, 0.9, 1.3); body.position.set(0, 0.3 + o, -0.02);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 14), fawnLight);
    belly.scale.set(0.95, 0.75, 1.2); belly.position.set(0, 0.25 + o, 0.02);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.025, 8, 24), collar);
    band.position.set(0, 0.42 + o, 0.2); band.rotation.x = 1.2;
    const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 16), gold);
    tag.rotation.x = Math.PI / 2 - 0.3; tag.position.set(0, 0.33 + o, 0.3);
    this.dog.add(body, belly, band, tag);

    // curly tail
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.024, 8, 18, Math.PI * 1.6), fawn);
    this.tail.add(curl);
    this.tail.position.set(0, 0.48 + o, -0.28); this.tail.rotation.set(0.4, Math.PI / 2, 0);
    this.dog.add(this.tail);

    // head: big round skull, black squashed muzzle, wrinkles, droopy lids, tongue out
    this.head.position.set(0, 0.55 + o, 0.24);
    this.dog.add(this.head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 28, 20), fawn);
    skull.scale.set(1.12, 0.98, 0.95);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), black);
    muzzle.position.set(0, -0.05, 0.14); muzzle.scale.set(1.35, 0.85, 0.75);
    const nz = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), nose);
    nz.position.set(0, -0.01, 0.215); nz.scale.set(1.4, 0.8, 0.8);
    this.head.add(skull, muzzle, nz);
    for (let i = 0; i < 2; i++) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.07 - i * 0.012, 0.009, 6, 18, Math.PI * 0.8), mat(0xb9884f));
      w.position.set(0, 0.05 + i * 0.035, 0.168 - i * 0.012); w.rotation.z = Math.PI * 0.1;
      this.head.add(w);
    }
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), eyeM);
      eye.position.set(s * 0.085, 0.035, 0.158);
      const hl = new THREE.Mesh(new THREE.CircleGeometry(0.011, 10), white);
      hl.position.set(s * 0.085 + 0.016, 0.055, 0.2065);
      // heavy lazy eyelid covering the top of the eye
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), fawn);
      lid.position.copy(eye.position); lid.rotation.x = 0.5;
      this.lids.push(lid);
      this.head.add(eye, hl, lid);
      // floppy black ears
      const ear = new THREE.Group();
      const flap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), black);
      flap.scale.set(0.9, 1, 0.35); flap.position.y = -0.05;
      ear.add(flap);
      ear.position.set(s * 0.15, 0.13, 0.02); ear.rotation.set(0.2, 0, s * 0.9);
      this.ears.push(ear);
      this.head.add(ear);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), black);
      cheek.position.set(s * 0.055, -0.085, 0.13); cheek.scale.set(1, 0.7, 0.8);
      this.head.add(cheek);
    }
    // the tongue: always out, hanging off to one side
    const tg = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.07, 4, 10), pink);
    tg.scale.set(1.25, 1, 0.45); tg.position.y = -0.05;
    const groove = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.06, 0.01), mat(0xd44f6c));
    groove.position.set(0, -0.045, 0.015);
    this.tongue.add(tg, groove);
    this.tongue.position.set(0.03, -0.12, 0.18); this.tongue.rotation.set(0.35, 0, 0.25);
    this.head.add(this.tongue);

    // four stubby legs in little orange rocket sneakers
    for (const [x, z] of [[-0.12, 0.16], [0.12, 0.16], [-0.12, -0.17], [0.12, -0.17]]) {
      const g = new THREE.Group();
      g.position.set(x, 0.24 + o, z);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.12, 4, 10), fawn);
      leg.position.y = -0.1;
      const sn = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.05, 4, 12), shoe);
      sn.rotation.x = Math.PI / 2; sn.position.set(0, -0.2, 0.02); sn.scale.set(1.1, 1, 0.9);
      const so = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.025, 14), sole);
      so.position.set(0, -0.235, 0.02); so.scale.z = 1.4;
      const fl = new THREE.Group();
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.24, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xff8a1a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
      outer.rotation.x = Math.PI; outer.position.y = -0.12;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.13, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
      inner.rotation.x = Math.PI; inner.position.y = -0.065;
      fl.add(outer, inner); fl.position.y = -0.25;
      g.add(leg, sn, so, fl);
      this.flames.push(fl);
      this.legs.push(g);
      this.dog.add(g);
    }
    this.root.scale.setScalar(1.05);
    this.root.add(this.flameLight);
    this.root.traverse((ob) => { ob.frustumCulled = false; });
  }

  setPalette(_id: string) { /* George only has the one coat */ }
  play(name: Pose, _fade = 0.15) { if (this.pose === name) return; this.pose = name; this.poseT = 0; }
  busy(name: Pose) { return this.pose === name && this.poseT < (DUR[name] ?? 0); }
  kick(amount: number) { this.squashV -= amount; }

  update(dt: number) {
    this.time += dt; this.poseT += dt;
    const t = this.time, p = this.pose;
    // too lazy to stay upright: naps belly-up on the cloud, and boosts lying on his back
    const lazy = p === 'idle' && this.napping;
    const snooze = lazy || (p === 'boost' && this.poseT < 0.9);   // boosts in his sleep
    const wantRoll = 0;
    this.roll += (wantRoll - this.roll) * Math.min(1, dt * (lazy ? 7 : 5));
    let legTarget = 0;
    if (p === 'jump' || p === 'fall') legTarget = 0.5 + Math.sin(t * 14) * 0.25;
    if (p === 'crouch') legTarget = -0.3;
    if (p === 'boost' || lazy) legTarget = 1.3;   // sprawled flat like a rug (a pug 'sploot')
    this.legA += (legTarget - this.legA) * Math.min(1, dt * 10);
    const kickAir = lazy ? Math.sin(t * 2) * 0.05 : 0;   // dreamy little twitches
    this.legs.forEach((g, i) => {
      g.rotation.x = (i < 2 ? -1 : 1) * this.legA + (i % 2 ? kickAir : -kickAir);
    });
    // breathing / snoring
    const breathe = lazy ? Math.sin(t * 2.2) * 0.03 : 0;
    this.dog.scale.set(1 + breathe, 1 + breathe, 1);
    this.dog.rotation.set(0, 0, this.roll);
    this.dog.position.y = 0.32 + (lazy ? -0.15 : 0);
    // flip
    let flipX = 0;
    if (p === 'flip' && this.poseT < 0.7) flipX = -(this.poseT / 0.7) * Math.PI * 2;
    if (this.cartwheel > 0) { flipX -= (1 - this.cartwheel) * Math.PI * 2; this.cartwheel = Math.max(0, this.cartwheel - dt / 0.6); }
    this.squashG.rotation.x = flipX;
    this.squashG.position.y = 0;
    // floppy bits
    const wob = Math.sin(t * (lazy ? 2 : 9));
    this.tongue.rotation.set(0.35 + wob * 0.12, 0, 0.25 + Math.sin(t * 5) * 0.08);
    this.tongue.scale.y = lazy ? 1.3 : 1 + Math.abs(wob) * 0.15;
    this.ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (0.9 + (p === 'fall' || p === 'jump' ? 0.5 : 0) + wob * 0.1); });
    this.tail.rotation.z = Math.sin(t * (lazy ? 1 : 12)) * 0.3;
    // napping he keeps one lazy eye half open to check on the girls; in play both eyes are open
    this.lids.forEach((l, i) => { l.rotation.x = (snooze ? (i ? 0.6 : -0.45) : -0.6) + ((t % 4) < 0.15 ? 1.2 : 0); });
    if (lazy) this.head.rotation.set(0.2, 0.15, 0.3 + Math.sin(t * 0.6) * 0.05);   // chin down, head lolling
    else this.head.rotation.set(Math.sin(t * 1.3) * 0.06, Math.sin(t * 0.9) * 0.15, 0);

    // squash & stretch
    const ks = 260, damp = 14;
    this.squashV += (-ks * this.squash - damp * this.squashV) * dt;
    this.squash += this.squashV * dt;
    const sq = THREE.MathUtils.clamp(this.squash, -0.4, 0.55);
    this.squashG.scale.set(1 - sq * 0.4, 1 + sq, 1 - sq * 0.4);
    this.root.rotation.set(this.spin, this.twirl, -this.lean * 0.3);

    const on = this.showRockets && this.thrust > 0.03;
    const f = THREE.MathUtils.clamp(this.thrust, 0, 1.3);
    for (const fl of this.flames) {
      fl.visible = on;
      fl.scale.set(0.7 + f * 0.5, Math.max(0.001, f * 1.8 * (0.8 + Math.random() * 0.45)), 0.7 + f * 0.5);
    }
    this.flameLight.intensity = on ? f * 5 : 0;
    this.thrust = Math.max(0, this.thrust - dt * 2.2);
  }
}
