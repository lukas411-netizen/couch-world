// Meshy-rigged Dad -> the game's Dad rig. The game poses Dad's bones by name in code (Hips, Spine, Chest, UpperArm_L ...)
// and assumes every bone sits at rotation zero when he stands straight with his arms hanging down. Meshy's rig has its own
// names and its bones are turned every which way at rest. This rebuilds him: same mesh and weights, bones renamed, the rest
// pose straightened (arms down, legs straight) and every bone's rest rotation zero. Meshy's moves are carried across by
// world-space turn (how far each body part turned from where it was made), so they look the same on the new bones.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

const NAME: Record<string, string> = {
  Hips: 'Hips', Spine02: 'Spine', Spine01: 'Spine1', Spine: 'Chest', neck: 'Neck', Head: 'Head', head_end: 'HeadTop', headfront: 'HeadFront',
  LeftShoulder: 'Shoulder_L', LeftArm: 'UpperArm_L', LeftForeArm: 'LowerArm_L', LeftHand: 'Hand_L',
  RightShoulder: 'Shoulder_R', RightArm: 'UpperArm_R', RightForeArm: 'LowerArm_R', RightHand: 'Hand_R',
  LeftUpLeg: 'UpperLeg_L', LeftLeg: 'LowerLeg_L', LeftFoot: 'Foot_L', LeftToeBase: 'Toe_L',
  RightUpLeg: 'UpperLeg_R', RightLeg: 'LowerLeg_R', RightFoot: 'Foot_R', RightToeBase: 'Toe_R',
};
const HIP_H = 0.904;   // the old Dad's hip height: keeps every seat, kneel and couch spot where it was
const FPS = 30;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

type Bind = { bones: THREE.Bone[]; par: number[]; j: THREE.Vector3[]; q: THREE.Quaternion[] };
function bindOf(sk: THREE.Skeleton): Bind {
  const j: THREE.Vector3[] = [], q: THREE.Quaternion[] = [];
  for (const inv of sk.boneInverses) { const m = inv.clone().invert(), p = V(), r = new THREE.Quaternion(), s = V(); m.decompose(p, r, s); j.push(p); q.push(r); }
  return { bones: sk.bones, par: sk.bones.map((b) => sk.bones.indexOf(b.parent as THREE.Bone)), j, q };
}

