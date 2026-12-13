// THE STUDIO, Dad tab (Luke 2026-12-05: "i need to be able to tinker with everything though. the players default pose.
// how his t shirt looks right now, the shape of him, his hat"). Dad is not a fixed model: he is sculpted from a list of
// dials by the Art Studio's own code (art/studio/characters.js, look `dadClassic`, the Dad the game ships). This tab
// turns those dials into big sliders and colour dots, rebuilds him on the spot, and Save writes the new model into the game.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
// @ts-ignore the Art Studio's sculpting code is plain JavaScript
import { build, LOOKS } from '../../art/studio/characters.js';
import { poseDadOn, poseDadOff, type PoseDid, type DadTune } from '../tuning';

const WHO = 'dadClassic';
type Dial = { key: string; name: string; lo: string; hi: string; min: number; max: number; def: number; bag: 'look' | 'hat' | 'pose' };
type Paint = { key: string; name: string };
type Group = { id: string; icon: string; name: string; view: [number, number, number]; dials: Dial[]; paints: Paint[]; onoff?: { key: string; name: string; off: any }[] };
const L = LOOKS[WHO] as Record<string, any>;
const D = (key: string, name: string, lo: string, hi: string, min: number, max: number, def = L[key] ?? 1): Dial => ({ key, name, lo, hi, min, max, def, bag: 'look' });
const H = (key: string, name: string, lo: string, hi: string, min: number, max: number, def: number): Dial => ({ key, name, lo, hi, min, max, def, bag: 'hat' });
const P = (key: string, name: string, lo: string, hi: string, min: number, max: number): Dial => ({ key, name, lo, hi, min, max, def: 0, bag: 'pose' });
// view: how far away, how high the camera looks, how far round he is turned
export const GROUPS: Group[] = [
  { id: 'body', icon: '🧍', name: 'Body', view: [4.6, 0.85, 0.45], paints: [{ key: 'skin', name: 'Skin' }],
    dials: [D('tall', 'Height', 'short', 'TALL', 0.85, 1.15, 1), D('wide', 'Build', 'thin', 'WIDE', 0.82, 1.25, 1), D('belly', 'Belly', 'flat', 'BIG', 0.3, 1.0), D('headSize', 'Head', 'small', 'BIG', 0.85, 1.25, 1), D('thick', 'Arms and legs', 'skinny', 'CHUNKY', 0.8, 1.3, 1)] },
  { id: 'face', icon: '🧔', name: 'Face', view: [1.7, 1.44, 0.3], paints: [{ key: 'hair', name: 'Hair and beard' }, { key: 'brow', name: 'Eyebrows' }, { key: 'eye', name: 'Eyes' }],
    onoff: [{ key: 'beard', name: 'Beard', off: 0 }],
    dials: [D('faceW', 'Face', 'narrow', 'WIDE', 0.88, 1.25), D('jawW', 'Jaw', 'narrow', 'WIDE', 0.8, 1.3), D('chin', 'Chin', 'small', 'BIG', 0.7, 1.4), D('nose', 'Nose', 'small', 'BIG', 0.5, 2.2), D('eyeSize', 'Eyes', 'small', 'BIG', 0.7, 1.35),
      D('eyeGap', 'Eyes apart', 'close', 'WIDE', 0.88, 1.18), D('browThick', 'Eyebrows', 'thin', 'BUSHY', 0.6, 3), D('browTilt', 'Eyebrow tilt', 'worried', 'CROSS', -1, 1), D('smile', 'Smile', 'flat', 'BIG', 0, 1), D('blush', 'Rosy cheeks', 'none', 'LOTS', 0, 2)] },
  { id: 'hat', icon: '🧢', name: 'Hat', view: [1.8, 1.5, 0.6], paints: [{ key: 'trucker', name: 'Hat' }, { key: 'truckerFront', name: 'Front panel' }, { key: 'truckerPatch', name: 'Patch' }],
    dials: [H('hatSize', 'Size', 'small', 'BIG', 0.85, 1.3, 1), H('hatTilt', 'Tilt', 'back', 'FORWARD', -0.35, 0.35, 0), H('hatUp', 'Sits', 'low', 'HIGH', -0.03, 0.05, 0), H('hatTurn', 'Turned', 'left', 'RIGHT', -1.6, 1.6, 0)] },
  // posture: not part of the sculpt. The game turns his bones by these on top of every move, so they show in the game as you drag
  { id: 'pose', icon: '🕺', name: 'Pose', view: [4.6, 0.85, 0.45], paints: [],
    dials: [P('headNod', 'Head', 'up', 'DOWN', -0.5, 0.5), P('headTilt', 'Head to the side', 'left', 'RIGHT', -0.4, 0.4), P('lean', 'Back', 'leaning back', 'HUNCHED', -0.35, 0.5), P('chest', 'Chest', 'puffed out', 'SLUMPED', -0.3, 0.4),
      P('armsOut', 'Arms', 'by his sides', 'OUT', -0.15, 1.3), P('armsFwd', 'Arms forward', 'back', 'FORWARD', -0.6, 1.3), P('elbows', 'Elbows', 'straight', 'BENT', 0, 1.7), P('legsApart', 'Legs', 'together', 'APART', -0.08, 0.55), P('knees', 'Knees', 'straight', 'BENT', 0, 0.8)] },
  { id: 'shirt', icon: '👕', name: 'Shirt', view: [2.6, 1.05, 0.45], paints: [{ key: 'shirt', name: 'Shirt' }, { key: 'plaid', name: 'Checks' }],
    dials: [D('shirtHem', 'Length', 'long', 'SHORT', 0.64, 0.76)] },
  { id: 'legs', icon: '👖', name: 'Jeans and socks', view: [2.8, 0.42, 0.45], paints: [{ key: 'shorts', name: 'Jeans' }, { key: 'socks', name: 'Socks' }, { key: 'sockToe', name: 'Sock toes' }, { key: 'sockBand', name: 'Sock stripe' }],
    dials: [D('hem', 'Jeans end', 'at the shoe', 'ROLLED UP', 0.06, 0.3)] },
];
const DOTS = ['#a8392e', '#d9892b', '#e8c23a', '#3f8f4f', '#27405e', '#2f7fe0', '#6b3fa0', '#d85a8a', '#efe7d3', '#9aa0a8', '#3a2a20', '#17141a'];
const SKIN = ['#f3d2b8', '#e6b998', '#d19a72', '#b0764e', '#8a5a3a', '#5e3b26'];
const SAME: Record<string, string[]> = { shirt: ['shirtTrim'], shoe: ['shoeSole', 'shoeStripe'] };   // colours that go together in his look

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

