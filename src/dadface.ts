// Dad's live face (Luke 2026-12-13: "He needs more expression on his face for sure"). The bobblehead Dad's eyes, brows and mouth were
// paint on his sculpt, so his face never moved. The paint for the brows and the mouth is taken out of his texture
// (tools/plunge/facebake14.cjs) and this builds real ones on his head bone: glossy eyeballs with lids like the bugs have, two brows,
// a mouth with lips and teeth. step() acts them from what is happening to him. Looks only: nothing here changes the game.
import * as THREE from 'three';

// where things are on a model as sculpted (tools/plunge/face14.cjs prints these), and what its face is made of
export interface FaceCfg {
  head0: number[]; eyes: number[][]; eyeR: number; brows: number[][]; mouth: number[]; mw: number; mh: number; lip: number;
  skin: number[]; hair: number[]; lipC: number[]; k: number;   // paint colours (sRGB 0..1); k = how bright the model is shown
  s?: number;            // size of the brows against the first Dad's (1)
  sink?: number;         // how far the eyeballs sit into the face, in eye radii (0.58)
  base?: Partial<Look>;  // the resting face, over BASE
  iris?: number[]; pupilK?: number;   // a coloured, bigger pupil (Mom's brown eyes)
  puck?: number;         // the plunge is a pucker (Luke and Mom: "that's their pucker face"), this strong
}
export const DAD_FACE: FaceCfg = {
  head0: [0.0062, 1.28286, -0.0189], eyes: [[-0.1246, 1.5757, 0.3311], [0.1349, 1.5757, 0.3316]], eyeR: 0.072,
  brows: [[-0.1299, 1.6553, 0.3461], [0.1402, 1.6574, 0.3466]],   // the middle of each; inner end 0.071 toward his nose and 0.045 back, outer end 0.071 out and 0.1 back
  mouth: [0.0062, 1.425, 0.372], mw: 0.086, mh: 0.074, lip: 0.0095, skin: [0.992, 0.812, 0.71], hair: [0.286, 0.176, 0.133], lipC: [0.84, 0.58, 0.5], k: 0.8,
};
/** the ONE LOOK cast (art/pipeline/one): sculpted with no brows and no mouth, so these are their only ones */
export const ONE_FACES: Record<string, FaceCfg> = {
  dad: { head0: [0.0085, 1.3007, -0.0309], eyes: [[-0.112, 1.5597, 0.2168], [0.1291, 1.5597, 0.2161]], eyeR: 0.058, brows: [[-0.112, 1.625, 0.2197], [0.1291, 1.625, 0.2178]], s: 0.85,   // the one Dad of both games (story/dad3), sculpted again with no brows, no mouth and fists
    mouth: [0.0085, 1.3939, 0.2917], mw: 0.074, mh: 0.05, lip: 0.02, skin: [0.93, 0.74, 0.7], hair: [0.3, 0.165, 0.11], lipC: [0.9, 0.52, 0.5], k: 1, iris: [0.3, 0.12, 0.04], pupilK: 1.35, base: { lid: 0.24, curve: -0.2, bt: 0 } },
  luke: { head0: [0.0085, 1.2725, -0.0499], eyes: [[-0.1222, 1.563, 0.2503], [0.1393, 1.563, 0.2503]], eyeR: 0.056, brows: [[-0.1222, 1.6415, 0.2599], [0.1393, 1.6415, 0.2587]], s: 0.9,
    mouth: [0.0085, 1.401, 0.2976], mw: 0.076, mh: 0.05, lip: 0.019, skin: [0.86, 0.66, 0.49], hair: [0.45, 0.38, 0.36], lipC: [0.82, 0.42, 0.42], k: 1, base: { lid: 0.02, curve: 0.12, bt: 0 }, puck: 1 },
  mullet: { head0: [0.006, 1.2992, -0.024], eyes: [], eyeR: 0.05, brows: [[-0.1249, 1.6647, 0.2545], [0.137, 1.6647, 0.2584]], s: 0.85,
    mouth: [0.006, 1.385, 0.262], mw: 0.066, mh: 0.045, lip: 0.016, skin: [0.92, 0.65, 0.5], hair: [0.45, 0.24, 0.16], lipC: [0.82, 0.4, 0.38], k: 1, base: { curve: 0.4, bt: -0.1 } },
  lips: { head0: [0.0086, 1.0024, -0.0452], eyes: [[-0.1707, 1.3076, 0.3236], [0.1806, 1.3076, 0.3238]], eyeR: 0.088, brows: [[-0.1707, 1.4036, 0.2874], [0.1835, 1.4036, 0.2772]], s: 1.05,
    mouth: [0.0086, 1.1427, 0.3522], mw: 0.082, mh: 0.06, lip: 0.025, skin: [0.93, 0.73, 0.7], hair: [0.45, 0.2, 0.14], lipC: [0.86, 0.1, 0.16], k: 1, iris: [0.3, 0.14, 0.08], pupilK: 1.35, base: { lid: 0, curve: -0.3, bt: 0 }, puck: 1 },
};
const SEG = 28;

