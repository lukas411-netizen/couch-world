// THE STUDIO, Moves tab (Luke 2026-12-05: "his body looking contorted and weird in new poses"). A trial: Dad's own model
// playing whole made animations instead of poses typed in as joint angles. Shows the moves already inside his model file,
// and (when a library file is in public/moves/) ready-made human moves fitted onto his skeleton.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface MoveSet { name: string; clips: THREE.AnimationClip[] }
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

const canvas = el('canvas'); canvas.id = 'moveLook';
const S = { r: null as THREE.WebGLRenderer | null, scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(30, 1, 0.1, 50), root: null as THREE.Object3D | null, mixer: null as THREE.AnimationMixer | null,
  sets: [] as MoveSet[], act: null as THREE.AnimationAction | null, now: '', speed: 1, turn: 0.5, clock: new THREE.Clock(), running: false, loading: null as Promise<void> | null };
S.scene.add(new THREE.HemisphereLight(0xffffff, 0x6a5a7a, 1.8)); { const d = new THREE.DirectionalLight(0xffffff, 2.4); d.position.set(2, 4, 5); S.scene.add(d); }
{ const floor = new THREE.Mesh(new THREE.CircleGeometry(1.1, 48), new THREE.MeshBasicMaterial({ color: 0x3a2f45 })); floor.rotation.x = -Math.PI / 2; S.scene.add(floor); }

/** other files can hand in more moves (the ready-made library, fitted to Dad) */
export const extraSets: ((dad: THREE.Object3D) => Promise<MoveSet | null>)[] = [];

function load() {
  return (S.loading ??= (async () => {
    const g = await new GLTFLoader().loadAsync('/cast/dad.glb');
    S.root = g.scene; S.scene.add(g.scene); S.mixer = new THREE.AnimationMixer(g.scene);
    g.scene.traverse((o) => { (o as THREE.Mesh).frustumCulled = false; });
    S.sets.push({ name: 'Already in his model', clips: g.animations });
    for (const f of extraSets) { try { const s = await f(g.scene); if (s && s.clips.length) S.sets.push(s); } catch (e) { console.warn('moves: a set did not load', e); } }
  })());
}
function play(c: THREE.AnimationClip) {
  if (!S.mixer) return; S.mixer.stopAllAction(); S.act = S.mixer.clipAction(c); S.act.reset().play(); S.now = c.uuid;
}
function loop() {
  if (!canvas.isConnected) { S.running = false; return; }
  requestAnimationFrame(loop);
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return;
  if (!S.r) { S.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); S.r.setPixelRatio(Math.min(2, devicePixelRatio)); }
  if (canvas.width !== Math.round(w * S.r.getPixelRatio())) { S.r.setSize(w, h, false); S.cam.aspect = w / h; S.cam.updateProjectionMatrix(); }
  S.mixer?.update(S.clock.getDelta() * S.speed);
  if (S.root) S.root.rotation.y = S.turn;
  S.cam.position.set(0, 1.0, 4.4); S.cam.lookAt(0, 0.85, 0);
  S.r.render(S.scene, S.cam);
}
let dragX: number | null = null;
canvas.addEventListener('pointerdown', (e) => { dragX = e.clientX; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => { if (dragX === null) return; S.turn += (e.clientX - dragX) * 0.012; dragX = e.clientX; });
canvas.addEventListener('pointerup', () => { dragX = null; }); canvas.addEventListener('pointercancel', () => { dragX = null; });

export function movesPanel(p: HTMLElement) {
  p.append(el('div', 'hint', 'A trial. Dad playing whole made moves instead of poses typed in by hand. Tap a move to watch it. Drag the picture to turn him.'), canvas);
  const speed = el('div', 'row'), out = el('output', '', '100%'), inp = el('input'); inp.type = 'range'; inp.min = '0.1'; inp.max = '1.5'; inp.step = '0.01'; inp.value = String(S.speed); out.textContent = Math.round(S.speed * 100) + '%';
  inp.oninput = () => { S.speed = Number(inp.value); out.textContent = Math.round(S.speed * 100) + '%'; }; speed.append(el('label', '', 'Speed'), inp, out); p.append(speed);
  const list = el('div'); list.append(el('div', 'soon', 'Loading Dad...')); p.append(list);
  if (!S.running) { S.running = true; S.clock.getDelta(); requestAnimationFrame(loop); }
  load().then(() => {
    list.textContent = '';
    for (const s of S.sets) {
      const c = el('div', 'card'); c.append(el('h3', '', `${s.name} (${s.clips.length})`)); const g = el('div', 'opts');
      for (const clip of s.clips) { const b = el('button', 'btn small' + (S.now === clip.uuid ? ' on' : ''), clip.name.replace(/_/g, ' ')); b.onclick = () => { play(clip); for (const o of Array.from(list.querySelectorAll('.btn'))) o.classList.toggle('on', o === b); }; g.append(b); }
      c.append(g); list.append(c);
    }
    if (!S.act && S.sets[0]?.clips[0]) { play(S.sets[0].clips[0]); list.querySelector('.btn')?.classList.add('on'); }
  }).catch(() => { list.textContent = ''; list.append(el('div', 'soon', 'Dad did not load.')); });
}
(window as any).__moves = S;