// ---------------------------------------------------------------- building him
let simplify: any = null, simpReady: Promise<void> | null = null;
function trimmer() {
  return (simpReady ??= (async () => {
    try {
      // @ts-ignore no types needed for this one call
      const m = await import('meshoptimizer'); await m.MeshoptSimplifier.ready; m.MeshoptSimplifier.useExperimentalFeatures = true;
      simplify = (idx: any, P: any, target: number, C: any) => (C ? m.MeshoptSimplifier.simplifyWithAttributes(idx, P, 3, C, 3, [0.6, 0.6, 0.6], null, target, 0.01) : m.MeshoptSimplifier.simplify(idx, P, 3, target, 0.01))[0];
    } catch (e) { console.warn('dad: no trimmer, building at full detail', e); }
  })());
}
/** his hat is part of the sculpt, so its size, tilt and height are done after: every hat point is moved about the hat's own middle */
function fitHat(root: THREE.Object3D, d: DadTune) {
  const s = d.hat?.hatSize ?? 1, tilt = d.hat?.hatTilt ?? 0, up = d.hat?.hatUp ?? 0, turn = d.hat?.hatTurn ?? 0;
  if (s === 1 && !tilt && !up && !turn) return;
  const caps: THREE.Mesh[] = []; root.traverse((o) => { if ((o as THREE.Mesh).isMesh && /_cap/.test(o.name)) caps.push(o as THREE.Mesh); });
  const box = new THREE.Box3(); for (const m of caps) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox!); }
  const main = caps.find((m) => /_cap$/.test(m.name)); if (main) { box.makeEmpty(); main.geometry.computeBoundingBox(); box.copy(main.geometry.boundingBox!); }
  const piv = new THREE.Vector3((box.min.x + box.max.x) / 2, box.min.y + (box.max.y - box.min.y) * 0.25, (box.min.z + box.max.z) / 2);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, turn, 0, 'YXZ')), v = new THREE.Vector3();
  for (const m of caps) {
    const p = m.geometry.attributes.position as THREE.BufferAttribute, n = m.geometry.attributes.normal as THREE.BufferAttribute | undefined;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).sub(piv).multiplyScalar(s).applyQuaternion(q).add(piv); p.setXYZ(i, v.x, v.y + up, v.z); if (n) { v.fromBufferAttribute(n, i).applyQuaternion(q); n.setXYZ(i, v.x, v.y, v.z); } }
    p.needsUpdate = true; if (n) n.needsUpdate = true; m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere();
  }
}
function make(d: DadTune, quick: boolean) {
  const look: Record<string, any> = { ...(d.look ?? {}) }; if (quick) look.quality = 0.5;
  for (const [k, more] of Object.entries(SAME)) if (look[k] !== undefined) for (const m of more) look[m] = look[k];
  const c = build(WHO, look, { budget: 40000, simplify });
  fitHat(c.root, d);
  return c as { root: THREE.Object3D; clips: THREE.AnimationClip[]; height_m: number };
}
/** the finished model file, at full quality, for the game */
export async function dadFile(d: DadTune): Promise<ArrayBuffer> {
  await trimmer();
  const c = make(d, false);
  delete (c.root.userData as any).look?.quality;
  return await new GLTFExporter().parseAsync(c.root, { binary: true, animations: c.clips }) as ArrayBuffer;
}