const srgb = (c: number[], k = 0.8) => new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace).multiplyScalar(k);
const inM = new THREE.MeshBasicMaterial({ color: 0x2a0d0b });
const toothM = new THREE.MeshStandardMaterial({ color: 0xf4f1e6, roughness: 0.25, emissive: 0x2a2822 });
const scleraM = new THREE.MeshPhysicalMaterial({ color: 0xfffdf4, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0x2a2822 });
const pupilM = new THREE.MeshPhysicalMaterial({ color: 0x050407, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -0.5 });
const glintM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
const sphG = new THREE.SphereGeometry(1, 28, 20);
const upG = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);                 // top half: the upper lid
const loG = new THREE.SphereGeometry(1, 28, 8, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38);   // a small cap: the lower lid

/** one look on his face. lid/lo 0 open .. 1 shut; pupil = size; lx, ly = where he looks; by = brows up (1) or down (-1); bt = brows worried (+, inner ends up)
 *  or cross (-, inner ends down); ba = one brow up on its own; open = how far the mouth is open; wide = how wide; curve = frown (+) or smile (-); teeth = showing */
export type Look = { lid: number; lo: number; pupil: number; lx: number; ly: number; by: number; bt: number; ba: number; open: number; wide: number; curve: number; teeth: number; puck: number };
const BASE: Look = { lid: 0.2, lo: 0, pupil: 1, lx: 0, ly: 0, by: 0, bt: 0.12, ba: 0, open: 0, wide: 1, curve: 0.55, teeth: 0, puck: 0 };   // his resting face: tired lids, a flat little frown
const KEYS = Object.keys(BASE) as (keyof Look)[];

/** what is happening to him this frame */
export type FaceCtx = {
  phase: string; stab: boolean; t: number;   // the game's phase, the last part of a jump (the plunge), seconds in this phase
  u: number;                                 // how far his grip has gone (0 fresh .. 1 slipping off)
  warn: number;                              // the wiper is about to go: the side it comes from, 0 none
  look: { x: number; y: number } | null;     // the nearest bug, from his head
  jx: number; jy: number;                    // where a jump is taking him
  pwr: boolean; smoosh: boolean;             // the power plunge; his face is flat on the glass
  lidMax: number | null;                     // the acting pass wants his lids at most this open (1 open .. 0.1 shut)
  ev: (k: string) => { t: number; a: number; d: number } | null;   // the acting pass's events: land, gotbug, bare, tier, flinch, win
};

const hump = (t: number, dur: number, inn = 0.2) => { const u = t / dur; if (u <= 0 || u >= 1) return 0; return u < inn ? u / inn : 1 - (u - inn) / (1 - inn); };