(window as any).build = async (meshFile: string, clipFiles: string[], want: Record<string, string>, opt: any = {}) => {
  const L = new GLTFLoader(), log: string[] = [];
  const tg = await L.loadAsync(meshFile); tg.scene.updateMatrixWorld(true);
  let sm!: THREE.SkinnedMesh; tg.scene.traverse((o) => { if ((o as any).isSkinnedMesh) sm = o as THREE.SkinnedMesh; });
  const B = bindOf(sm.skeleton), n = B.bones.length, nm = B.bones.map((b) => NAME[b.name] ?? b.name), ix = (s: string) => nm.indexOf(s);
  // ---- the straightened rest pose: a world turn for each bone, children of an unset bone turn with it
  const rho: THREE.Quaternion[] = Array.from({ length: n }, () => new THREE.Quaternion());
  const aim = (b: string, c: string, to: THREE.Vector3) => { const i = ix(b), k = ix(c); const d = B.j[k].clone().sub(B.j[i]).normalize(); rho[i].setFromUnitVectors(d, to.clone().normalize()); log.push(`${b} bind dir ${d.toArray().map((x) => x.toFixed(2))}`); };
  const set = new Set<number>();
  const A = opt.arm ?? 0.14;
  for (const [s, sx] of [['L', 1], ['R', -1]] as const) {
    aim('UpperArm_' + s, 'LowerArm_' + s, V(sx * A, -1, 0)); aim('LowerArm_' + s, 'Hand_' + s, V(sx * A * 0.6, -1, 0.06));
    aim('UpperLeg_' + s, 'LowerLeg_' + s, V(sx * 0.03, -1, 0)); aim('LowerLeg_' + s, 'Foot_' + s, V(0, -1, 0));
    for (const b of ['UpperArm_', 'LowerArm_', 'UpperLeg_', 'LowerLeg_']) set.add(ix(b + s));
  }
  if (opt.spine) { aim('Spine', 'Spine1', V(0, 1, 0)); aim('Spine1', 'Chest', V(0, 1, 0)); aim('Chest', 'Neck', V(0, 1, 0)); aim('Neck', 'Head', V(0, 1, 0)); for (const b of ['Spine', 'Spine1', 'Chest', 'Neck']) set.add(ix(b)); }
  for (let i = 0; i < n; i++) if (!set.has(i) && B.par[i] >= 0) rho[i].copy(rho[B.par[i]]);   // bones are listed parents first
  // posed joints
  const jr: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) { const p = B.par[i]; jr[i] = p < 0 ? B.j[i].clone() : B.j[i].clone().sub(B.j[p]).applyQuaternion(rho[p]).add(jr[p]); }
  // ---- skin the mesh into that pose on the CPU
  const g = sm.geometry, pos = g.attributes.position, nor = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const S = rho.map((r, i) => new THREE.Matrix4().makeTranslation(jr[i].x, jr[i].y, jr[i].z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(r)).multiply(new THREE.Matrix4().makeTranslation(-B.j[i].x, -B.j[i].y, -B.j[i].z)));
  const P = new Float32Array(pos.count * 3), N = new Float32Array(pos.count * 3), v = V(), acc = V(), nn = V(), an = V(), t = V();
  const nmat = new THREE.Matrix3().getNormalMatrix(sm.bindMatrix);
  let minY = 1e9, maxY = -1e9;
  for (let k = 0; k < pos.count; k++) {
    v.fromBufferAttribute(pos, k).applyMatrix4(sm.bindMatrix); nn.fromBufferAttribute(nor, k).applyMatrix3(nmat).normalize();
    acc.set(0, 0, 0); an.set(0, 0, 0);
    for (let c = 0; c < 4; c++) { const w = sw.getComponent(k, c); if (!w) continue; const bi = si.getComponent(k, c); acc.addScaledVector(t.copy(v).applyMatrix4(S[bi]), w); an.addScaledVector(t.copy(nn).applyQuaternion(rho[bi]), w); }
    P[k * 3] = acc.x; P[k * 3 + 1] = acc.y; P[k * 3 + 2] = acc.z; an.normalize(); N[k * 3] = an.x; N[k * 3 + 1] = an.y; N[k * 3 + 2] = an.z;
    minY = Math.min(minY, acc.y); maxY = Math.max(maxY, acc.y);
  }
  const hi = ix('Hips'), sc = (opt.hip ?? HIP_H) / (jr[hi].y - minY), O = V(jr[hi].x, minY, jr[hi].z);
  for (let k = 0; k < pos.count; k++) { P[k * 3] = (P[k * 3] - O.x) * sc; P[k * 3 + 1] = (P[k * 3 + 1] - O.y) * sc; P[k * 3 + 2] = (P[k * 3 + 2] - O.z) * sc; }
  const jo = jr.map((p) => p.clone().sub(O).multiplyScalar(sc));
  log.push(`scale ${sc.toFixed(5)} height ${((maxY - minY) * sc).toFixed(3)} hips ${jo[hi].toArray().map((x) => x.toFixed(3))}`);
  // ---- the new rig: Root at the floor, every bone at rotation zero
  const root = new THREE.Bone(); root.name = 'Root';
  const nb = nm.map((s) => { const b = new THREE.Bone(); b.name = s; return b; });
  for (let i = 0; i < n; i++) { const p = B.par[i]; (p < 0 ? root : nb[p]).add(nb[i]); nb[i].position.copy(p < 0 ? jo[i] : jo[i].clone().sub(jo[p])); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  geo.setAttribute('uv', g.attributes.uv); geo.setAttribute('skinIndex', si); geo.setAttribute('skinWeight', sw); geo.setIndex(g.index);
  const om = sm.material as THREE.MeshStandardMaterial;
  const mat = new THREE.MeshStandardMaterial({ name: 'Dad_body', map: om.map, roughness: opt.rough ?? 0.85, metalness: 0, side: THREE.DoubleSide });
  if (mat.map) mat.map.userData.mimeType = 'image/jpeg';
  const body = new THREE.SkinnedMesh(geo, mat); body.name = 'Dad_body';
  const dad = new THREE.Group(); dad.name = 'Dad'; dad.add(root, body);
  dad.updateMatrixWorld(true);
  // skin indices count the Meshy bones in their own order, so Root goes on the END of the list (it was first: every vertex followed the wrong bone)
  body.bind(new THREE.Skeleton([...nb, root], [...jo.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)), new THREE.Matrix4()]), new THREE.Matrix4());
  dad.userData = { height_m: +((maxY - minY) * sc).toFixed(3), character: 'dad', source: opt.source ?? 'Meshy rig (Luke flatter-ears model)' };
  // ---- moves: world turn of each source bone from its made pose, put onto the straightened bones
  const clips: THREE.AnimationClip[] = [];
  for (const f of clipFiles) {
    const src = await L.loadAsync(f); let ssm!: THREE.SkinnedMesh; src.scene.traverse((o) => { if ((o as any).isSkinnedMesh) ssm = o as THREE.SkinnedMesh; });
    const SB = bindOf(ssm.skeleton), map = SB.bones.map((b) => nm.indexOf(NAME[b.name] ?? b.name)), mixer = new THREE.AnimationMixer(src.scene);
    const hipsB = SB.j[SB.bones.findIndex((b) => b.name === 'Hips')];
    for (const c of src.animations) {
      const to = want[c.name]; if (!to) continue;
      const a = mixer.clipAction(c); a.play();
      const fps = /^(idle|fall|stomp|sit|sitdrink|drink|doze|lost|pickup)$/.test(to) ? 15 : FPS, F = Math.max(2, Math.round(c.duration * fps) + 1), times = new Float32Array(F), qv = Array.from({ length: n }, () => new Float32Array(F * 4)), hp = new Float32Array(F * 3);
      const W: THREE.Quaternion[] = Array.from({ length: n }, () => new THREE.Quaternion()), wq = new THREE.Quaternion(), lq = new THREE.Quaternion(), hw = V();
      const lockY = /^(jump|fall)$/.test(to);
      for (let fi = 0; fi < F; fi++) {
        const tt = Math.min(c.duration, fi / fps); times[fi] = tt; mixer.setTime(tt); src.scene.updateMatrixWorld(true);
        for (let si2 = 0; si2 < SB.bones.length; si2++) { const i = map[si2]; if (i < 0) continue; SB.bones[si2].getWorldQuaternion(wq); W[i].copy(wq).multiply(SB.q[si2].clone().invert()).multiply(rho[i].clone().invert()); }
        for (let i = 0; i < n; i++) {
          const p = B.par[i]; lq.copy(p < 0 ? W[i] : W[p].clone().invert().multiply(W[i])).normalize();
          const o = fi * 4, prev = fi ? qv[i].subarray(o - 4, o) : null;
          if (prev && prev[0] * lq.x + prev[1] * lq.y + prev[2] * lq.z + prev[3] * lq.w < 0) lq.set(-lq.x, -lq.y, -lq.z, -lq.w);
          qv[i].set([lq.x, lq.y, lq.z, lq.w], o);
        }
        SB.bones.find((b) => b.name === 'Hips')!.getWorldPosition(hw);
        const dy = lockY ? 0 : (hw.y - hipsB.y) * sc;
        hp.set([jo[hi].x, jo[hi].y + dy, jo[hi].z], fi * 3);
      }
      a.stop();
      const tracks: THREE.KeyframeTrack[] = [new THREE.VectorKeyframeTrack('Hips.position', times, hp)];
      for (let i = 0; i < n; i++) { if (/^(HeadTop|HeadFront)$/.test(nm[i])) continue; const tr = new THREE.QuaternionKeyframeTrack(nm[i] + '.quaternion', times, qv[i]); tr.optimize(); tracks.push(tr); }
      clips.push(new THREE.AnimationClip(to, c.duration, tracks));
      log.push(`clip ${c.name} -> ${to} ${c.duration.toFixed(2)}s`);
    }
  }
  const glb: ArrayBuffer = await new Promise((res, rej) => new GLTFExporter().parse(dad, (r) => res(r as ArrayBuffer), rej, { binary: true, animations: clips }));
  const u8 = new Uint8Array(glb); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return { log, b64: btoa(s) };
};
(window as any).ready = true;

