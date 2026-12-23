// STORY MODE ("Don't Tell Your Mother", Luke 2026-12-23): walk-around stops between the bug drives. This page is stop 0, THE HOUSE:
// Dad comes home from the plant with glowing shoes, "shoes on, we're going on vacation", and has to find the truck keys, round up
// the kids and grab the plunger. It ends at the truck, where Dad shrinks, which is why he is bug-sized on the windshield in the drive.
// Moving is the same idea as Luke's other game (drag = joystick under the thumb, tap the floor = walk there, tap a thing = walk
// over and use it; the camera never turns), but the look is this game's glossy toy playset.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/nunito/latin-900.css';
import '@fontsource/alfa-slab-one/latin-400.css';
import { Actor } from './actor';
import { buildHouse, Box, XMIN, XMAX, Z0, Z1, ROOMS, PROPS } from './house';
import { gltfLoader } from '../gltf';

const Q = new URLSearchParams(location.search);
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const canvas = $<HTMLCanvasElement>('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const DPR = () => Math.min(window.devicePixelRatio, +(Q.get('dpr') || 1.6));
renderer.setPixelRatio(DPR()); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = !Q.has('noshadow'); renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
{ const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d')!, gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#3f9be8'); gr.addColorStop(0.42, '#a9dcff'); gr.addColorStop(0.5, '#2b6fc2'); gr.addColorStop(1, '#1f4f96'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.4;
scene.add(new THREE.HemisphereLight(0xfff6e6, 0x9aa6d8, 1.0));
const sun = new THREE.DirectionalLight(0xfff0d6, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
{ const c = sun.shadow.camera; c.left = -9; c.right = 9; c.top = 7; c.bottom = -7; c.near = 1; c.far = 40; } scene.add(sun, sun.target);
const cam = new THREE.PerspectiveCamera(36, 1, 0.5, 80);
const TILT = (40 * Math.PI) / 180; let camDist = 14;
const size = () => { const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  const hf = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect); camDist = Math.min(19, Math.max(9.5, (w < h ? 2.15 : 4.4) / Math.tan(hf))); };
window.addEventListener('resize', size); size();

// ---------- sound: tiny synth blips (real sounds come in a later pass) ----------
let ac: AudioContext | null = null;
const tone = (f: number, d = 0.08, v = 0.05, type: OscillatorType = 'triangle', at = 0, f2 = f) => { try { ac ??= new AudioContext(); if (ac.state === 'suspended') void ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02); } catch { /* no sound */ } };
const jingle = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 0.07, 'triangle', i * 0.08));

// ---------- save ----------
type Save = { f: Record<string, number>; items: string[]; x: number; z: number };
const KEY = 'cw.story.house.v1';
let S: Save = { f: {}, items: [], x: 1.9, z: -2.4 };
if (!Q.has('reset')) try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.f && Array.isArray(j.items)) S = j; } catch { /* storage blocked */ }
if (Q.get('f')) for (const k of Q.get('f')!.split(',')) S.f[k] = 1;                       // tests: ?f=intro,keys,...
if (Q.get('items')) S.items = Q.get('items')!.split(',');
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage blocked */ } };
if (Q.get('x')) { S.x = +Q.get('x')!; S.z = +(Q.get('z') || 0); }
const F = S.f;

const ITEM: Record<string, [number, string]> = { keys: [0, 'TRUCK KEYS'], charger: [1, 'PHONE CHARGER'], stool: [2, 'STEP STOOL'], puffs: [3, 'CHEESE PUFFS'], raisin: [4, 'A RAISIN'], shoe: [5, 'THE OTHER SHOE'], jar: [6, 'EMPTY JAR'], goo: [7, 'GREEN GOO'], gold: [8, 'GOLDEN BUG'], letter: [9, 'COUPONS'], coins: [10, '35 CENTS'], plunger: [-1, 'THE PLUNGER'] };
const SECRETS = ['raisin', 'coins', 'letter', 'phone', 'tv', 'gold', 'goo'];

