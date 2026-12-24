// STORY MODE engine ("Don't Tell Your Mother", Luke 2026-12-23): everything the walk-around stops share. One stop = one place file
// (stop-house.ts, stop-gas.ts) that builds its set, its people and its list of things to use, and hands back a few hooks.
// Moving is the same idea as Luke's other game (drag = joystick under the thumb, tap the floor = walk there, tap a thing = walk
// over and use it; the camera never turns), but the look is this game's glossy toy playset.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Actor } from './actor';
import { gltfLoader } from '../gltf';
import { Audio } from '../audio';
import { RoadSfx } from '../roadsfx';
import { RoadMusic, type Track } from '../roadmusic';

export type Box = { x0: number; x1: number; z0: number; z1: number };
export type Line = [string, string, (() => void)?];
export type Todo = [string, string?];
export type It = { id: string; x: number; z: number; y: number; r: number; stand: [number, number]; label: () => string; use: () => void; on?: () => boolean; hot?: () => boolean; seen?: boolean };
export type Save = { f: Record<string, number>; items: string[]; x: number; z: number };
export interface Def {
  key: string;                                       // where this stop keeps its save
  x: number; z: number;                              // where Dad starts
  x0: number; x1: number; z0: number; z1: number;    // the floor
  cam: [number, number];                             // how far the camera may slide (x)
  music?: string;                                    // this stop's tune (public/music/<name>_bed.mp3)
  items: Record<string, [number | string, string, number?]>;   // id: [picture number on the sheet or an emoji, name, sheet]
  secrets: string[];
  names: Record<string, string>; glyph?: Record<string, string>;
  init?: () => string[];                             // what is in Dad's pockets on a fresh start
  tiny?: boolean;                                    // Dad arrives bug-sized
  again?: string;                                    // what the start-over button says
}
export interface Hooks { todo: () => Todo[]; showTodo: () => boolean; refresh?: () => void; dyn?: () => Box[]; frame?: (dt: number, t: number) => void; start: () => void; state?: () => Record<string, unknown> }

export const Q = new URLSearchParams(location.search);
export const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
export const loadG = (u: string) => new Promise<any>((ok) => gltfLoader().load(u, ok, undefined, () => ok(null)));
export const phys = (c: number, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.3, ...o });
export const D = (t: string, f?: () => void): Line => ['dad', t, f];

export async function boot(def: Def, make: (E: Engine) => Promise<Hooks>) { const E = await engine(def); E.run(await make(E)); }
export type Engine = Awaited<ReturnType<typeof engine>>;

