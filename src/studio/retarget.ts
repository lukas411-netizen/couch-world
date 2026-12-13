// THE STUDIO, Moves tab: fits ready-made human moves onto Dad's own skeleton (a trial, Luke 2026-12-05).
// The moves are Quaternius's Universal Animation Library, Standard (public domain, CC0): art/moves/ual/. Their skeleton has
// different bones and a different resting pose from Dad's, so each move is played on their skeleton, and every frame each of
// Dad's bones is turned to point the way theirs does. The result is an ordinary animation clip for Dad's model.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { extraSets, type MoveSet } from './moves';

const FILE = '/art/moves/ual/AnimationLibrary_Godot_Standard.glb';
// Dad's bone, their bone, and the bone each one points at (to line the two resting poses up). In order, parents first.
const MAP: [string, string, string | null, string | null][] = [
  ['Hips', 'DEF-hips', 'Spine', 'DEF-spine001'], ['Spine', 'DEF-spine001', 'Chest', 'DEF-spine003'], ['Chest', 'DEF-spine003', 'Neck', 'DEF-neck'], ['Neck', 'DEF-neck', 'Head', 'DEF-head'], ['Head', 'DEF-head', null, null],
  ['UpperArm_L', 'DEF-upper_armL', 'LowerArm_L', 'DEF-forearmL'], ['LowerArm_L', 'DEF-forearmL', null, 'DEF-handL'], ['UpperArm_R', 'DEF-upper_armR', 'LowerArm_R', 'DEF-forearmR'], ['LowerArm_R', 'DEF-forearmR', null, 'DEF-handR'],
  ['UpperLeg_L', 'DEF-thighL', 'LowerLeg_L', 'DEF-shinL'], ['LowerLeg_L', 'DEF-shinL', 'Foot_L', 'DEF-footL'], ['Foot_L', 'DEF-footL', null, null],
  ['UpperLeg_R', 'DEF-thighR', 'LowerLeg_R', 'DEF-shinR'], ['LowerLeg_R', 'DEF-shinR', 'Foot_R', 'DEF-footR'], ['Foot_R', 'DEF-footR', null, null],
];
const SKIP = /Pistol|Sword|Spell|Torch|_RM$|TPose/;
const wq = (o: THREE.Object3D) => o.getWorldQuaternion(new THREE.Quaternion());
const wp = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
const find = (root: THREE.Object3D, name: string) => { const o = root.getObjectByName(name); if (!o) throw new Error('no bone ' + name); return o; };

extraSets.push(async (dad): Promise<MoveSet | null> => {
  const head = await fetch(FILE, { method: 'HEAD' }); if (!head.ok || (head.headers.get('content-type') ?? '').includes('html')) return null;   // the library is not on this computer
  const src = await new GLTFLoader().loadAsync(FILE);
  const turn = dad.rotation.y; dad.rotation.y = 0; dad.updateMatrixWorld(true); src.scene.updateMatrixWorld(true);
  const rows = MAP.map(([t, s, tc, sc]) => ({ t: find(dad, t), s: find(src.scene, s), tc: tc ? find(dad, tc) : null, sc: sc ? find(src.scene, sc) : null }));
  // 1. their resting pose: which way each bone points, and how it is turned
  const sRest = rows.map((r) => ({ q: wq(r.s), dir: r.sc ? wp(r.sc).sub(wp(r.s)).normalize() : null }));
  // 2. put Dad into that same pose (parents first), and note how each of his bones is turned in it
  const keep = rows.map((r) => r.t.quaternion.clone()), was = rows.map((r) => wq(r.t)); let lastDir = new THREE.Vector3(0, 1, 0);
  const tRef = rows.map((r, i) => {
    dad.updateMatrixWorld(true);
    const want = sRest[i].dir, have = r.tc ? wp(r.tc).sub(wp(r.t)).normalize() : want && !r.tc && r.sc ? lastDir.clone() : null;   // a bone with no child of Dad's own (his forearm) points the way its parent does
    if (want && have) { const world = new THREE.Quaternion().setFromUnitVectors(have, want).multiply(wq(r.t)); r.t.quaternion.copy(wq(r.t.parent!).invert().multiply(world)); lastDir = want.clone(); }
    else r.t.quaternion.copy(wq(r.t.parent!).invert().multiply(was[i]));   // head and feet: level, the way he was built
    r.t.updateMatrixWorld(true); return wq(r.t);
  });
  rows.forEach((r, i) => r.t.quaternion.copy(keep[i])); dad.updateMatrixWorld(true);
  const off = rows.map((_, i) => sRest[i].q.clone().invert().multiply(tRef[i]));   // theirs at rest -> his at rest
  const hipsT = rows[0].t, hipsS = rows[0].s, hipRestS = wp(hipsS), hipRestT = hipsT.position.clone(), scale = wp(hipsT).y / hipRestS.y;
  const parentIdx = rows.map((r) => rows.findIndex((x) => x.t === r.t.parent)), rootQ = wq(hipsT.parent!), rootInv = rootQ.clone().invert();
  // 3. play each move on their skeleton and copy it across, 30 times a second
  const mixer = new THREE.AnimationMixer(src.scene), clips: THREE.AnimationClip[] = [];
  for (const c of src.animations) {
    if (SKIP.test(c.name)) continue;
    const act = mixer.clipAction(c); act.play();
    const n = Math.max(2, Math.ceil(c.duration * 30) + 1), times = new Float32Array(n), qs = rows.map(() => new Float32Array(n * 4)), pos = new Float32Array(n * 3), world: THREE.Quaternion[] = [];
    for (let f = 0; f < n; f++) {
      const tm = Math.min(c.duration, f / 30); times[f] = tm; mixer.setTime(tm); src.scene.updateMatrixWorld(true);
      rows.forEach((r, i) => { const w = wq(r.s).multiply(off[i]); world[i] = w; const pq = parentIdx[i] >= 0 ? world[parentIdx[i]] : rootQ; pq.clone().invert().multiply(w).toArray(qs[i], f * 4); });
      const d = wp(hipsS).sub(hipRestS).multiplyScalar(scale).applyQuaternion(rootInv); hipRestT.clone().add(d).toArray(pos, f * 3);
    }
    act.stop(); mixer.uncacheAction(c);
    const tracks: THREE.KeyframeTrack[] = rows.map((r, i) => new THREE.QuaternionKeyframeTrack(`${r.t.name}.quaternion`, times as any, qs[i] as any));
    tracks.push(new THREE.VectorKeyframeTrack(`${hipsT.name}.position`, times as any, pos as any));
    clips.push(new THREE.AnimationClip(c.name.replace(/_Loop$/, ''), c.duration, tracks));
  }
  dad.rotation.y = turn;
  return { name: 'Ready-made moves, fitted to Dad', clips };
});