// ---------------------------------------------------------------- looking at him
const canvas = el('canvas'); canvas.id = 'dadLook';
const S = { r: null as THREE.WebGLRenderer | null, scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(28, 1, 0.1, 50), root: null as THREE.Object3D | null, mixer: null as THREE.AnimationMixer | null, clips: [] as THREE.AnimationClip[],
  clip: 'idle', pose: undefined as Record<string, number> | undefined, did: [] as PoseDid, turn: 0.45, view: [4.6, 0.85, 0.45] as number[], at: [4.6, 0.85] as number[], clock: new THREE.Clock(), running: false, busy: false, want: null as DadTune | null, built: '' };
S.scene.add(new THREE.HemisphereLight(0xffffff, 0x6a5a7a, 1.9)); { const k = new THREE.DirectionalLight(0xffffff, 2.3); k.position.set(2, 4, 5); S.scene.add(k); const f = new THREE.DirectionalLight(0xbfd0ff, 0.7); f.position.set(-3, 2, -2); S.scene.add(f); }
{ const floor = new THREE.Mesh(new THREE.CircleGeometry(1.0, 48), new THREE.MeshBasicMaterial({ color: 0x3a2f45 })); floor.rotation.x = -Math.PI / 2; S.scene.add(floor); }
const note = el('div', 'dadnote');
function play(name: string) { if (!S.mixer) return; S.clip = name; S.mixer.stopAllAction(); const c = S.clips.find((x) => x.name === name) ?? S.clips[0]; if (c) S.mixer.clipAction(c).reset().play(); }
function show(d: DadTune) {
  S.want = d; if (S.busy) return;
  S.busy = true; note.textContent = 'Building Dad...'; note.classList.add('on');
  setTimeout(async () => {
    await trimmer();
    while (S.want) {
      const w = S.want; S.want = null; S.pose = w.pose; const key = JSON.stringify({ look: w.look, hat: w.hat });
      if (key !== S.built) {
        try {
          const c = make(w, true);
          S.did.length = 0; if (S.root) { S.scene.remove(S.root); S.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose?.(); } }); }
          S.root = c.root; S.clips = c.clips; S.scene.add(c.root); S.mixer = new THREE.AnimationMixer(c.root); play(S.clip); S.built = key;
        } catch (e) { console.warn('dad: build failed', e); note.textContent = 'That one did not build. Try a smaller change.'; }
      }
      await new Promise((r) => setTimeout(r, 0));
    }
    S.busy = false; if (note.textContent === 'Building Dad...') note.classList.remove('on');
  }, 30);
}
function loop() {
  if (!canvas.isConnected) { S.running = false; return; }
  requestAnimationFrame(loop);
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  if (!S.r) { S.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); S.r.setPixelRatio(Math.min(2, devicePixelRatio)); }
  const pr = S.r.getPixelRatio(); if (canvas.width !== Math.round(w * pr) || canvas.height !== Math.round(h * pr)) { S.r.setSize(w, h, false); S.cam.aspect = w / h; S.cam.updateProjectionMatrix(); }
  const dt = S.clock.getDelta(); poseDadOff(S.did); S.mixer?.update(dt); if (S.root) poseDadOn((b) => S.root!.getObjectByName(b), S.pose, S.did);
  const k = Math.min(1, dt * 6); S.at[0] += (S.view[0] - S.at[0]) * k; S.at[1] += (S.view[1] - S.at[1]) * k;
  if (S.root) S.root.rotation.y = S.turn;
  S.cam.position.set(0, S.at[1] + 0.08, S.at[0]); S.cam.lookAt(0, S.at[1], 0);
  S.r.render(S.scene, S.cam);
}
let dragX: number | null = null;
canvas.addEventListener('pointerdown', (e) => { dragX = e.clientX; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => { if (dragX === null) return; S.turn += (e.clientX - dragX) * 0.012; dragX = e.clientX; });
canvas.addEventListener('pointerup', () => { dragX = null; }); canvas.addEventListener('pointercancel', () => { dragX = null; });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); S.view[0] = Math.min(7, Math.max(0.9, S.view[0] * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });

