// Level pictures (npx vite --port 5174, tools/levels/shot.cjs): window.lineup() the level 2 mini bosses beside Dad,
// window.play() a mock of level 2 in play on a phone. Pictures for Luke before anything is built into the game.
import * as THREE from 'three';
import '../../src/fonts';
import { CastHero } from '../../src/cast';
import { DAD_GLB } from '../../src/cast_glb';
import { olive, pepperoni, pickle, cracker, pepperoniNib, pickle2, type CrackerKind } from '../../src/board';
const W = innerWidth, H = innerHeight;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(devicePixelRatio); r.setSize(W, H); document.body.appendChild(r.domElement);
r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
const sc = new THREE.Scene(); sc.background = new THREE.Color(0x1d2a22);
sc.add(new THREE.HemisphereLight(0xfff4e0, 0x403050, 1.6)); const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(2, 4, 5); sc.add(d);
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
const view = (cx: number, cy: number, halfW: number) => { const hh = halfW * H / W; cam.left = -halfW; cam.right = halfW; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix(); cam.position.set(cx, cy, 20); cam.lookAt(cx, cy, 0); };
const dad = async (x: number, y: number, pose = 'idle', vy = 0) => { const h = await CastHero.load(DAD_GLB); h.showRockets = false; for (const [n, o] of Object.entries(h.nodes)) if (/_(shades|lenses|nozzles|jets|flame_[LR])$/.test(n)) o.visible = false; h.root.position.set(x, y, 0); h.play(pose as any, 0); (h as any).airVy = vy; for (let k = 0; k < 40; k++) h.update(1 / 60); sc.add(h.root); return h; };
const glow = (x: number, y: number, rad: number, col = 0xff3020, op = 0.2) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!; const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const m = new THREE.Mesh(new THREE.PlaneGeometry(rad * 2, rad * 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: col, transparent: true, opacity: op, depthWrite: false })); m.position.set(x, y, -1); sc.add(m); };

(window as any).lineup = async (ry = 0.0, s = 1.5) => {
  sc.background = new THREE.Color(0x24382c);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(30, 0.3, 4), new THREE.MeshStandardMaterial({ color: 0x8a5a2e, roughness: 0.8 })); fl.position.y = -0.15; sc.add(fl);
  await dad(-4.2, 0);
  [olive(), pepperoni(), pickle()].forEach((t, i) => { t.g.scale.setScalar(s); t.g.position.set(-1.3 + i * 2.6, 0, 0); t.g.rotation.y = ry; sc.add(t.g); });
  view(0, 1.25, 6.2); r.render(sc, cam);
};

