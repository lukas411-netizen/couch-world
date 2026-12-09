// Human joint limits (Luke 2026-12-06: "how can we rig this guy up so he can't do things that humans can't do").
// Every frame, after all the pose layers, each limited bone's turn away from its rest pose is measured in the model's own
// frame (x = his left, y = up, z = toward the camera), split into a twist about the bone and a swing, and the swing's two
// parts and the twist are held inside human ranges. Ranges are written for his RIGHT side; the left side is the mirror.
import * as THREE from 'three';

/** [min, max] radians. sx = swing about the model x axis, sz = swing about the model z axis, tw = twist about the bone */
interface Lim { sx: [number, number]; sz: [number, number]; tw: [number, number]; child: string }
const D = Math.PI / 180;
// arms hang at rest, palms in. Right side is -x.
//  elbow: bends forward only (swing about x, negative = hand forward/up), a little give sideways, forearm turns +-80
//  wrist: palm-side bend (toward the body, +z for the right hand) 75, back bend 60, side to side 25, almost no twist
//  knee: bends back only; ankle; neck and head
const LIMITS: Record<string, Lim> = {
  LowerArm_R: { sx: [-150 * D, 5 * D], sz: [-12 * D, 12 * D], tw: [-85 * D, 85 * D], child: 'Hand_R' },
  Hand_R: { sx: [-28 * D, 28 * D], sz: [-60 * D, 75 * D], tw: [-15 * D, 15 * D], child: '' },
  LowerLeg_R: { sx: [-3 * D, 150 * D], sz: [-8 * D, 8 * D], tw: [-20 * D, 20 * D], child: 'Foot_R' },
  Foot_R: { sx: [-50 * D, 40 * D], sz: [-25 * D, 25 * D], tw: [-25 * D, 25 * D], child: '' },
  Neck: { sx: [-40 * D, 45 * D], sz: [-35 * D, 35 * D], tw: [-60 * D, 60 * D], child: 'Head' },
  Head: { sx: [-40 * D, 40 * D], sz: [-30 * D, 30 * D], tw: [-55 * D, 55 * D], child: '' },
};

interface Joint { b: THREE.Object3D; rest: THREE.Quaternion; R: THREE.Quaternion; Ri: THREE.Quaternion; t: THREE.Vector3; lim: Lim; mir: boolean }

/** call once with the bones at rest; returns a function to run each frame after posing. Unknown bones are skipped. */
export function makeLimiter(nodes: Record<string, THREE.Object3D>, model: THREE.Object3D) {
  model.updateMatrixWorld(true);
  const mq = model.getWorldQuaternion(new THREE.Quaternion()).invert();
  const joints: Joint[] = [];
  const want: [string, Lim, boolean][] = [];
  for (const [n, l] of Object.entries(LIMITS)) {
    want.push([n, l, false]);
    if (/_R$/.test(n)) want.push([n.replace(/_R$/, '_L'), { ...l, child: l.child.replace(/_R$/, '_L') }, true]);
  }
  for (const [n, lim, mir] of want) {
    const b = nodes[n]; if (!b) continue;
    const R = mq.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion()));   // rest turn, in the model's frame
    const p = b.getWorldPosition(new THREE.Vector3()), c = lim.child && nodes[lim.child] ? nodes[lim.child].getWorldPosition(new THREE.Vector3()) : null;
    // the twist axis: down the bone to its child; bones with no child use the parent's direction (the hand: the forearm)
    const par = b.parent as THREE.Object3D;
    const t = (c ? c.sub(p) : p.clone().sub(par.getWorldPosition(new THREE.Vector3()))).applyQuaternion(mq).normalize();
    joints.push({ b, rest: b.quaternion.clone(), R, Ri: R.clone().invert(), t, lim, mir });
  }
  const d = new THREE.Quaternion(), tw = new THREE.Quaternion(), sw = new THREE.Quaternion(), v = new THREE.Vector3();
  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), ax = new THREE.Vector3(), az = new THREE.Vector3();
  const clamp = (x: number, r: [number, number], mir: boolean) => mir ? THREE.MathUtils.clamp(x, -r[1], -r[0]) : THREE.MathUtils.clamp(x, r[0], r[1]);
  let hits = 0;
  const apply = () => {
    for (const j of joints) {
      // d = this frame's turn away from rest, in the model frame
      d.copy(j.rest).invert().multiply(j.b.quaternion); d.premultiply(j.R).multiply(j.Ri);
      if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w);
      // twist about t, swing = the rest
      v.set(d.x, d.y, d.z); const p = v.dot(j.t);
      tw.set(j.t.x * p, j.t.y * p, j.t.z * p, d.w).normalize();
      sw.copy(d).multiply(tw.clone().invert());
      let twA = 2 * Math.atan2(p, d.w); if (twA > Math.PI) twA -= 2 * Math.PI;
      // swing as a rotation vector, split along x and z (made square to the bone)
      const sa = 2 * Math.acos(THREE.MathUtils.clamp(sw.w, -1, 1)), s = Math.sqrt(Math.max(0, 1 - sw.w * sw.w));
      const rv = s > 1e-6 ? new THREE.Vector3(sw.x / s, sw.y / s, sw.z / s).multiplyScalar(sa > Math.PI ? sa - 2 * Math.PI : sa) : new THREE.Vector3();
      ax.copy(X).addScaledVector(j.t, -X.dot(j.t)).normalize(); az.copy(Z).addScaledVector(j.t, -Z.dot(j.t)).normalize();
      const cx = rv.dot(ax), cz = rv.dot(az);
      // the sign convention: mirror the left side (an x-mirror keeps x turns and flips z turns and the twist)
      const nx = THREE.MathUtils.clamp(cx, j.lim.sx[0], j.lim.sx[1]), nz = clamp(cz, j.lim.sz, j.mir), nt = clamp(twA, j.lim.tw, j.mir);
      if (Math.abs(nx - cx) < 1e-4 && Math.abs(nz - cz) < 1e-4 && Math.abs(nt - twA) < 1e-4) continue;
      hits++;
      const nv = ax.clone().multiplyScalar(nx).addScaledVector(az, nz), na = nv.length();
      sw.setFromAxisAngle(na > 1e-6 ? nv.divideScalar(na) : X, na);
      tw.setFromAxisAngle(j.t, nt);
      d.copy(sw).multiply(tw);
      // back to the bone's own frame
      d.premultiply(j.Ri).multiply(j.R);
      j.b.quaternion.copy(j.rest).multiply(d);
    }
  };
  return { apply, joints, hits: () => hits, reset: () => { hits = 0; } };
}