const HAT = { on: 'none', w: 0.55, x: 0, y: 0.2, z: 0.04, brim: 0.84, flat: 0.45, tuck: 0.16, tilt: 0.1, yaw: -Math.PI / 2 };   // the hat on Dad's head bone: its width in metres, where it sits above the bone, tilt, and which way the sculpt faces
async function engine(def: Def) {
  const canvas = $<HTMLCanvasElement>('#c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const DPR = () => Math.min(window.devicePixelRatio, +(Q.get('dpr') || 1.6));
  renderer.setPixelRatio(DPR()); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = !Q.has('noshadow'); renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d')!, gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#3f9be8'); gr.addColorStop(0.42, '#a9dcff'); gr.addColorStop(0.5, '#2b6fc2'); gr.addColorStop(1, '#1f4f96'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.32;
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x7f89b8, 0.82));
  const sun = new THREE.DirectionalLight(0xffdcae, 2.55); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  { const c = sun.shadow.camera; c.left = -9; c.right = 9; c.top = 7; c.bottom = -7; c.near = 1; c.far = 40; } scene.add(sun, sun.target);
  const cam = new THREE.PerspectiveCamera(36, 1, 0.5, 80);
  const TILT = (40 * Math.PI) / 180; let camDist = 14;
  // the picture is measured from the canvas itself, not the window: on an iPhone the two differ while Safari's bars slide, and the dots drifted off their things
  let VW = 1, VH = 1, camZ = 0;
  const size = () => { const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight; VW = w; VH = h; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    // pulled well back on a phone (Luke 2026-12-23: "hard to see anything"): upright he sees most of a room, sideways the whole depth of it
    const hf = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect); camDist = Math.min(26, Math.max(w < h ? 9.5 : 13, (w < h ? +(Q.get('pw') || 3.3) : 5.2) / Math.tan(hf))); camZ = w < h ? +(Q.get('pz') || 1.5) : 0.5; };   // camZ: aim a little behind him so the room sits mid-screen, clear of the cards on top
  window.addEventListener('orientationchange', () => setTimeout(size, 250)); window.visualViewport?.addEventListener('resize', size); if ('ResizeObserver' in window) new ResizeObserver(size).observe(canvas);
  window.addEventListener('resize', size); size();

  // ---------- sound (Luke 2026-12-23: "some good sfx and some cool background music") ----------
  // The same sound kit and mixer as the windshield game (roadsfx.ts, roadmusic.ts), so both halves sound like one game. Each stop has its own
  // tune (def.music; written in tools/music/make.py). snd(name, fallback) plays a recorded sound, or the old synth blip until the files have loaded.
  const audio = new Audio(), sx = new RoadSfx(audio), mu = new RoadMusic(audio); sx.onHero = (at, k) => mu.duck(at, k); sx.onBig = (at, d, h) => mu.big(at, d, h);
  const wake = () => { audio.unlock(); sx.init(); mu.init(); mu.play((def.music ?? 'home') as Track); };
  window.addEventListener('pointerdown', wake, true); window.addEventListener('keydown', wake, true);
  const snd = (name: string, fb?: () => void, o: { vol?: number; rate?: number; at?: number } = {}) => { if (!sx.play(name, o)) fb?.(); };
  const tone = (f: number, d = 0.08, v = 0.05, type: OscillatorType = 'triangle', at = 0, f2 = f) => { try { const ac = audio.ctx; if (!ac || audio.muted) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(audio.sfxBus); o.start(t); o.stop(t + d + 0.02); } catch { /* no sound */ } };
  // a footstep: a soft low thump, left foot and right foot a shade apart
  let foot = 0, stepD = 0; const step = () => { foot ^= 1; tone(foot ? 105 : 92, 0.07, 0.11, 'sine', 0, 52); tone(900, 0.02, 0.012, 'triangle'); };
  // the ♪ button: music on and off, remembered (the same setting as the windshield game)
  const musEl = document.createElement('button'); musEl.id = 'mus'; const musMark = () => { musEl.textContent = mu.level > 0 ? '♪' : '♪̸'; musEl.classList.toggle('off', mu.level <= 0); }; musMark();
  musEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); wake(); mu.setLevel(mu.level > 0 ? 0 : 0.7); musMark(); snd('click'); }); $('#ui').appendChild(musEl);
  const jingle = () => snd('tool', () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 0.07, 'triangle', i * 0.08)));

  // ---------- save ----------
  let S: Save = { f: {}, items: def.init?.() ?? [], x: def.x, z: def.z };
  if (!Q.has('reset')) try { const j = JSON.parse(localStorage.getItem(def.key) || 'null'); if (j && j.f && Array.isArray(j.items)) S = j; } catch { /* storage blocked */ }
  if (Q.get('f')) for (const k of Q.get('f')!.split(',')) S.f[k] = 1;                       // tests: ?f=intro,keys,...
  if (Q.get('items')) S.items = Q.get('items')!.split(',');
  const save = () => { try { localStorage.setItem(def.key, JSON.stringify(S)); } catch { /* storage blocked */ } };
  if (Q.get('x')) { S.x = +Q.get('x')!; S.z = +(Q.get('z') || 0); }
  const F = S.f, ITEM = def.items;

  // ---------- Dad, his glowing shoes and the footprints he leaves ----------
  const dad = await Actor.make('dad', ['idle', 'walk', 'quick', 'talk', 'shrug', 'scratch', 'pick', 'door'], 1, 1, 1); scene.add(dad.root);
  const cast: Record<string, Actor> = { dad };
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(190,255,150,1)'); r.addColorStop(0.4, 'rgba(110,255,90,.55)'); r.addColorStop(1, 'rgba(60,255,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const shoeGlow: THREE.Sprite[] = [];
  for (const n of ['LeftToeBase', 'RightToeBase', 'LeftFoot', 'RightFoot']) { const b = dad.bones[n]; if (!b) continue; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(n.includes('Toe') ? 26 : 22); b.add(s); shoeGlow.push(s); }
  // under a hat the tuft of hair on top is pressed down, so the hat can sit on his head instead of on his hair
  if ((Q.get('hat') || HAT.on) !== 'none') dad.root.traverse((o: any) => { if (!o.isSkinnedMesh) return; const p = o.geometry.attributes.position; o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, H = bb.max.y - bb.min.y, y0 = bb.max.y - H * 0.2, cx = (bb.min.x + bb.max.x) / 2;
    let cz = 0, n = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) > y0) { cz += p.getZ(i); n++; } cz /= n || 1;
    // eased, not a hard squash: a hard one folded the hair into thin ridges round his head ("weird lines", Luke 2026-12-23)
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y <= y0) continue; const t = Math.min(1, (y - y0) / (bb.max.y - y0)), e = t * t * (3 - 2 * t), r = 1 - HAT.tuck * e; p.setXYZ(i, cx + (p.getX(i) - cx) * r, y0 + (y - y0) * (1 - (1 - HAT.flat) * e), cz + (p.getZ(i) - cz) * r); } p.needsUpdate = true; o.geometry.computeVertexNormals(); });
  const bootMats: THREE.MeshStandardMaterial[] = []; dad.root.traverse((o: any) => { if (o.isMesh && o.material?.emissiveMap) { o.material.emissive = new THREE.Color(0xffffff); bootMats.push(o.material); } });
  // Dad's hat is its own piece on his head bone, so it can be swapped (Luke likes four: grey work cap, toque, olive cap, orange hunting cap). He is BARE-HEADED by default (Luke 2026-12-23 liked him without the hat); ?hat=hatA puts the cap on
  { const hat = Q.get('hat') || HAT.on, hb = dad.bones.Head, g = hat === 'none' ? null : await loadG(`story/props/${hat}.glb`); if (g && hb) { const o = g.scene, piv = new THREE.Group(); o.rotation.y = HAT.yaw; o.updateMatrixWorld(true); let b = new THREE.Box3().setFromObject(o); { const k = HAT.w / (b.max.x - b.min.x); o.scale.set(k, k, k); } o.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(o);
      o.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); piv.add(o); hb.updateWorldMatrix(true, false); const ws = new THREE.Vector3(); hb.getWorldScale(ws); piv.scale.set(1 / ws.x, 1 / ws.x, HAT.brim / ws.x); piv.position.set(HAT.x / ws.x, HAT.y / ws.x, HAT.z / ws.x); piv.rotation.x = HAT.tilt; hb.add(piv);
      o.traverse((m: any) => { if (m.isMesh) { m.castShadow = true; if (m.material) { m.material.metalness = 0; m.material.roughness = 0.8; } } }); (dad as any).hat = piv; } }
  const shoeLight = new THREE.PointLight(0x6dff5a, 0.5, 0.75, 2); shoeLight.position.y = 0.15; dad.root.add(shoeLight);
  const prints: { m: THREE.Mesh; t: number }[] = []; let printI = 0, printD = 0;
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.42), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; scene.add(m); prints.push({ m, t: 9 }); }

  // ---------- where you can and can't walk ----------
  const { x0: XMIN, x1: XMAX, z0: Z0, z1: Z1 } = def;
  const CELL = 0.2, R = 0.27, NX = Math.ceil((XMAX - XMIN) / CELL), NZ = Math.ceil((Z1 - Z0) / CELL);
  const blockers: Box[] = []; let dyn: Box[] = []; const grid = new Uint8Array(NX * NZ);
  const npcBox = (a: { x: number; z: number }, r = 0.22): Box => ({ x0: a.x - r, x1: a.x + r, z0: a.z - r, z1: a.z + r });
  const hit = (x: number, z: number, r = R) => { if (x < XMIN + r || x > XMAX - r || z < Z0 + r || z > Z1 - 0.15 - r) return true; for (const b of blockers) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true; for (const b of dyn) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true; return false; };
  const regrid = () => { for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) grid[j * NX + i] = hit(XMIN + (i + 0.5) * CELL, Z0 + (j + 0.5) * CELL) ? 1 : 0; };
  const cellOf = (x: number, z: number): [number, number] => [Math.max(0, Math.min(NX - 1, Math.floor((x - XMIN) / CELL))), Math.max(0, Math.min(NZ - 1, Math.floor((z - Z0) / CELL)))];
  const freeNear = (x: number, z: number): [number, number] => { const [ci, cj] = cellOf(x, z); let best: [number, number] = [ci, cj], bd = 1e9; for (let r = 0; r < 14 && bd > 1e8; r++) for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) { if (i < 0 || j < 0 || i >= NX || j >= NZ || grid[j * NX + i]) continue; const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < bd) { bd = d; best = [i, j]; } } return best; };
  const los = (x0: number, z0: number, x1: number, z1: number) => { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.1); for (let i = 1; i < n; i++) { const t = i / n; if (hit(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t)) return false; } return true; };
  const findPath = (x0: number, z0: number, x1: number, z1: number): [number, number][] => {
    const [si, sj] = freeNear(x0, z0), [ti, tj] = freeNear(x1, z1), N = NX * NZ, g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), open: number[] = [], closed = new Uint8Array(N);
    const s = sj * NX + si, t = tj * NX + ti; g[s] = 0; open.push(s);
    while (open.length) {
      let bi = 0, bf = 1e9; for (let k = 0; k < open.length; k++) { const c = open[k], f = g[c] + Math.hypot((c % NX) - ti, Math.floor(c / NX) - tj); if (f < bf) { bf = f; bi = k; } }
      const c = open.splice(bi, 1)[0]; if (c === t) break; if (closed[c]) continue; closed[c] = 1; const ci = c % NX, cj = Math.floor(c / NX);
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { if (!di && !dj) continue; const ni = ci + di, nj = cj + dj; if (ni < 0 || nj < 0 || ni >= NX || nj >= NZ) continue; const n = nj * NX + ni; if (grid[n] || closed[n]) continue; if (di && dj && (grid[cj * NX + ni] || grid[nj * NX + ci])) continue; const ng = g[c] + (di && dj ? 1.414 : 1); if (ng < g[n]) { g[n] = ng; from[n] = c; open.push(n); } }
    }
    if (from[t] < 0 && t !== s) return [];
    const pts: [number, number][] = []; for (let c = t; c >= 0 && c !== s; c = from[c]) pts.push([XMIN + ((c % NX) + 0.5) * CELL, Z0 + (Math.floor(c / NX) + 0.5) * CELL]); pts.reverse();
    const out: [number, number][] = []; let px = x0, pz = z0, i = 0;                      // pull the string tight
    while (i < pts.length) { let j = pts.length - 1; while (j > i && !los(px, pz, pts[j][0], pts[j][1])) j--; out.push(pts[j]); [px, pz] = pts[j]; i = j + 1; }
    return out;
  };

  // ---------- the talk bubble ----------
  const faces: Record<string, string> = {}; const NAMES = def.names, GLYPH = def.glyph ?? {};
  const dlgEl = $('#dlg'), faceEl = $('#dlg .face'), whoEl = $('#dlg .who'), txEl = $('#dlg .tx');
  const TALKY = ['talk', 'shrug', 'scratch'];
  let queue: Line[] = [], after: (() => void) | null = null, typing = 0, full = '', talking = false, busy = false, hooks: Hooks | null = null;
  const hush = () => { for (const a of Object.values(cast)) if (TALKY.includes(a.cur)) a.play('idle'); };
  const showLine = () => {
    const l = queue[0]; if (!l) { dlgEl.classList.remove('on'); talking = false; hush(); pocketEl.style.opacity = '1'; const f = after; after = null; f?.(); refresh(); return; }
    talking = true; dlgEl.classList.add('on'); pocketEl.style.opacity = '0'; whoEl.textContent = NAMES[l[0]] ?? l[0].toUpperCase(); full = l[1]; typing = 0; txEl.textContent = '';
    faceEl.style.backgroundImage = faces[l[0]] ? `url(${faces[l[0]]})` : 'none'; faceEl.textContent = faces[l[0]] ? '' : GLYPH[l[0]] ?? '';
    hush(); const a = cast[l[0]]; if (a && !a.path.length) a.play(l[0] === 'dad' && /\.\.\.|\?$/.test(l[1]) ? (l[1].includes('?') ? 'shrug' : 'scratch') : 'talk');
    l[2]?.();
  };
  const say = (lines: Line[], then: (() => void) | null = null) => { queue = lines.slice(); after = then; dad.path = []; showLine(); };
  const advance = () => { if (typing < full.length) { typing = full.length; txEl.textContent = full; return; } queue.shift(); snd('click', () => tone(660, 0.05, 0.03), { vol: 0.5 }); showLine(); };
  dlgEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); advance(); });
  // portraits: a quick photo of a head, taken in the game's own light with everything else put away
  const snap = (id: string, o: THREE.Object3D, yaw: number, top: number, span: number) => {
    const pc = new THREE.PerspectiveCamera(24, 1, 0.1, 30), c2 = document.createElement('canvas'); c2.width = c2.height = 192; const g2 = c2.getContext('2d')!;
    const par = o.parent!, was = o.visible, shown = scene.children.filter((c) => !(c as any).isLight && c.visible); shown.forEach((c) => (c.visible = false)); scene.attach(o); o.visible = true;
    const bg = scene.background; scene.background = new THREE.Color(0x8fd3ff); renderer.setPixelRatio(1); renderer.setSize(192, 192, false);
    o.updateMatrixWorld(true); const p = new THREE.Vector3(); o.getWorldPosition(p); const cy = p.y + top - span * 0.45, d = span / (2 * Math.tan((12 * Math.PI) / 180));
    pc.position.set(p.x + Math.sin(yaw + 0.25) * d, cy + span * 0.1, p.z + Math.cos(yaw + 0.25) * d); pc.lookAt(p.x, cy, p.z); renderer.render(scene, pc); g2.drawImage(canvas, 0, 0, 192, 192); faces[id] = c2.toDataURL('image/jpeg', 0.88);
    par.attach(o); o.visible = was; shown.forEach((c) => (c.visible = true)); scene.background = bg; renderer.setPixelRatio(DPR()); size();
  };
  const snapCast = () => { for (const [id, a] of Object.entries(cast)) { const s = a.root.scale.x; a.root.scale.setScalar(a.height / 1.5); a.update(0.3); snap(id, a.root, a.yaw, a.height, a.height * 0.6); a.root.scale.setScalar(s); } };

  // ---------- pocket, to-do note, the got-it moment ----------
  const pocketEl = $('#pocket'), todoEl = $('#todo'), starsEl = $('#stars'), gotEl = $('#got');
  const icon = (el: HTMLElement, id: string) => { const [i, , sheet] = ITEM[id]; if (typeof i === 'string') { el.style.backgroundImage = 'none'; el.textContent = i; } else { el.textContent = ''; el.style.backgroundImage = sheet ? `url(story/icons${sheet}.webp)` : ''; el.style.backgroundPosition = `${(i % 4) * 33.333}% ${Math.floor(i / 4) * 50}%`; } };
  const has = (id: string) => S.items.includes(id);
  const drawPocket = (fresh = '') => { pocketEl.innerHTML = ''; for (const id of S.items) { if (!ITEM[id]) continue; const d = document.createElement('div'); d.className = 'it' + (id === fresh ? ' new' : ''); icon(d, id); pocketEl.appendChild(d); } };
  const give = (id: string, then: (() => void) | null = null) => { if (!has(id)) S.items.push(id); save(); busy = true; icon($('#got .big'), id); $('#got b').textContent = ITEM[id][1]; gotEl.classList.add('on'); jingle(); dad.play('pick', 0.15, true); setTimeout(() => { gotEl.classList.remove('on'); busy = false; dad.play('idle'); drawPocket(id); refresh(); then?.(); }, 1300); };
  const take = (id: string) => { S.items = S.items.filter((i) => i !== id); save(); drawPocket(); };
  const secret = (id: string) => { if (!F['s_' + id]) { F['s_' + id] = 1; save(); snd('star', () => tone(1320, 0.2, 0.05, 'sine', 0, 1760)); snd('sparkle', undefined, { at: 0.12 }); } };
  const refresh = () => {
    if (!hooks) return;
    todoEl.innerHTML = '<h4>TO DO</h4>' + hooks.todo().map(([t, c]) => `<div class="${c ?? ''}">${t}</div>`).join(''); todoEl.style.display = hooks.showTodo() ? '' : 'none';
    const n = def.secrets.filter((s) => F['s_' + s]).length; starsEl.textContent = `★ ${n}/${def.secrets.length}`; starsEl.style.display = F.intro ? '' : 'none';
    hooks.refresh?.(); dyn = hooks.dyn?.() ?? []; regrid();
  };

  // ---------- the things you can use ----------
  const its: It[] = [];
  const add = (id: string, x: number, z: number, y: number, r: number, stand: [number, number], label: string | (() => string), use: () => void, o: Partial<It> = {}) => its.push({ id, x, z, y, r, stand, label: typeof label === 'string' ? () => label : label, use, ...o });

  // ---------- Dad's size: he shrinks at the truck and it wears off at each stop ----------
  const SMALL = 0.45;   // Luke 2026-12-23: 0.14 was too tiny to see, "3 or 4 x the size"
   let morph = 0, dir = 0;   // dir -1 = shrinking, +1 = growing; morph = seconds into it
  if (def.tiny && !F.intro) dad.root.scale.setScalar(SMALL);
  const flash = () => { $('#flash').style.opacity = '0.85'; setTimeout(() => ($('#flash').style.opacity = '0'), 320); };
  const resize = (d: -1 | 1) => { dir = d; morph = 0.001; flash(); snd(d < 0 ? 'power_wind' : 'power_go', undefined, { vol: 0.7 }); for (let i = 0; i < 9; i++) tone(d < 0 ? 900 - i * 80 : 260 + i * 80, 0.09, 0.06, 'sine', i * 0.06); };

  const endEl = $('#end'); let endHref = '';
  const endCard = (h: string, p: string, go: string, href: string) => { $('#end h2').textContent = h; $('#end p').textContent = p; $('#end .go').textContent = go; endHref = href; endEl.classList.add('on'); mu.sting('win'); };
  $('#end .go').addEventListener('click', () => { location.href = endHref; });

  // ---------- input ----------
  const stickEl = $('#stick'), knob = stickEl.querySelector('i') as HTMLElement, chipEl = $<HTMLButtonElement>('#chip');
  let ptr: { id: number; x0: number; y0: number; x: number; y: number; drag: boolean } | null = null; let jx = 0, jz = 0; const keys = new Set<string>();
  const proj = new THREE.Vector3(); const toScreen = (x: number, y: number, z: number): [number, number, number] => { proj.set(x, y, z).project(cam); return [(proj.x * 0.5 + 0.5) * VW, (-proj.y * 0.5 + 0.5) * VH, proj.z]; };
  const ray = new THREE.Raycaster(), floorP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v3 = new THREE.Vector3();
  const useIt = (it: It) => { if (talking || busy) return; const [sx, sz] = it.stand, go = () => { dad.face(it.x, it.z); it.seen = true; snd('tip', () => tone(520, 0.06, 0.04)); it.use(); }; if (Math.hypot(dad.x - sx, dad.z - sz) < 0.35) return go(); const p = findPath(dad.x, dad.z, sx, sz); if (!p.length) return go(); dad.go(p, go); };
  const tap = (x: number, y: number) => {
    if (talking) return advance(); if (busy || morph) return;
    let best: It | null = null, bd = 1e9; for (const it of its) { if (it.on && !it.on()) continue; const [sx, sy] = toScreen(it.x, it.y * 0.6, it.z), [ex] = toScreen(it.x + it.r, it.y * 0.6, it.z), rr = Math.max(34, Math.abs(ex - sx) * 1.1), d = Math.hypot(sx - x, sy - y); if (d < rr && d < bd) { bd = d; best = it; } }
    if (best) return useIt(best);
    ray.setFromCamera(new THREE.Vector2((x / VW) * 2 - 1, -(y / VH) * 2 + 1), cam); if (!ray.ray.intersectPlane(floorP, v3)) return;
    const p = findPath(dad.x, dad.z, Math.max(XMIN + 0.3, Math.min(XMAX - 0.3, v3.x)), Math.max(Z0 + 0.3, Math.min(Z1 - 0.45, v3.z))); if (p.length) { dad.go(p); snd('tick', () => tone(440, 0.04, 0.025), { vol: 0.6 }); }
  };
  canvas.addEventListener('pointerdown', (e) => { if (talking) return advance(); ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, drag: false }; try { canvas.setPointerCapture(e.pointerId); } catch { /* fine */ } });
  canvas.addEventListener('pointermove', (e) => { if (!ptr || e.pointerId !== ptr.id) return; ptr.x = e.clientX; ptr.y = e.clientY; const dx = ptr.x - ptr.x0, dy = ptr.y - ptr.y0, d = Math.hypot(dx, dy); if (!ptr.drag && d > 14) { ptr.drag = true; dad.path = []; dad.onArrive = null; stickEl.style.display = 'block'; stickEl.style.transform = `translate(${ptr.x0}px,${ptr.y0}px)`; }
    if (ptr.drag) { const k = Math.min(1, d / 56); jx = (dx / (d || 1)) * k; jz = (dy / (d || 1)) * k; knob.style.transform = `translate(${jx * 40}px,${jz * 40}px)`; } });
  const up = (e: PointerEvent) => { if (!ptr || e.pointerId !== ptr.id) return; const p = ptr; ptr = null; jx = jz = 0; stickEl.style.display = 'none'; if (!p.drag) tap(p.x, p.y); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  let near: It | null = null;
  chipEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (near) useIt(near); });
  window.addEventListener('keydown', (e) => { keys.add(e.key.toLowerCase()); if (['e', ' ', 'enter'].includes(e.key.toLowerCase())) { if (talking) advance(); else if (near) useIt(near); } });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  let dots: HTMLElement[] = [];

  // ---------- every frame ----------
  let tAll = 0, draw = true, lookAt: number[] | null = null; const camT = new THREE.Vector3(S.x, 0, 0);
  const frame = (dt: number) => {
    tAll += dt;
    // Dad: the stick or the keys steer him; a tapped path walks itself (Actor.update)
    let mx = jx, mz = jz; if (keys.has('arrowleft') || keys.has('a')) mx -= 1; if (keys.has('arrowright') || keys.has('d')) mx += 1; if (keys.has('arrowup') || keys.has('w')) mz -= 1; if (keys.has('arrowdown') || keys.has('s')) mz += 1;
    const m = Math.min(1, Math.hypot(mx, mz)); let sp = 0;
    if (m > 0.08 && !talking && !busy && !morph) { dad.path = []; dad.onArrive = null; sp = 0.9 + 1.9 * m; const nx = dad.x + (mx / Math.hypot(mx, mz)) * sp * dt, nz = dad.z + (mz / Math.hypot(mx, mz)) * sp * dt; if (!hit(nx, dad.z)) dad.x = nx; if (!hit(dad.x, nz)) dad.z = nz; dad.wantYaw = Math.atan2(mx, mz); }
    else if (dad.path.length) sp = dad.speed;
    if (!busy || dad.path.length) { if (sp > 0) { const c = sp > 1.7 ? 'quick' : 'walk'; dad.play(c, 0.18); dad.acts[c].timeScale = c === 'quick' ? sp / 2.3 : sp / 1.2; } else if (dad.cur === 'walk' || dad.cur === 'quick') dad.play('idle', 0.2); }
    for (const a of Object.values(cast)) a.update(dt);
    let small = dad.root.scale.x < 0.5 ? 1 : 0;
    if (morph) { morph += dt; const k = Math.min(1, morph / 1.1), e = 1 - Math.pow(1 - k, 3), wob = Math.sin(k * 20) * 0.06 * (1 - k), s = dir < 0 ? 1 - e * (1 - SMALL) + wob : SMALL + e * (1 - SMALL) + wob; small = dir < 0 ? Math.min(1, morph / 1.2) : 1 - Math.min(1, morph / 1.2);
      dad.root.scale.setScalar(s); dad.root.rotation.y = dad.yaw + (1 - k) * morph * 14; shoeLight.intensity = 0.5 + (1 - k) * 14; if (k >= 1 && dir > 0) { morph = 0; dad.root.scale.setScalar(1); shoeLight.intensity = 0.5; } }
    if (sp > 0) { printD += sp * dt; stepD += sp * dt; if (stepD > 0.6) { stepD = 0; if (!small) step(); }
      if (printD > 0.42) { printD = 0; const p = prints[printI++ % prints.length], side = printI % 2 ? 0.1 : -0.1; p.m.position.set(dad.x + Math.cos(dad.yaw) * side, 0.03, dad.z - Math.sin(dad.yaw) * side); p.m.rotation.z = dad.yaw; p.t = 0; } }
    for (const p of prints) { p.t += dt; (p.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.75 - p.t * 0.25); }
    const pulse = 0.85 + Math.sin(tAll * 5) * 0.15; for (const s of shoeGlow) (s.material as THREE.SpriteMaterial).opacity = pulse * 0.4; for (const m of bootMats) m.emissiveIntensity = 0.34 + Math.sin(tAll * 5) * 0.12;   // the boots themselves glow (the model's glow map); the halo is only a soft spill on the floor
    mu.talk(talking); mu.lift(small > 0.5);
    hooks?.frame?.(dt, tAll);
    // camera: never turns, follows him, looks a little ahead; it leans in when he is tiny
    const lookX = Math.max(def.cam[0], Math.min(def.cam[1], dad.x + Math.sin(dad.yaw) * (sp > 0 ? 0.5 : 0)));
    camT.x += (lookX - camT.x) * Math.min(1, dt * 4); camT.z += (dad.z * 0.55 - camT.z) * Math.min(1, dt * 4);
    const cd = camDist * (1 - small * 0.45), tx = camT.x + (dad.x - camT.x) * small, tz = camT.z + (dad.z - camT.z) * small * 0.6 - camZ * (1 - small);
    cam.position.set(tx, 0.9 + Math.sin(TILT) * cd, tz + Math.cos(TILT) * cd); cam.lookAt(tx, 0.9, tz); cam.updateMatrixWorld();   // so the dots are placed with THIS frame's camera, not the last one's
    sun.target.position.set(camT.x, 0, 0); sun.position.set(camT.x + 5, 11, 7);
    // the use chip and the little dots
    near = null; let nd = 1.9; if (!talking && !busy && !morph && F.intro) for (const it of its) { if (it.on && !it.on()) continue; const d = Math.min(Math.hypot(dad.x - it.stand[0], dad.z - it.stand[1]), Math.hypot(dad.x - it.x, dad.z - it.z) - it.r * 0.5); if (d < nd) { nd = d; near = it; } }
    if (near) { const [x, y] = toScreen(near.x, near.y + 0.35, near.z); chipEl.style.display = 'block'; chipEl.textContent = near.label(); chipEl.style.transform = `translate(calc(${Math.max(64, Math.min(VW - 64, x))}px - 50%), calc(${Math.max(110, y)}px - 100%))`; } else chipEl.style.display = 'none';
    its.forEach((it, i) => { const d = dots[i]; if (!d) return; if (talking || busy || morph || !F.intro || it === near || (it.on && !it.on()) || (it.seen && !(it.hot?.()))) { d.style.display = 'none'; return; } const [x, y, z] = toScreen(it.x, it.y + 0.2, it.z); if (z > 1 || x < -20 || x > VW + 20) { d.style.display = 'none'; return; } d.style.display = 'block'; d.className = 'dot' + (it.hot?.() ? ' hot' : ''); d.style.transform = `translate(${x}px,${y}px)`; });
    if (talking && typing < full.length) { const n0 = Math.floor(typing); typing = Math.min(full.length, typing + dt * 48); if (Math.floor(typing) !== n0) { txEl.textContent = full.slice(0, Math.floor(typing)); if (Math.floor(typing) % 3 === 0) tone(queue[0]?.[0] === 'dad' ? 190 : cast[queue[0]?.[0] ?? ''] ? 420 : 1500, 0.03, 0.018, 'square'); } }
    if (!talking && !busy && tAll % 2 < dt) { S.x = dad.x; S.z = dad.z; save(); }
    if (lookAt) { cam.position.set(lookAt[0], lookAt[1], lookAt[2]); cam.lookAt(lookAt[3], lookAt[4], lookAt[5]); }
    if (draw) renderer.render(scene, cam);
  };

  const E = {
    def, scene, cam, renderer, sun, canvas, S, F, ITEM, dad, cast, blockers, its, glowTex, faces,
    tone, jingle, snd, audio, mu, sx, save, hit, regrid, findPath, npcBox, say, advance, snap, has, give, take, secret, refresh, drawPocket, add, useIt, toScreen, flash, resize, endCard,
    get talking() { return talking; }, get busy() { return busy; }, set busy(v: boolean) { busy = v; }, get near() { return near; }, get morph() { return morph; }, get t() { return tAll; },
    run(h: Hooks) {
      hooks = h; snapCast(); dots = its.map(() => { const d = document.createElement('div'); d.className = 'dot'; $('#ui').insertBefore(d, chipEl); return d; });
      if (def.again) $('#end .again').textContent = def.again; $('#end .again').addEventListener('click', () => { try { localStorage.removeItem(def.key); } catch { /* blocked */ } location.href = location.pathname + (Q.get('at') ? '?at=' + Q.get('at') : ''); });
      dad.place(S.x, S.z, 0); drawPocket(); refresh(); $('#loading').style.opacity = '0'; setTimeout(() => $('#loading').remove(), 600); h.start();
      // tests drive the clock by hand: window.__story.step(seconds)
      (window as any).__story = { ...cast, E, S, its, say, useIt, tap, frame, refresh, look: (...a: number[]) => { lookAt = a.length ? a : null; }, step: (t: number, n = 1) => { for (let i = 0; i < n; i++) { draw = i === n - 1; frame(t); } draw = true; }, skip: () => { while (talking) { typing = full.length; advance(); } },
        moving: () => Object.values(cast).reduce((n, a) => n + a.path.length, 0), state: () => ({ talking, busy, shrink: morph, line: queue[0]?.[1] ?? null, x: dad.x, z: dad.z, items: S.items.slice(), f: { ...F }, ...(h.state?.() ?? {}) }) };
      if (!Q.has('manual')) { let last = performance.now(); const loop = (now: number) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; frame(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
      else (window as any).__ready = true;
    },
  };
  return E;
}