// the inside of the couch at level 2: pine green quilting, a string of Christmas lights left over from the party
function wall(halfW: number, hh: number) {
  const c = document.createElement('canvas'); c.width = 780; c.height = Math.round(780 * hh / halfW); const g = c.getContext('2d')!, CW = c.width, CH = c.height;
  g.fillStyle = '#12261c'; g.fillRect(0, 0, CW, CH);
  const T = 130; g.strokeStyle = '#0a1710'; g.lineWidth = 5;
  for (let i = -CH; i < CW + CH; i += T) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + CH, CH); g.stroke(); g.beginPath(); g.moveTo(i, 0); g.lineTo(i - CH, CH); g.stroke(); }
  g.strokeStyle = 'rgba(70,120,90,0.16)'; g.lineWidth = 2; for (let i = -CH; i < CW + CH; i += T) { g.beginPath(); g.moveTo(i + 5, 0); g.lineTo(i + 5 + CH, CH); g.stroke(); g.beginPath(); g.moveTo(i + 5, 0); g.lineTo(i + 5 - CH, CH); g.stroke(); }
  g.fillStyle = '#0a1710'; for (let y = 0; y < CH + T; y += T / 2) for (let x = (Math.round(y / (T / 2)) % 2) * (T / 2); x < CW + T; x += T) { g.beginPath(); g.arc(x, y, 7, 0, 6.283); g.fill(); }
  // two swags of lights
  const cols = ['#ff4a3d', '#ffd23f', '#3ddc6a', '#4aa8ff', '#ff7ad1'];
  for (const [y0, sag, ph] of [[CH * 0.2, 90, 0], [CH * 0.63, 70, 2]] as number[][]) {
    g.strokeStyle = '#06100b'; g.lineWidth = 4; g.beginPath(); for (let x = -20; x <= CW + 20; x += 10) { const y = y0 + Math.sin((x / CW) * Math.PI * 2 + ph) * sag * 0.5 + (x / CW) * 60; x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
    for (let k = 0; k < 9; k++) { const x = 30 + k * (CW - 60) / 8, y = y0 + Math.sin((x / CW) * Math.PI * 2 + ph) * sag * 0.5 + (x / CW) * 60 + 14; const col = cols[k % 5];
      const gr = g.createRadialGradient(x, y, 0, x, y, 70); gr.addColorStop(0, col + '66'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(x - 70, y - 70, 140, 140);
      g.fillStyle = col; g.beginPath(); g.ellipse(x, y, 8, 12, 0, 0, 6.283); g.fill(); g.fillStyle = '#06100b'; g.fillRect(x - 5, y - 17, 10, 7); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
(window as any).play = async () => {
  const halfW = 3.9, hh = halfW * H / W, cy = hh;
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, hh * 2), new THREE.MeshBasicMaterial({ map: wall(halfW, hh) })); bg.position.set(0, cy, -3); sc.add(bg);
  const seats: [CrackerKind, number, number, number][] = [['saltine', -1.9, 1.6, 1.7], ['round', 1.7, 3.5, 1.5], ['wheat', -0.6, 5.6, 1.7], ['jelly', 2.2, 7.6, 1.5], ['saltine', -2.1, 9.3, 2.3], ['round', 1.6, 11.3, 1.5], ['wheat', -1.2, 13.2, 1.7], ['saltine', 2.0, 14.9, 1.7]];
  for (const [k, x, y, w] of seats) { const m = cracker(k, w); m.position.set(x, y, 0); sc.add(m); }
  const o = olive(); o.g.scale.setScalar(1.45); o.g.position.set(-2.1, 9.42, 0.2); glow(-2.1, 10.4, 1.9); sc.add(o.g);
  await dad(-0.35, 6.6, 'jump', 5);
  // a party pick and a button to collect
  view(0, cy, halfW); r.render(sc, cam);
};
(window as any).picks = async (s = 1.5) => {
  sc.background = new THREE.Color(0x24382c);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(30, 0.3, 4), new THREE.MeshStandardMaterial({ color: 0x8a5a2e, roughness: 0.8 })); fl.position.y = -0.15; sc.add(fl);
  await dad(-5.0, 0);
  [pepperoniNib('cut'), pepperoniNib('tied'), pickle2('whole'), pickle2('bitten')].forEach((t, i) => { t.g.scale.setScalar(s); t.g.position.set(-2.6 + i * 2.3 + (i > 1 ? 0.5 : 0), 0, 0); sc.add(t.g); });
  view(0, 1.25, 6.2); r.render(sc, cam);
};
(window as any).faces = async (s = 1.7, ry = 0) => {
  sc.background = new THREE.Color(0x24382c);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(30, 0.3, 4), new THREE.MeshStandardMaterial({ color: 0x8a5a2e, roughness: 0.8 })); fl.position.y = -0.15; sc.add(fl);
  [olive(), olive(true), pepperoniNib('cut'), pepperoniNib('cut', true), pickle2('whole'), pickle2('whole', true)].forEach((t, i) => { t.g.scale.setScalar(s); t.g.position.set(-5.1 + i * 1.9 + Math.floor(i / 2) * 0.35, 0, 0); t.g.rotation.y = ry; sc.add(t.g); });
  view(0, 1.45, 6.2); r.render(sc, cam);
};
(window as any).sc = sc; (window as any).render = () => r.render(sc, cam); (window as any).ready = true;
// the Meshy + Blender minis (art/pipeline/minis/out) beside the hand-made ones, same height
(window as any).meshy = async (s = 1.7, ry = 0, only = '') => {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  sc.background = new THREE.Color(0x24382c);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(30, 0.3, 4), new THREE.MeshStandardMaterial({ color: 0x8a5a2e, roughness: 0.8 })); fl.position.y = -0.15; sc.add(fl);
  const hand = [olive(), pepperoniNib('cut'), pickle2('whole')], names = ['olive', 'nib', 'pickle'];
  for (let i = 0; i < 3; i++) {
    if (only && only !== names[i]) continue;
    const x = only ? -1.2 : -5.1 + i * 3.8 + i * 0.35;
    const t = hand[i]; t.g.scale.setScalar(s); t.g.position.set(x, 0, 0); t.g.rotation.y = ry; sc.add(t.g); t.g.updateMatrixWorld(true);
    const hh = new THREE.Box3().setFromObject(P_body(t)).max.y;
    const g = (await new GLTFLoader().loadAsync('/art/pipeline/minis/out/' + names[i] + '.glb')).scene;
    g.scale.setScalar(hh * (names[i] === 'olive' ? 1.12 : 1)); g.position.set(x + (only ? 2.4 : 1.9), 0, 0); g.rotation.y = ry; sc.add(g);
  }
  if (only) view(0, 1.2, 3.2); else view(0, 1.45, 6.2);
  r.render(sc, cam);
};
const P_body = (t: any) => t.g;
// any row of models, hand-made by name or a GLB from art/pipeline/minis/out: window.row(['olive', 'olive.glb', 'olive2.glb'], turn)
(window as any).row = async (items: string[], ry = 0, s = 1.7, gap = 2.6) => {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  sc.background = new THREE.Color(0x24382c);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(30, 0.3, 4), new THREE.MeshStandardMaterial({ color: 0x8a5a2e, roughness: 0.8 })); fl.position.y = -0.15; sc.add(fl);
  const mk: any = { olive: () => olive(), nib: () => pepperoniNib('cut'), pickle: () => pickle2('whole') };
  const hs: any = { olive: 1.25, nib: 1.05, pickle: 1.55, ball: 1.5, chad: 1.9, don: 0.95, onion: 1.3 };
  for (let i = 0; i < items.length; i++) {
    const x = (i - (items.length - 1) / 2) * gap, it = items[i]; let g: THREE.Object3D;
    if (it.endsWith('.glb')) { g = (await new GLTFLoader().loadAsync('/art/pipeline/minis/out/' + it)).scene; const k = it.replace(/\d*\.glb/, ''); g.scale.setScalar(s * hs[k] * (it === 'olive.glb' ? 1.25 : 1)); }
    else { g = mk[it]().g; g.scale.setScalar(s); }
    g.position.set(x, 0, 0); g.rotation.y = ry; sc.add(g);
  }
  view(0, 1.3, Math.max(3.4, items.length * gap / 2 + 0.6)); r.render(sc, cam);
};
// one hand-made mini alone on a plain light background (a reference picture for Meshy's image-to-3D)
(window as any).solo = async (name: string, ry = 0.35) => {
  sc.background = new THREE.Color(0x9aa3ad);
  const mk: any = { olive: () => olive(), nib: () => pepperoniNib('cut'), pickle: () => pickle2('whole') };
  const g = mk[name]().g; g.rotation.y = ry; sc.add(g); g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  view(c.x, c.y, Math.max(s.x, s.y) * 0.62); r.render(sc, cam);
};
// Don Camembert, a hand-built 3D reference for Meshy's image-to-3D (Meshy's own tries were a gnome and an egg, never a wheel)
(window as any).donRef = async (ry = 0.3) => {
  sc.background = new THREE.Color(0x9aa3ad); const g = new THREE.Group(); sc.add(g); g.rotation.y = ry; g.rotation.x = 0.12;
  const M = (c: number, ro = 0.45) => new THREE.MeshStandardMaterial({ color: c, roughness: ro });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
  const rind = M(0xf4eede, 0.6), gold = M(0xf2b21c, 0.3), black = M(0x1c1c22, 0.4), red = M(0xc8281e), white = M(0xffffff, 0.3), brown = M(0x3a2414), skin = M(0xe9e0cc, 0.6);
  // the wheel: wide and low, rounded edges, a wedge missing at the front with runny gold inside
  const R = 1.25, Hh = 0.72; const pts: THREE.Vector2[] = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI; pts.push(new THREE.Vector2(R - 0.16 + Math.cos(a) * 0.16, Hh / 2 + Math.sin(a) * (Hh / 2))); }
  pts.unshift(new THREE.Vector2(0, 0)); pts.push(new THREE.Vector2(0, Hh));
  const wedge = 0.5; add(new THREE.LatheGeometry(pts, 64, Math.PI / 2 + wedge / 2, Math.PI * 2 - wedge), rind);
  add(new THREE.CylinderGeometry(R - 0.14, R - 0.14, Hh - 0.1, 48), gold, 0, Hh / 2, 0);
  for (const [x, y, s] of [[-0.12, 0.2, 0.2], [0.1, 0.12, 0.17], [0, 0.34, 0.24], [0.02, 0.02, 0.2]] as number[][]) add(new THREE.SphereGeometry(s, 16, 12), gold, x, y, R - 0.12, 1, 1.25, 0.8);
  // face on the side wall: heavy lids, thin moustache
  for (const s of [-1, 1]) { const a = s * 0.62, x = Math.sin(a) * R, z = Math.cos(a) * R;
    const e = add(new THREE.SphereGeometry(0.15, 20, 14), white, x, 0.47, z - 0.05); const p = add(new THREE.SphereGeometry(0.075, 14, 10), brown, Math.sin(a * 0.96) * (R + 0.09), 0.44, Math.cos(a * 0.96) * (R + 0.09) - 0.05);
    const lid = add(new THREE.SphereGeometry(0.165, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45), skin, x, 0.48, z - 0.05); lid.rotation.z = -s * 0.2;
    const br = add(new THREE.BoxGeometry(0.34, 0.05, 0.08), brown, Math.sin(a) * (R + 0.03), 0.68, Math.cos(a) * (R + 0.03)); br.rotation.y = a; br.rotation.z = s * 0.12;
    const mo = add(new THREE.SphereGeometry(0.12, 12, 8), brown, Math.sin(a * 0.75) * (R + 0.02), 0.2, Math.cos(a * 0.75) * (R + 0.02), 1.3, 0.3, 0.5); mo.rotation.y = a * 0.75; mo.rotation.z = -s * 0.2;
    add(new THREE.SphereGeometry(0.17, 16, 12), white, s * (R + 0.2), 0.3, 0.35);   // little glove hands
  }
  // fedora
  add(new THREE.CylinderGeometry(0.95, 0.98, 0.06, 40), black, 0, Hh + 0.05, 0); add(new THREE.CylinderGeometry(0.5, 0.6, 0.42, 32), black, 0, Hh + 0.28, 0); add(new THREE.SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), black, 0, Hh + 0.47, 0, 1, 0.3, 1);
  add(new THREE.CylinderGeometry(0.61, 0.62, 0.1, 32), red, 0, Hh + 0.14, 0);
  view(0, 0.6, 1.9); r.render(sc, cam);
};
// today's Dad alone on plain grey (the starting picture for his Meshy redo); ry turns him
(window as any).dadRef = async (ry = 0, half = 1.25, cy = 1.05) => {
  sc.background = new THREE.Color(0x9aa3ad); const h = await dad(0, 0); h.root.rotation.y = ry; view(0, cy, half); r.render(sc, cam);
};