// ---- look at him: several CastHeroes side by side, each set up by a little function, matte light like the game should use
import { CastHero } from '../../src/cast';
(window as any).show = async (file: string, setups: string[], w = 1600, h = 700, gap = 1.6) => {
  const buf = new Uint8Array(await (await fetch(file)).arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  const url = 'data:model/gltf-binary;base64,' + btoa(s);
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(w, h); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.95; document.body.appendChild(r.domElement);
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0xd9d4cc);
  const key = new THREE.DirectionalLight(0xfff1e4, 1.0); key.position.set(1.5, 3, 4); sc.add(key, new THREE.HemisphereLight(0xfff2e6, 0x6b5a50, 0.9));
  const hs: CastHero[] = [];
  for (let i = 0; i < setups.length; i++) {
    const hh = await CastHero.load(url); hh.showRockets = false; hh.root.position.x = (i - (setups.length - 1) / 2) * gap;
    new Function('h', 'THREE', setups[i])(hh, THREE);
    for (let k = 0; k < 40; k++) hh.update(1 / 60);
    sc.add(hh.root); hs.push(hh);
  }
  const half = Math.max(setups.length * gap / 2 + 0.3, 1.4) ;
  const cam = new THREE.OrthographicCamera(-half, half, half * h / w, -half * h / w, 0.1, 50); cam.position.set(0, 1.05, 10); cam.lookAt(0, 1.05, 0);
  r.render(sc, cam); (window as any).H = hs; return 'ok';
};
(window as any).dbg = async (built: string, src: string, clip: string, srcClip: string, t: number) => {
  const L = new GLTFLoader(); const a = await L.loadAsync(built), b = await L.loadAsync(src);
  const out: string[] = [];
  const run = (g: any, c: string) => { const m = new THREE.AnimationMixer(g.scene); m.clipAction(g.animations.find((x: any) => x.name === c)).play(); m.setTime(t); g.scene.updateMatrixWorld(true); };
  run(a, clip); run(b, srcClip);
  const pos = (g: any, n: string) => { const o = g.scene.getObjectByName(n); const v = new THREE.Vector3(); o.getWorldPosition(v); return v; };
  const pairs = [['Hips', 'Hips'], ['Chest', 'Spine'], ['Shoulder_R', 'RightShoulder'], ['UpperArm_R', 'RightArm'], ['LowerArm_R', 'RightForeArm'], ['Hand_R', 'RightHand'], ['UpperLeg_L', 'LeftUpLeg'], ['LowerLeg_L', 'LeftLeg'], ['Foot_L', 'LeftFoot'], ['Head', 'Head']];
  const h0 = pos(a, 'Hips'), h1 = pos(b, 'Hips');
  for (const [x, y] of pairs) { const p = pos(a, x).sub(h0), q = pos(b, y).sub(h1).multiplyScalar(0.9013); out.push(`${x}: tgt ${p.toArray().map((v) => v.toFixed(2))} src ${q.toArray().map((v) => v.toFixed(2))}`); }
  return out.join('\n');
};
// one posed Dad on a see-through background, soft matte light, framed tight: a sprite test
(window as any).sprite = async (file: string, setup: string, px = 900, ry = 0.25) => {
  const buf = new Uint8Array(await (await fetch(file)).arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  const h = await CastHero.load('data:model/gltf-binary;base64,' + btoa(s)); h.showRockets = false; new Function('h', 'THREE', setup)(h, THREE); for (let k = 0; k < 2; k++) h.update(1 / 60);
  h.root.rotation.y += ry; h.root.updateMatrixWorld(true);
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(px, px); r.setClearColor(0, 0);
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; r.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(); const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');
  const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (sc as any).environmentIntensity = 0.35;
  const key = new THREE.DirectionalLight(0xfff1e4, 1.1); key.position.set(1.5, 3, 4); const rim = new THREE.DirectionalLight(0xffe6cc, 0.6); rim.position.set(-3, 2, -2);
  sc.add(key, rim, new THREE.HemisphereLight(0xfff2e6, 0x6b5a50, 0.9), h.root);
  h.root.traverse((o: any) => { if (o.isMesh) { o.material.roughness = 0.8; o.material.metalness = 0; o.material.roughnessMap = null; } });
  const box = new THREE.Box3().setFromObject(h.root, true), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3()), half = Math.max(sz.x, sz.y) / 2 * 1.05;
  const cam = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 50); cam.position.set(c.x, c.y, c.z + 10); cam.lookAt(c);
  r.render(sc, cam); return r.domElement.toDataURL('image/png');
};

