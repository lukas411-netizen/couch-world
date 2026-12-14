// The Up to No Good cast (Keira, Mila, George) as rigged GLBs from the 3D art studio.
// Same interface the game drives for Bob and the code-built stand-ins.
//
// Model contract (from the studio): feet at origin, facing +Z, metres; top node carries
// extras.height_m (true height); bone Root = squash; Flame_* bones scale the jet cones
// (rest 1, ~0.001 off); Eye_L / Eye_R blink by scale-y; clips idle crouch jump boost fall
// land wave flip cheer, plus splits + cartwheel (Mila) and nap (George).
import * as THREE from 'three';
import { makeLimiter, makeShoulders } from './limits';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { unpackModel } from './unpack';
import { TUNE, poseDadOn, poseDadOff, type PoseDid } from './tuning';
import type { Pose } from './bob';
import { Puppet, PUP_HIP, pupZero, pupAir, pupStand, pupKick, pupFlail } from './puppet';

// One shared scale for the whole cast, so Mila stays shorter than Keira and George
// stays pug-sized: Keira (1.314 m) becomes 1.6 game units, like the stand-ins.
export const CAST_SCALE = 1.6 / 1.314;
/** the flail after a fork or spoon launch: how long (s), how fast the arms go round (rad/s), how far she rocks over (rad) */
/** how silly Dad looks in the air (0 = as tidy as everybody else) */
// round 17 (Luke: "it looks like he's throwing it over his shoulder. lets get it into his mouth"): the hand comes across to his mouth
/** how far the can tips at the top of a swig (radians; the top goes back toward his mouth) */
const CAN_TIP = -1.15;
const SIP_TURN = -0.45;   // he turns his head a little toward the can as he drinks (and the can turns with it), so it reads from the front
const CAN_TIP_PIC = [-1.75, 0];   // 2026-12-06 (Luke: "nobody drinks pop out of a can sideways"): tipped straight forward toward his mouth, bottom up, the way people drink
const SIP = [-0.651, 0.368, -0.392, -1.061, 0.114, 0.8, 0, 0, 0];
const SIP_PIC = [-0.861, 0.254, 0.032, -2.073, 0.393, 0.25, 1.42, -0.881, 0.332];   // 2026-12-06 refit with human joint limits on (limits.ts) and the can tipped forward: top at his lips, bottom up
/** round 18: Dad no longer tips over onto his back mid-climb (it made him hard to follow); flip to bring it back */
const BACKFLOP = false;
/** 2026-12-06 Meshy Dad sat on a cushion: hips pushed back into the seat and down into it a little (model metres) */
const SEAT_BACK = -0.16, SEAT_SINK = -0.04;
export const DAD_WOBBLE = 0.2;   // round 13 (Luke: "a bit too extreme"): was 1, then 0.62. Round 18 (Luke: "make dad's movement more like lulus"): 0.2, a trace of jiggle on Lulu's own jump
export const FLAIL = { dur: 0.95, speed: 17, roll: 0.45 };
const ONCE = ['crouch', 'jump', 'land', 'flip', 'cartwheel', 'wave'];
const loader = new GLTFLoader();
{ const d = new DRACOLoader(); d.setDecoderPath('draco/'); d.setDecoderConfig({ type: 'wasm' }); loader.setDRACOLoader(d); }   // the built windshield game ships Dad Draco-packed (scripts/pack-glb.mjs); the decoder only loads if a packed model comes in

export class CastHero {
  root = new THREE.Group();
  nodes: Record<string, THREE.Object3D> = {};
  mixer!: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction> = {};
  flames: THREE.Object3D[] = [];
  eyes: THREE.Object3D[] = [];
  flameLight = new THREE.PointLight(0xff9a3c, 0, 4, 2);
  name = '';
  height = 1;
  /** 2026-12-06: the Meshy-rigged Dad (Luke's own model). Same bone names as before, plus Meshy's moves as clips:
   *  idle jump fall kick stomp hit sit drink doze kneel lost swing dodge pickup shrug. Sitting uses the sit clip. */
  meshy = false;
  /** 2026-12-06 (Luke: the picture Dad "is leaning back too much" in the air): tip the climb Dad forward this far (radians) while he flies */
  static AIR_FWD = 0.16;
  static HEAD_S = 0.85;
  pose: Pose = 'idle';
  private clip = 'idle';     // the clip actually playing (idle may become splits or nap)

  squash = 0; squashV = 0;
  thrust = 0; lean = 0; spin = 0; twirl = 0; idle = true; showRockets = true; time = Math.random() * 5;
  cartwheel = 0;     // set to 1 by the game: plays the cartwheel clip once
  cartDir = 1;       // +1 wheels to the right (as animated), -1 mirrors it to wheel left
  model?: THREE.Object3D;
  private baseY = 0; private punched = false;   // where the model sits when nothing is moving it (Keira stands a little taller)
  splits = false;    // Mila on the title cloud
  napping = false;   // George on the title cloud
  // Air pose, layered over the clips while bouncing: the game feeds vertical speed and the
  // body answers like a real jump (reach up on take-off, tuck at the top, reach down and
  // float the arms on the way down, fold into the cushion on landing).
  airVy: number | null = null;
  private airW = 0; private landT = 9; private a = { arm: 1.2, armX: 0, elbow: 0, thigh: 0, knee: 0, splay: 0, spine: 0, head: 0 };
  private q = new THREE.Quaternion(); private e = new THREE.Euler();
  private hipY0: number | null = null; private hipWrote = NaN;
  landed() { this.landT = 0; }
  /** round 13: put down for good (sat back in a seat): no tip, roll or air pose left over */
  settle() { this.dadPitch = 0; this.dadRoll = 0; this.dadVy = 0; this.airW = 0; this.airVy = null; this.spin = 0; }
  soft = false;                    // gentle bouncing on the title couch: small, loose versions of the air poses
  crouchOv: number | null = null;  // set by the title bounce: how deep in the cushion she is (0..1), instead of the landing timer
  /** 0..1: how folded into the cushion she is right now */
  get crouch() { return this.landT < 0.055 ? this.landT / 0.055 : Math.exp(-(this.landT - 0.055) * 10); }

  static async load(url: string): Promise<CastHero> {
    const bin = atob(url.slice(url.indexOf(',') + 1));
    const buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    const gltf = await loader.parseAsync(buf.buffer, './');
    unpackModel(gltf.scene);
    const h = new CastHero();
    h.setup(gltf.scene, gltf.animations);
    return h;
  }