// a Meshy rigged + animated GLB, one copy per pose: window.anim('dadU3-anim.glb', [['Idle',0.2],['Regular_Jump',0.5]], turn)
(window as any).anim = async (file: string, poses: [string, number][], ry = 0.35, gap = 1.7) => {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  sc.background = new THREE.Color(0x24382c);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(40, 0.3, 4), new THREE.MeshStandardMaterial({ color: 0x8a5a2e, roughness: 0.8 })); fl.position.y = -0.15; sc.add(fl);
  const names: string[] = [];
  for (let i = 0; i < poses.length; i++) {
    const gl = await new GLTFLoader().loadAsync('/art/pipeline/minis/meshy/' + file);
    if (!i) { names.push(...gl.animations.map((a) => a.name + ':' + a.duration.toFixed(2))); }
    const [nm, f] = poses[i]; const clip = gl.animations.find((a) => a.name === nm) || gl.animations[+nm];
    const g = gl.scene; g.traverse((o: any) => { o.frustumCulled = false; });
    if (clip) { const mx = new THREE.AnimationMixer(g); mx.clipAction(clip).play(); mx.setTime(clip.duration * f); }
    const w = new THREE.Group(); w.add(g); w.position.x = (i - (poses.length - 1) / 2) * gap; w.rotation.y = ry; sc.add(w);
  }
  view(0, 1.0, Math.max(2.6, poses.length * gap / 2 + 0.3)); r.render(sc, cam);
  return names;
};