// Shoulder rhythm (Luke 2026-12-06: arms up made the armpits look "off or contorted"). A real arm only goes about 100-120
// degrees up at the ball joint; the rest comes from the collarbone and shoulder blade rising. Dad's model has Shoulder_L/R
// bones (art/pipeline/dadref/shoulder.mjs) carrying the top of the shoulder and the armpit. Each frame, after the pose and the
// limits, the arm's angle up from hanging is measured; past ARM_FREE part of it is handed to the Shoulder bone, the arm itself
// is turned back the same amount so the hand ends where the pose wanted it, and the shoulder rises like a person's does.
const ARM_FREE = 55 * D, ARM_SHARE = 0.38, ARM_LIFT_MAX = 32 * D;
export function makeShoulders(nodes: Record<string, THREE.Object3D>) {
  const sides: { S: THREE.Object3D; U: THREE.Object3D; L: THREE.Object3D; d0: THREE.Vector3; c: THREE.Vector3; set: THREE.Quaternion; ok: boolean }[] = [];
  for (const s of ['L', 'R']) {
    const S = nodes['Shoulder_' + s], U = nodes['UpperArm_' + s], L = nodes['LowerArm_' + s];
    if (!S || !U || !L || U.parent !== S) continue;
    // in the Shoulder's rest frame (= the Chest's): the hanging arm's direction, and the collarbone's (breastbone -> arm)
    const d0 = L.position.clone().applyQuaternion(U.quaternion).normalize(), c = U.position.clone().setY(0).normalize();
    sides.push({ S, U, L, d0, c, set: new THREE.Quaternion(), ok: false });
  }
  const raw = new THREE.Quaternion(), q = new THREE.Quaternion(), d = new THREE.Vector3(), ax = new THREE.Vector3();
  const apply = () => {
    for (const j of sides) {
      // the arm's turn as the pose meant it (relative to the chest). If nothing re-posed the arm since last frame, it still
      // holds our counter-turn, so put the shoulder's turn back on top first
      raw.copy(j.ok && j.U.quaternion.equals(j.set) ? q.copy(j.S.quaternion).multiply(j.U.quaternion) : j.U.quaternion);
      d.copy(j.L.position).applyQuaternion(raw).normalize();
      const e = j.d0.angleTo(d), lift = Math.min(ARM_LIFT_MAX, Math.max(0, e - ARM_FREE) * ARM_SHARE);
      ax.crossVectors(j.c, d); if (lift < 1e-4 || ax.lengthSq() < 1e-8) q.identity(); else q.setFromAxisAngle(ax.normalize(), lift);
      j.S.quaternion.copy(q); j.U.quaternion.copy(q.invert().multiply(raw)); j.set.copy(j.U.quaternion); j.ok = true;
    }
  };
  return { apply, n: sides.length };
}
