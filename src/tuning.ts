// THE STUDIO's saved changes (Luke 2026-12-05: "i can mess around with shapes and colors and things like that ... i'd want to
// be able to change the position and the size of the PAST DUE on the bill"). Everything Luke changes in the Studio
// (studio.html, on his PC) is saved in tuning.json next to this file, and the game reads it here. Nothing in tuning.json
// means the game looks exactly as it was built.
import * as THREE from 'three';
import saved from './tuning.json';

/** one part of a hassle (a mesh), found by its place in the model. sig makes sure it is still the same part after the model's code changes. */
export interface PartTune { sig: string; color?: string; dx?: number; dy?: number; dz?: number; s?: number; hide?: boolean }
export interface HassleTune { size?: number; speed?: number; print?: Record<string, string | number>; parts?: Record<string, PartTune> }
/** Dad himself: the sculpting dials that differ from how he was made (art/studio/characters.js), and where his hat sits. The game does not read this; the Studio rebuilds his model file from it on Save. */
export interface DadTune { look?: Record<string, any>; hat?: Record<string, number>; pose?: Record<string, number> }
/** Dad's posture: each dial turns a few of his bones a little, on top of whatever move he is doing. [bone, axis, which way] */
export const DAD_POSE: Record<string, [string, 'x' | 'y' | 'z', number][]> = {
  headNod: [['Head', 'x', 1]], headTilt: [['Head', 'z', 1]], lean: [['Spine', 'x', 1]], chest: [['Chest', 'x', 1]],
  armsOut: [['UpperArm_L', 'z', 1], ['UpperArm_R', 'z', -1]], armsFwd: [['UpperArm_L', 'x', -1], ['UpperArm_R', 'x', -1]], elbows: [['LowerArm_L', 'x', -1], ['LowerArm_R', 'x', -1]],
  legsApart: [['UpperLeg_L', 'z', 1], ['UpperLeg_R', 'z', -1]], knees: [['UpperLeg_L', 'x', -1], ['UpperLeg_R', 'x', -1], ['LowerLeg_L', 'x', 1.9], ['LowerLeg_R', 'x', 1.9], ['Foot_L', 'x', -0.9], ['Foot_R', 'x', -0.9]],
};
const AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
export type PoseDid = [THREE.Object3D, THREE.Quaternion][];
/** take last frame's posture turns off again, before this frame's moves (a bone no move touches would otherwise keep turning) */
export function poseDadOff(did: PoseDid) { for (const [b, q] of did) b.quaternion.multiply(q.invert()); did.length = 0; }
/** turn his bones by the posture dials, on top of whatever move he is doing; remembers what it did in `did` */
export function poseDadOn(find: (bone: string) => THREE.Object3D | undefined, pose: Record<string, number> | undefined, did: PoseDid) {
  if (!pose) return;
  for (const [k, v] of Object.entries(pose)) { if (!v) continue; for (const [bone, ax, sign] of DAD_POSE[k] ?? []) { const b = find(bone); if (!b) continue; const q = new THREE.Quaternion().setFromAxisAngle(AX[ax], v * sign); b.quaternion.multiply(q); did.push([b, q]); } }
}
export interface Tune { hassles: Record<string, HassleTune>; sounds: Record<string, any>; jump: Record<string, any>; dad: DadTune }

const clean = (t: any): Tune => ({ hassles: { ...(t?.hassles ?? {}) }, sounds: { ...(t?.sounds ?? {}) }, jump: { ...(t?.jump ?? {}) }, dad: { ...(t?.dad ?? {}) } });
export const TUNE: Tune = clean(JSON.parse(JSON.stringify(saved)));
const subs: (() => void)[] = [];
/** the Studio changing things live */
export function setTune(t: Tune) { const c = clean(JSON.parse(JSON.stringify(t))); TUNE.hassles = c.hassles; TUNE.sounds = c.sounds; TUNE.jump = c.jump; TUNE.dad = c.dad; for (const f of subs) f(); }
export function onTune(f: () => void) { subs.push(f); }

