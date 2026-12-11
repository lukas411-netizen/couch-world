// Luke 2026-12-06 ("i miss the fluid jumps of the old 3d guy and all the flips and wobbles", picked "Cut-out puppet Dad"):
// Dad as a paper puppet. One picture of him (art/pipeline/minis/meshy/pupB-ref.png) is cut into head, body, upper arms,
// forearms, thighs and shins (tools/puppet/cut.py), and each part turns about its joint, so his arms and legs move on their
// own like the old 3D Dad's did: arms up going up, a frog tuck at the top, legs reaching coming down, a flip now and then,
// and everything wobbling a beat behind. Flat to the camera, like the rest of the 2D Dad.
import * as THREE from 'three';
import RIG from './dad2d/pup.json';
import RIGK from './dad2d/pupk.json';   // the back view (art/pipeline/minis/meshy/pupBack-ref.png), for when a flip turns him away

const PICS = (import.meta as any).glob('./dad2d/pup*-*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
type PartName = keyof typeof RIG.parts;
// back to front: shins behind thighs, thighs behind the shirt, forearms behind the rolled cuffs, head on top
const ORDER: Record<string, number> = { shin_a: 0, shin_b: 0, thigh_a: 1, thigh_b: 1, torso: 2, farm_a: 3, farm_b: 3, uarm_a: 4, uarm_b: 4, head: 5 };
/** how tall he is in the picture, top of the cap to the soles (pixels) */
const FIG_TOP = 48, FIG_BOT = 1172;
export const PUP_HIP = (FIG_BOT - RIG.parts.torso.pivot[1]) / (FIG_BOT - FIG_TOP);   // hip height over his standing height

/** joint angles (radians, + = anticlockwise on screen), 0 = as drawn (arms hanging out a little, legs apart) */
export type PupPose = Record<'torso' | 'head' | 'uarm_a' | 'farm_a' | 'uarm_b' | 'farm_b' | 'thigh_a' | 'shin_a' | 'thigh_b' | 'shin_b', number>;
export const pupZero = (): PupPose => ({ torso: 0, head: 0, uarm_a: 0, farm_a: 0, uarm_b: 0, farm_b: 0, thigh_a: 0, shin_a: 0, thigh_b: 0, shin_b: 0 });

export class Puppet {
  /** sits on his hips (the pelvis): turn this for a flip or a lean, scale it for squash and stretch */
  readonly root = new THREE.Group();
  readonly joints: Record<string, THREE.Group> = {};
  private mats: THREE.MeshBasicMaterial[] = [];
  /** the angle each joint is really at: it chases the pose on a spring, so it lags and overshoots (the wobble) */
  private ang = pupZero(); private vel = pupZero();
  constructor(height: number) {
    const s = height / (FIG_BOT - FIG_TOP), L = new THREE.TextureLoader();
    const P = RIG.parts as Record<string, { x0: number; y0: number; w: number; h: number; parent: string | null; pivot: number[] }>;
    for (const nm of Object.keys(P)) {
      const p = P[nm], g = new THREE.Group(); g.name = 'pup_' + nm; this.joints[nm] = g;
      // front and back: each picture only shows from its own side, so a front or back flip turns his back to us halfway round
      for (const back of [false, true]) {
        const q = back ? (RIGK.parts as typeof P)[nm] : p, u = PICS[`./dad2d/${back ? 'pupk' : 'pup'}-${nm}.webp`]; if (!q || !u) continue;
        const t = L.load(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        const m = new THREE.MeshBasicMaterial({ map: t, color: 0xffffff, toneMapped: false, transparent: true, alphaTest: 0.04, depthWrite: false, side: THREE.FrontSide });
        this.mats.push(m);
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(q.w * s, q.h * s), m); mesh.renderOrder = 10 + ORDER[nm];
        // the picture sits so its joint is at the group's origin (the back one was cut turned round, so it lines up the same)
        mesh.position.set((q.x0 + q.w / 2 - q.pivot[0]) * s, -(q.y0 + q.h / 2 - q.pivot[1]) * s, (back ? -1 : 1) * ORDER[nm] * 0.002);
        if (back) mesh.rotation.y = Math.PI;
        g.add(mesh);
      }
    }
    for (const nm of Object.keys(P)) {
      const p = P[nm], g = this.joints[nm];
      if (!p.parent) { this.root.add(g); continue; }
      const q = P[p.parent];
      g.position.set((p.pivot[0] - q.pivot[0]) * s, -(p.pivot[1] - q.pivot[1]) * s, 0);
      this.joints[p.parent].add(g);
    }
  }
  set clip(pl: THREE.Plane[] | null) { for (const m of this.mats) m.clippingPlanes = pl; }
  set opacity(o: number) { for (const m of this.mats) { m.opacity = o; } }
  /** chase the pose. stiff: how quick (rad/s² per rad), damp: how much the overshoot dies away */
  drive(want: PupPose, dt: number, stiff = 260, damp = 15) {
    const h = Math.min(dt, 1 / 30);
    for (const k of Object.keys(want) as (keyof PupPose)[]) {
      // the hands and feet (outer parts) are looser: they arrive late and swing past
      const loose = k.startsWith('farm') || k.startsWith('shin') || k === 'head' ? 0.6 : 1;
      this.vel[k] += (stiff * loose * (want[k] - this.ang[k]) - damp * Math.sqrt(loose) * this.vel[k]) * h;
      this.ang[k] += this.vel[k] * h;
      this.joints[k].rotation.z = this.ang[k];
    }
  }
  /** jump straight to a pose, no wobble (a cut) */
  snap(p: PupPose) { for (const k of Object.keys(p) as (keyof PupPose)[]) { this.ang[k] = p[k]; this.vel[k] = 0; this.joints[k].rotation.z = p[k]; } }
  kickJoint(k: keyof PupPose, v: number) { this.vel[k] += v; }
}

const cl = THREE.MathUtils.clamp, ss = (x: number) => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
/**
 * Dad's pose in the air from how fast he is going up (vy, the bounce is about 15.5) and how folded he is (c, landing 0..1).
 * The old 3D Dad's air pose, drawn flat: going up = one long line, arms overhead; the top = knees out in a frog tuck,
 * arms wide; coming down = arms floating up, legs reaching for the next seat. t keeps the arms and legs paddling.
 */
export function pupAir(vy: number, c: number, t: number, out: PupPose, mirror = 1): PupPose {
  const u = cl(vy / 15.5, -1.3, 1.4), r = ss((u - 0.15) / 0.55), f = ss((-u - 0.15) / 0.6), top = ss(1 - Math.abs(u) / 0.6), air = 1 - c;
  const paddle = Math.sin(t * 9), pedal = Math.sin(t * 11);
  // arms: a = his right (screen left), - turns it up and out. Overhead going up, wide at the top, floating up in a V coming down
  const arm = (-2.25 * r - 1.05 * top - 1.55 * f + 0.12 * f * paddle) * air + 0.35 * c;
  const elbow = (-0.25 * r + 0.35 * top + 0.5 * f) * air + 0.15 * c;
  // legs: together and pointed going up, knees out and feet tucked at the top, a pedal coming down; squat when landing
  const thigh = (0.12 * r - 1.35 * top - 0.3 * f + 0.18 * f * pedal) * air - 0.75 * c;
  const shin = (-0.05 * r + 2.15 * top + 0.45 * f - 0.2 * f * pedal) * air + 1.35 * c;
  out.uarm_a = arm; out.uarm_b = -arm * (0.92 + 0.08 * Math.sin(t * 3.1));
  out.farm_a = elbow + 0.08 * paddle * f; out.farm_b = -elbow + 0.08 * Math.sin(t * 9 + 1.7) * f;
  out.thigh_a = thigh; out.thigh_b = -thigh - 0.12 * f * Math.sin(t * 11 + 2);
  out.shin_a = shin; out.shin_b = -shin;
  out.torso = 0.06 * Math.sin(t * 4.3) * (top + f) * mirror;
  out.head = -0.08 * r + 0.12 * Math.sin(t * 5.1) * top;
  return out;
}
/** stood still: arms down by his sides, a slow breath */
export function pupStand(t: number, out: PupPose): PupPose {
  const b = Math.sin(t * 1.8) * 0.03;
  out.uarm_a = 0.38 + b; out.uarm_b = -0.38 - b; out.farm_a = 0.1; out.farm_b = -0.1;
  out.thigh_a = 0.08; out.thigh_b = -0.08; out.shin_a = -0.02; out.shin_b = 0.02; out.torso = 0; out.head = 0.03 * Math.sin(t * 0.9);
  return out;
}
/** a dad kick: one leg out to the side, arms out for balance */
export function pupKick(u: number, out: PupPose): PupPose {
  const k = Math.sin(Math.PI * cl(u, 0, 1));
  out.uarm_a = -0.9 * k + 0.3; out.uarm_b = 0.6 * k - 0.3; out.farm_a = 0.3; out.farm_b = -0.3;
  out.thigh_a = 0.1 * k; out.shin_a = -0.1 * k; out.thigh_b = 1.55 * k; out.shin_b = -0.15 * k; out.torso = -0.22 * k; out.head = 0.15 * k;
  return out;
}
/** getting hit or flung: everything everywhere */
export function pupFlail(t: number, out: PupPose): PupPose {
  out.uarm_a = -1.6 + 0.6 * Math.sin(t * 13); out.uarm_b = 1.4 + 0.6 * Math.sin(t * 11 + 1); out.farm_a = 0.6 * Math.sin(t * 17); out.farm_b = 0.6 * Math.sin(t * 15 + 2);
  out.thigh_a = -0.5 + 0.4 * Math.sin(t * 12); out.thigh_b = 0.5 + 0.4 * Math.sin(t * 10 + 1); out.shin_a = 0.6; out.shin_b = -0.6; out.torso = 0.1 * Math.sin(t * 7); out.head = 0.2 * Math.sin(t * 9);
  return out;
}

/** hung up by his underpants (the hand): everything hangs down and swings, a feeble kick now and then */
export function pupDangle(t: number, out: PupPose): PupPose {
  const sw = Math.sin(t * 3.2), k = Math.max(0, Math.sin(t * 2.1)) ** 3;
  out.uarm_a = 0.5 + 0.15 * sw; out.uarm_b = -0.5 + 0.15 * sw; out.farm_a = 0.15 + 0.1 * Math.sin(t * 4); out.farm_b = -0.15 + 0.1 * Math.sin(t * 4 + 1);
  out.thigh_a = 0.15 - 0.8 * k; out.shin_a = 0.4 + 1.0 * k; out.thigh_b = -0.1 + 0.08 * sw; out.shin_b = -0.35; out.torso = 0.06 * sw; out.head = -0.15 + 0.05 * sw;
  return out;
}
/** stomp: knees up high, then both legs shoot down straight onto whatever is under him (u 0..1) */
export function pupStomp(u: number, out: PupPose): PupPose {
  const up = Math.sin(Math.PI * Math.min(1, u / 0.45)) * (u < 0.45 ? 1 : 0), dn = u > 0.45 ? 1 : 0;
  out.uarm_a = -2.0 * up - 1.2 * dn; out.uarm_b = 2.0 * up + 1.2 * dn; out.farm_a = 0.3; out.farm_b = -0.3;
  out.thigh_a = -1.3 * up + 0.12 * dn; out.thigh_b = 1.3 * up - 0.12 * dn; out.shin_a = 2.0 * up; out.shin_b = -2.0 * up; out.torso = 0; out.head = -0.15 * dn;
  return out;
}
/** a big two-handed swing, overhead and down across him (the cheese spreader goes in his hands) (u 0..1) */
export function pupSwing(u: number, out: PupPose): PupPose {
  const w = u < 0.4 ? u / 0.4 : 1, hit = u < 0.4 ? 0 : Math.min(1, (u - 0.4) / 0.15), back = u > 0.75 ? (u - 0.75) / 0.25 : 0;
  const ss2 = (x: number) => x * x * (3 - 2 * x), W = ss2(w), Hh = ss2(hit), B = ss2(back);
  out.uarm_a = (-2.6 * W + 2.9 * Hh) * (1 - B) + 0.35 * B; out.uarm_b = (2.2 * W + 0.9 * Hh) * (1 - B) - 0.35 * B;
  out.farm_a = (-0.5 * W + 0.3 * Hh) * (1 - B); out.farm_b = (0.6 * W - 1.2 * Hh) * (1 - B);
  out.torso = (0.15 * W - 0.35 * Hh) * (1 - B); out.head = (-0.1 * W + 0.2 * Hh) * (1 - B);
  out.thigh_a = 0.15 * Hh * (1 - B); out.thigh_b = -0.3 * Hh * (1 - B); out.shin_a = 0; out.shin_b = 0.2 * Hh * (1 - B);
  return out;
}