// any GLB from art/pipeline/minis/meshy, front, framed on a height band: window.raw('dadY1r.glb', ry, cy, half)
(window as any).raw = async (file: string, ry = 0, cy = 0.5, half = 0.6, x = 0) => {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  sc.background = new THREE.Color(0x9aa3ad);
  const g = (await new GLTFLoader().loadAsync('/art/pipeline/minis/meshy/' + file)).scene;
  const b = new THREE.Box3().setFromObject(g); const s = 1 / (b.max.y - b.min.y); g.scale.setScalar(s);
  g.position.set(x - ((b.min.x + b.max.x) / 2) * s, -b.min.y * s, -((b.min.z + b.max.z) / 2) * s); g.rotation.y = ry; sc.add(g);
  view(0, cy, half); r.render(sc, cam);
};

// studio look: soft room reflections + satin vinyl material, like the Meshy product pictures
(window as any).studio = async (file: string, ry = 0, cy = 0.5, half = 0.6, rough = 0.38) => {
  const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');
  const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  sc.children.filter((o: any) => o.isLight).forEach((o) => sc.remove(o));
  const k = new THREE.DirectionalLight(0xffffff, 1.3); k.position.set(1.5, 3, 4); sc.add(k);
  r.toneMappingExposure = (window as any).EXPO || 1.05; const Wn: any = window; if (Wn.TONE === 'neutral') r.toneMapping = THREE.NeutralToneMapping; if (Wn.ENVI != null) sc.environmentIntensity = Wn.ENVI; if (Wn.KEY != null) k.intensity = Wn.KEY; if (Wn.KEYC) k.color.set(Wn.KEYC);
  await (window as any).raw(file, ry, cy, half);
  sc.background = new THREE.Color(0xe6e6e6);
  if (Wn.ROUGH) sc.traverse((o: any) => { if (o.isMesh) { o.material.roughnessMap = null; o.material.roughness = Wn.ROUGH; o.material.metalness = 0; o.material.needsUpdate = true; } });
  if (Wn.FILL) { const hl = new THREE.HemisphereLight(0xfff2e6, 0x6b5a50, Wn.FILL); sc.add(hl); }
  if (rough > 0) sc.traverse((o: any) => { if (o.isMesh) { const m = o.material; o.material = new THREE.MeshPhysicalMaterial({ map: m.map, normalMap: m.normalMap, roughness: rough, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25, sheen: 0.3, envMapIntensity: 1.0 }); } });
  r.render(sc, cam);
};