  private setup(scene: THREE.Object3D, anims: THREE.AnimationClip[]) {
    scene.traverse((o) => {
      if (o.name) { this.nodes[o.name] = o; if ((o as any).isBone) this.restQ[o.name] = o.quaternion.clone(); }
      if (/^Flame_/.test(o.name) && (o as any).isBone) this.flames.push(o);
      if (/^Eye_[LR]$/.test(o.name)) this.eyes.push(o);
      if (o.userData?.height_m) { this.height = Number(o.userData.height_m); this.name = o.name; }
      if ((o as THREE.Mesh).isMesh) o.frustumCulled = false;
    });
    scene.scale.setScalar(CAST_SCALE); this.model = scene;
    this.root.userData.studio = { kind: 'who', id: this.name };   // the Studio's "tap it in the game"
    this.root.add(scene);
    this.flameLight.position.set(0, 0.1, 0);
    this.root.add(this.flameLight);
    this.mixer = new THREE.AnimationMixer(scene);
    for (const c of anims) {
      const a = this.mixer.clipAction(c);
      if (ONCE.includes(c.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
      this.actions[c.name] = a;
    }
    this.actions.idle?.play();
    this.meshy = !!this.nodes.Spine1; if (this.nodes.Hips) this.hipY0 = this.nodes.Hips.position.y;
    if (this.meshy && this.actions.jumpopen) { this.actions.skydive = this.actions.fall; this.actions.hop = this.actions.jump; this.actions.jump = this.actions.fall = this.actions.jumpopen; }   // Meshy's Fall1 is a face-down skydive: in the air he uses the jump clip, held
    if (this.name === 'Dad' && !this.meshy) this.slimUnderSleeves();
    if (this.nodes.Dad && this.nodes.Dad_pic) this.addEyeShine();
    // Luke 2026-12-06: "rig this guy up so he can't do things that humans can't do": human joint limits, applied last every frame
    if (this.nodes.Dad) { this.limiter = makeLimiter(this.nodes, this.model!); this.shoulders = makeShoulders(this.nodes); }
    // Luke 2026-12-06: the back of his shirt as it was, but its tail must not show under him on the couch: the model carries a
    // 'tuck' morph (the back of the tail lifted) that is on only while he sits
    scene.traverse((o: any) => { if (o.isMesh && o.morphTargetDictionary?.tuck !== undefined) this.tuckMesh = o; });
    if (this.nodes.Dad) scene.traverse((o: any) => { if (o.isSkinnedMesh && !this.contactMesh) this.contactMesh = o; });
    if (this.contactMesh) this.contactSetup(this.contactMesh);
    // Luke 2026-12-06 ("dad's head looks so much bigger than mom's ... like a bobblehead"): his head at 85%, picked from the line-up
    if (this.nodes.Dad_pic && this.nodes.Head) this.nodes.Head.scale.setScalar(+(new URLSearchParams(location.search).get('head') ?? CastHero.HEAD_S));
  }
  // ---- CONTACT (Luke 2026-12-06: "how do we stop that from happening at the root ... we've tackled floaty stuff several times").
  // Scenes used to place Dad with a typed-in height, which is only right for one pose; when the pose changed he hung in the
  // air (or sank). Now a scene says WHAT he is resting on and how high it is, and Dad measures his own skin every frame (the
  // soles of his socks, or his seat and the backs of his thighs) and moves so that part sits exactly on it.
  contactMesh: THREE.SkinnedMesh | null = null;
  private cSamples: Record<'feet' | 'seat', number[]> = { feet: [], seat: [] };
  private contactSetup(m: THREE.SkinnedMesh) {
    const g = m.geometry, sk = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), P = g.getAttribute('position'), names = m.skeleton.bones.map((b) => b.name);
    const want = { feet: new Set(['Foot_L', 'Foot_R']), seat: new Set(['Hips', 'UpperLeg_L', 'UpperLeg_R']) };
    const pick: Record<'feet' | 'seat', number[]> = { feet: [], seat: [] };
    for (let i = 0; i < P.count; i++) {
      let best = -1, bw = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; best = sk.getComponent(i, k); } }
      const n = names[best]; if (bw < 0.5) continue;
      const y = P.getY(i);
      if (want.feet.has(n) && y < 0.06) pick.feet.push(i);                    // the soles
      else if (want.seat.has(n) && y > 0.7 && y < 1.08) pick.seat.push(i);    // bum and the top half of the thighs
    }
    for (const k of ['feet', 'seat'] as const) { const a = pick[k], step = Math.max(1, Math.floor(a.length / 260)); this.cSamples[k] = a.filter((_, j) => j % step === 0); }
  }
  private cv = new THREE.Vector3();
  /** the lowest point of his feet or seat right now, in world height (call after his root is placed) */
  lowest(kind: 'feet' | 'seat'): number {
    const m = this.contactMesh; if (!m) return NaN;
    this.root.updateMatrixWorld(true); m.skeleton.update();
    let lo = Infinity;
    for (const i of this.cSamples[kind]) { m.getVertexPosition(i, this.cv); this.cv.applyMatrix4(m.matrixWorld); if (this.cv.y < lo) lo = this.cv.y; }
    return lo;
  }
  /** rest his feet or his seat on a surface at world height y: moves his root up or down by however far off it he is.
   *  Returns the move. Call every frame while he rests on something, after the scene places him. */
  contact(kind: 'feet' | 'seat', y: number) {
    if ((window as any).__nocontact) return 0;
    const lo = this.lowest(kind); if (!isFinite(lo)) return 0;
    const d = y - lo; this.root.position.y += d; this.root.updateMatrixWorld(true); return d;
  }

  /** Luke 2026-12-06: "put the same white pupil in his eyes that the others have". The picture Dad's eyes are painted on, so a
   *  small white dot rides each Eye bone (blinks with it), up and to the viewer's left of the painted pupil like the family's. */
  private addEyeShine() {
    const dad = this.nodes.Dad; if (!dad) return;
    this.model?.updateMatrixWorld(true);
    const kw = dad.getWorldScale(new THREE.Vector3()).x, mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const geo = new THREE.SphereGeometry(1, 10, 8);
    for (const e of this.eyes) {
      const w = e.getWorldPosition(new THREE.Vector3()), ew = e.getWorldScale(new THREE.Vector3()).x;
      // sculpt units (1.956 m tall model): pupil centre is ~0.018 above the Eye joint, its face 0.006 in front
      const S = CastHero.SHINE, t = w.clone().add(new THREE.Vector3(w.x < 0 ? S[0] : S[4], S[1], S[2]).multiplyScalar(kw));
      const m = new THREE.Mesh(geo, mat); m.name = 'eyeshine'; m.frustumCulled = false;
      e.add(m); m.position.copy(e.worldToLocal(t)); m.scale.setScalar(S[3] * kw / ew);
    }
  }
  limiter: ReturnType<typeof makeLimiter> | null = null;
  shoulders: ReturnType<typeof makeShoulders> | null = null;
  tuckMesh: THREE.Mesh | null = null;
  static SHINE = [-0.002, 0.014, 0.012, 0.0045, -0.009];   // x (viewer's left eye), up, out, radius, x (right eye)

  /** round 18 (Luke: "Dad's shirt has holes in the armpits when he lifts it"). The holes were his bare upper arms coming
   *  through the sleeves when the shoulder turns right over. The part of the arm that is always inside a sleeve is drawn
   *  thinner (pulled in toward the bone), so the sleeve has room to move round it. Forearms and hands are untouched. */
  private slimUnderSleeves() {
    const m = this.root.getObjectByName('Dad_arms') as THREE.SkinnedMesh | undefined; if (!m?.isSkinnedMesh) return;
    const g = m.geometry, pos = g.attributes.position as THREE.BufferAttribute, si = g.attributes.skinIndex as THREE.BufferAttribute, sw = g.attributes.skinWeight as THREE.BufferAttribute;
    const bones = m.skeleton.bones, inv = m.skeleton.boneInverses, bind = (i: number) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(inv[i]).invert());
    const idx = (n: string) => bones.findIndex((b) => b.name === n);
    const toBind = m.bindMatrix, fromBind = m.bindMatrixInverse, v = new THREE.Vector3(), ax = new THREE.Vector3(), d = new THREE.Vector3();
    for (const sd of ['L', 'R']) {
      const iu = idx('UpperArm_' + sd), il = idx('LowerArm_' + sd); if (iu < 0 || il < 0) continue;
      const a = bind(iu), b = bind(il), len = a.distanceTo(b); ax.subVectors(b, a).normalize();
      for (let i = 0; i < pos.count; i++) {
        let wu = 0, wl = 0; for (let k = 0; k < 4; k++) { const bi = si.getComponent(i, k), w = sw.getComponent(i, k); if (bi === iu) wu += w; else if (bi === il) wl += w; }
        if (wu + wl < 0.5) continue;                       // a hand, or the other arm
        v.fromBufferAttribute(pos, i).applyMatrix4(toBind);
        const t = d.subVectors(v, a).dot(ax) / len;        // 0 at the shoulder .. 1 at the elbow
        if (t > 0.92) continue;
        const keep = t < 0.7 ? 0.5 : 0.5 + 0.5 * (t - 0.7) / 0.22;   // half as thick, easing back to full just above the elbow
        d.subVectors(v, a); const along = d.dot(ax); d.addScaledVector(ax, -along).multiplyScalar(keep).addScaledVector(ax, along).add(a);
        d.applyMatrix4(fromBind); pos.setXYZ(i, d.x, d.y, d.z);
      }
    }
    pos.needsUpdate = true; g.computeVertexNormals();
    // the same for his legs inside his jeans (a bare knee showed through when it bent right up)
    const lm = this.root.getObjectByName('Dad_skin') as THREE.SkinnedMesh | undefined; if (!lm?.isSkinnedMesh) return;
    const lg = lm.geometry, lp = lg.attributes.position as THREE.BufferAttribute, lsi = lg.attributes.skinIndex as THREE.BufferAttribute, lsw = lg.attributes.skinWeight as THREE.BufferAttribute;
    const lb = lm.skeleton.bones, linv = lm.skeleton.boneInverses, lbind = (i: number) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(linv[i]).invert()), li = (n: string) => lb.findIndex((b) => b.name === n);
    for (const sd of ['L', 'R']) {
      const iu = li('UpperLeg_' + sd), il = li('LowerLeg_' + sd), ift = li('Foot_' + sd); if (iu < 0 || il < 0 || ift < 0) continue;
      const hip = lbind(iu), knee = lbind(il), foot = lbind(ift);
      for (let i = 0; i < lp.count; i++) {
        let wu = 0, wl = 0; for (let k = 0; k < 4; k++) { const bi = lsi.getComponent(i, k), w = lsw.getComponent(i, k); if (bi === iu) wu += w; else if (bi === il) wl += w; }
        if (wu + wl < 0.5 && wu < 0.05) continue;
        v.fromBufferAttribute(lp, i).applyMatrix4(lm.bindMatrix);
        const [p0, p1] = wu >= wl ? [hip, knee] : [knee, foot]; ax.subVectors(p1, p0).normalize();
        d.subVectors(v, p0); const along = d.dot(ax);
        // round 20 (Luke: "holes in his pants on the backside"): thinner still up by the hip, where his jeans fold when he bends right over
        const keep = wu >= wl ? 0.3 + 0.3 * Math.min(1, Math.max(0, along / p0.distanceTo(p1))) : 0.6;
        d.addScaledVector(ax, -along).multiplyScalar(keep).addScaledVector(ax, along < 0 ? along * 0.3 : along).add(p0);   // and the very top of the leg tucks down out of his waistband
        d.applyMatrix4(lm.bindMatrixInverse); lp.setXYZ(i, d.x, d.y, d.z);
      }
    }
    lp.needsUpdate = true; lg.computeVertexNormals();
  }

  setPalette(_id: string) { /* the cast keeps their own outfits */ }

  // Mila's sunglasses, fixed to her head bone so they follow every animation.
  // (Until the art studio bakes them into her model.)
  addSunglasses() {
    const head = this.nodes.Head;
    if (!head || head.getObjectByName('shades')) return;
    const g = new THREE.Group(); g.name = 'shades';
    const W = 0.058, H = 0.042, r = 0.014;
    const shape = (w: number, h: number, rr: number) => {
      const sh = new THREE.Shape();
      sh.moveTo(-w / 2 + rr, -h / 2); sh.lineTo(w / 2 - rr, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + rr);
      sh.lineTo(w / 2, h / 2 - rr * 0.4); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - rr, h / 2);
      sh.lineTo(-w / 2 + rr, h / 2); sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - rr * 0.4);
      sh.lineTo(-w / 2, -h / 2 + rr); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + rr, -h / 2);
      return sh;
    };
    const frameM = new THREE.MeshPhysicalMaterial({ color: 0xff5f9e, roughness: 0.35, clearcoat: 1 });
    const lensM = new THREE.MeshPhysicalMaterial({ color: 0x1a1030, roughness: 0.05, metalness: 0.2, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6, sheen: 0.5, sheenColor: new THREE.Color(0xb48cff) });
    const frameG = new THREE.ExtrudeGeometry(shape(W + 0.012, H + 0.012, r + 0.004), { depth: 0.006, bevelEnabled: false });
    const lensG = new THREE.ExtrudeGeometry(shape(W, H, r), { depth: 0.004, bevelEnabled: false });
    for (const sx of [-1, 1]) {
      const f = new THREE.Mesh(frameG, frameM); f.position.set(sx * 0.036, 0.052, 0.108); f.scale.x = sx;
      const l = new THREE.Mesh(lensG, lensM); l.position.set(sx * 0.036, 0.052, 0.112); l.scale.x = sx;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.007, 0.1), frameM); arm.position.set(sx * 0.071, 0.058, 0.062); arm.rotation.y = sx * 0.12;
      g.add(f, l, arm);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.006, 0.005), frameM); bridge.position.set(0, 0.064, 0.112);
    g.add(bridge);
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.frustumCulled = false; });
    head.add(g);
  }

  /** Their builds, set on the bones every frame: Keira thin with long legs, Mila a compact gymnast. */
  private build() {
    const n = this.nodes, set = (b: string, x: number, y: number, z: number) => { n[b]?.scale.set(x, y, z); };
    if (this.name === 'Keira') {
      for (const sd of ['L', 'R']) { set('UpperLeg_' + sd, 0.88, 1.12, 0.88); set('Foot_' + sd, 1 / 0.88, 1 / 1.12, 1 / 0.88); set('UpperArm_' + sd, 0.9, 1.05, 0.9); set('Hand_' + sd, 1 / 0.9, 1 / 1.05, 1 / 0.9); }
      set('Spine', 0.93, 1, 0.93); set('Neck', 1 / 0.93, 1, 1 / 0.93);
      this.baseY = 0.57 * 0.12 * CAST_SCALE;
      if (this.model && !this.punched) this.model.position.y = this.baseY;
    } else if (this.name === 'Mila') {
      for (const sd of ['L', 'R']) { set('UpperLeg_' + sd, 1.1, 1, 1.1); set('Foot_' + sd, 1 / 1.1, 1, 1 / 1.1); }
      set('Chest', 1.08, 1, 1.05); set('Neck', 1 / 1.08, 1, 1 / 1.05);
    }
  }

  // ---- round 20: a hand-set pose (Dad going into and coming out of the crack, Lulu kneeling to look down the back).
  // The game gives the bones it wants and how strongly; it goes on last, over everything else. `tip` pitches the whole
  // body forward about its feet in its OWN frame (whichever way it is turned), which the couch entry needs.
  ov: Record<string, [number, number, number]> | null = null; ovW = 1;
  tip = 0;
  private ovOn: string[] | null = null; private restQ: Record<string, THREE.Quaternion> = {};
  /** every bone a held pose has hold of, back to how the model was made. Also run just before a new animation starts: the
   *  animation mixer remembers how each bone stood when a clip began and blends back toward that, so a clip that began
   *  while he was folded upside down kept turning him upside down long after the pose was let go. */
  private ovRest() { if (this.ovOn) for (const k of this.ovOn) { const b = this.nodes[k]; if (b) b.quaternion.copy(this.restQ[k] ?? (this.restQ[k] = new THREE.Quaternion())); } }
  private ovLayer() {
    const o = this.ov;
    if (!o) {
      // the pose has been let go: every bone it held goes back to how the model was made. (His hips are in no animation clip, so
      // without this he stayed however the pose left him: upside down from the waist, bouncing up the couch on his head.)
      if (this.ovOn) { this.ovRest(); this.ovOn = null; }
      return;
    }
    if (!this.ovOn) { this.ovOn = Object.keys(o); }
    for (const k in o) { const r = o[k]; this.bend(k, r[0], r[1], r[2], this.ovW); }
  }

  private bend(name: string, x: number, y: number, z: number, w: number) {
    const b = this.nodes[name]; if (!b) return;
    b.quaternion.slerp(this.q.setFromEuler(this.e.set(x, y, z)), w);
  }

  /** Meshy Dad in the air: Meshy's Jump with Arms Open held on its airborne part, face up to the camera. Going up = arms
   *  high, legs hanging (1.47 s); coming down = arms out, knees up (1.7 s). Nothing layered on top. */
  private meshyAir() {
    const on = this.airVy !== null && (this.pose === 'jump' || this.pose === 'fall' || this.pose === 'land'), a = this.actions.jump; if (!a) return;   // jump/fall both point at the held clip (setup)
    if (!on) { if (a.timeScale === 0) a.timeScale = 1; return; }
    if (this.clip !== 'jump' && this.clip !== 'fall') this.crossTo('jump', 0.1);
    a.timeScale = 0; a.time = THREE.MathUtils.mapLinear(THREE.MathUtils.clamp(this.airVy!, -9, 6), 6, -9, 1.47, 1.7);
  }
  private airLayer(dt: number) {
    this.landT += dt;
    const on = this.airVy !== null && (this.pose === 'jump' || this.pose === 'fall' || this.pose === 'land') && this.clip !== 'cartwheel';
    this.airW += ((on ? 1 : 0) - this.airW) * Math.min(1, dt * 12);
    const hips = this.nodes.Hips;
    if (hips) {
      if (this.hipY0 === null) this.hipY0 = hips.position.y;
      if (hips.position.y === this.hipWrote) hips.position.y = this.hipY0;   // no clip moved it: undo last frame's drop
      this.hipWrote = NaN;
    }
    // round 13: back on his feet (or his seat), Dad's tip and roll settle out. They used to freeze where they were when
    // the air ended, which left him hanging tilted in mid-air over the couch after a fall.
    if (this.airVy === null) { const d = Math.max(0, 1 - dt * 10); this.dadPitch *= d; this.dadRoll *= d; this.dadVy = 0; }
    if (this.airW < 0.01 || this.airVy === null) return;
    const u = THREE.MathUtils.clamp(this.airVy / 15.5, -1.3, 1.4);
    const cl = THREE.MathUtils.clamp, ss = (x: number) => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
    const r = ss((u - 0.15) / 0.55), f = ss((-u - 0.15) / 0.6), top = ss(1 - Math.abs(u) / 0.6);
    const c = this.crouchOv ?? this.crouch;
    // The camera looks straight at her, so the pose has to read as a silhouette:
    // going up = one long line, arms overhead; top = knees tucked up and out, arms wide;
    // coming down = arms floating up in a V, legs reaching; landing = folded, arms down.
    // Keira is exact: a pencil going up, a small neat tuck with level arms, feet together.
    // Mila is a gymnast: a snappy high tuck at the top, arms flung up, loose and springy coming down.
    // round 17: a cheese puff inside him, Dad goes up like he means it: straight, tidy, no wobble (steady 0..1)
    this.steadyW += (this.steady - this.steadyW) * Math.min(1, dt * 5);
    const neat = this.name === 'Keira' || this.name === 'Mom' || this.steadyW > 0.5;
    const flap = neat || this.name === 'Dad' ? 0 : Math.sin(this.time * 13) * 0.12 * f;
    const T = neat ? {
      arm: (2.95 * r + 2.55 * top + 0.7 * f) * (1 - c) + 0.3 * c,
      armX: 0.3 * c,
      elbow: 0.05 * top + 0.3 * c,
      thigh: (0.95 * top + 0.08 * f) * (1 - c) + 1.1 * c,
      knee: (1.7 * top + 0.12 * f) * (1 - c) + 1.95 * c,
      splay: 0.04 * top + 0.12 * c,
      spine: 0.08 * top + 0.3 * c,
      head: -0.22 * r + 0.2 * f - 0.1 * c,
    } : {
      arm: (2.6 * r + 2.25 * top + (2.3 + flap) * f) * (1 - c) + 0.5 * c,
      armX: (-0.25 * top - 0.15 * f) * (1 - c) + 0.55 * c,
      elbow: 0.2 * r + 0.25 * top + 0.4 * f + 0.45 * c,
      thigh: (1.15 * top + 0.3 * f) * (1 - c) + 1.3 * c,
      knee: (1.9 * top + 0.45 * f) * (1 - c) + 2.2 * c,
      splay: (0.16 * top + 0.12 * f) * (1 - c) + 0.3 * c,   // a tight gymnast's tuck at the top (no more splits)
      spine: 0.15 * top + 0.45 * c,
      head: -0.35 * r + 0.3 * f - 0.18 * c,
    };
    if (this.soft) {
      // just bouncing on the sofa: arms swing up as she rises and float down after her, knees
      // soft in the air and giving into the cushion, head following the bounce
      // (arm 0 = hanging straight down, 1.57 = level)
      const k = neat ? 1 : 1.35, sway = Math.sin(this.time * (neat ? 1.3 : 2.1)) * (neat ? 0.03 : 0.07);
      T.arm = 0.22 + ((0.2 * r + 0.55 * top + 0.3 * f) * k) * (1 - c) + 0.12 * c + sway;
      T.armX = (0.25 * r - 0.3 * f) * (1 - c) + 0.35 * c;        // arms swing forward going up, drift back coming down
      T.elbow = 0.35 + 0.25 * top + 0.35 * c;
      T.thigh = k * (0.4 * top + 0.12 * f) * (1 - c) + 0.85 * c;
      T.knee = k * (0.8 * top + 0.22 * f) * (1 - c) + 1.5 * c;
      T.splay = 0.05 + (neat ? 0 : 0.06 * top) + 0.24 * c;   // knees out as she sinks in, so the bend reads from the front
      T.spine = 0.03 * top + 0.14 * c;
      T.head = -0.12 * r + 0.1 * f + 0.06 * c;
    }
    const A = this.a, fast = Math.min(1, dt * (this.soft ? 14 : c > 0.3 ? 45 : 20)), slow = Math.min(1, dt * (this.soft ? 8 : c > 0.3 ? 35 : 13));   // arms trail the body
    A.thigh += (T.thigh - A.thigh) * fast; A.knee += (T.knee - A.knee) * fast; A.spine += (T.spine - A.spine) * fast; A.splay += (T.splay - A.splay) * fast;
    A.arm += (T.arm - A.arm) * slow; A.armX += (T.armX - A.armX) * slow; A.elbow += (T.elbow - A.elbow) * slow; A.head += (T.head - A.head) * slow;
    const w = this.airW;
    // Dad (Luke 2026-12-01: "more wobbly and flailing, a bit silly"): nothing he does is tidy. Arms windmill out of step,
    // elbows flap, knees go their own way, and his whole top half wobbles like a jelly on a plate. DAD_WOBBLE tunes it.
    const g = this.name === 'Dad' && !this.soft ? DAD_WOBBLE * (1 - c * 0.6) * (1 - this.steadyW) : 0, t = this.time;
    // round 10 (Luke: "he always appears to be leaning backwards... get him wobbling sideways and forwards too... laughing at
    // him not with him"): every bounce Dad goes a different wrong way. He is dragged up bent double with his legs left
    // behind, or tips over sideways with one leg stuck out, or goes belly first; at the top he hangs there floundering;
    // he comes down pedalling; and every take-off sets his whole body ringing like a jelly. The head arrives late.
    let legBack = 0, bendFwd = 0, pedal = 0, stick = 0, hd = 0;
    if (g > 0.02) {
      if (this.dadVy <= 0 && this.airVy > 5) { this.dadN++; this.dadSide = Math.random() < 0.7 ? -this.dadSide : this.dadSide; this.dadStyle = BACKFLOP && this.dadStyle !== 3 && this.dadN > 2 && Math.random() < 0.17 ? 3 : (this.dadStyle % 3 + 1 + (Math.random() < 0.3 ? 1 : 0)) % 3; this.dadRing = 0; }
      this.dadVy = this.airVy; this.dadRing += dt;
      const ring = Math.exp(-2.4 * this.dadRing), st = this.dadStyle, sd = this.dadSide;
      // round 11 (Luke: "maybe dad lands on his back or something the odd time"): style 3, about one bounce in six, he tips
      // over backwards at the top, comes down flat on his back with his legs in the air, and the cushion throws him up again
      const pT = st === 3 ? -0.3 * (top + f) + 0.1 * Math.sin(t * 3.1) : (st === 1 ? 0.12 * r : st === 2 ? 0.62 * r + 0.5 * top + 0.32 * f : 0.55 * r + 0.1 * top - 0.34 * f) + 0.14 * Math.sin(t * 3.1) + 0.18 * ring * Math.sin(this.dadRing * 12);
      const rT = st === 3 ? sd * (0.2 * r + 0.75 * top + 1.3 * f) + 0.1 * Math.sin(t * 4.3) : sd * (st === 1 ? 0.3 * r + 0.62 * top + 0.4 * f : 0.1 + 0.22 * top) + 0.16 * Math.sin(t * 4.3 + 1) + 0.2 * ring * Math.sin(this.dadRing * 10 + 1.3) * sd;
      const k = Math.min(1, dt * 9);
      const gg = st === 3 ? 1 - this.steadyW : g; this.dadPitch += (gg * pT * w - this.dadPitch) * k; this.dadRoll += (gg * rT * w - this.dadRoll) * k;
      legBack = st === 3 ? -(0.5 * top + 0.75 * f) * g : st === 1 ? 0 : (1.05 * r + 0.35 * top) * g; bendFwd = (st === 3 ? 0.25 * f : st === 1 ? 0.1 : 0.5 * r + 0.25 * top) * g; pedal = (st === 3 ? 0.55 : st === 0 ? 0.35 * f : 0.08 + 0.2 * f) * g;   // round 13: a big pedal only one bounce in three stick = st === 1 ? (0.5 * top + 0.4 * f + 0.25 * r) * g * sd : 0;
      hd = -this.dadRoll * 0.7;
    } else { this.dadPitch *= Math.max(0, 1 - dt * 12); this.dadRoll *= Math.max(0, 1 - dt * 12); this.dadVy = 0; }
    for (const [sd, s, tuck] of [['L', 1, 1], ['R', -1, neat ? 1 : 0.8]] as const) {
      const th = A.thigh * (c > 0.3 || this.soft ? 1 : tuck), kn = A.knee * (c > 0.3 || this.soft ? 1 : tuck);
      const ph = s > 0 ? 0 : 1.9;
      this.bend('UpperArm_' + sd, A.armX + g * 0.4 * Math.sin(t * 7.3 + ph), 0, s * (A.arm + g * (0.55 * Math.sin(t * 9.1 + ph) - 0.2)), w);
      this.bend('LowerArm_' + sd, -A.elbow * 0.5, 0, s * (A.elbow * 0.8 + g * 0.6 * (0.5 + 0.5 * Math.sin(t * 12.7 + ph * 1.3))), w);
      this.bend('Hand_' + sd, 0, 0, g * 0.5 * Math.sin(t * 15 + ph), w);
      this.bend('UpperLeg_' + sd, -th + legBack - (g * 0.22 + pedal * 0.55) * Math.sin(t * (5.2 + pedal * 4) + ph * 1.6), s * A.splay * 1.2, s * (A.splay + g * (0.22 + 0.12 * Math.sin(t * 6.1 + ph))) + (s * stick > 0 ? stick * 1.1 : stick * 0.15), w);
      this.bend('LowerLeg_' + sd, kn + legBack * 0.9 + (g * 0.25 + pedal * 0.45) * (0.5 + 0.5 * Math.sin(t * (6.3 + pedal * 4) + ph * 2)), 0, 0, w);
      this.bend('Foot_' + sd, 0.55 * r * (1 - c) - (kn - th) * c, 0, g * 0.2 * Math.sin(t * 7 + ph), w);
    }
    this.bend('Spine', A.spine + bendFwd, 0, g * 0.16 * Math.sin(t * 5.3) - hd * 0.4, w); this.bend('Chest', A.spine * 0.5 + bendFwd * 0.4, g * 0.12 * Math.sin(t * 4.1), g * 0.1 * Math.sin(t * 6.7 + 1), w);
    this.bend('Neck', 0, 0, hd * 0.5, w); this.bend('Head', (g > 0 ? A.head * 0.3 - bendFwd * 0.8 : A.head) + g * 0.12 * Math.sin(t * 8.9), g * 0.15 * Math.sin(t * 3.7), g * 0.2 * Math.sin(t * 6.1 + 2) + hd, w);
    // folded on the cushion: drop the hips so the feet stay planted
    if (hips && c > 0.01) { hips.position.y -= w * c * (0.29 * (1 - Math.cos(A.thigh)) + 0.28 * (1 - Math.cos(A.knee - A.thigh))); this.hipWrote = hips.position.y; }
  }

  // ---- the spin kick: one leg whips out level while the whole body turns on the spot ----
  kickT = 9; kickDur = 0.42; kickDir = 1; kickTurns = 1; private kickYaw = 0;
  spinKick(dir: number, turns = 1, dur = 0.42) { this.kickT = 0; this.kickDir = dir < 0 ? -1 : 1; this.kickTurns = turns; this.kickDur = dur; }
  private kickLayer(dt: number) {
    this.kickT += dt;
    const u = this.kickT / this.kickDur;
    if (u > 1.3) { this.kickYaw = 0; return; }
    const cl = THREE.MathUtils.clamp, ss = (x: number) => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
    const w = ss(u / 0.07) * (1 - ss((u - 0.85) / 0.45));   // the pose is on in a couple of frames
    const e = 1 - Math.pow(1 - cl(u, 0, 1), 2.2);   // the turn starts fast and eases out
    this.kickYaw = this.kickDir * this.kickTurns * Math.PI * 2 * (u >= 1 ? 0 : e);
    const snap = ss(u / 0.1);   // the leg is out almost at once, then holds through the turn
    // kicking leg (left) straight out to the side, the other knee tucked up tight
    this.bend('UpperLeg_L', -0.1, 0, 1.5 * snap, w); this.bend('LowerLeg_L', 0.05, 0, 0, w); this.bend('Foot_L', -0.5, 0, 0, w);
    this.bend('UpperLeg_R', -1.25, 0, -0.1, w); this.bend('LowerLeg_R', 2.0, 0, 0, w); this.bend('Foot_R', 0.4, 0, 0, w);
    // arms: one flung out for balance, one tucked in as a guard
    this.bend('UpperArm_L', 0.2, 0, 1.0, w); this.bend('LowerArm_L', -0.6, 0, 0.9, w);
    this.bend('UpperArm_R', 0, 0, -1.75, w); this.bend('LowerArm_R', 0, 0, -0.1, w);
    this.bend('Spine', 0.05, 0, -0.28, w); this.bend('Chest', 0, 0, -0.12, w); this.bend('Head', 0, 0, 0.2, w);
  }

  // ---- hanging on: both hands up on something that is pulling her along (a lost thing going home) ----
  hang = 0;          // the game holds this at 1 while she is being carried
  private hangW = 0;
  private hangLayer(dt: number) {
    this.hangW += (this.hang - this.hangW) * Math.min(1, dt * 14);
    const w = this.hangW; if (w < 0.01) return;
    const sw = Math.sin(this.time * 5.2) * 0.16, sw2 = Math.sin(this.time * 5.2 + 1.1) * 0.12, tr = -this.lean * 0.35;
    for (const [sd, s] of [['L', 1], ['R', -1]] as const) {
      this.bend('UpperArm_' + sd, 0.08, 0, s * 2.92, w); this.bend('LowerArm_' + sd, 0, 0, s * 0.14, w); this.bend('Hand_' + sd, 0, 0, 0, w);
      // legs trail behind and kick a little, like a kid on a rope swing
      this.bend('UpperLeg_' + sd, -0.12 + (s > 0 ? sw : sw2), 0, s * 0.05 + tr, w); this.bend('LowerLeg_' + sd, 0.35 + (s > 0 ? sw2 : sw) * 0.8, 0, 0, w); this.bend('Foot_' + sd, 0.5, 0, 0, w);
    }
    this.bend('Spine', -0.06, 0, tr * 0.4, w); this.bend('Chest', -0.05, 0, 0, w); this.bend('Head', -0.42, 0, 0, w);
  }

  // ---- Mila's power move. Playthrough round 4 (Luke: "Mila's punch becomes a sideways somersault kick"): she rolls once
  // sideways through the air, knees tucked, and comes out of it with one leg kicked straight out the way she is going.
  // (Still called flyPunch: the game calls it by that name.)
  punchT = 9; punchDur = 0.32; punchDir = 1; private punchW = 0; private punchRoll = 0;
  flyPunch(dir: number, dur = 0.32) { this.punchT = 0; this.punchDir = dir < 0 ? -1 : 1; this.punchDur = dur; }
  private punchLayer(dt: number) {
    this.punchT += dt;
    const u = this.punchT / this.punchDur;
    if (u > 1.5) { this.punchW = 0; this.punchRoll = 0; return; }
    const cl = THREE.MathUtils.clamp, ss = (x: number) => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
    const w = this.punchW = ss(u / 0.08) * (1 - ss((u - 1.0) / 0.45));
    const r = ss(u / 0.78); this.punchRoll = r * Math.PI * 2;            // one whole turn, fast in the middle
    const tuck = Math.sin(Math.PI * cl(u / 0.72, 0, 1)), out = ss((u - 0.5) / 0.28);   // knees in for the roll, then the kick
    const lead = this.punchDir > 0 ? 'L' : 'R', back = this.punchDir > 0 ? 'R' : 'L', s = this.punchDir > 0 ? 1 : -1;
    this.bend('UpperLeg_' + lead, -1.1 * tuck * (1 - out), 0, s * 1.5 * out, w); this.bend('LowerLeg_' + lead, 1.7 * tuck * (1 - out), 0, 0, w); this.bend('Foot_' + lead, -0.5 * out, 0, 0, w);
    this.bend('UpperLeg_' + back, -1.2 * tuck - 0.5 * out, 0, -s * 0.1, w); this.bend('LowerLeg_' + back, 1.9 * tuck + 1.2 * out, 0, 0, w); this.bend('Foot_' + back, 0.4, 0, 0, w);
    this.bend('UpperArm_' + lead, 0.3 * tuck, 0, s * (0.5 + 0.6 * out), w); this.bend('LowerArm_' + lead, -0.9 * tuck, 0, s * 0.4, w);
    this.bend('UpperArm_' + back, 0.3 * tuck, 0, -s * (0.6 + 1.0 * out), w); this.bend('LowerArm_' + back, -0.9 * tuck, 0, -s * 0.2, w);
    this.bend('Spine', 0.25 * tuck, 0, -s * 0.25 * out, w); this.bend('Chest', 0.12 * tuck, 0, -s * 0.1 * out, w); this.bend('Head', 0.2 * tuck, 0, s * 0.15 * out, w);
  }


  // ---- sitting on the couch (the standalone's title scene). 'dad' is sunk right into it: slid down, knees wide, head
  // tipped back a little, one arm along his leg and the other holding a can. 'mom' sits up straight and neat, hands in her lap.
  // 'kid' sits on the edge with her legs swinging (the story). The game puts the hips where the cushion is.
  seat: '' | 'dad' | 'mom' | 'kid' = '';
  sip = 0;            // 0..1: Dad's can hand comes up to his mouth
  /** round 18 (Luke: "he should hold the can upright so it doesn't spill"): Dad's can, in his right hand. Whatever his arm
   *  is doing, the can stands straight up; only a swig tips it, top toward his mouth. */
  can?: THREE.Object3D;
  private canLayer() {
    const can = this.can, par = can?.parent; if (!can || !par) return;
    this.root.updateWorldMatrix(true, true);
    const f = this.v3.set(0, 0, 1).applyQuaternion(this.root.getWorldQuaternion(this.q2)), yaw = Math.atan2(f.x, f.z);
    let tip = this.sip * (this.seat === 'dad' ? 1 : 0);
    if (this.meshy) { const hd = this.nodes.Head, hn = this.nodes.Hand_R; tip = 0; if (hd && hn) { const a = hd.getWorldPosition(this.v3).y, b = hn.getWorldPosition(new THREE.Vector3()).y; tip = THREE.MathUtils.smoothstep((b - a) / (this.height * CAST_SCALE), -0.2, -0.06); } }
    const want = this.q2.setFromEuler(this.nodes.Dad_pic ? this.e.set(CAN_TIP_PIC[0] * tip, yaw + SIP_TURN * tip, CAN_TIP_PIC[1] * tip, 'YXZ') : this.e.set(CAN_TIP * tip, yaw, 0, 'YXZ'));
    can.quaternion.copy(par.getWorldQuaternion(this.q)).invert().multiply(want);
  }
  private v3 = new THREE.Vector3(); private q2 = new THREE.Quaternion();
  /** how far into his seated shape (1 = sat). Luke 2026-12-06: he jumps out of the couch and folds into his seat on the way down */
  seatW = 1;
  lookAt = 0;         // head turn while seated, radians (+ = to her left, the viewer's right)
  eyeSide = 0; private eyeWas = 0; private eyeGap = 0;
  squashOv: number | null = null;
  eyeShut: number | null = null;   // hold the eyelids here (1 open .. 0.1 shut) instead of blinking
  private seatLayer() {
    const k = this.seat; if (!k) return;
    const br = Math.sin(this.time * 1.4) * 0.5 + 0.5, w = this.seatW;
    if (this.meshy) {
      // Luke 2026-12-06 ("the old code aint mixing with the new man"): Meshy's Sit and Drink does all of him. Only his hips
      // are moved, back into the cushion at standing height (the game puts that height on the seat)
      const hips = this.nodes.Hips; if (hips && this.hipY0 !== null) { hips.position.y = this.hipY0 + SEAT_SINK; hips.position.z = SEAT_BACK; this.hipWrote = hips.position.y; }
      return;
    }
    if (k === 'dad') {
      const s = this.sip;
      this.bend('Hips', -0.66, 0, 0, w);                    // slid right down and lying back into the cushion
      this.bend('Spine', 0.26 + br * 0.012, 0, 0, w); this.bend('Chest', 0.2, 0, 0, w);
      this.bend('Neck', 0.16, 0, 0, w); this.bend('Head', 0.06 + s * -0.3, this.lookAt + (this.nodes.Dad_pic ? SIP_TURN * s : 0), 0.07, w);
      this.bend('UpperLeg_L', -0.86, 0, 0.36, w); this.bend('LowerLeg_L', 1.42, 0, 0, w); this.bend('Foot_L', 0.1, 0.3, 0, w);
      this.bend('UpperLeg_R', -0.86, 0, -0.36, w); this.bend('LowerLeg_R', 1.42, 0, 0, w); this.bend('Foot_R', 0.1, -0.3, 0, w);
      // his left arm lies along the arm of the couch; his right hand holds the can on his knee, and comes up for a sip
      this.bend('UpperArm_L', -0.38, 0, 0.12, w); this.bend('LowerArm_L', -0.85, -0.5, 0, w); this.bend('Hand_L', 0, 0, 0, w);
      const S = (window as any).__sip ?? (this.nodes.Dad_pic ? SIP_PIC : SIP);
      this.bend('UpperArm_R', -0.5 + S[0] * s, S[1] * s, -0.2 + S[2] * s, w); this.bend('LowerArm_R', -0.75 + S[3] * s, S[4] * s, S[5] * s, w); this.bend('Hand_R', S[6] * s, S[7] * s, S[8] * s, w);
    } else if (k === 'mom') {
      this.bend('Hips', -0.06, 0, 0, w);
      this.bend('Spine', 0.03 + br * 0.015, 0, 0, w); this.bend('Chest', 0.0, 0, 0, w);
      this.bend('Neck', 0, 0, 0, w); this.bend('Head', -0.1, this.lookAt, Math.sin(this.time * 0.7) * 0.05, w);
      this.bend('UpperLeg_L', -1.5, -0.1, -0.03, w); this.bend('LowerLeg_L', 1.62, 0, 0, w); this.bend('Foot_L', -0.1, 0, 0, w);
      this.bend('UpperLeg_R', -1.5, 0.1, 0.03, w); this.bend('LowerLeg_R', 1.62, 0, 0, w); this.bend('Foot_R', -0.1, 0, 0, w);
      for (const [sd, sg] of [['L', 1], ['R', -1]] as const) {
        this.bend('UpperArm_' + sd, -0.42, 0, sg * 0.2, w); this.bend('LowerArm_' + sd, -1.0, sg * -0.75, 0, w); this.bend('Hand_' + sd, 0, 0, 0, w);
      }
    } else {
      const sw = Math.sin(this.time * 3.1) * 0.22;
      this.bend('Hips', -0.05, 0, 0, w); this.bend('Spine', 0.05, 0, 0, w); this.bend('Head', -0.05, this.lookAt, 0, w);
      this.bend('UpperLeg_L', -1.45, 0, 0, w); this.bend('LowerLeg_L', 1.3 + sw, 0, 0, w);
      this.bend('UpperLeg_R', -1.45, 0, 0, w); this.bend('LowerLeg_R', 1.3 - sw, 0, 0, w);
      // round 18 (Luke: Iris's "arm also clashes with dads"): hands in her lap, elbows in. They used to hang out wide, 30 cm either side of her
      for (const [sd, sg] of [['L', 1], ['R', -1]] as const) { this.bend('UpperArm_' + sd, -0.35, 0, sg * 0.1, w); this.bend('LowerArm_' + sd, -0.75, 0, sg * -0.55, w); this.bend('Hand_' + sd, 0, 0, 0, w); }
    }
  }

  // ---- Mom's twirl: arms flung wide, skirt out, two quick turns on the spot. Wider than a kick, and it lasts longer.
  twirlT = 9; twirlDur = 0.5; private twirlYaw = 0;
  twirlOut(dir: number, dur = 0.5) { this.twirlT = 0; this.twirlDur = dur; this.kickDir = dir < 0 ? -1 : 1; }
  private twirlLayer(dt: number) {
    this.twirlT += dt;
    const u = this.twirlT / this.twirlDur;
    if (u > 1.3) { this.twirlYaw = 0; return; }
    const cl = THREE.MathUtils.clamp, ss = (x: number) => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
    const w = ss(u / 0.08) * (1 - ss((u - 0.85) / 0.45));
    const e = 1 - Math.pow(1 - cl(u, 0, 1), 1.8);
    this.twirlYaw = this.kickDir * 2 * Math.PI * 2 * (u >= 1 ? 0 : e);
    for (const [sd, s] of [['L', 1], ['R', -1]] as const) {
      this.bend('UpperArm_' + sd, 0, 0, s * 1.5, w); this.bend('LowerArm_' + sd, 0, 0, s * 0.12, w);
      this.bend('UpperLeg_' + sd, s > 0 ? -0.1 : -0.55, 0, s * 0.06, w); this.bend('LowerLeg_' + sd, s > 0 ? 0.05 : 1.15, 0, 0, w); this.bend('Foot_' + sd, 0.6, 0, 0, w);
    }
    this.bend('Spine', -0.08, 0, 0, w); this.bend('Head', -0.18, 0, 0, w);
  }

  // ---- flung by the fork or the spoon (Luke 2026-12-01: "send you flailing a bit"): arms windmill, legs bicycle and the
  // whole body rocks over toward the way she is flying, then she gets herself back together on the way down.
  // FLAIL holds the numbers so the feel is easy to tune.
  flailT = 9; flailDur = 0.9; flailDir = 1; private flailRoll = 0;
  /** Dad is coming down flat on his back (main.ts plays the thump) */
  get flopped() { return this.dadStyle === 3 && Math.abs(this.dadRoll) > 0.8; }
  steady = 0; private steadyW = 0;
  private dadVy = 0; private dadN = 0; private dadSide = 1; private dadStyle = 0; private dadRing = 9; private dadPitch = 0; private dadRoll = 0;
  flailRollK = 1;   // round 13: the dive into the crack kicks the legs without rocking the body over
  flailOut(dir: number, dur = FLAIL.dur, roll = 1) { this.flailT = 0; this.flailDur = dur; this.flailDir = dir < 0 ? -1 : 1; this.flailRollK = roll; }
  private flailLayer(dt: number) {
    this.flailT += dt;
    const u = this.flailT / this.flailDur;
    if (u > 1.2) { this.flailRoll = 0; return; }
    const cl = THREE.MathUtils.clamp, ss = (x: number) => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
    const w = ss(u / 0.06) * (1 - ss((u - 0.7) / 0.45)), t = this.flailT, F = FLAIL.speed;
    for (const [sd, s] of [['L', 1], ['R', -1]] as const) {
      const ph = t * F + (s > 0 ? 0 : Math.PI);                      // the arms go round out of step, like a windmill
      this.bend('UpperArm_' + sd, 1.1 * Math.cos(ph), 0, s * (1.7 + 0.9 * Math.sin(ph)), w);
      this.bend('LowerArm_' + sd, -0.5 - 0.45 * Math.sin(ph * 1.3), 0, s * 0.3, w);
      const lg = t * F * 0.85 + (s > 0 ? 0 : Math.PI);               // legs pedal at nothing
      this.bend('UpperLeg_' + sd, -0.55 - 0.55 * Math.sin(lg), 0, s * 0.18, w);
      this.bend('LowerLeg_' + sd, 0.8 + 0.7 * (0.5 + 0.5 * Math.cos(lg)), 0, 0, w);
      this.bend('Foot_' + sd, 0.3, 0, 0, w);
    }
    this.bend('Spine', -0.15, 0, 0.12 * Math.sin(t * 9), w); this.bend('Head', -0.25 + 0.15 * Math.sin(t * 11), 0.2 * Math.sin(t * 7), 0, w);
    // the body rocks over the way she is flying and wobbles; it is all back to upright by the time she comes down
    this.flailRoll = -this.flailDir * (FLAIL.roll + 0.22 * Math.sin(t * 10)) * w * this.flailRollK;
  }

  // ---- round 19 (Luke: "pinch him flailing by the underpants as he's lifted"): held up off his feet by the back of his
  // waistband. He hangs side-on, tipped forward, folded a little at the middle, arms and legs going at nothing.
  dangle = 0;        // the game holds this at 1 while the hand has him
  dangleDir = 1;     // which way he faces while he hangs
  dangleTip = 0.75;  // how far he tips forward (the girls and Mom are held by the collar and hang nearly upright)
  private dangleW = 0;
  private dangleLayer(dt: number) {
    this.dangleW += (this.dangle - this.dangleW) * Math.min(1, dt * 12);
    const w = this.dangleW; if (w < 0.01) return;
    const t = this.time, F = 12;
    for (const [sd, s] of [['L', 1], ['R', -1]] as const) {
      const ph = t * F + (s > 0 ? 0 : 2.2);
      this.bend('UpperArm_' + sd, 0.9 * Math.cos(ph), 0, s * (1.5 + 0.8 * Math.sin(ph)), w);
      this.bend('LowerArm_' + sd, -0.5 - 0.4 * Math.sin(ph * 1.3), 0, s * 0.3, w);
      const lg = t * F * 0.8 + (s > 0 ? 0 : Math.PI);
      this.bend('UpperLeg_' + sd, -0.45 - 0.55 * Math.sin(lg), 0, s * 0.16, w);
      this.bend('LowerLeg_' + sd, 0.7 + 0.7 * (0.5 + 0.5 * Math.cos(lg)), 0, 0, w);
      this.bend('Foot_' + sd, 0.4, 0, 0, w);
    }
    this.bend('Spine', 0.3, 0, 0.08 * Math.sin(t * 7), w); this.bend('Chest', 0.2, 0, 0, w); this.bend('Head', -0.55 + 0.1 * Math.sin(t * 9), 0.25 * Math.sin(t * 5), 0, w);
  }

  // ---- Dad's cannonball: knees up, arms round them, and down he comes.
  tuck = 0;          // the game holds this at 1 while he is dropping
  private tuckW = 0;
  private tuckLayer(dt: number) {
    this.tuckW += (this.tuck - this.tuckW) * Math.min(1, dt * 18);
    const w = this.tuckW; if (w < 0.01) return;
    for (const [sd, s] of [['L', 1], ['R', -1]] as const) {
      this.bend('UpperLeg_' + sd, -1.75, 0, s * 0.16, w); this.bend('LowerLeg_' + sd, 2.2, 0, 0, w); this.bend('Foot_' + sd, 0.2, 0, 0, w);
      this.bend('UpperArm_' + sd, -1.0, 0, s * 0.5, w); this.bend('LowerArm_' + sd, -1.2, s * -0.6, 0, w);
    }
    this.bend('Spine', 0.4, 0, 0, w); this.bend('Chest', 0.25, 0, 0, w); this.bend('Head', 0.25, 0, 0, w);
  }

  // ---- round 17: Dad's four tap moves. move('rocket' | 'hat' | 'hike') plays once; flop is held at 1 by the game while
  // he is coming down flat. MV holds the pose numbers.
  moveK: '' | 'rocket' | 'hat' | 'hike' | 'upper' | 'horse' | 'kick' | 'toss' = ''; moveT = 9; moveDur = 0.6; moveDir = 1;
  private moveRoll = 0; private moveYaw = 0;   // round 18: the horse kick lays him over sideways; the uppercut turns him once
  flop = 0; flopDir = 1; private flopW = 0;
  move(k: 'rocket' | 'hat' | 'hike' | 'upper' | 'horse' | 'kick' | 'toss', dur: number, dir = 1) { this.moveK = k; this.moveT = 0; this.moveDur = dur; this.moveDir = dir < 0 ? -1 : 1; }
  private moveLayer(dt: number) {
    const cl = THREE.MathUtils.clamp, ss = (x: number) => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
    this.flopW += (this.flop - this.flopW) * Math.min(1, dt * (this.flop ? 14 : 9));
    const fw = this.flopW;
    if (fw > 0.01) {
      // the belly flop: a starfish, flat out, chin up
      const fl = Math.sin(this.time * 17) * 0.1;
      for (const [sd, s] of [['L', 1], ['R', -1]] as const) {
        this.bend('UpperArm_' + sd, 0.25, 0, s * (1.75 + fl), fw); this.bend('LowerArm_' + sd, 0, 0, s * 0.25, fw); this.bend('Hand_' + sd, 0, 0, s * fl * 2, fw);
        this.bend('UpperLeg_' + sd, 0.3, 0, s * (0.55 - fl), fw); this.bend('LowerLeg_' + sd, 0.35, 0, 0, fw); this.bend('Foot_' + sd, 0.7, 0, 0, fw);
      }
      this.bend('Spine', -0.18, 0, 0, fw); this.bend('Chest', -0.1, 0, 0, fw); this.bend('Head', -0.55, 0, 0, fw);
    }
    this.moveT += dt;
    const u = this.moveT / this.moveDur, k = this.moveK;
    this.moveRoll = 0; this.moveYaw = 0;
    if (!k || u > 1.35) { this.moveK = ''; return; }
    const w = ss(u / 0.08) * (1 - ss((u - 0.9) / 0.45)), t = this.moveT;
    if (k === 'rocket') {
      // both hands on the can down at his belt, pointing it at the floor; legs together, toes down, head thrown back
      const sh = Math.sin(t * 46) * 0.05;
      for (const [sd, s] of [['L', 1], ['R', -1]] as const) {
        this.bend('UpperArm_' + sd, -0.3 + sh, 0, s * 0.3, w); this.bend('LowerArm_' + sd, -0.3, 0, s * -1.1, w); this.bend('Hand_' + sd, 0, 0, 0, w);
        this.bend('UpperLeg_' + sd, 0.12 + sh, 0, s * 0.03, w); this.bend('LowerLeg_' + sd, 0.1, 0, 0, w); this.bend('Foot_' + sd, 0.9, 0, 0, w);
      }
      this.bend('Spine', -0.12, 0, 0, w); this.bend('Chest', -0.08, 0, sh, w); this.bend('Head', -0.5, 0, sh * 2, w);
    } else if (k === 'hike') {
      // thumbs in his belt loops and a big haul upward: elbows out, shoulders round his ears, legs dead straight, up on his toes
      const up = ss(u / 0.3), sh = Math.sin(t * 30) * 0.04 * (1 - up);
      for (const [sd, s] of [['L', 1], ['R', -1]] as const) {
        this.bend('UpperArm_' + sd, 0.1, 0, s * (0.55 + 0.45 * up), w); this.bend('LowerArm_' + sd, -0.2, 0, s * -(1.5 + 0.3 * up), w); this.bend('Hand_' + sd, 0, 0, s * -0.4, w);
        this.bend('UpperLeg_' + sd, 0.05 + sh, 0, s * (0.2 - 0.17 * up), w); this.bend('LowerLeg_' + sd, 0.05, 0, 0, w); this.bend('Foot_' + sd, 0.2 + 0.8 * up, 0, 0, w);
      }
      this.bend('Spine', -0.1 * up, 0, 0, w); this.bend('Chest', -0.12 * up, 0, 0, w); this.bend('Neck', -0.1 * up, 0, 0, w); this.bend('Head', -0.3 * up, 0, 0, w);
    } else if (k === 'upper') {
      // round 18, the uppercut: a short wind-up with the fist down at his hip, then it goes straight up past his ear and
      // stays there while he turns once on the spot. Knee driven up, the other leg long, toes down, chin up.
      const d = this.moveDir, P = d > 0 ? 'R' : 'L', O = d > 0 ? 'L' : 'R', s = d > 0 ? -1 : 1, up = ss((u - 0.08) / 0.16);
      this.bend('UpperArm_' + P, -0.5 * (1 - up), 0, s * (0.35 + 2.65 * up), w); this.bend('LowerArm_' + P, -1.5 * (1 - up), 0, s * 0.05, w); this.bend('Hand_' + P, 0, 0, 0, w);
      this.bend('UpperArm_' + O, 0.2, 0, -s * 0.5, w); this.bend('LowerArm_' + O, -0.3, 0, s * 1.6, w);
      this.bend('UpperLeg_' + O, -1.05 * up, 0, -s * 0.12, w); this.bend('LowerLeg_' + O, 1.35 * up, 0, 0, w); this.bend('Foot_' + O, 0.5, 0, 0, w);
      this.bend('UpperLeg_' + P, 0.12, 0, s * 0.04, w); this.bend('LowerLeg_' + P, 0.05, 0, 0, w); this.bend('Foot_' + P, 0.9, 0, 0, w);
      this.bend('Spine', 0.25 * (1 - up) - 0.14 * up, 0, 0, w); this.bend('Chest', -0.1 * up, 0, s * -0.12 * up, w); this.bend('Neck', -0.12 * up, 0, 0, w); this.bend('Head', -0.38 * up, 0, 0, w);
      this.moveYaw = d * Math.PI * 2 * (u >= 1 ? 0 : ss((u - 0.1) / 0.75));
    } else if (k === 'kick') {
      // round 25 (Luke: "just be a little kick knee up and kick nothing too special"): the knee comes up on the side he is
      // going, then the shin snaps out. Hands stay up in front of him, the other leg hangs. No spin, no lift.
      const d = this.moveDir, L = d > 0 ? 'L' : 'R', O = d > 0 ? 'R' : 'L', s = d > 0 ? 1 : -1, up = ss(u / 0.04), ext = ss(u / 0.1);   // Luke: "the kick isnt firing off fast enough": the foot is out in about 0.07 s and stays out
      this.bend('UpperLeg_' + L, -0.55 * up * (1 - ext), 0, s * (0.75 * up + 0.5 * ext), w); this.bend('LowerLeg_' + L, 1.5 * up * (1 - ext) + 0.04, 0, 0, w); this.bend('Foot_' + L, -0.4 * ext, 0, 0, w);
      this.bend('UpperLeg_' + O, 0.1, 0, -s * 0.05, w); this.bend('LowerLeg_' + O, 0.15, 0, 0, w); this.bend('Foot_' + O, 0.6, 0, 0, w);
      this.bend('UpperArm_' + L, 0.2, 0, s * 0.45, w); this.bend('LowerArm_' + L, -1.2, 0, s * 0.3, w);
      this.bend('UpperArm_' + O, 0.2, 0, -s * 0.7, w); this.bend('LowerArm_' + O, -0.9, 0, -s * 0.2, w);
      this.bend('Spine', 0, 0, -s * 0.08 * ext, w); this.bend('Head', 0, s * 0.3, 0, w);
      this.moveRoll = -d * 0.16 * ext * (1 - ss((u - 0.85) / 0.4));
    } else if (k === 'toss') {
      // round 25 (Luke: "Give it a nice toss animation"): a quarterback's throw. The ball hand goes back up behind his ear with the
      // elbow bent and his chest turned away, then the arm whips over and out flat the way he is throwing and follows through
      // down across him. Front hand points the way first, front knee lifts a little.
      const d = this.moveDir, T = d > 0 ? 'R' : 'L', F = d > 0 ? 'L' : 'R', s = d > 0 ? 1 : -1, back = ss(u / 0.22), go = ss((u - 0.26) / 0.16), thru = ss((u - 0.45) / 0.3);
      this.bend('UpperArm_' + T, -0.4 * back * (1 - go), 0, -s * (2.3 * back * (1 - go)) + s * (1.55 * go - 1.0 * thru), w); this.bend('LowerArm_' + T, -1.5 * back * (1 - go), 0, 0, w); this.bend('Hand_' + T, 0, 0, s * 0.5 * go, w);
      this.bend('UpperArm_' + F, 0.1, 0, s * (1.45 * back * (1 - go) + 0.3 * go), w); this.bend('LowerArm_' + F, -0.2 - 0.8 * go, 0, 0, w);
      this.bend('Spine', 0, -s * 0.45 * back * (1 - go) + s * 0.4 * go, -s * 0.06 * go, w); this.bend('Chest', 0, -s * 0.35 * back * (1 - go) + s * 0.35 * go, 0, w); this.bend('Head', 0, s * 0.45, 0, w);
      this.bend('UpperLeg_' + F, -0.5 * back * (1 - thru), 0, s * 0.2, w); this.bend('LowerLeg_' + F, 0.8 * back * (1 - thru), 0, 0, w);
      this.bend('UpperLeg_' + T, 0.15 + 0.3 * go, 0, -s * 0.08, w); this.bend('LowerLeg_' + T, 0.2 + 0.5 * go, 0, 0, w); this.bend('Foot_' + T, 0.7, 0, 0, w);
      this.moveRoll = -d * 0.18 * go * (1 - ss((u - 0.8) / 0.4));
    } else if (k === 'horse') {
      // round 18, the flying horse kick: laid over flat, the top leg driven straight out heel first the way he is going,
      // the other knee tucked under him, lead fist along the leg and the back arm thrown out behind for balance
      const d = this.moveDir, L = d > 0 ? 'L' : 'R', B = d > 0 ? 'R' : 'L', s = d > 0 ? 1 : -1, out = ss(u / 0.14);
      this.bend('UpperLeg_' + L, -0.05, 0, s * 0.42 * out, w); this.bend('LowerLeg_' + L, 0.03, 0, 0, w); this.bend('Foot_' + L, -0.55, 0, 0, w);
      this.bend('UpperLeg_' + B, -1.1, 0, -s * 0.25, w); this.bend('LowerLeg_' + B, 1.45, 0, 0, w); this.bend('Foot_' + B, 0.4, 0, 0, w);
      this.bend('UpperArm_' + L, 0.3, 0, s * 0.5, w); this.bend('LowerArm_' + L, -1.1, 0, s * 0.3, w);
      this.bend('UpperArm_' + B, 0, 0, -s * 2.0, w); this.bend('LowerArm_' + B, -0.3, 0, -s * 0.3, w);
      this.bend('Spine', 0.05, 0, -s * 0.12, w); this.bend('Chest', 0, 0, -s * 0.1, w); this.bend('Neck', 0, 0, -s * 0.25, w); this.bend('Head', 0, 0, -s * 0.4, w);
      this.moveRoll = d * 1.12 * out * (1 - ss((u - 0.85) / 0.4));
    } else if (k === 'hat') {
      // a frisbee throw: the arm comes across his chest and whips out flat to the side he is throwing
      const d = this.moveDir, sw = ss(u / 0.28);
      const T = d > 0 ? 'L' : 'R', O = d > 0 ? 'R' : 'L', s = d > 0 ? 1 : -1;
      this.bend('UpperArm_' + T, -0.9 * (1 - sw), 0, s * (-0.5 + 2.05 * sw), w); this.bend('LowerArm_' + T, -1.3 * (1 - sw), 0, s * 0.15, w);
      this.bend('UpperArm_' + O, 0.3, 0, -s * 0.5, w); this.bend('LowerArm_' + O, -0.9, 0, 0, w);
      this.bend('Spine', 0, s * (0.5 - 1.0 * sw), 0, w); this.bend('Chest', 0, s * (0.3 - 0.6 * sw), 0, w); this.bend('Head', 0, s * 0.3 * sw, 0, w);
      this.bend('UpperLeg_' + T, -0.5, 0, s * 0.3, w); this.bend('LowerLeg_' + T, 0.9, 0, 0, w);
    }
  }

  private crossTo(name: string, fade = 0.15) {
    const next = this.actions[name];
    if (!next || this.clip === name) return;
    const prev = this.actions[this.clip];
    this.ovRest();
    next.reset().setEffectiveWeight(1).play();
    if (prev && prev !== next) prev.crossFadeTo(next, fade, false);
    this.clip = name;
  }

  private idleClip() {
    if (this.meshy && this.seat && this.actions.sitdrink) return 'sitdrink';
    if (this.splits && this.actions.splits) return 'splits';
    if (this.napping && this.actions.nap) return 'nap';
    return 'idle';
  }

  play(name: Pose, fade = 0.15) {
    if (this.pose === name && name !== 'idle') return;
    this.pose = name;
    this.crossTo(name === 'idle' ? this.idleClip() : name, fade);
  }

  busy(name: Pose) { const a = this.actions[name]; return this.pose === name && !!a && a.isRunning(); }
  kick(amount: number) { this.squashV -= amount; }
  /** round 14: Dad's big sneeze, 1 when it goes off, runs down to 0: head and chest snap forward, eyes screwed shut, back */
  sneeze = 0;
  private sneezeLayer(dt: number) {
    if (this.sneeze <= 0) return;
    const u = 1 - this.sneeze;                       // 0 .. 1 through the sneeze (0.45 s)
    this.sneeze = Math.max(0, this.sneeze - dt / 0.45);
    const w = u < 0.12 ? -0.5 * (u / 0.12) : u < 0.3 ? -0.5 + 1.5 * ((u - 0.12) / 0.18) : 1 - (u - 0.3) / 0.7;   // a breath back, then the snap
    const head = this.nodes.Head, chest = this.nodes.Chest, neck = this.nodes.Neck;
    if (head) head.rotation.x += 0.55 * w; if (neck) neck.rotation.x += 0.25 * w; if (chest) chest.rotation.x += 0.3 * w;
    for (const e of this.eyes) e.scale.y = Math.min(e.scale.y, w > 0.2 ? 0.1 : 1);
  }

  // ---- 2026-12-06 (Luke: "build him in 2d and use the sprites"): Dad as flat pictures drawn from Luke's own Meshy
  // pictures, one per pose, always facing the camera. The 3D Dad still runs underneath (hidden), so every bit of game
  // code that moves him keeps working; this only picks which picture shows.
  // the pictures go through the build (assets/), so the test link carries them
  private static PICS = (import.meta as any).glob('./dad2d/*.{png,webp}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
  private spr?: THREE.Sprite; private sprOld?: THREE.Sprite; private sprTex: Record<string, THREE.Texture> = {}; private sprK = '';
  /** round 2D-2: the step of the couch entry/exit Dad is on (main.ts actApply), so the right picture shows while he goes in */
  sprHint = ''; sprSeatY = NaN;
  private sprFade = 0; private sprFadeDur = 0.1; private sprS = 0; private sprSV = 0; private sprVy = 0; private sprLand = 0;
  // the old 3D Dad's life in the air: a flip every few bounces (and off every spring), a jelly wobble after each landing,
  // and every other bounce mirrored so no two jumps look the same
  private sprN = 0; private sprFlip = -1; private sprFlipDur = 0.6; private sprFlipDir = 1; private sprWob = 9; private sprWobDir = 1;
  private sprX = NaN; private sprLean = 0; private sprHipY = NaN; private sprHipV = 0; private sprAir = '';
  private sprV = new THREE.Vector3();
  /** his face for the picker card and the ticket (the 3D snapshot would show the old Dad) */
  static sprFace(style: string): string | undefined { return CastHero.PICS[`./dad2d/${style}-face.webp`] ?? CastHero.PICS[`./dad2d/${style}-face.png`]; }
  /** the camera, so the puppet can turn to face it (main.ts sets it) */
  static CAM: THREE.Camera | null = null;
  private pup?: Puppet; private pupHold?: THREE.Group; private pupQ = pupZero(); private pupQi = new THREE.Quaternion();
  sprite2d(style: string) {
    const L = new THREE.TextureLoader();
    for (const k of ['stand', 'up', 'top', 'down', 'land', 'sit', 'sitrest', 'kick', 'hit', 'dive']) { const u = CastHero.PICS[`./dad2d/${style}-${k}.webp`] ?? CastHero.PICS[`./dad2d/${style}-${k}.png`]; if (!u) continue; const t = L.load(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.sprTex[k] = t; }
    // a touch warmer and darker than the raw picture, so he sits in the room's light with the rest of the family
    const mk = () => new THREE.SpriteMaterial({ map: this.sprTex.stand, color: 0xfaf3ea, toneMapped: false, transparent: true, alphaTest: 0.04, depthWrite: false });
    this.spr = new THREE.Sprite(mk()); this.spr.name = 'Dad_2d'; this.root.add(this.spr);
    // the picture he was just in fades out over the new one, so a change of pose is a quick blend, not a snap
    this.sprOld = new THREE.Sprite(mk()); this.sprOld.name = 'Dad_2d_old'; this.sprOld.renderOrder = 1; this.sprOld.visible = false; this.root.add(this.sprOld);
    if (this.model) this.model.visible = false;
    if (this.can) this.can.visible = false;
    if (style === '2') { const H = this.height * CAST_SCALE; this.pup = new Puppet(H); this.pupHold = new THREE.Group(); this.pupHold.name = 'Dad_puppet'; this.pupHold.add(this.pup.root); this.pupHold.visible = false; this.root.add(this.pupHold); }
  }
  private pupLayer(dt: number, k: string, air: boolean, vy: number, target: number) {
    const P = this.pup!, hold = this.pupHold!, q = this.pupQ, t = this.time, H = this.height * CAST_SCALE;
    if (!hold.visible) { hold.visible = true; }
    // face the camera whichever way the 3D Dad underneath is turned
    if (CastHero.CAM) { this.root.getWorldQuaternion(this.pupQi).invert(); hold.quaternion.copy(this.pupQi).multiply(CastHero.CAM.quaternion); }
    const land = this.sprLand > 0 ? 1 : THREE.MathUtils.clamp(this.crouch, 0, 1);
    if (k === 'kick') pupKick(0.5, q);
    else if (k === 'hit') pupFlail(t, q);
    else if (air || k === 'land') {
      pupAir(k === 'down' && !air ? -10 : vy, land, t, q);
      if (this.sprFlip >= 0) { q.thigh_a -= 0.4; q.thigh_b += 0.4; q.shin_a += 0.6; q.shin_b -= 0.6; q.uarm_a = -0.6; q.uarm_b = 0.6; q.farm_a = 1.2; q.farm_b = -1.2; }   // tucked up tight for the flip
    } else pupStand(t, q);
    P.drive(q, dt);
    // squash and stretch, the jelly after a landing, mirrored every other bounce, a lean into the way he is going, the flip
    this.sprSV += (-330 * (this.sprS - target) - 11 * this.sprSV) * dt; this.sprS += this.sprSV * dt;
    const wb = air ? Math.exp(-this.sprWob * 3.2) : 0, s = THREE.MathUtils.clamp(this.sprS, -0.3, 0.3);
    P.root.scale.set((1 - 0.55 * s) * (1 + 0.07 * wb * Math.sin(this.sprWob * 23)) * (air && this.sprN % 2 ? -1 : 1), 1 + s, 1);
    const wx = this.root.getWorldPosition(this.sprV).x, vx = isNaN(this.sprX) ? 0 : (wx - this.sprX) / Math.max(dt, 1e-3); this.sprX = wx;
    this.sprLean += ((air ? THREE.MathUtils.clamp(-vx * 0.03, -0.26, 0.26) : 0) - this.sprLean) * Math.min(1, dt * 9);
    let spin = 0;
    if (this.sprFlip >= 0) { const u = THREE.MathUtils.clamp((this.sprFlip - 0.075) / this.sprFlipDur, 0, 1); spin = this.sprFlipDir * Math.PI * 2 * u * u * (3 - 2 * u); }
    P.root.rotation.z = this.sprLean - (this.dadRoll + this.flailRoll) * 0.5 + spin + wb * this.sprWobDir * 0.16 * Math.sin(this.sprWob * 15) + (air ? 0.05 * Math.sin(t * 6.5) : 0);
    P.root.position.set(0, PUP_HIP * H * (1 + s) - (land > 0 && !air ? 0.12 * H * land : 0), 0);
  }
  /** the couch's clip plane (main.ts), so the pictures are swallowed by the seat a bit at a time like the 3D Dad */
  sprClip(pl: THREE.Plane) { for (const s of [this.spr, this.sprOld]) if (s) (s.material as THREE.SpriteMaterial).clippingPlanes = [pl]; if (this.pup) this.pup.clip = [pl]; }
  // [height against his standing height, point of the picture that sits on the anchor (0 feet .. 1 top), anchor height / H]
  private static SPR: Record<string, number[]> = { stand: [1, 0, 0], kick: [0.98, 0, 0], land: [0.84, 0, 0], up: [1.24, 0.45, 0.55], top: [0.98, 0.5, 0.55],
    down: [0.8, 0.5, 0.52], hit: [1.05, 0.5, 0.52], dive: [1.2, 0.5, 0.55], sit: [0.76, 0.33, 0.5], sitrest: [0.76, 0.33, 0.5] };
  // the same table for the couch entry, anchored on his hips: the point of the picture where his belt is
  private static SPR_HIP: Record<string, number> = { stand: 0.5, land: 0.42, dive: 0.57, up: 0.45, top: 0.5, down: 0.5 };
  private sprLayer(dt: number) {
    const sp = this.spr!, mat = sp.material as THREE.SpriteMaterial; if (this.can) this.can.visible = false;
    const H = this.height * CAST_SCALE, air = this.airVy !== null && (this.pose === 'jump' || this.pose === 'fall' || this.pose === 'land');
    const vy = this.airVy ?? 0, t = this.time, act = !!this.ov && !!this.sprHint;
    // ---- which picture
    let k: string, hipAnchor = false, extraRot = 0, target = 0;
    // a bounce: Dad's speed flips from coming down to going up. A split second squashed on the seat, then he springs up stretched.
    if (air && vy - this.sprVy > 7 && vy > 3) {
      this.sprLand = 0.075; this.sprSV = -6.5; this.sprN++; this.sprWob = 0; this.sprWobDir = -this.sprWobDir;
      if (vy > 17 || this.sprN % 4 === 0) { this.sprFlip = 0; this.sprFlipDur = THREE.MathUtils.clamp(vy / 27, 0.45, 0.8); this.sprFlipDir = Math.random() < 0.5 ? -1 : 1; }
    }
    this.sprWob += dt; if (this.sprFlip >= 0) { this.sprFlip += dt; if (this.sprFlip > this.sprFlipDur + 0.075 || !air) this.sprFlip = -1; }
    this.sprVy = vy; this.sprLand -= dt;
    if (act) {
      const h = this.sprHint; hipAnchor = true;
      const hips = this.nodes.Hips; if (hips) { hips.getWorldPosition(this.sprV); }
      const hy = this.sprV.y; if (isNaN(this.sprHipY)) this.sprHipY = hy;
      this.sprHipV += ((hy - this.sprHipY) / Math.max(dt, 1e-3) - this.sprHipV) * Math.min(1, dt * 12); this.sprHipY = hy;
      if (h === 'turn' || h === 'kneel') k = 'land';
      else if (h === 'reach') { k = 'land'; extraRot = 0.12 + Math.sin(t * 9) * 0.05; }              // leaning over the back, feeling about
      else if (h === 'headin' || h === 'over' || h === 'legs' || h === 'gone') { k = 'dive'; extraRot = Math.sin(t * 11) * (h === 'gone' ? 0.05 : 0.11); }   // legs kicking at nothing
      else if (h === 'leap') { const v = this.sprHipV; k = v > 2.5 ? 'up' : v > -2 ? 'top' : 'down'; target = THREE.MathUtils.clamp(Math.abs(v) / 40, 0, 0.12); }
      else if (h === 'sit') k = 'sitrest';
      else k = 'stand';   // under, peek, headup, stand: coming up out of the slot
      if (k === 'sitrest') hipAnchor = false;
    } else {
      this.sprHipY = NaN;
      k = this.seat ? (this.sip > 0.3 ? 'sit' : 'sitrest') : this.moveK === 'kick' ? 'kick' : this.ov ? 'dive'
        : this.dangle > 0.5 || this.flailT < this.flailDur ? 'hit' : this.flop > 0.5 ? 'down'
        : this.sprLand > 0 || this.crouch > 0.4 ? 'land' : air && this.sprFlip >= 0 ? 'down' : air ? this.sprAirK(vy) : 'stand';
      if (air && k !== 'land') target = THREE.MathUtils.clamp(Math.abs(vy) / 45, 0, 0.13);   // fast = stretched out
    }
    // the puppet does the climb (Luke 2026-12-06 "Cut-out puppet Dad"); the drawn pictures keep the couch and the dive
    if (this.pup && !act && !this.seat && k !== 'dive') { sp.visible = false; this.sprOld!.visible = false; this.sprFade = 0; this.sprK = ''; this.pupLayer(dt, k, air, vy, target); return; }
    if (this.pup) this.pupHold!.visible = false;
    sp.visible = true;
    if (!this.sprTex[k]) k = ({ top: 'up', land: 'stand', sitrest: 'sit', hit: 'down', dive: 'down' } as Record<string, string>)[k] ?? 'stand';
    const tex = this.sprTex[k], img = tex.image as HTMLImageElement | undefined;
    if (!img || !img.width) return;   // not loaded yet
    if (k !== this.sprK) {
      // the old picture stays where it was and fades out on top
      const o = this.sprOld!;
      if (this.sprK) { const om = o.material as THREE.SpriteMaterial; om.map = mat.map; om.rotation = mat.rotation; om.opacity = 1; om.needsUpdate = true; o.scale.copy(sp.scale); o.center.copy(sp.center); o.position.copy(sp.position); o.visible = true;
        this.sprFade = 1; const sat = (x: string) => x === 'sit' || x === 'sitrest'; this.sprFadeDur = sat(k) && sat(this.sprK) ? 0.14 : act ? 0.07 : 0.08; }
      this.sprK = k; mat.map = tex; mat.needsUpdate = true;
    }
    if (this.sprFade > 0) { this.sprFade -= dt / this.sprFadeDur; const om = this.sprOld!.material as THREE.SpriteMaterial; om.opacity = Math.max(0, this.sprFade); if (this.sprFade <= 0) this.sprOld!.visible = false; }
    // ---- squash and stretch: a springy wobble that overshoots (the bouncy part), on top of a stretch with speed
    if (this.seat) target = 0.012 * Math.sin(t * 1.7);   // sat: just breathing
    this.sprSV += (-330 * (this.sprS - target) - 11 * this.sprSV) * dt; this.sprS += this.sprSV * dt;
    const wb = air && !act ? Math.exp(-this.sprWob * 3.2) : 0;   // jelly: he keeps wobbling a moment after each landing
    const s = THREE.MathUtils.clamp(this.sprS, -0.3, 0.3), sy = 1 + s, sx = (1 - 0.55 * s) * (1 + 0.07 * wb * Math.sin(this.sprWob * 23)) * (air && !act && this.sprN % 2 ? -1 : 1);
    // ---- lean into the way he is going
    const wx = this.root.getWorldPosition(this.sprV).x;
    const vx = isNaN(this.sprX) ? 0 : (wx - this.sprX) / Math.max(dt, 1e-3); this.sprX = wx;
    const lean = air && !act ? THREE.MathUtils.clamp(-vx * 0.03, -0.26, 0.26) : 0;
    this.sprLean += (lean - this.sprLean) * Math.min(1, dt * 9);
    // ---- size and place
    const [hk, cy, ay] = CastHero.SPR[k], asp = img.width / img.height;
    sp.scale.set(H * hk * asp * sx, H * hk * sy, 1);
    if (hipAnchor) {
      sp.center.set(0.5, CastHero.SPR_HIP[k] ?? 0.5);
      const hips = this.nodes.Hips; if (hips) { hips.getWorldPosition(this.sprV); if (this.sprHint === 'headin' && !isNaN(this.sprSeatY)) this.sprV.y = this.sprSeatY + 0.08 * H;   /* head down the slot, bum and legs up over the cushion */ this.root.worldToLocal(this.sprV); sp.position.copy(this.sprV); }
    } else {
      sp.center.set(0.5, cy); sp.position.set(0, ay * H, k === 'sit' || k === 'sitrest' ? 0.62 : 0);   // sat: brought forward so his legs come out over the cushion, not behind it
    }
    let spin = 0;
    if (this.sprFlip >= 0) { const u = THREE.MathUtils.clamp((this.sprFlip - 0.075) / this.sprFlipDur, 0, 1); spin = this.sprFlipDir * Math.PI * 2 * u * u * (3 - 2 * u); }
    const wobble = wb * this.sprWobDir * 0.16 * Math.sin(this.sprWob * 15) + (air && !act ? 0.05 * Math.sin(t * 6.5) : 0);
    mat.rotation = this.sprLean - (this.dadRoll + this.flailRoll) * 0.5 + extraRot + spin + wobble;
  }
  /** up / top / down in the air, with a little give so he does not flicker between two pictures at the change-over */
  private sprAirK(vy: number) {
    const c = this.sprAir;
    const k = vy > (c === 'top' ? 5 : 3.5) ? 'up' : vy > (c === 'down' ? -2 : -3.5) ? 'top' : 'down';
    this.sprAir = k; return k;
  }

  private poseDid: PoseDid = [];
  update(dt: number) {
    this.time += dt;
    if (this.poseDid.length) poseDadOff(this.poseDid);   // the Studio's posture dials, taken off again before this frame's moves
    if (this.pose === 'idle') this.crossTo(this.idleClip(), 0.3);
    if (this.cartwheel > 0 && this.actions.cartwheel) { this.cartwheel = 0; this.clip = ''; this.crossTo('cartwheel', 0.08); if (this.model) this.model.scale.x = CAST_SCALE * (this.cartDir < 0 ? -1 : 1); }
    else if (this.clip === 'cartwheel' && !this.actions.cartwheel.isRunning()) { this.crossTo(this.pose === 'idle' ? this.idleClip() : this.pose, 0.15); if (this.model) this.model.scale.x = CAST_SCALE; }
    this.mixer.update(dt);
    if (this.meshy) { this.landT += dt; this.meshyAir(); } else this.airLayer(dt);
    this.kickLayer(dt);
    this.hangLayer(dt);
    this.punchLayer(dt);
    this.twirlLayer(dt);
    if (!this.meshy) this.flailLayer(dt);   // the Meshy Dad: no old flailing or tipping over
    else this.flailT += dt;                  // (the 2D Dad still reads the timer)
    this.dangleLayer(dt);
    this.tuckLayer(dt);
    this.sneezeLayer(dt);
    this.moveLayer(dt);
    this.seatLayer();
    this.ovLayer();
    if (this.name === 'Dad' && TUNE.dad.pose) poseDadOn((b) => this.nodes[b], TUNE.dad.pose, this.poseDid);
    if (this.limiter && !(window as any).__nolimits) this.limiter.apply();
    if (this.shoulders && !(window as any).__noshoulders) this.shoulders.apply();
    if (this.tuckMesh) { const inf = this.tuckMesh.morphTargetInfluences!, i = this.tuckMesh.morphTargetDictionary!.tuck; inf[i] = (window as any).__tuck ?? (this.seat ? 1 : 0); }
    this.build();

    const k = 260, damp = 14;
    this.squashV += (-k * this.squash - damp * this.squashV) * dt;
    this.squash += this.squashV * dt;
    const sq = this.squashOv ?? THREE.MathUtils.clamp(this.squash, -0.4, 0.55);   // squashOv: held squashed (a death that lets the air out of him)
    this.nodes.Root?.scale.set(1 - sq * 0.4, 1 + sq, 1 - sq * 0.4);
    const pw = this.punchW, fpw = this.flopW, mr = this.moveRoll;
    if (fpw > 0.01 && this.model) {
      // belly flop: he tips forward flat and turns side-on, about his middle (so he does not swing off his seat line)
      const a = (Math.PI / 2) * fpw, hc = 0.5 * this.height * CAST_SCALE;
      this.root.rotation.order = 'ZYX'; this.root.rotation.set(a, this.flopDir * (Math.PI / 2) * 0.82 * fpw, 0);
      this.model.position.x = 0; this.model.position.y = this.baseY + hc * (Math.cos(a) - 1); this.model.position.z = -hc * Math.sin(a);
      this.punched = true;
    } else if ((pw > 0.001 || mr !== 0 || this.dangleW > 0.01) && this.model) {
      // the sideways roll turns about her middle, not her feet, so the model is shifted to keep her where she was
      const dg = this.dangleW, sway = dg * Math.sin(this.time * 4.3) * 0.12;
      const a = (pw > 0.001 ? -this.punchDir * this.punchRoll : 0) + mr + -this.lean * 0.3 * (1 - pw) * (mr ? 0 : 1) * (1 - dg) - this.dangleDir * this.dangleTip * dg + sway, b = this.twirl * (1 - pw) * (1 - dg) + this.dangleDir * 1.25 * dg;
      this.root.rotation.order = 'ZYX'; this.root.rotation.set(0, b, a);
      const hc = 0.5 * this.height * CAST_SCALE, sa = Math.sin(a), ca = Math.cos(a);
      this.model.position.x = hc * sa; this.model.position.y = this.baseY + hc * (ca - 1); this.model.position.z = 0;
      this.punched = true;
    } else if (this.tip !== 0) {
      if (this.punched && this.model) { this.model.position.x = 0; this.model.position.z = 0; this.model.position.y = this.baseY; this.punched = false; }
      this.root.rotation.order = 'YXZ'; this.root.rotation.set(this.tip, this.twirl, 0);
    } else {
      if (this.punched && this.model) { this.model.position.x = 0; this.model.position.z = 0; this.model.position.y = this.baseY; this.punched = false; }
      this.root.rotation.order = 'XYZ';
      this.root.rotation.set(this.spin + this.dadPitch + (this.name === 'Dad' && !this.meshy ? CastHero.AIR_FWD * this.airW : 0), this.twirl + this.kickYaw + this.twirlYaw + this.moveYaw, -this.lean * 0.3 + this.flailRoll + this.dadRoll);
    }

    // blink every few seconds (George, napping, keeps them shut)
    if (this.eyeShut !== null) { const shut = (this.time % 4.7) < 0.14; for (const e of this.eyes) e.scale.y = shut ? 0.1 : this.eyeShut; }
    else if (this.clip !== 'nap') { const shut = (this.time % 3.9) < 0.12; for (const e of this.eyes) e.scale.y = shut ? 0.1 : 1; }
    // round 20: a side eye (Luke: "his head only appear first with the side eye"). Both eyes slide across, -1 .. 1
    if (this.eyeSide !== 0 || this.eyeWas !== 0) {
      if (this.eyeGap === 0 && this.eyes.length > 1) { this.eyeGap = Math.abs(this.eyes[0].position.x - this.eyes[1].position.x) || 0.001; for (const e of this.eyes) { e.userData.x0 = e.position.x; e.userData.z0 = e.position.z; } }
      // his face is round: the eye going toward his nose comes forward with it (it sank into his face), the other falls back a touch
      for (const e of this.eyes) if (e.userData.x0 !== undefined) { const dx = this.eyeSide * this.eyeGap * 0.36, inward = dx * e.userData.x0 < 0; e.position.x = e.userData.x0 + dx; e.position.z = e.userData.z0 + Math.abs(dx) * (inward ? 0.4 : -0.4); }
      this.eyeWas = this.eyeSide;
    }

    const on = this.showRockets && this.thrust > 0.03;
    const f = THREE.MathUtils.clamp(this.thrust, 0, 1.3);
    for (const fl of this.flames) {
      const s = on ? Math.max(0.001, f * 1.4 * (0.8 + Math.random() * 0.45)) : 0.001;
      fl.scale.set(on ? 0.7 + f * 0.4 : 0.001, s, on ? 0.7 + f * 0.4 : 0.001);
    }
    this.flameLight.intensity = on ? f * 5 : 0;
    this.thrust = Math.max(0, this.thrust - dt * 2.2);
    this.canLayer();
    if (this.spr) this.sprLayer(dt);
  }
}