(async () => {
  const H = await buildHouse(scene);
  const [dad, sis, bro] = await Promise.all([
    Actor.make('dad', ['idle', 'walk', 'quick', 'talk', 'shrug', 'scratch', 'pick', 'door'], 1, 0.82),
    Actor.make('sis', ['idle', 'run', 'talk', 'win'], 0.8, 0.85),
    Actor.make('bro', ['idle', 'run', 'talk', 'win'], 0.66, 0.85),
  ]);
  for (const a of [dad, sis, bro]) scene.add(a.root);
  sis.walkClip = bro.walkClip = 'run'; sis.speed = 3.0; bro.speed = 3.2;
  const half = (id: string): [number, number] => (H.props[id] as any)?.half ?? [0.5, 0.4];
  const front = (id: string, dx = 0, gap = 0.5): [number, number] => [PROPS[id].x + dx, Math.min(Z1 - 0.5, PROPS[id].z + half(id)[1] + gap)];

  // ---------- Dad's glowing shoes + the footprints he leaves ----------
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(190,255,150,1)'); r.addColorStop(0.4, 'rgba(110,255,90,.55)'); r.addColorStop(1, 'rgba(60,255,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const shoeGlow: THREE.Sprite[] = [];
  for (const n of ['LeftToeBase', 'RightToeBase', 'LeftFoot', 'RightFoot']) { const b = dad.bones[n]; if (!b) continue; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(n.includes('Toe') ? 26 : 22); b.add(s); shoeGlow.push(s); }
  const shoeLight = new THREE.PointLight(0x6dff5a, 0.5, 1.6, 2); shoeLight.position.y = 0.15; dad.root.add(shoeLight);
  const prints: { m: THREE.Mesh; t: number }[] = []; let printI = 0, printD = 0;
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.42), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; scene.add(m); prints.push({ m, t: 9 }); }

  // ---------- small things that come and go: stool, pickle jar, goo, golden bug, window bugs ----------
  const phys = (c: number, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.3, ...o });
  const stool = new THREE.Group(); { const red = phys(0xe2392f); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.06, 20), red); top.position.y = 0.36; stool.add(top); for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.36, 8), red); l.position.set(Math.cos(i * 1.57 + 0.78) * 0.17, 0.18, Math.sin(i * 1.57 + 0.78) * 0.17); stool.add(l); }
    const ph = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.2, 0.015), phys(0x1d2a4d)); ph.position.set(0, 0.5, 0); ph.rotation.x = -0.25; ph.name = 'phone'; stool.add(ph); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.17), new THREE.MeshBasicMaterial({ color: 0x9be8ff })); scr.position.set(0, 0.5, 0.009); scr.rotation.x = -0.25; scr.name = 'phone'; stool.add(scr); stool.traverse((o: any) => { if (o.isMesh) o.castShadow = true; }); }
  scene.add(stool);
  const jar = new THREE.Group(); { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.18, 16), new THREE.MeshPhysicalMaterial({ color: 0xcdeee0, transparent: true, opacity: 0.45, roughness: 0.05, clearcoat: 1 })); g.position.y = 0.09; const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 16), phys(0xe8b23a)); lid.position.y = 0.195; const pk = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.08, 4, 8), phys(0x4c9a3a)); pk.position.set(0.01, 0.07, 0); pk.rotation.z = 0.4; jar.add(pk, g, lid); jar.position.set(5.95, 0.94, Z0 + 0.34); } scene.add(jar);
  const goo = new THREE.Group(); { const m = new THREE.MeshPhysicalMaterial({ color: 0x4dff3a, emissive: 0x2bd41e, emissiveIntensity: 0.9, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.9 }); for (const [x, z, r] of [[0, 0, 0.2], [0.17, 0.06, 0.11], [-0.14, 0.1, 0.09], [0.05, -0.15, 0.08]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10), m); b.scale.y = 0.38; b.position.set(x, r * 0.25, z); goo.add(b); } const l = new THREE.PointLight(0x5cff48, 1.4, 2.2, 2); l.position.y = 0.3; goo.add(l); goo.position.set(12.75, 0, -1.9); } scene.add(goo);
  const loadG = (u: string) => new Promise<any>((ok) => gltfLoader().load(u, ok, undefined, () => ok(null)));
  const bugSrc = (await Promise.all(['fly3', 'dot', 'hop'].map((n) => loadG(`plunge/bob/${n}.glb`)))).filter(Boolean).map((g) => { const o = g.scene as THREE.Object3D, b = new THREE.Box3().setFromObject(o), s = 1 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y); o.scale.setScalar(s); o.position.set(-((b.min.x + b.max.x) / 2) * s, -((b.min.y + b.max.y) / 2) * s, -b.max.z * s); const p = new THREE.Group(); p.add(o); return p; });
  const bugs: { o: THREE.Object3D; x: number; y: number; ph: number; w: number; h: number; cx: number; cy: number }[] = [];
  if (bugSrc.length) H.windows.forEach(([x, y, w, h], wi) => { const n = wi === 3 ? 2 : 4; for (let i = 0; i < n; i++) { const o = bugSrc[(wi + i) % bugSrc.length].clone(true); const s = 0.26 + ((i * 7 + wi * 3) % 5) * 0.03; o.scale.setScalar(s); o.rotation.z = (i - 1.5) * 0.5; scene.add(o); bugs.push({ o, x: 0, y: 0, ph: i * 1.7 + wi, w: w / 2 - 0.2, h: h / 2 - 0.18, cx: x, cy: y + h / 2 }); } });
  // more of them out on the driveway and all over the truck (Luke: "bugs all over the windows ... on the driveway as you make your way to the car")
  const hoppers: { o: THREE.Object3D; x: number; z: number; ph: number; y: number }[] = [];
  if (bugSrc.length) { const spots: [number, number, number][] = [[16.3, -2.6, 0], [17.0, 2.3, 0], [22.9, 0.4, 0], [23.6, -0.9, 0], [16.2, 0.9, 0], [22.6, 2.6, 0], [19.2, -1.0, 1.52], [20.6, -1.25, 2.38], [21.4, -0.8, 1.5], [18.3, -0.9, 1.35]];
    spots.forEach(([x, z, y], i) => { const o = bugSrc[i % bugSrc.length].clone(true), h = new THREE.Group(); o.rotation.x = -Math.PI / 2; o.position.z = 0; h.add(o); h.scale.setScalar(0.3 + (i % 3) * 0.05); h.rotation.y = i * 1.3; scene.add(h); hoppers.push({ o: h, x, z, y, ph: i * 2.1 }); }); }
  const gold = new THREE.Group(); if (bugSrc[1]) { const o = bugSrc[1].clone(true); o.traverse((m: any) => { if (m.isMesh) m.material = new THREE.MeshPhysicalMaterial({ color: 0xffc928, metalness: 1, roughness: 0.18, emissive: 0x7a5200, emissiveIntensity: 0.5 }); }); o.scale.setScalar(0.24); gold.add(o); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe27a, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(0.7); gold.add(sp); gold.position.set(2.55, 1.32, -2.62); scene.add(gold); }

  // ---------- where you can and can't walk ----------
  const CELL = 0.2, R = 0.27, NX = Math.ceil((XMAX - XMIN) / CELL), NZ = Math.ceil((Z1 - Z0) / CELL);
  const npcBox = (a: Actor): Box => ({ x0: a.x - 0.22, x1: a.x + 0.22, z0: a.z - 0.22, z1: a.z + 0.22 });
  let dyn: Box[] = []; const grid = new Uint8Array(NX * NZ);
  const hit = (x: number, z: number, r = R) => { if (x < XMIN + r || x > XMAX - r || z < Z0 + r || z > Z1 - 0.15 - r) return true; for (const b of H.blockers) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true; for (const b of dyn) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true; return false; };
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
  const faces: Record<string, string> = {};
  const NAMES: Record<string, string> = { dad: 'DAD', sis: 'SIS', bro: 'BUD', gary: 'GARY', mom: 'MOM (VOICEMAIL)', tv: 'THE NEWS', phone: 'THE PHONE' };
  const GLYPH: Record<string, string> = { mom: '📞', tv: '📺', phone: '☎️' };
  const dlgEl = $('#dlg'), faceEl = $('#dlg .face'), whoEl = $('#dlg .who'), txEl = $('#dlg .tx');
  type Line = [string, string, (() => void)?];
  let queue: Line[] = [], after: (() => void) | null = null, typing = 0, full = '', talking = false, busy = false;
  const actorOf = (w: string): Actor | null => (w === 'dad' ? dad : w === 'sis' ? sis : w === 'bro' ? bro : null);
  const showLine = () => {
    const l = queue[0]; if (!l) { dlgEl.classList.remove('on'); talking = false; for (const a of [dad, sis, bro]) if (a.cur === 'talk' || a.cur === 'shrug' || a.cur === 'scratch') a.play('idle'); pocketEl.style.opacity = '1'; const f = after; after = null; f?.(); refresh(); return; }
    talking = true; dlgEl.classList.add('on'); pocketEl.style.opacity = '0'; whoEl.textContent = NAMES[l[0]] ?? l[0].toUpperCase(); full = l[1]; typing = 0; txEl.textContent = '';
    faceEl.style.backgroundImage = faces[l[0]] ? `url(${faces[l[0]]})` : 'none'; faceEl.textContent = faces[l[0]] ? '' : GLYPH[l[0]] ?? '';
    for (const a of [dad, sis, bro]) if (a.cur === 'talk' || a.cur === 'shrug' || a.cur === 'scratch') a.play('idle');
    const a = actorOf(l[0]); if (a && !a.path.length) a.play(l[0] === 'dad' && /\.\.\.|\?$/.test(l[1]) ? (l[1].includes('?') ? 'shrug' : 'scratch') : 'talk');
    l[2]?.();
  };
  const say = (lines: Line[], then: (() => void) | null = null) => { queue = lines.slice(); after = then; dad.path = []; showLine(); };
  const advance = () => { if (typing < full.length) { typing = full.length; txEl.textContent = full; return; } queue.shift(); tone(660, 0.05, 0.03); showLine(); };
  dlgEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); advance(); });

  // ---------- pocket, to-do note, the got-it moment ----------
  const pocketEl = $('#pocket'), todoEl = $('#todo'), starsEl = $('#stars'), gotEl = $('#got');
  const icon = (el: HTMLElement, id: string) => { const i = ITEM[id][0]; if (i < 0) { el.style.backgroundImage = 'none'; el.textContent = '🪠'; } else { el.textContent = ''; el.style.backgroundPosition = `${(i % 4) * 33.333}% ${Math.floor(i / 4) * 50}%`; } };
  const has = (id: string) => S.items.includes(id);
  const drawPocket = (fresh = '') => { pocketEl.innerHTML = ''; for (const id of S.items) { const d = document.createElement('div'); d.className = 'it' + (id === fresh ? ' new' : ''); icon(d, id); pocketEl.appendChild(d); } };
  const give = (id: string, then: (() => void) | null = null) => { if (!has(id)) S.items.push(id); save(); busy = true; icon($('#got .big'), id); $('#got b').textContent = ITEM[id][1]; gotEl.classList.add('on'); jingle(); dad.play('pick', 0.15, true); setTimeout(() => { gotEl.classList.remove('on'); busy = false; dad.play('idle'); drawPocket(id); refresh(); then?.(); }, 1300); };
  const take = (id: string) => { S.items = S.items.filter((i) => i !== id); save(); drawPocket(); };
  const secret = (id: string) => { if (!F['s_' + id]) { F['s_' + id] = 1; save(); tone(1320, 0.2, 0.05, 'sine', 0, 1760); } };
  const kidsIn = () => (F.broGone ? 1 : 0) + (F.sisGone ? 1 : 0);
  const refresh = () => {
    const L: [string, string?][] = [];
    if (!F.keys) { L.push(['Find the truck keys']); if (F.sis1 && !F.sisDone) L.push(['Find her charger', 'sub']); else if (F.fridge1 && !F.puffs) L.push([F.stool ? 'Stool to the fridge' : 'Get the step stool', 'sub']); else if (F.gary1 || F.bro1) L.push([F.puffs ? 'Cheese puffs to Gary' : 'Gary wants cheese puffs', 'sub']); }
    else if (!F.done) { L.push(['Find the truck keys', 'ok']); L.push([`Round up the kids (${kidsIn()}/2)`, kidsIn() === 2 ? 'ok' : '']); L.push(['Grab the plunger', F.plunger ? 'ok' : '']); if (kidsIn() === 2 && F.plunger) L.push(['Get in the truck']); }
    todoEl.innerHTML = '<h4>TO DO</h4>' + L.map(([t, c]) => `<div class="${c ?? ''}">${t}</div>`).join(''); todoEl.style.display = F.intro && !F.done ? '' : 'none';
    const n = SECRETS.filter((s) => F['s_' + s]).length; starsEl.textContent = `★ ${n}/${SECRETS.length}`; starsEl.style.display = F.intro ? '' : 'none';
    stool.visible = !F.stool || !!F.puffs; if (F.puffs) { const [fx, fz] = front('fridge', -0.1, 0.32); stool.position.set(fx, 0, fz); } else stool.position.set(-6.6, 0, 0.3);
    stool.traverse((o) => { if (o.name === 'phone') o.visible = !F.stool; });
    jar.visible = !F.jar; goo.visible = !!F.gooOut && !F.goo; gold.visible = !F.s_gold;
    dyn = [npcBox(sis)]; if (F.broGone) dyn.push(npcBox(bro)); if (stool.visible) dyn.push({ x0: stool.position.x - 0.2, x1: stool.position.x + 0.2, z0: stool.position.z - 0.2, z1: stool.position.z + 0.2 }); regrid();
  };

  // ---------- the people ----------
  const couchSeat: [number, number] = [PROPS.couch.x + 0.75, PROPS.couch.z + 0.12], truckSide = (): [number, number] => [PROPS.truck.x - half('truck')[0] - 0.55, 0.6];
  const kidSpot = (i: number): [number, number] => [truckSide()[0] - 1.0 - i * 0.8, 2.2 - i * 0.35];
  const sendKid = (a: Actor, i: number) => { const [x, z] = kidSpot(i); a.y = 0; a.bounce = 0; if (a === bro) a.place(couchSeat[0], PROPS.couch.z + half('couch')[1] + 0.4); regrid(); a.play('run'); a.go(findPath(a.x, a.z, x, z), () => { a.play('idle'); a.face(PROPS.truck.x, 0); refresh(); }); };
  const placeAll = () => {
    dad.place(S.x, S.z, 0);
    if (F.sisGone) sis.place(...kidSpot(1), 1.2); else if (F.intro) sis.place(-5.6, 0.7, -1.3); else sis.place(-2.3, 0.6, 0.9);
    if (F.broGone) { bro.place(...kidSpot(0), 1.2); bro.y = 0; bro.bounce = 0; } else { bro.place(couchSeat[0], couchSeat[1], 0.2); bro.y = PROPS.couch.h * 0.44; bro.bounce = 0.16; }
  };
  placeAll();

  // ---------- portraits: a quick photo of each head, taken in the game's own light ----------
  { const pc = new THREE.PerspectiveCamera(24, 1, 0.1, 30), c2 = document.createElement('canvas'); c2.width = c2.height = 192; const g2 = c2.getContext('2d')!; H.house.visible = false; const bg = scene.background; scene.background = new THREE.Color(0x8fd3ff); renderer.setPixelRatio(1); renderer.setSize(192, 192, false);
    const snap = (id: string, o: THREE.Object3D, yaw: number, top: number, span: number) => { o.updateMatrixWorld(true); const p = new THREE.Vector3(); o.getWorldPosition(p); const cy = p.y + top - span * 0.45, d = span / (2 * Math.tan((12 * Math.PI) / 180)); pc.position.set(p.x + Math.sin(yaw + 0.25) * d, cy + span * 0.1, p.z + Math.cos(yaw + 0.25) * d); pc.lookAt(p.x, cy, p.z); renderer.render(scene, pc); g2.drawImage(canvas, 0, 0, 192, 192); faces[id] = c2.toDataURL('image/jpeg', 0.88); };
    for (const a of [dad, sis, bro]) { a.update(0.3); const oy = a.y; a.root.position.y = 0; a.root.updateMatrixWorld(true); for (const o of [dad, sis, bro]) o.root.visible = o === a; snap(a === dad ? 'dad' : a === sis ? 'sis' : 'bro', a.root, a.yaw, a.height, a.height * 0.6); a.y = oy; }
    for (const a of [dad, sis, bro]) a.root.visible = false; H.house.visible = true; const gp = H.props.gary; if (gp) { const vis: THREE.Object3D[] = []; H.house.children.forEach((c) => { if (c !== gp && c.visible) { c.visible = false; vis.push(c); } }); goo.visible = jar.visible = stool.visible = gold.visible = false; for (const b of bugs) b.o.visible = false; snap('gary', gp, 0, PROPS.gary.h, PROPS.gary.h * 1.25); vis.forEach((c) => (c.visible = true)); for (const b of bugs) b.o.visible = true; }
    for (const a of [dad, sis, bro]) a.root.visible = true; scene.background = bg; renderer.setPixelRatio(DPR()); size(); }

  // ---------- the things you can use ----------
  type It = { id: string; x: number; z: number; y: number; r: number; stand: [number, number]; label: () => string; use: () => void; on?: () => boolean; hot?: () => boolean; seen?: boolean };
  const D = (t: string, f?: () => void): Line => ['dad', t, f];
  const its: It[] = [];
  const add = (id: string, x: number, z: number, y: number, r: number, stand: [number, number], label: string | (() => string), use: () => void, o: Partial<It> = {}) => its.push({ id, x, z, y, r, stand, label: typeof label === 'string' ? () => label : label, use, ...o });
  const P = PROPS;
  add('bro', couchSeat[0], couchSeat[1], 1.0, 0.5, [couchSeat[0], P.couch.z + half('couch')[1] + 0.45], 'TALK', () => {
    if (has('shoe')) return say([D('One shoe.'), ['bro', "It's wet."], D("Don't worry about it."), ['bro', 'TRUCK!']], () => { take('shoe'); F.broGone = 1; save(); sendKid(bro, 0); refresh(); });
    if (!F.bro1) return say([D('Have you seen my keys?'), ['bro', 'I gave them to Gary.'], D("Who's Gary?"), ['bro', 'He lives behind the freezer. He likes shiny stuff.'], D("We don't have a Gary."), ['bro', 'We do now.'], ['bro', "He's got my other shoe too."]], () => { F.bro1 = 1; save(); });
    say(F.keys ? [['bro', "I can't go on vacation with one shoe."], D("People do it all the time.")] : [['bro', 'Gary only trades for cheese puffs. Everybody knows that.']]);
  }, { on: () => !F.broGone, hot: () => !F.bro1 || has('shoe') });
  add('couch', P.couch.x - 0.6, P.couch.z, 0.6, 0.7, front('couch', -0.6, 0.45), 'SEARCH', () => {
    const n = (F.couch = (F.couch || 0) + 1); save();
    if (n === 1) say([D('...'), D('I found a raisin.')], () => { secret('raisin'); give('raisin'); });
    else if (n === 2) say([D("Thirty-five cents. Vacation's back on.")], () => { secret('coins'); give('coins'); });
    else if (n === 3) say([D("A phone charger. And it's warm."), D('Why is it warm.')], () => give('charger'));
    else say([D('Just couch now.')]);
  }, { hot: () => !!F.sis1 && (F.couch || 0) < 3 });
  add('tv', P.tv.x, P.tv.z, 0.9, 0.6, [P.tv.x + half('tv')[0] + 0.5, P.tv.z + 0.1], 'WATCH', () => say([['tv', "...officials say the smell is 'within normal limits'..."], ['tv', "...and remind residents that the deer have 'always looked like that'."], D('Nothing good on.')], () => secret('tv')));
  add('window', -0.9, Z0, 2.2, 0.8, front('couch', 1.3, 0.45), 'LOOK', () => say([D('More than this morning.'), D("They're just looking.")]));
  add('door', 2.0, Z0, 1.2, 0.6, [2.0, -2.5], 'LOOK', () => say([D('Bugs on the porch. Big ones.'), D("We'll go out through the garage.")]));
  add('plant', 2.55, -2.9, 1.2, 0.5, [2.3, -2.25], () => (F.s_gold ? 'LOOK' : 'GRAB'), () => { if (F.s_gold) return say([D("It's a plant. Your mother's. Don't tell her I watered it.")]); say([D('Huh. A gold one.')], () => { secret('gold'); give('gold'); }); }, { hot: () => !F.s_gold });
  add('sis', -5.6, 0.7, 0.9, 0.5, [-4.9, 1.3], 'TALK', () => {
    if (F.keys) return say([D('Truck. Now.'), ['sis', "Is there Wi-Fi where we're going?"], D('Sure.'), ['sis', 'You hesitated.']], () => { F.sisGone = 1; save(); sendKid(sis, 1); refresh(); });
    if (has('charger')) return say([D('One charger.'), ['sis', 'Took you long enough.'], ['sis', "The stool's yours. Don't make it weird."]], () => { take('charger'); F.sisDone = F.stool = 1; save(); give('stool'); });
    if (F.sisDone) return say([['sis', "I'm at four percent. Thanks for nothing."]]);
    say([D('I need the step stool.'), ['sis', "I'm using it."], D('For what?'), ['sis', 'Content.'], ['sis', "Find my charger and it's yours. I'm at three percent."]], () => { F.sis1 = 1; save(); });
  }, { on: () => !F.sisGone, hot: () => (!!F.fridge1 && !F.sis1) || has('charger') || (!!F.keys && !F.sisGone) });
  add('bunk', P.bunk.x, P.bunk.z, 1.2, 0.8, front('bunk', 0, 0.45), 'LOOK', () => say([D('Top bunk: hers. Bottom bunk: his.'), D('Three in the morning: mine.')]));
  add('fridge', P.fridge.x, P.fridge.z, 1.9, 0.6, front('fridge', -0.1, 0.75), () => (F.puffs ? 'LOOK' : 'REACH'), () => {
    if (F.puffs) return say([D('Nothing but mustard. Four kinds.')]);
    if (has('stool')) return say([D("Got 'em.", () => { take('stool'); F.puffs = 1; refresh(); }), D('One for quality control.')], () => give('puffs'));
    say([D('Cheese puffs. Top of the fridge.'), D('Where your mother hides them. From me.'), D("Can't reach. I need the step stool.")], () => { F.fridge1 = 1; save(); });
  }, { hot: () => (!!F.bro1 || !!F.gary1) && !F.puffs });
  add('jar', 5.95, Z0 + 0.34, 1.15, 0.4, [5.95, -2.2], 'TAKE', () => say([D('One pickle left.'), D('...'), D('Empty jar.')], () => { F.jar = 1; save(); give('jar'); }), { on: () => !F.jar });
  add('phone', 7.05, Z0, 1.5, 0.45, [6.85, -2.2], () => (F.s_phone ? 'LOOK' : 'ANSWER?'), () => {
    if (F.s_phone) return say([D('Not yet.')]);
    say([['phone', 'MOM calling.'], D('...'), D('Not yet.'), ['mom', "Hi, it's me. Quick question."], ['mom', 'Why does the raccoon at my work have antennae?'], ['mom', 'Call me.'], D("Don't tell your mother.")], () => secret('phone'));
  }, { hot: () => !F.s_phone });
  add('table', P.table.x, P.table.z, 1.0, 0.7, [P.table.x - half('table')[0] - 0.45, P.table.z], 'LOOK', () => {
    if (F.s_letter) return say([D('Cereal for supper again. No complaints.')]);
    say([D('Mail.'), D("'CLEARWATER WASTE SOLUTIONS. Re: Tank 4. URGENT.'"), D('Coupons.')], () => { secret('letter'); give('letter'); });
  }, { hot: () => !F.s_letter });
  add('gary', P.gary.x, P.gary.z, 0.7, 0.6, [P.gary.x + 1.0, -2.0], () => (has('puffs') ? 'TRADE' : 'TALK'), () => {
    if (has('puffs')) return say([D('Trade you.'), ['gary', 'SQUEAK!']], () => { take('puffs'); F.keys = 1; save(); give('keys', () => give('shoe', () => say([D('Pleasure doing business.'), ['gary', '*burp*', () => { F.gooOut = 1; refresh(); tone(140, 0.4, 0.09, 'sawtooth', 0, 60); }], D("...That's new."), D('Nobody touch that.')]))); });
    if (F.keys) return say([['gary', 'Squeak.'], D("You're welcome.")]);
    say([D("That's a mouse."), D("That's... most of a mouse."), ['gary', 'Squeak.'], D('Those are my keys.'), ['gary', 'Squeak.'], D("Okay. He's sitting on them harder.")], () => { F.gary1 = 1; save(); });
  }, { hot: () => !F.keys });
  add('goo', 12.75, -1.9, 0.3, 0.45, [12.75, -1.25], 'SCOOP', () => { if (!has('jar')) return say([D("I'm not touching that with my hands."), D('Not again.')]); say([D('For science.')], () => { take('jar'); F.goo = 1; save(); secret('goo'); give('goo'); }); }, { on: () => !!F.gooOut && !F.goo, hot: () => true });
  add('freezer', P.freezer.x, P.freezer.z, 1.0, 0.7, front('freezer', 0, 0.45), 'LOOK', () => say([D('Fish sticks from two summers ago.'), D('Still good.')]));
  add('bench', P.bench.x, P.bench.z, 1.2, 0.8, front('bench', 0, 0.45), () => (F.plunger ? 'LOOK' : 'TAKE'), () => {
    if (F.plunger) return say([D("I'll fix that shelf when we get back."), D("Don't tell your mother I said that.")]);
    say([D('Not leaving without this.'), D("It's a plumbing tool. I know that now.")], () => { F.plunger = 1; save(); give('plunger'); });
  }, { hot: () => !!F.keys && !F.plunger });
  add('bikes', P.bikes.x, P.bikes.z, 0.8, 0.6, [P.bikes.x - half('bikes')[0] - 0.45, P.bikes.z - 0.5], 'LOOK', () => say([D('Flat. Both of them.'), D("That's on me.")]));
  add('truck', P.truck.x, P.truck.z, 1.4, 1.6, truckSide(), () => (F.keys && kidsIn() === 2 && F.plunger ? 'GET IN' : 'LOOK'), () => {
    if (!F.keys) return say([D('Locked. Need the keys.')]);
    if (kidsIn() < 2) return say([D('Need the kids. Both of them.'), D('I counted.')]);
    if (!F.plunger) return say([D('Forgot something in the garage.')]);
    finale();
  }, { hot: () => !!F.keys && kidsIn() === 2 && !!F.plunger });

  // ---------- the ending: Dad shrinks at the truck ----------
  let shrink = 0;   // 0 = no, >0 = seconds into it
  const endEl = $('#end');
  const finale = () => {
    busy = true; sis.root.visible = bro.root.visible = false; tone(180, 0.12, 0.06, 'square'); tone(170, 0.12, 0.06, 'square', 0.25);
    say([['bro', 'I call the steering wheel!'], ['sis', "You can't reach the pedals."], ['bro', 'YOU do the pedals.'], D('Nobody is driving but'), D('...')], () => {
      busy = true; shrink = 0.001; $('#flash').style.opacity = '0.85'; for (let i = 0; i < 9; i++) tone(900 - i * 80, 0.09, 0.06, 'sine', i * 0.06); setTimeout(() => ($('#flash').style.opacity = '0'), 320);
      setTimeout(() => say([D('...Huh.'), ['bro', "DAD'S TINY!"], ['sis', 'Can we keep him like this?'], D('Can either of you drive?'), ['sis', 'No.'], ['bro', 'No!'], D('Good enough.'), D("Don't tell your mother.")], () => { F.done = 1; save(); refresh(); endCard(); }), 1700);
    });
  };
  const endCard = () => { $('#end h2').textContent = 'THE KIDS ARE DRIVING'; $('#end p').textContent = "Dad's the size of a bug, so somebody has to keep the windshield clear. Next: the driveway."; $('#end .go').textContent = 'HIT THE ROAD'; endEl.classList.add('on'); };
  $('#end .go').addEventListener('click', () => { location.href = 'plunger.html?story=1'; });
  $('#end .again').addEventListener('click', () => { try { localStorage.removeItem(KEY); } catch { /* blocked */ } location.href = location.pathname; });

  // ---------- input ----------
  const stickEl = $('#stick'), knob = stickEl.querySelector('i') as HTMLElement, chipEl = $<HTMLButtonElement>('#chip');
  let ptr: { id: number; x0: number; y0: number; x: number; y: number; drag: boolean } | null = null; let jx = 0, jz = 0; const keys = new Set<string>();
  const proj = new THREE.Vector3(); const toScreen = (x: number, y: number, z: number): [number, number, number] => { proj.set(x, y, z).project(cam); return [(proj.x * 0.5 + 0.5) * window.innerWidth, (-proj.y * 0.5 + 0.5) * window.innerHeight, proj.z]; };
  const ray = new THREE.Raycaster(), floorP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v3 = new THREE.Vector3();
  const useIt = (it: It) => { if (talking || busy) return; const [sx, sz] = it.stand, go = () => { dad.face(it.x, it.z); it.seen = true; tone(520, 0.06, 0.04); it.use(); }; if (Math.hypot(dad.x - sx, dad.z - sz) < 0.35) return go(); const p = findPath(dad.x, dad.z, sx, sz); if (!p.length) return go(); dad.go(p, go); };
  const tap = (x: number, y: number) => {
    if (talking) return advance(); if (busy || shrink) return;
    let best: It | null = null, bd = 1e9; for (const it of its) { if (it.on && !it.on()) continue; const [sx, sy] = toScreen(it.x, it.y * 0.6, it.z), [ex] = toScreen(it.x + it.r, it.y * 0.6, it.z), rr = Math.max(34, Math.abs(ex - sx) * 1.1), d = Math.hypot(sx - x, sy - y); if (d < rr && d < bd) { bd = d; best = it; } }
    if (best) return useIt(best);
    ray.setFromCamera(new THREE.Vector2((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1), cam); if (!ray.ray.intersectPlane(floorP, v3)) return;
    const p = findPath(dad.x, dad.z, Math.max(XMIN + 0.3, Math.min(XMAX - 0.3, v3.x)), Math.max(Z0 + 0.3, Math.min(Z1 - 0.45, v3.z))); if (p.length) { dad.go(p); tone(440, 0.04, 0.025); }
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
  const dots = its.map(() => { const d = document.createElement('div'); d.className = 'dot'; $('#ui').insertBefore(d, chipEl); return d; });
  const ringEl = $('#ring');

  // ---------- the opening ----------
  drawPocket(); refresh();
  const intro = () => {
    busy = true; dad.place(1.95, -2.7, 0); dad.go(findPath(dad.x, dad.z, 0.9, -0.2), () => { busy = false; dad.face(-1, -1);
      say([D("Shoes on. We're going on vacation."), ['sis', "It's Tuesday."], D('Best day for it.'), ['bro', 'Dad, why are your shoes glowing?'], D("They're new."), ['sis', "Where's Mom?"], D("We're picking her up on the way."), D("Don't tell your mother."), ['sis', 'Tell her WHAT?'], D('Exactly.'), D('...Keys. I had keys eleven seconds ago.')],
        () => { F.intro = 1; save(); refresh(); sis.play('run'); sis.go(findPath(sis.x, sis.z, -5.6, 0.7), () => { sis.play('idle'); sis.face(-6.6, 0.3); refresh(); }); });
    });
  };
  $('#loading').style.opacity = '0'; setTimeout(() => $('#loading').remove(), 600);
  if (Q.get('at') === 'gas') { $('#end h2').textContent = 'NEXT STOP: THE GAS STATION'; $('#end p').textContent = 'You made it out of the driveway. The gas station is being built right now.'; $('#end .go').textContent = 'DRIVE AGAIN'; endEl.classList.add('on'); busy = true; }
  else if (!F.intro) setTimeout(intro, 500); else if (F.done) endCard();

  // ---------- every frame ----------
  let last = performance.now(), tAll = 0; const camT = new THREE.Vector3(dad.x, 0, 0);
  const frame = (dt: number) => {
    tAll += dt;
    // Dad: the stick or the keys steer him; a tapped path walks itself (Actor.update)
    let mx = jx, mz = jz; if (keys.has('arrowleft') || keys.has('a')) mx -= 1; if (keys.has('arrowright') || keys.has('d')) mx += 1; if (keys.has('arrowup') || keys.has('w')) mz -= 1; if (keys.has('arrowdown') || keys.has('s')) mz += 1;
    const m = Math.min(1, Math.hypot(mx, mz)); let sp = 0;
    if (m > 0.08 && !talking && !busy && !shrink) { dad.path = []; dad.onArrive = null; sp = 0.9 + 1.9 * m; const nx = dad.x + (mx / Math.hypot(mx, mz)) * sp * dt, nz = dad.z + (mz / Math.hypot(mx, mz)) * sp * dt; if (!hit(nx, dad.z)) dad.x = nx; if (!hit(dad.x, nz)) dad.z = nz; dad.wantYaw = Math.atan2(mx, mz); }
    else if (dad.path.length) sp = dad.speed;
    if (!busy || dad.path.length) { if (sp > 0) { const c = sp > 1.7 ? 'quick' : 'walk'; dad.play(c, 0.18); dad.acts[c].timeScale = c === 'quick' ? sp / 2.3 : sp / 1.2; } else if (dad.cur === 'walk' || dad.cur === 'quick') dad.play('idle', 0.2); }
    for (const a of [dad, sis, bro]) a.update(dt);
    if (shrink) { shrink += dt; const k = Math.min(1, shrink / 1.1), e = 1 - Math.pow(1 - k, 3), s = 1 - e * 0.86 + Math.sin(k * 20) * 0.06 * (1 - k); dad.root.scale.setScalar(s); dad.root.rotation.y = dad.yaw + (1 - k) * shrink * 14; shoeLight.intensity = 0.5 + (1 - k) * 14; if (k >= 1 && dad.wantYaw !== 0.6) dad.wantYaw = 0.6; }
    if (sp > 0) { printD += sp * dt; if (printD > 0.42) { printD = 0; const p = prints[printI++ % prints.length], side = printI % 2 ? 0.1 : -0.1; p.m.position.set(dad.x + Math.cos(dad.yaw) * side, 0.03, dad.z - Math.sin(dad.yaw) * side); p.m.rotation.z = dad.yaw; p.t = 0; } }
    for (const p of prints) { p.t += dt; (p.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.75 - p.t * 0.25); }
    const pulse = 0.85 + Math.sin(tAll * 5) * 0.15; for (const s of shoeGlow) (s.material as THREE.SpriteMaterial).opacity = pulse;
    // the bugs on the windows crawl about; Gary breathes; the gold bug glints
    for (const b of bugs) { b.x = Math.sin(tAll * 0.23 + b.ph) * b.w; b.y = Math.cos(tAll * 0.31 + b.ph * 1.7) * b.h; b.o.position.set(b.cx + b.x, b.cy + b.y, Z0 + 0.03); b.o.rotation.z = Math.sin(tAll * 0.4 + b.ph) * 0.8; }
    for (const h of hoppers) { const k = (tAll * 0.9 + h.ph) % 3.2, hop = k < 0.5 ? Math.sin((k / 0.5) * Math.PI) : 0; h.o.position.set(h.x, h.y + 0.12 + hop * 0.28, h.z); if (hop > 0) h.o.rotation.y += dt * 2.5; }
    const gp = H.props.gary; if (gp) { const s = 1 + Math.sin(tAll * 3.1) * 0.035; gp.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); }
    if (gold.visible) { gold.rotation.y = Math.sin(tAll * 1.3) * 0.5; gold.position.y = 1.32 + Math.sin(tAll * 2.2) * 0.03; (gold.children[1] as THREE.Sprite).material.opacity = 0.55 + Math.sin(tAll * 6) * 0.35; }
    if (goo.visible) goo.scale.set(1 + Math.sin(tAll * 2.4) * 0.05, 1 + Math.cos(tAll * 2.4) * 0.1, 1 + Math.sin(tAll * 2.4) * 0.05);
    // camera: never turns, follows him, looks a little ahead
    const lookX = Math.max(ROOMS.kids[0] + 2.2, Math.min(XMAX - 2.6, dad.x + Math.sin(dad.yaw) * (sp > 0 ? 0.5 : 0)));
    camT.x += (lookX - camT.x) * Math.min(1, dt * 4); camT.z += (dad.z * 0.55 - camT.z) * Math.min(1, dt * 4);
    const zoom = shrink ? 1 - Math.min(1, shrink / 1.2) * 0.45 : 1, cd = camDist * zoom, tx = shrink ? camT.x + (dad.x - camT.x) * Math.min(1, shrink) : camT.x;
    cam.position.set(tx, 0.9 + Math.sin(TILT) * cd, camT.z + Math.cos(TILT) * cd); cam.lookAt(tx, 0.9, camT.z);
    sun.target.position.set(camT.x, 0, 0); sun.position.set(camT.x + 5, 11, 7);
    // the use chip and the little dots
    near = null; let nd = 1.9; if (!talking && !busy && !shrink && F.intro) for (const it of its) { if (it.on && !it.on()) continue; const d = Math.min(Math.hypot(dad.x - it.stand[0], dad.z - it.stand[1]), Math.hypot(dad.x - it.x, dad.z - it.z) - it.r * 0.5); if (d < nd) { nd = d; near = it; } }
    if (near) { const [x, y] = toScreen(near.x, near.y + 0.35, near.z); chipEl.style.display = 'block'; chipEl.textContent = near.label(); chipEl.style.transform = `translate(calc(${Math.max(64, Math.min(window.innerWidth - 64, x))}px - 50%), calc(${Math.max(110, y)}px - 100%))`; } else chipEl.style.display = 'none';
    its.forEach((it, i) => { const d = dots[i]; if (talking || busy || shrink || !F.intro || it === near || (it.on && !it.on()) || (it.seen && !(it.hot?.()))) { d.style.display = 'none'; return; } const [x, y, z] = toScreen(it.x, it.y + 0.2, it.z); if (z > 1 || x < -20 || x > window.innerWidth + 20) { d.style.display = 'none'; return; } d.style.display = 'block'; d.className = 'dot' + (it.hot?.() ? ' hot' : ''); d.style.transform = `translate(${x}px,${y}px)`; });
    const ringing = !!F.intro && !F.s_phone && !talking && !shrink && near?.id !== 'phone' && Math.sin(tAll * 1.1) > 0.2; if (ringing) { const [x, y] = toScreen(7.05, 1.95, Z0); ringEl.style.display = 'block'; ringEl.style.transform = `translate(calc(${x}px - 50%), ${y}px)`; if (Math.abs(dad.x - 6) < 3.5 && Math.floor(tAll * 9) % 9 === 0 && Math.floor((tAll - dt) * 9) !== Math.floor(tAll * 9)) tone(1900, 0.05, 0.02, 'square'); } else ringEl.style.display = 'none';
    if (talking && typing < full.length) { const n0 = Math.floor(typing); typing = Math.min(full.length, typing + dt * 48); if (Math.floor(typing) !== n0) { txEl.textContent = full.slice(0, Math.floor(typing)); if (Math.floor(typing) % 3 === 0) tone(queue[0]?.[0] === 'dad' ? 190 : queue[0]?.[0] === 'gary' ? 1500 : 420, 0.03, 0.018, 'square'); } }
    if (!talking && !busy && tAll % 2 < dt) { S.x = dad.x; S.z = dad.z; save(); }
    if (lookAt) { cam.position.set(lookAt[0], lookAt[1], lookAt[2]); cam.lookAt(lookAt[3], lookAt[4], lookAt[5]); }
    if (draw) renderer.render(scene, cam);
  };
  let draw = true;
  let lookAt: number[] | null = null;
  // tests drive the clock by hand: window.__story.step(seconds)
  (window as any).__story = { look: (...a: number[]) => { lookAt = a.length ? a : null; }, props: H.props, S, dad, sis, bro, its, say, useIt, tap, frame, step: (t: number, n = 1) => { for (let i = 0; i < n; i++) { draw = i === n - 1; frame(t); } draw = true; }, skip: () => { while (talking) { typing = full.length; advance(); } }, state: () => ({ talking, busy, shrink, line: queue[0]?.[1] ?? null, x: dad.x, z: dad.z, items: S.items.slice(), f: { ...F } }), finale, refresh };
  if (!Q.has('manual')) { const loop = (now: number) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; frame(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  else (window as any).__ready = true;
})();
