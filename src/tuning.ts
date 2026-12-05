// THE STUDIO's saved changes (Luke 2026-12-05: "i can mess around with shapes and colors and things like that ... i'd want to
// be able to change the position and the size of the PAST DUE on the bill"). Everything Luke changes in the Studio
// (studio.html, on his PC) is saved in tuning.json next to this file, and the game reads it here. Nothing in tuning.json
// means the game looks exactly as it was built.
import * as THREE from 'three';
import saved from './tuning.json';

/** one part of a hassle (a mesh), found by its place in the model. sig makes sure it is still the same part after the model's code changes. */
export interface PartTune { sig: string; color?: string; dx?: number; dy?: number; dz?: number; s?: number; hide?: boolean }
export interface HassleTune { size?: number; speed?: number; print?: Record<string, string | number>; parts?: Record<string, PartTune> }
export interface Tune { hassles: Record<string, HassleTune>; sounds: Record<string, any>; jump: Record<string, any> }

const clean = (t: any): Tune => ({ hassles: { ...(t?.hassles ?? {}) }, sounds: { ...(t?.sounds ?? {}) }, jump: { ...(t?.jump ?? {}) } });
export const TUNE: Tune = clean(JSON.parse(JSON.stringify(saved)));
const subs: (() => void)[] = [];
/** the Studio changing things live */
export function setTune(t: Tune) { const c = clean(JSON.parse(JSON.stringify(t))); TUNE.hassles = c.hassles; TUNE.sounds = c.sounds; TUNE.jump = c.jump; for (const f of subs) f(); }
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