// ---- the writing printed on a hassle. One list per hassle: what can be changed, its plain name, and how it was built.
export interface Field { key: string; label: string; type: 'text' | 'color' | 'range'; def: string | number; min?: number; max?: number; step?: number }
const T = (key: string, label: string, def: string): Field => ({ key, label, type: 'text', def });
const C = (key: string, label: string, def: string): Field => ({ key, label, type: 'color', def });
const R = (key: string, label: string, def: number, min: number, max: number, step = 0.01): Field => ({ key, label, type: 'range', def, min, max, step });
export const PRINTS: Record<string, Field[]> = {
  bill: [T('line1', 'Top word', 'PAST'), T('line2', 'Bottom word', 'DUE'), R('size', 'Writing size', 1, 0.3, 1.8), R('x', 'Writing left / right', 0, -0.45, 0.45), R('y', 'Writing up / down', 0, -0.45, 0.45),
    R('tilt', 'Writing tilt', -0.06, -0.8, 0.8), C('ink', 'Stamp colour', '#d0140f'), C('paper', 'Paper colour', '#fffdf4'), R('frame', 'Box round the words', 1, 0, 1, 1)],
  honeyDo: [T('line1', 'Top word', 'HONEY'), T('line2', 'Bottom word', 'DO'), R('size', 'Writing size', 1, 0.3, 1.6), R('x', 'Writing left / right', 0, -0.4, 0.4), R('y', 'Writing up / down', 0, -0.3, 0.4),
    C('ink', 'Writing colour', '#12205e'), C('paper', 'Paper colour', '#ffe24d'), C('band', 'Top strip colour', '#c0261c'), C('tick', 'Tick colour', '#d0140f')],
  phone: [T('word', 'Who is calling', 'WORK'), T('small', 'Small line', 'incoming call'), R('size', 'Writing size', 1, 0.4, 1.6), C('ink', 'Writing colour', '#ffffff'), C('top', 'Screen colour, top', '#1b3a5c'), C('bottom', 'Screen colour, bottom', '#0c1626')],
  slip: [T('word', 'The words', 'SIGN HERE'), R('size', 'Writing size', 1, 0.4, 1.4), C('ink', 'Writing colour', '#d2201f'), C('paper', 'Paper colour', '#ffffff')],
};
/** what to print on this hassle: how it was built, with Luke's changes on top */
export function printOf(id: string): Record<string, any> {
  const o: Record<string, any> = {}; for (const f of PRINTS[id] ?? []) o[f.key] = f.def;
  return Object.assign(o, TUNE.hassles[id]?.print ?? {});
}

// ---- the parts of a hassle
/** every mesh of a model, always in the same order */
export function partsOf(root: THREE.Object3D): THREE.Mesh[] { const out: THREE.Mesh[] = []; root.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); }); return out; }
const sigOf = (m: THREE.Mesh) => `${m.geometry.type}@${m.position.x.toFixed(2)},${m.position.y.toFixed(2)}`;
/** number every part (userData.part, userData.sig), then put Luke's changes on: colour, place, size, hidden */
export function applyLook(id: string, root: THREE.Object3D) {
  const list = partsOf(root); list.forEach((m, i) => { m.userData.part = i; m.userData.sig = sigOf(m); });
  const ps = TUNE.hassles[id]?.parts; if (!ps) return;
  for (const [k, p] of Object.entries(ps)) {
    const m = list[+k]; if (!m || m.userData.sig !== p.sig) continue;
    if (p.hide) m.visible = false;
    m.position.x += p.dx ?? 0; m.position.y += p.dy ?? 0; m.position.z += p.dz ?? 0;
    if (p.s && p.s !== 1) m.scale.multiplyScalar(p.s);
    if (p.color) { const mat = (m.material as THREE.MeshStandardMaterial).clone(), was = mat.color.getHex(); if (mat.emissive && mat.emissive.getHex() === was) mat.emissive.set(p.color); mat.color.set(p.color); m.material = mat; }
  }
}
(window as any).__tune = { get: () => TUNE, set: setTune };
