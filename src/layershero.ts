// The little guy of LAYER HOP as a real rigged 3D model (Tripo sculpt of the tiny-body bobblehead, Meshy rig and moves).
// He is drawn by three.js into his own small see-through canvas, and the game pastes that picture into its 2D scene at the right
// depth. Every move is a bones-only file in public/layers/guy; the game asks for a pose (which moves, at what time, how mixed,
// which way he is turned) and gets the canvas back.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const MOVES = ['idle', 'run', 'jump', 'backflip', 'hit', 'flyup', 'cheer', 'knock', 'open', 'scratch'];
export type Pose = { a: string; ta: number; b?: string; tb?: number; mix?: number; yaw: number; nod?: number; tilt?: number; big?: boolean; tuck?: number; lean?: number };

export const VIEW = 2.6;          // the canvas shows a square this many body-heights wide
export const FEET = 1.9 / VIEW;   // his feet sit this far down the canvas
let renderer: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.OrthographicCamera, pivot: THREE.Group, mixer: THREE.AnimationMixer;
let head: THREE.Object3D | null = null, size = 0;
const bones: Record<string, THREE.Object3D> = {};
const T = (window as any).TUCK = { up: -1.9, knee: 2.0, arm: 0.5, ax: 'x' };   // how far the thighs lift and the knees bend in a full tuck
const acts: Record<string, THREE.AnimationAction> = {};
export const DUR: Record<string, number> = {};
const qx = new THREE.Quaternion(), e = new THREE.Euler();

export async function loadGuy(base = 'layers/guy/') {
  const cv = document.createElement('canvas');
  renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
  renderer.setClearColor(0x000000, 0); renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0xc97a3a, 2.4));
  const key = new THREE.DirectionalLight(0xfff0d8, 2.2); key.position.set(1.5, 2.5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffb070, 1.6); rim.position.set(-2, 1.5, -3); scene.add(rim);
  cam = new THREE.OrthographicCamera(-VIEW / 2, VIEW / 2, 1.9, 1.9 - VIEW, 0.1, 50); cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0);
  const L = new GLTFLoader(), get = (n: string) => new Promise<any>((ok) => L.load(base + n + '.glb', ok, undefined, () => ok(null)));
  const [body, ...clips] = await Promise.all([get('base'), ...MOVES.map(get)]);
  pivot = new THREE.Group(); pivot.add(body.scene); scene.add(pivot);
  body.scene.traverse((o: any) => { if (o.isBone) bones[o.name] = o; if (o.isBone && o.name === 'Head') head = o; if (o.isMesh) { o.frustumCulled = false; if (o.material) { o.material.metalness = 0; o.material.roughness = 0.78; } } });
  mixer = new THREE.AnimationMixer(body.scene);
  clips.forEach((gl, i) => {
    if (!gl || !gl.animations[0]) return; const clip: THREE.AnimationClip = gl.animations[0];
    // the game moves him, not the clip: keep the hips' up and down, drop their travel along the ground
    for (const tr of clip.tracks) if (tr.name === 'Hips.position') { const v = tr.values; for (let k = 0; k < v.length; k += 3) { v[k] = v[0]; v[k + 2] = v[2]; } }
    const a = mixer.clipAction(clip); a.play(); a.setEffectiveWeight(0); acts[MOVES[i]] = a; DUR[MOVES[i]] = clip.duration;
  });
}
export function drawGuy(p: Pose): HTMLCanvasElement {
  const want = p.big ? 1024 : 512; if (want !== size) { size = want; renderer.setSize(size, size, false); }
  const m = p.b && acts[p.b] ? Math.max(0, Math.min(1, p.mix ?? 0)) : 0;
  for (const n in acts) acts[n].setEffectiveWeight(0);
  const A = acts[p.a] || acts.idle; A.setEffectiveWeight(1 - m); A.time = p.ta;
  if (m > 0) { const B = acts[p.b!]; B.setEffectiveWeight(m); B.time = p.tb ?? 0; }
  mixer.update(0);
  if (p.tuck) {   // knees up to the chest, on top of whatever move is playing
    const k = p.tuck, rot = (n: string, x: number, z = 0) => { const b = bones[n]; if (b) { e.set(T.ax === 'x' ? x : 0, 0, T.ax === 'z' ? x : z); qx.setFromEuler(e); b.quaternion.multiply(qx); } };
    rot('LeftUpLeg', T.up * k); rot('RightUpLeg', T.up * k * 0.9); rot('LeftLeg', T.knee * k); rot('RightLeg', T.knee * k * 0.95);
    rot('LeftArm', 0, -T.arm * k); rot('RightArm', 0, T.arm * k); rot('Spine', 0.25 * k);
  }
  if (head && (p.nod || p.tilt)) { e.set(p.nod || 0, 0, p.tilt || 0); qx.setFromEuler(e); head.quaternion.multiply(qx); }   // the bobble
  pivot.rotation.y = p.yaw; pivot.rotation.x = p.lean || 0;
  renderer.render(scene, cam); return renderer.domElement;
}