// re-light whatever is in the scene with the matte studio look (after window.anim etc.)
(window as any).matte = async (bg = 0x2c3a30) => {
  const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');
  const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.35;
  sc.children.filter((o: any) => o.isLight).forEach((o) => sc.remove(o));
  const k = new THREE.DirectionalLight(0xfff1e4, 1.0); k.position.set(1.5, 3, 4); sc.add(k); sc.add(new THREE.HemisphereLight(0xfff2e6, 0x6b5a50, 0.9));
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.95; sc.background = new THREE.Color(bg);
  sc.traverse((o: any) => { if (o.isMesh && o.material && 'roughness' in o.material) { o.material.roughnessMap = null; o.material.roughness = 0.75; o.material.metalness = 0; o.material.needsUpdate = true; } });
  r.render(sc, cam);
};

// film every clip of a rigged GLB side by side: returns PNG data URLs, one per frame (all clips at the same 0..1 fraction)
(window as any).film = async (file: string, frames = 24, ry = 0.35, gap = 1.9, cols = 5) => {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const fl = new THREE.Mesh(new THREE.BoxGeometry(40, 0.3, 4), new THREE.MeshStandardMaterial({ color: 0x8a5a2e, roughness: 0.8 })); fl.position.y = -0.15;
  const base = await new GLTFLoader().loadAsync('/art/pipeline/minis/meshy/' + file);
  const { clone } = await import('three/examples/jsm/utils/SkeletonUtils.js');
  const clips = base.animations; const mx: any[] = []; const rows = Math.ceil(clips.length / cols);
  for (let i = 0; i < clips.length; i++) {
    const g = clone(base.scene); g.traverse((o: any) => { o.frustumCulled = false; });
    const cl = clips[i].clone(); for (const tr of cl.tracks) if (/hips.*position/i.test(tr.name)) { const v = tr.values; for (let k = 0; k < v.length; k += 3) { v[k] = v[0]; v[k + 2] = v[2]; } }
    const m = new THREE.AnimationMixer(g); m.clipAction(cl).play(); mx.push([m, cl]);
    const w = new THREE.Group(); w.add(g); const c = i % cols, rr = Math.floor(i / cols);
    w.position.set((c - (cols - 1) / 2) * gap, -rr * 2.7, 0); w.rotation.y = ry; sc.add(w);
    if (c === 0) { const f2 = fl.clone(); f2.position.y = -0.15 - rr * 2.7; sc.add(f2); }
  }
  await (window as any).matte();
  view(0, 1.05 - (rows - 1) * 1.35, cols * gap / 2 + 0.2);
  const out: string[] = [];
  for (let f = 0; f < frames; f++) { for (const [m, c] of mx) m.setTime(((window as any).FPS ? (f / (window as any).FPS) % c.duration : c.duration * f / frames)); r.render(sc, cam); out.push(r.domElement.toDataURL('image/png')); }
  return { names: clips.map((c: any) => c.name), out };
};