export class DadFace {
  readonly group = new THREE.Group();
  private eyes: { look: THREE.Object3D; pupil: THREE.Object3D; up: THREE.Object3D; lo: THREE.Object3D; tilt: THREE.Object3D }[] = [];
  private brows: THREE.Object3D[] = [];
  private lip!: THREE.Mesh; private inside!: THREE.Mesh; private teeth!: THREE.Mesh;
  private cur: Look = { ...BASE }; private time = Math.random() * 5; private blT = 2; private dz = 0;

  private base: Look;
  constructor(head: THREE.Object3D, private c: FaceCfg = DAD_FACE) {
    const EYES = c.eyes, EYE_R = c.eyeR, BROWS = c.brows, MOUTH = c.mouth, S = c.s ?? 1, SINK = c.sink ?? 0.58;
    const skinM = new THREE.MeshStandardMaterial({ color: srgb(c.skin, c.k), roughness: 0.42 }), hairM = new THREE.MeshStandardMaterial({ color: srgb(c.hair, c.k), roughness: 0.5 }), lipM = new THREE.MeshStandardMaterial({ color: srgb(c.lipC, c.k), roughness: 0.3 });
    const irisM = c.iris ? new THREE.MeshPhysicalMaterial({ color: srgb(c.iris, 1), roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -0.5 }) : null;
    this.base = { ...BASE, ...(c.base || {}) }; this.cur = { ...this.base };
    const g = this.group; g.name = 'dadface'; g.position.set(-c.head0[0], -c.head0[1], -c.head0[2]); head.add(g);
    EYES.forEach((e, i) => {
      const side = i ? 1 : -1, R = EYE_R, eye = new THREE.Group(); eye.position.set(e[0], e[1], e[2] - R * SINK); eye.rotation.y = side * 0.16;   // sunk into his face, turned out a touch with its curve
      const w = new THREE.Mesh(sphG, scleraM); w.scale.setScalar(R); eye.add(w);
      const look = new THREE.Group(); eye.add(look);
      const p = new THREE.Mesh(sphG, c.iris ? irisM! : pupilM); p.position.z = R * 0.74; p.scale.set(R * 0.42 * (c.pupilK ?? 1), R * 0.42 * (c.pupilK ?? 1), R * 0.28); look.add(p);
      const g1 = new THREE.Mesh(sphG, glintM); g1.position.set(-R * 0.34, R * 0.4, R * 0.87); g1.scale.setScalar(R * 0.13); eye.add(g1);
      const g2 = new THREE.Mesh(sphG, glintM); g2.position.set(R * 0.28, -R * 0.2, R * 0.94); g2.scale.setScalar(R * 0.06); eye.add(g2);
      const tilt = new THREE.Group(); eye.add(tilt);
      const up = new THREE.Mesh(upG, skinM); up.scale.setScalar(R * 1.1); tilt.add(up);
      const lo = new THREE.Mesh(loG, skinM); lo.scale.setScalar(R * 1.08); eye.add(lo);
      g.add(eye); this.eyes.push({ look, pupil: p, up, lo, tilt });
    });
    BROWS.forEach((b, i) => {
      const side = i ? 1 : -1, piv = new THREE.Group(); piv.position.set(b[0], b[1], b[2] + 0.012);
      const pts = [new THREE.Vector3(-side * 0.071 * S, -0.004 * S, -0.04 * S), new THREE.Vector3(0, 0, 0), new THREE.Vector3(side * 0.071 * S, -0.006 * S, -0.094 * S)];   // lying along the curve of his face
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.023 * S, 8), hairM); piv.add(tube);
      for (const p of [pts[0], pts[2]]) { const s = new THREE.Mesh(sphG, hairM); s.scale.setScalar(0.023 * S); s.position.copy(p); piv.add(s); }
      piv.userData.y0 = piv.position.y; piv.userData.side = side; g.add(piv); this.brows.push(piv);
    });
    const m = new THREE.Group(); m.position.set(MOUTH[0], MOUTH[1], MOUTH[2]); g.add(m);
    const ring = new THREE.BufferGeometry(); ring.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SEG * 6 * 3), 3));
    { const ix: number[] = []; for (let s = 0; s < SEG; s++) for (let k = 0; k < 6; k++) { const a = s * 6 + k, b = s * 6 + (k + 1) % 6, c = ((s + 1) % SEG) * 6 + k, d = ((s + 1) % SEG) * 6 + (k + 1) % 6; ix.push(a, c, b, b, c, d); } ring.setIndex(ix); }
    this.lip = new THREE.Mesh(ring, lipM); m.add(this.lip);
    const fan = new THREE.BufferGeometry(); fan.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 3), 3));
    { const ix: number[] = []; for (let s = 0; s < SEG; s++) ix.push(0, 1 + s, 1 + (s + 1) % SEG); fan.setIndex(ix); }
    this.inside = new THREE.Mesh(fan, inM); m.add(this.inside);
    const half = SEG / 2 + 1, tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(half * 2 * 3), 3));
    { const ix: number[] = []; for (let s = 0; s < half - 1; s++) ix.push(s * 2, s * 2 + 1, s * 2 + 2, s * 2 + 1, s * 2 + 3, s * 2 + 2); tg.setIndex(ix); }
    this.teeth = new THREE.Mesh(tg, toothM); m.add(this.teeth);
    for (const o of [this.lip, this.inside, this.teeth]) { o.frustumCulled = false; (o.material as THREE.Material).side = THREE.DoubleSide; }
    this.pose();
  }

  /** act his face for this frame */
  step(dt: number, c: FaceCtx) {
    this.time += dt; const T = this.time, cl = THREE.MathUtils.clamp;
    const L: Look = { ...this.base }; let fast = false; const PK = this.c.puck || 0;
    const set = (o: Partial<Look>, w = 1) => { for (const k in o) { const kk = k as keyof Look; L[kk] += (o[kk]! - L[kk]) * w; } };
    if (c.look) { L.lx = cl(c.look.x * 0.22, -0.55, 0.55); L.ly = cl(c.look.y * 0.18, -0.4, 0.45); }
    this.dz = 0;
    if (c.phase === 'over' || c.phase === 'out') set({ lid: 0.5, by: 0.2, bt: 0.6, curve: 1, ly: -0.35, lx: 0 });
    else if (c.phase === 'wiped') { set({ lid: 0.32, lo: 0.2, by: 0.1, bt: 0.2, ba: 0.9, open: 0.3, wide: 0.8, curve: Math.sin(T * 7) * 0.8 }); this.dz = 1; }   // the wiper got him: eyes going round, mouth all over the place
    else if (c.phase === 'fall') {
      if (c.t < 0.34) set({ lid: 0, pupil: 0.6, by: 0.7, bt: 0.3, open: 0.14, wide: 0.5, curve: 0, lx: 0, ly: 0 });                                       // the realization...
      else set({ lid: 0, pupil: 0.42, by: 1, bt: 0.55, open: 1, wide: 0.92, teeth: 0.6, curve: 0.1, lx: Math.sin(T * 31) * 0.08, ly: -0.3 });           // ...then the scream
      fast = true;
    } else if (c.phase === 'jump') {
      const lx = cl(c.jx * 0.12, -0.45, 0.45), ly = cl(c.jy * 0.12, -0.3, 0.45);
      if (c.pwr) set({ lid: 0.25, lo: 0.3, by: -0.7, bt: -0.6, open: 0.5, wide: 1.25, teeth: 1, curve: -0.4, lx: 0, ly: 0 });                           // the power plunge: he means it
      else if (c.stab && PK) set({ lid: 0.55, lo: 0.4, by: 0.3, bt: 0.3, open: 0.12, wide: 1, teeth: 0, curve: 0, puck: PK, lx: 0, ly: 0.1 });                         // the plunge is a kiss
      else if (c.stab) set({ lid: 0.42, lo: 0.45, by: -0.7, bt: -0.55, open: 0.34, wide: 1.25, teeth: 1, curve: 0.25, lx: 0, ly: 0.1 });                // the plunge: squint, teeth
      else set({ lid: 0.1, by: -0.35, bt: -0.4, open: 0.62, wide: 0.85, curve: 0, lx, ly });                                                              // in the air: brows set, yelling
    } else {   // hanging on
      if (c.smoosh && PK) { set({ lid: 0.9, lo: 0.6, by: 0.2, bt: 0.3, open: 0.1, wide: 1, curve: 0, puck: PK }); fast = true; }
      else if (c.smoosh) { set({ lid: 0.9, lo: 0.7, by: -0.3, bt: 0.3, open: 0.12, wide: 1.4, curve: 0.3 }); fast = true; }                                  // face on the glass
      else if (c.warn) set({ lid: 0, pupil: 0.75, by: 0.8, bt: 0.35, open: 0.16, wide: 0.55, curve: 0, lx: c.warn * 0.55, ly: 0 });                      // the wiper is coming: eyes over there
      else if (c.u > 0.5) { const s = (c.u - 0.5) / 0.5; set({ lid: 0, pupil: 1 - 0.4 * s, by: 0.6, bt: 0.55, open: 0.2 + Math.sin(T * 38) * 0.06, wide: 1.1, teeth: 1, curve: 0.7, lx: Math.sin(T * 29) * 0.05 * s, ly: 0.42 }, s); }   // his grip is going: eyes up at the cup, teeth chattering
      const land = c.ev('land'), got = c.ev('gotbug'), bare = c.ev('bare'), tier = c.ev('tier'), fl = c.ev('flinch'), win = c.ev('win');
      if (bare && bare.t < 0.9) set({ lid: 0.45, by: -0.1, bt: 0, curve: 0.2, wide: 0.9 }, hump(bare.t, 0.9, 0.15));                                    // bare glass: not impressed with himself
      if (got && got.t < 1.0) set({ lid: 0.12, by: 0.5, bt: 0, open: 0.22, wide: 1.15, teeth: 1, curve: -0.9 }, hump(got.t, 1.0, 0.12));                 // got one: a grin
      if (tier && tier.t < 1.4) set({ lid: 0.05, by: 0.8, bt: 0, open: 0.5, wide: 1.2, teeth: 1, curve: -1 }, hump(tier.t, 1.4, 0.1));                   // a combo: big grin
      if (win) set({ lid: 0.05, by: 0.9, bt: 0.1, open: 0.7, wide: 1.1, teeth: 1, curve: -1, lx: 0, ly: 0 }, Math.min(1, win.t * 6));
      if (fl && fl.t < 0.7) { set({ lid: 0.95, lo: 0.7, by: -0.6, bt: 0.4, open: 0.2, wide: 1.3, teeth: 1, curve: 0.5 }, hump(fl.t, 0.7, 0.1)); fast = true; }   // the blade went right past his nose
      if (land && land.t < 0.16) { set({ lid: 0.85, lo: 0.6, by: -0.5 }, 1 - land.t / 0.16); fast = true; }                                             // the thunk
    }
    if (c.lidMax !== null) L.lid = Math.max(L.lid, 1 - c.lidMax);
    // blinks (not while his eyes are meant to be wide)
    this.blT -= dt; if (this.blT <= 0) this.blT = 2.2 + Math.random() * 3.2;
    if (this.blT < 0.14 && L.lid > 0.05 && !this.dz) { L.lid = Math.max(L.lid, Math.sin(this.blT / 0.14 * Math.PI)); fast = true; }
    const e = Math.min(1, dt * 16), q = this.cur;
    for (const k of KEYS) q[k] += (L[k] - q[k]) * (k === 'lid' && fast ? Math.min(1, dt * 45) : fast ? Math.min(1, dt * 28) : e);
    this.pose();
  }

  private pose() {
    const q = this.cur, T = this.time;
    this.eyes.forEach((e, i) => {
      const side = i ? 1 : -1; let lx = q.lx, ly = q.ly;
      if (this.dz) { const a = T * 11 * side; lx = Math.cos(a) * 0.5; ly = Math.sin(a) * 0.5; }   // round and round, each its own way
      e.look.rotation.set(-THREE.MathUtils.clamp(ly, -0.7, 0.7), THREE.MathUtils.clamp(lx, -0.7, 0.7), 0);
      e.pupil.scale.set(this.c.eyeR * 0.42 * q.pupil * (this.c.pupilK ?? 1), this.c.eyeR * 0.42 * q.pupil * (this.c.pupilK ?? 1), this.c.eyeR * 0.28);
      e.up.rotation.x = -1.25 + q.lid * 2.75; e.lo.rotation.x = 0.25 - q.lo * 0.8;
      e.tilt.rotation.z = side * -0.35 * Math.min(0, q.bt);   // cross brows push the lids into a glare
    });
    this.brows.forEach((b) => {
      const side = b.userData.side as number, one = side > 0 ? Math.max(0, q.ba) : 0;
      b.position.y = b.userData.y0 + (q.by * 0.016 + one * 0.02) - Math.max(0, q.lid - 0.6) * 0.012;
      b.rotation.z = -side * q.bt * 0.42 + side * one * 0.12;
    });
    // the mouth: a ring of lip round a dark opening, teeth along the top
    const MW = this.c.mw, MH = this.c.mh, pk = q.puck, LIP = this.c.lip * (1 + 1.3 * pk), MS = MW / 0.086;
    const W = MW * q.wide * (1 - 0.6 * pk), H = MH * Math.max(0.1, q.open) * (1 + pk), C = q.curve * 0.034 * MS * (1 - pk), lp = this.lip.geometry.attributes.position as THREE.BufferAttribute, ip = this.inside.geometry.attributes.position as THREE.BufferAttribute, tp = this.teeth.geometry.attributes.position as THREE.BufferAttribute;
    const at = (th: number) => { const x = Math.cos(th) * W, k = x / W; return [x, Math.sin(th) * H - C * k * k + C * 0.4, -0.05 * k * k * W / MW * MS + pk * LIP * 0.9] as const; };   // (the ends sit back round his beard)
    ip.setXYZ(0, 0, C * 0.4, -0.006);
    for (let s = 0; s < SEG; s++) {
      const th = s / SEG * Math.PI * 2, [x, y, z] = at(th), rx = Math.cos(th), ry = Math.sin(th);
      for (let k = 0; k < 6; k++) { const ph = k / 6 * Math.PI * 2, r = LIP * (0.8 + 0.2 * Math.abs(rx)); lp.setXYZ(s * 6 + k, x + rx * Math.cos(ph) * r, y + ry * Math.cos(ph) * r, z + Math.sin(ph) * r * 0.8); }
      ip.setXYZ(1 + s, x, y, z - 0.004);
    }
    const half = SEG / 2 + 1, th = 0.03 * MS * q.teeth;
    for (let s = 0; s < half; s++) { const a = s / (half - 1) * Math.PI, [x, yu, z] = at(a), yl = at(-a)[1]; tp.setXYZ(s * 2, x * 0.94, yu, z - 0.002); tp.setXYZ(s * 2 + 1, x * 0.94, Math.max(yl, yu - th), z - 0.002); }
    lp.needsUpdate = ip.needsUpdate = tp.needsUpdate = true; this.lip.geometry.computeVertexNormals(); this.teeth.geometry.computeVertexNormals();
    this.teeth.visible = q.teeth > 0.05 && H > 0.004;
  }
}