// ---- a filmed move reel: one CastHero driven frame by frame by a little script, the camera following him like the game.
// window.reel(file, seconds, fps, script, w, h): script is the body of (h, t, dt, s, THREE) run before every update; s keeps state.
(window as any).reel = async (file: string, secs: number, fps: number, script: string, w = 420, hgt = 600, bg = 0x1e2a30) => {
  const buf = new Uint8Array(await (await fetch(file)).arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  const h = await CastHero.load('data:model/gltf-binary;base64,' + btoa(s)); h.showRockets = false; h.idle = false;
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(2); r.setSize(w, hgt);
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.95; r.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(); sc.background = new THREE.Color(bg);
  const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');
  const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (sc as any).environmentIntensity = 0.35;
  const key = new THREE.DirectionalLight(0xfff1e4, 1.0); key.position.set(1.5, 3, 4); sc.add(key, new THREE.HemisphereLight(0xfff2e6, 0x6b5a50, 0.9), h.root);
  h.root.traverse((o: any) => { if (o.isMesh && o.material) { o.material.roughness = 0.75; o.material.metalness = 0; o.material.roughnessMap = null; } });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 0.8), new THREE.MeshStandardMaterial({ color: 0xc77a4a, roughness: 0.85 })); seat.position.y = -0.125; sc.add(seat);
  const half = 1.9, cam = new THREE.OrthographicCamera(-half * w / hgt, half * w / hgt, half, -half, 0.1, 50);
  const fn = new Function('h', 't', 'dt', 's', 'THREE', 'seat', script); const st: any = {}; const out: string[] = []; const dt = 1 / 60; let camY = 1.3;
  const steps = Math.round(secs * 60), every = Math.round(60 / fps);
  for (let k = 0; k < steps; k++) {
    const t = k * dt; fn(h, t, dt, st, THREE, seat); h.update(dt);
    camY = st.camY ?? camY + ((h.root.position.y * 0.6 + 1.25) - camY) * Math.min(1, dt * 6);
    if (k % every === 0) { cam.zoom = st.zoom ?? 1; cam.updateProjectionMatrix(); cam.position.set(st.camX ?? 0, camY, 10); cam.lookAt(0, camY, 0); r.render(sc, cam); out.push(r.domElement.toDataURL('image/png')); }
  }
  return out;
};