// ---------------------------------------------------------------- the controls
let group = 'body';
/** drop anything that is back to how he was made, so the saved file holds only real changes */
export function pruneDad(d: DadTune) {
  for (const g of GROUPS) for (const x of g.dials) { const bag = d[x.bag]; if (bag && bag[x.key] !== undefined && Math.abs(Number(bag[x.key]) - x.def) < (x.max - x.min) * 0.004) delete bag[x.key]; }
  for (const g of GROUPS) { for (const p of g.paints) if (d.look && String(d.look[p.key]).toLowerCase() === String(L[p.key]).toLowerCase()) delete d.look[p.key]; for (const o of g.onoff ?? []) if (d.look && d.look[o.key] === L[o.key]) delete d.look[o.key]; }
  for (const k of ['look', 'hat', 'pose'] as const) if (d[k] && !Object.keys(d[k]!).length) delete d[k];
}
export interface DadCtx { get(): DadTune; changed(): void }
/** the big picture of Dad that takes the game's place while this tab is open */
export function dadStage(host: HTMLElement, ctx: DadCtx) {
  host.append(canvas, note);
  if (!S.running) { S.running = true; S.clock.getDelta(); requestAnimationFrame(loop); }
  show(JSON.parse(JSON.stringify(ctx.get())));
}
export function dadBar(bar: HTMLElement) {
  for (const [id, name] of [['idle', 'Standing'], ['jump', 'Jump'], ['fall', 'Falling'], ['wave', 'Wave'], ['cheer', 'Cheer']] as const) {
    const b = el('button', 'btn small' + (S.clip === id ? ' on' : ''), name); b.onclick = () => { play(id); for (const o of Array.from(bar.children)) o.classList.toggle('on', o === b); }; bar.append(b);
  }
}
export function dadPanel(p: HTMLElement, ctx: DadCtx) {
  const d = ctx.get();
  const touched = (g: Group) => g.dials.some((x) => d[x.bag]?.[x.key] !== undefined) || g.paints.some((x) => d.look?.[x.key] !== undefined) || (g.onoff ?? []).some((x) => d.look?.[x.key] !== undefined);
  const set = (which: 'look' | 'hat' | 'pose', key: string, v: any) => { (d[which] ??= {})[key] = v; ctx.changed(); show(JSON.parse(JSON.stringify(ctx.get()))); };
  const tiles = el('div', 'tiles');
  for (const g of GROUPS) { const b = el('button', 'tile' + (g.id === group ? ' on' : '') + (touched(g) ? ' touched' : '')); b.append(el('span', 'ic', g.icon), el('span', '', g.name)); b.onclick = () => { group = g.id; p.textContent = ''; dadPanel(p, ctx); }; tiles.append(b); }
  p.append(tiles);
  const g = GROUPS.find((x) => x.id === group)!; S.view = [...g.view]; S.turn = g.view[2];
  const box = el('div', 'card big');
  for (const o of g.onoff ?? []) {
    const on = (d.look?.[o.key] ?? L[o.key]) !== o.off, row = el('div', 'onoff'); row.append(el('span', 'nm', o.name));
    const a = el('button', 'btn' + (on ? ' go' : ''), 'On'), b = el('button', 'btn' + (!on ? ' go' : ''), 'Off');
    a.onclick = () => { set('look', o.key, L[o.key]); p.textContent = ''; dadPanel(p, ctx); }; b.onclick = () => { set('look', o.key, o.off); p.textContent = ''; dadPanel(p, ctx); };
    row.append(a, b); box.append(row);
  }
  for (const x of g.dials) {
    const cur = Number(d[x.bag]?.[x.key] ?? x.def), row = el('div', 'dial');
    const inp = el('input'); inp.type = 'range'; inp.min = String(x.min); inp.max = String(x.max); inp.step = String((x.max - x.min) / 100); inp.value = String(cur); inp.setAttribute('aria-label', x.name);
    inp.oninput = () => { if (x.bag === 'pose') set('pose', x.key, Number(inp.value)); else (d[x.bag] ??= {})[x.key] = Number(inp.value); };   // the build waits until the slider is let go: it takes about a second
    inp.onchange = () => set(x.bag, x.key, Number(inp.value));
    const back = el('button', 'back', '↺'); back.title = 'Back to how he was'; back.onclick = () => { inp.value = String(x.def); set(x.bag, x.key, x.def); };
    row.append(el('div', 'nm', x.name), el('span', 'lo', x.lo), inp, el('span', 'hi', x.hi), back); box.append(row);
  }
  for (const c of g.paints) {
    const cur = String(d.look?.[c.key] ?? L[c.key]).toLowerCase(), row = el('div', 'paint'); row.append(el('div', 'nm', c.name));
    const dots = el('div', 'dots');
    for (const hex of [L[c.key], ...(c.key === 'skin' ? SKIN : DOTS)].filter((h, i, a) => a.findIndex((z) => String(z).toLowerCase() === String(h).toLowerCase()) === i)) {
      const b = el('button', 'dot' + (String(hex).toLowerCase() === cur ? ' on' : '')); b.style.background = hex; b.setAttribute('aria-label', c.name + ' ' + hex);
      b.onclick = () => { set('look', c.key, hex); p.textContent = ''; dadPanel(p, ctx); }; dots.append(b);
    }
    const any = el('input'); any.type = 'color'; any.value = cur; any.title = 'Any colour'; any.onchange = () => { set('look', c.key, any.value); p.textContent = ''; dadPanel(p, ctx); };
    dots.append(any); row.append(dots); box.append(row);
  }
  p.append(box);
  const all = el('button', 'btn', 'Put Dad back how he was'); all.onclick = () => { delete d.look; delete d.hat; delete d.pose; ctx.changed(); show({}); p.textContent = ''; dadPanel(p, ctx); };
  p.append(el('div', 'hint', group === 'pose' ? 'His pose changes in the game as you drag. It sits on top of every move he does. Save keeps it.' : 'Drag Dad to turn him. Let go of a slider and he is rebuilt in about a second. Save puts him in the game.'), all);
}
/** a photo of him as he is in the picture, for the idea board */
export function dadPhoto(): string | null { if (!S.r || !S.root) return null; S.r.render(S.scene, S.cam); const w = Math.min(canvas.width, Math.round(canvas.height * 0.62)), c = document.createElement('canvas'); c.width = w; c.height = canvas.height; c.getContext('2d')!.drawImage(canvas, (canvas.width - w) / 2, 0, w, canvas.height, 0, 0, w, canvas.height); return c.toDataURL('image/png'); }   // just him, not the empty space either side
(window as any).__dad = S;
