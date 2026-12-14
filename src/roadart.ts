// The world behind the glass, made to look like a studio made it (graphics pass, segments 1 and 2, 2026-12-12).
// Real sculpted houses, trees and street furniture (art/pipeline/world), a painted sky, a street baked from painted
// tiles, soft shadows. road.ts scrolls it: everything beside the road keeps its place along a loop, so the driveways
// painted on the street stay under their houses.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { shrinkTextures } from './gltex';

const DIR = 'plunge/world/';
export const TILE = 64;     // the street art repeats every 64 along the road
export const LOOP = 320;    // the things beside the road come round again every 5 tiles

// THE WORLD'S FINISH (Luke 2026-12-13: "i like the clay but i also like the shiny toy town ... i'd like to try both"): ?world=clay = a matte clay
// playset (soft, pale, no fine detail, so the glossy bugs stay the shiniest thing), ?world=toy = a shiny plastic toy town (bright, clean, glossy).
// Same street and the same models: their paint is drawn tiny (which melts the detail away), re-coloured in the shader, and the finish changed.
// the world is matte clay (Luke 2026-12-13: "Plunger A with clay"); ?world=toy is the shiny toy town, ?world=old the painted one
export const WSTYLE = ((v) => (v === 'toy' ? 'toy' : v === 'old' ? '' : 'clay'))((new URLSearchParams(location.search).get('world') || '').toLowerCase()) as '' | 'clay' | 'toy';
const WS = { '': null, clay: { px: 28, street: 384, rough: 1, sat: 0.85, gain: 0.95, lift: 0.07, veil: 0.5 }, toy: { px: 36, street: 512, rough: 0.16, sat: 1.7, gain: 1.15, lift: 0.0, veil: 0.45 } }[WSTYLE];
// the stops whose street and sky have been repainted in the finish (public/plunge/world/street<w>-<finish>.jpg, sky<w>-<finish>.jpg, art/pipeline/world/restyle.py):
// their grass colour, haze and light. The other stops only get the re-coloured paint
const WS_ART: Record<string, Record<number, { grass: number; fog: number; veil: number; bgc: number; key: [number, number]; hemi: [number, number, number] }>> = {
  clay: { 0: { grass: 0xa6d09e, fog: 0xc4d4d4, veil: 0xe6f0f4, bgc: 0xa3bcc1, key: [0xfff2e0, 1.7], hemi: [0xe8f2ff, 0xa8b89a, 1.25] },
    1: { grass: 0xb09271, fog: 0xe0996a, veil: 0xffcfa8, bgc: 0x614997, key: [0xffa868, 1.6], hemi: [0xc4aee6, 0x9a6e5a, 0.95] },     // sunset: clay clouds on purple (sky1-clay.jpg, Meshy image-to-image from sky1 + sky0-clay; street by restyle2.py)
    2: { grass: 0xd6ae5c, fog: 0xc0dcea, veil: 0xe6f2f8, bgc: 0x2e8cc7, key: [0xfff4e0, 1.9], hemi: [0xdcecff, 0xb8a468, 1.1] },      // noon
    3: { grass: 0x3e4e3a, fog: 0x7f968a, veil: 0x9fb3a6, bgc: 0x566572, key: [0xc0d4cc, 1.0], hemi: [0xa4bcbc, 0x35443a, 1.05] } },   // the storm
  toy: { 0: { grass: 0x68ce60, fog: 0xa8dcf4, veil: 0xe4f4ff, bgc: 0x61b8eb, key: [0xffffff, 2.6], hemi: [0xd8ecff, 0x8ac27a, 1.1] } },
};
const flatTex = (c: number) => { const t = canvas(4, 4, (g) => { g.fillStyle = '#' + c.toString(16).padStart(6, '0'); g.fillRect(0, 0, 4, 4); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const melted = new WeakSet<THREE.Texture>();
/** re-colour a material's paint: less or more colour, brighter or darker, lifted toward white (pastel) */
function finish(mat: THREE.Material, px: number, k = 1) {
  if (!WS) return; const m = mat as THREE.MeshStandardMaterial;
  if (m.map && !melted.has(m.map)) {   // its paint drawn tiny: the planks, bricks and leaves melt into soft patches of colour
    const t = m.map, im = t.image as { width: number; height: number }, k = Math.min(1, px / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
    const g = c.getContext('2d'); if (g) { try { g.drawImage(t.image as CanvasImageSource, 0, 0, c.width, c.height); t.image = c; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; melted.add(t); } catch { /* keep the paint as it is */ } }
  }
  if (m.isMeshStandardMaterial) m.roughness = WS.rough;
  const sat = (1 + (WS.sat - 1) * k).toFixed(3), gain = (1 + (WS.gain - 1) * k).toFixed(3), lift = (WS.lift * k).toFixed(3);
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n{ float wl = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = clamp(mix(vec3(wl), diffuseColor.rgb, ${sat}) * ${gain} + ${lift}, 0.0, 1.0); }`); };
  m.customProgramCacheKey = () => 'ws' + WSTYLE + sat + gain + lift; m.needsUpdate = true;
}
export interface Street {
  group: THREE.Group;                                          // the street and everything on it (lives in the world group)
  step(odo: number, t: number): void;                          // put everything where it stands, `odo` down the road
  streetT: THREE.Texture; groundT: THREE.Texture; gu: number;  // the baked street; the plain ground beyond it and how big one tile of that is
  sky: THREE.Mesh; fog: [number, number, number]; bgc: number; // the painted sky, the haze, the colour behind the sky
  veil: [number, number];                                      // the world sits back behind Dad and the bugs: the colour of its haze, and how much of it (road.ts softens and washes the picture)
  key: [number, number, number, number, number]; hemi: [number, number, number];   // the sun (colour, strength, where from) and the sky light
  arrival(): THREE.Object3D;                                   // what the car pulls up to at the end of the stop
  flash(k: number): void;                                      // lightning lights the clouds
  sleep(): void;                                               // give the pictures back to the phone while another stop is up
}
export const NOSE = 1376 / 368;   // how wide the nose art is for its height

async function tex(file: string, aniso: number) {
  const t = await new THREE.TextureLoader().loadAsync(DIR + file); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t;
}
/** the car's own nose: the dashboard this side of the glass, the hood beyond it */
export async function loadNose(sub = '') {
  const [dashT, hoodT, dogT] = await Promise.all([tex(sub + 'dash.webp', 1), tex(sub + 'hood.webp', 1), tex(sub + 'doghead.webp', 1)]); for (const t of [dashT, hoodT, dogT]) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return { dashT, hoodT, dogT };
}
interface Model { geo: THREE.BufferGeometry; mat: THREE.Material; d: THREE.Vector3 }
const files = new Map<string, Promise<THREE.Mesh>>();
/** a model's one mesh, stood on the ground at the middle of its footprint, `size` tall (by 'h') or long (by 'w'). `lit` = how much it glows by itself (windows, lamps at dusk) */
async function model(name: string, size: number, by: 'h' | 'w' = 'h', lit = 0, turn = 0): Promise<Model> {
  let f = files.get(name);
  if (!f) { f = new GLTFLoader().loadAsync(DIR + name + '.glb').then((g) => { const sc = g.scene; sc.updateMatrixWorld(true); shrinkTextures(sc, 512); let mesh: THREE.Mesh | null = null; sc.traverse((o) => { if (!mesh && (o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh; }); return mesh! as THREE.Mesh; }); files.set(name, f); }
  const m = await f, geo = m.geometry.clone(); geo.applyMatrix4(m.matrixWorld); if (turn) geo.rotateY(turn); geo.computeBoundingBox();
  const b = geo.boundingBox!, c = b.getCenter(new THREE.Vector3()), d = b.getSize(new THREE.Vector3()), s = size / (by === 'h' ? d.y : Math.max(d.x, d.z));
  geo.translate(-c.x, -b.min.y, -c.z); geo.scale(s, s, s);
  const mat = (m.material as THREE.MeshStandardMaterial).clone(); mat.metalness = 0; mat.roughness = 0.82;
  if (WS) finish(mat, WS.px);
  if (lit) { mat.emissive = new THREE.Color(0xffffff); mat.emissiveMap = mat.map; mat.emissiveIntensity = lit; }
  return { geo, mat, d: d.multiplyScalar(s) };
}
function canvas(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const blobTex = () => canvas(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 6, 64, 64, 62); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.55, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const glowTex = () => canvas(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.55)'); r.addColorStop(0.5, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
/** the words on a roadside board: sign-painter's letters on a painted panel, a little weathered */
function words(lines: string[], bg: string, fg: string): Model {
  const map = canvas(512, 256, (c) => {
    c.fillStyle = bg; c.fillRect(0, 0, 512, 256);
    let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '0,0,0'},${0.02 + rnd() * 0.035})`; c.fillRect(0, rnd() * 256, 512, 6 + rnd() * 30); }     // the boards it is painted on
    c.strokeStyle = fg; c.globalAlpha = 0.85; c.lineWidth = 6; c.strokeRect(14, 14, 484, 228); c.globalAlpha = 1;
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; const fam = "'Alfa Slab One','Rockwell',serif", big = lines.length === 1 ? 120 : 76;
    lines.forEach((l, j) => { let px = j ? Math.round(big * 0.6) : big; c.font = `${px}px ${fam}`; const fw = c.measureText(l).width; if (fw > 440) { px = Math.floor(px * 440 / fw); c.font = `${px}px ${fam}`; } c.fillText(l, 256, lines.length === 1 ? 134 : 96 + j * 84); });
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,255,255,${0.05 + rnd() * 0.1})`; c.fillRect(rnd() * 512, rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 2); }      // sun and grit
  });
  map.anisotropy = 4;
  return { geo: new THREE.PlaneGeometry(1, 1), mat: new THREE.MeshLambertMaterial({ map }), d: new THREE.Vector3(1, 1, 0) };
}
// where the blank panel sits on the billboard model (board.glb), as parts of its width W: [panel wide, panel tall, middle height, how far forward]
const PANEL: [number, number, number, number] = [0.84, 0.44, 0.685, 0.105];

interface Item { u: number; m: THREE.Matrix4; sway?: number; swayK?: number }
/** stands things along the road: every kind becomes one instanced mesh (one draw call a kind, however many there are) */
class Lot {
  group = new THREE.Group(); puts = new Map<Model, Item[]>(); extras: { o: THREE.Object3D; u: number; spin?: THREE.Object3D }[] = []; fx: ((odo: number, t: number) => void)[] = [];
  blob: Model = { geo: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat: new THREE.MeshBasicMaterial({ map: blobTex(), color: 0x16233a, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), d: new THREE.Vector3(1, 0, 1) };
  private q = new THREE.Quaternion(); private kinds: { mesh: THREE.InstancedMesh; list: Item[] }[] = [];
  constructor(public GY: number) { }
  add(src: Model, u: number, x: number, y: number, ry: number, sx: number, sy: number, sz: number) { const l = this.puts.get(src) ?? []; this.puts.set(src, l); const it: Item = { u: ((u % LOOP) + LOOP) % LOOP, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, 0), this.q.setFromAxisAngle(UP, ry).clone(), new THREE.Vector3(sx, sy, sz)) }; l.push(it); return it; }
  /** a model on the ground; `sh` = a soft round shadow under it [wide, deep, shifted in x] */
  put(src: Model, u: number, x: number, ry = 0, sc = 1, sh?: [number, number, number]) { const it = this.add(src, u, x, this.GY, ry, sc, sc, sc); if (sh) this.add(this.blob, u, x + sh[2], this.GY + 0.08, 0, sh[0], 1, sh[1]); return it; }
  /** a soft light in the air (a lamp, a lit window): always faces down the road at us */
  glow(src: Model, u: number, x: number, y: number, size: number) { this.add(src, u, x, this.GY + y, 0, size, size, 1); }
  /** a billboard with words on it */
  board(board: Model, text: Model, u: number, x: number, ry: number, sh = true) {
    const W = Math.max(board.d.x, board.d.z); this.put(board, u, x, ry, 1, sh ? [W * 0.9, 2.4, 0] : undefined);
    this.add(text, u - Math.cos(ry) * W * PANEL[3], x + Math.sin(ry) * W * PANEL[3], this.GY + board.d.y * PANEL[2], ry, W * PANEL[0], W * PANEL[1], 1);
  }
  done() {
    for (const [src, list] of this.puts) { const mesh = new THREE.InstancedMesh(src.geo, src.mat, list.length); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; if (src === this.blob) mesh.renderOrder = 1; if ((src.mat as THREE.MeshBasicMaterial).blending === THREE.AdditiveBlending) mesh.renderOrder = 2; this.group.add(mesh); this.kinds.push({ mesh, list }); }
    for (const e of this.extras) this.group.add(e.o);
  }
  step(odo: number, t: number) {
    const z = (u: number) => 20 - ((((u - odo) % LOOP) + LOOP) % LOOP);
    for (const k of this.kinds) {
      k.list.forEach((it, i) => { let m = it.m; if (it.sway !== undefined) { m = M2.multiplyMatrices(it.m, M1.makeRotationZ((Math.sin(t * 2.1 + it.sway) * 0.03 + Math.sin(t * 5.3 + it.sway * 3) * 0.008) * (it.swayK ?? 1))); } m.elements[14] = z(it.u); k.mesh.setMatrixAt(i, m); });
      k.mesh.instanceMatrix.needsUpdate = true;
    }
    for (const e of this.extras) { e.o.position.z = z(e.u); if (e.spin) e.spin.rotation.z = t * 1.6 + e.u; }
    for (const f of this.fx) f(odo, t);
  }
}
const UP = new THREE.Vector3(0, 1, 0), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4();
const h01 = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
const R = -Math.PI / 2, L = Math.PI / 2;
const lightMat = (color: number, opacity = 1) => new THREE.MeshBasicMaterial({ map: glowTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
const lightOf = (color: number, opacity = 1): Model => ({ geo: new THREE.PlaneGeometry(1, 1), mat: lightMat(color, opacity), d: new THREE.Vector3(1, 1, 0) });

/** small things in the air that make a place feel alive: leaves, fireflies, chaff, birds, mist. One instanced mesh, a few dozen quads */
interface Drift {
  n: number; tex: THREE.Texture; cols: number[]; size: [number, number]; tall?: number;      // how many, their picture, their colours, how big (tall = height for its width)
  x: [number, number]; y: [number, number]; far: [number, number];                           // where: across, up, how far ahead
  ride: number;                 // 1 = it belongs to the road (we drive past it), 0 = it keeps its distance (things in the sky)
  wind?: number; bob?: number; spin?: number; flap?: number; blink?: number;                 // drift across, bob up and down, tumble, flap, pulse
  glow?: boolean; opacity?: number; fog?: boolean;
}
function drift(lot: Lot, o: Drift) {
  const mat = new THREE.MeshBasicMaterial({ map: o.tex, transparent: true, opacity: o.opacity ?? 1, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: o.fog ?? !o.glow, blending: o.glow ? THREE.AdditiveBlending : THREE.NormalBlending });
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, o.n); mesh.frustumCulled = false; mesh.renderOrder = o.glow ? 3 : 2; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const P = Array.from({ length: o.n }, (_, i) => ({ x: h01(i * 3.1 + o.n), y: h01(i * 5.7 + 1), d: h01(i * 7.3 + 2), s: o.size[0] + h01(i * 9.1 + 3) * (o.size[1] - o.size[0]), ph: h01(i * 11.9 + 4) * 6.283, k: 0.6 + h01(i * 13.3 + 5) * 0.8 }));
  const c = new THREE.Color(); P.forEach((_, i) => mesh.setColorAt(i, c.set(o.cols[i % o.cols.length])));
  const pos = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), e = new THREE.Euler(), m = new THREE.Matrix4(), W = o.x[1] - o.x[0], D = o.far[1] - o.far[0], wrap = (v: number) => v - Math.floor(v);
  lot.group.add(mesh);
  lot.fx.push((odo, t) => {
    P.forEach((p, i) => {
      const d = o.far[0] + wrap(p.d - (odo * o.ride) / D) * D, edge = Math.min(1, (d - o.far[0]) / (D * 0.12), (o.far[1] - d) / (D * 0.12));       // fades in far off, and out before it reaches the glass
      pos.set(o.x[0] + wrap(p.x + ((o.wind ?? 0) * p.k * t) / W) * W, lot.GY + o.y[0] + p.y * (o.y[1] - o.y[0]) + Math.sin(t * 1.3 * p.k + p.ph) * (o.bob ?? 0), -d);
      e.set(0, 0, o.spin ? t * o.spin * p.k + p.ph : Math.sin(t * 0.7 + p.ph) * 0.15); q.setFromEuler(e);
      const s = p.s * Math.max(0, edge) * (o.blink ? 0.35 + 0.65 * Math.max(0, Math.sin(t * o.blink * p.k + p.ph)) : 1);
      sc.set(s, s * (o.tall ?? 1) * (o.flap ? 0.25 + 0.75 * Math.abs(Math.sin(t * o.flap * p.k + p.ph)) : o.spin ? Math.cos(t * o.spin * 1.7 * p.k + p.ph) : 1), 1);
      mesh.setMatrixAt(i, m.compose(pos, q, sc));
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
}
const leafTex = () => canvas(64, 64, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(6, 32); g.quadraticCurveTo(30, 4, 58, 32); g.quadraticCurveTo(30, 60, 6, 32); g.fill(); g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(8, 32); g.lineTo(56, 32); g.stroke(); });
const birdTex = () => canvas(64, 32, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(4, 8); g.quadraticCurveTo(20, 6, 32, 24); g.quadraticCurveTo(44, 6, 60, 8); g.stroke(); });
const dotTex = () => canvas(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 1, 16, 16, 15); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });

export async function loadStreet(renderer: THREE.WebGLRenderer, GY: number, w: number): Promise<Street> {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const own = WS ? WS_ART[WSTYLE][w] : undefined, sfx = own ? '-' + WSTYLE : '';
  const [streetT, groundT, skyT] = await Promise.all([tex(`street${w}${sfx}.jpg`, aniso), own ? flatTex(own.grass) : tex(w ? `ground${w}.jpg` : 'grass0.jpg', aniso), tex(`sky${w}${sfx}.jpg`, 1)]);
  skyT.wrapS = skyT.wrapT = THREE.ClampToEdgeWrapping;
  const lot = new Lot(GY), group = lot.group;
  // the street itself: 64 wide (x from -38 to 26), the same art over and over down the road. Shadows of what always stands
  // in the same place are in the paint
  streetT.repeat.set(1, 700 / TILE);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(64, 700), new THREE.MeshStandardMaterial({ map: streetT, roughness: own ? (WSTYLE === 'toy' ? 0.3 : 1) : 0.92 })); if (WS && !own) finish(street.material, WS.street); street.rotation.x = -Math.PI / 2; street.position.set(-6, GY + 0.03, -352); group.add(street);
  const arrive = await [driveway, town, farm, storm][w](lot);
  lot.done(); lot.step(0, 0);
  // the sky: one painting, far away, never fogged. road.ts sizes it to the screen
  const skyM = new THREE.MeshBasicMaterial({ map: skyT, fog: false, toneMapped: false, depthWrite: false });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1376 / 768, 1), skyM); sky.renderOrder = -10; if (WS && !own) finish(skyM, 1376, 0.6);
  const look: Pick<Street, 'fog' | 'bgc' | 'key' | 'hemi' | 'gu' | 'veil'> = [
    { fog: [0x86b2c0, 46, 270], veil: [0xd6eaf0, 0.34], bgc: 0x2f7fd0, key: [0xffe9c4, 2.3, -9, 8, 5], hemi: [0xcfe4ff, 0x86955a, 1.05], gu: 4 },          // morning, the sun on the left
    { fog: [0xe98a52, 44, 265], veil: [0xffc49a, 0.3], bgc: 0x292961, key: [0xff9a58, 1.7, 9, 3.4, -3], hemi: [0xb9a0e0, 0x8a5a4a, 0.85], gu: 4 },        // sunset, the sun low ahead on the right
    { fog: [0xd4e6ee, 60, 340], veil: [0xeaf4f6, 0.3], bgc: 0x005ba7, key: [0xfff6e2, 2.1, -2, 10, 3], hemi: [0xd8ecff, 0xb09a50, 1.0], gu: 8 },        // noon
    { fog: [0x5f7566, 40, 200], veil: [0x93a79c, 0.26], bgc: 0x2a3a44, key: [0xb8d0c8, 0.9, -3, 8, 6], hemi: [0x9ab4b4, 0x2c3a30, 1.0], gu: 8 },           // the storm
  ][w] as Pick<Street, 'fog' | 'bgc' | 'key' | 'hemi' | 'gu' | 'veil'>;
  if (WS) look.veil = [look.veil[0], look.veil[1] * WS.veil];
  if (own) { look.fog = [own.fog, look.fog[1], look.fog[2]]; look.veil = [own.veil, look.veil[1]]; look.bgc = own.bgc; look.key = [own.key[0], own.key[1], look.key[2], look.key[3], look.key[4]]; look.hemi = own.hemi; }
  const maps = new Set<THREE.Texture>([streetT, groundT, skyT]); for (const src of lot.puts.keys()) { const mp = (src.mat as THREE.MeshStandardMaterial).map; if (mp) maps.add(mp); }
  return { group, step: (odo, t) => lot.step(odo, t), streetT, groundT, sky, ...look, arrival: arrive, flash: (k) => { skyM.color.setScalar(1 + k * 1.6); }, sleep: () => { for (const t of maps) t.dispose(); } };
}

// which way each car model has to be turned so that it points down the road at us (the sculpts all come out lying across it)
const CAR = { minivan: -Math.PI / 2, pickup: -Math.PI / 2, hatch: -Math.PI / 2 };
/** a car parked along the far kerb, right in against it, its shadow under it */
function park(lot: Lot, car: Model, u: number) { const w = Math.min(car.d.x, car.d.z), len = Math.max(car.d.x, car.d.z); lot.put(car, u, -13.75 + w / 2, 0, 1, [w * 1.25, len * 1.12, 0.5]); }
/** stop 1, our own street in the morning */
async function driveway(lot: Lot) {
  const [houseA, houseB, houseC, tree, van, mail, bins, fence, hydrant, hoop, bush, stop, hatch] = await Promise.all([
    model('houseA', 31, 'w'), model('houseB', 29, 'w'), model('houseC', 34, 'w'), model('tree', 20), model('minivan', 10, 'w', 0, CAR.minivan),
    model('mailbox', 3.4), model('bins', 3.1), model('fence', 4.4, 'w'), model('hydrant', 2.3), model('hoop', 8.5), model('bush', 2.9), model('stop', 9.5), model('hatch', 8.6, 'w', 0, CAR.hatch),
  ]);
  const H = [houseA, houseB, houseC];
  for (let k = 0; k < LOOP / TILE; k++) {
    const u0 = k * TILE;
    // the right side: driveways at 10 and 42. Houses are turned a little toward us, the way a storybook street is drawn
    [10, 42].forEach((a, j) => {
      const h = H[(k * 2 + j) % 3];
      lot.put(h, u0 + a + 9, 14 + h.d.z * 0.62, -0.62);
      lot.put(bush, u0 + a + 2.4, 13.2, h01(k + j) * 6, 0.9 + h01(k * 3 + j) * 0.4); if ((k + j) % 2) lot.put(bush, u0 + a + 16, 13.4, h01(k + j + 9) * 6, 1 + h01(k * 5 + j) * 0.3);
      lot.put(mail, u0 + a + 3.6, 7.5, R);
    });
    // the left side: driveways at 26 and 58
    [26, 58].forEach((a, j) => {
      const h = H[(k * 2 + j + 1) % 3];
      lot.put(h, u0 + a - 5, -20.5 - h.d.z * 0.58, 0.62);
      lot.put(bush, u0 + a + 3.4, -21.2, h01(k + j + 3) * 6, 0.9 + h01(k * 7 + j) * 0.4); if ((k + j) % 2) lot.put(bush, u0 + a - 15, -21.4, h01(k + j + 5) * 6, 1 + h01(k * 11 + j) * 0.3);
      lot.put(mail, u0 + a - 3.6, -15.5, L);
    });
    // young street trees on the grass strips, big old ones behind the houses
    const trees: [number, number, number][] = [[k % 2 ? 46 : 14, -15.8, 0.54], [33, 40, 1.5], [37, -49, 1.5]];     // one young tree a tile on the far strip (none on ours: they came by too big and too close)
    trees.forEach(([a, x, big], j) => { const it = lot.put(tree, u0 + a, x, h01(k * 17 + j) * 6.283, big * (0.85 + h01(k * 13 + j * 7) * 0.3), big < 1 ? [9, 8, 2.2] : undefined); it.sway = h01(k * 3 + j) * 6.283; it.swayK = 0.45; });
    if (k === 0) lot.put(bins, u0 + 6.2, 7.7, R + 0.2, 1, [4.4, 3, 0.9]); if (k === 3) lot.put(hydrant, u0 + 36.5, 7.4, k, 1, [2.2, 2.2, 0.5]);
    if (k === 0) park(lot, van, u0 + 44); if (k === 3) park(lot, hatch, u0 + 12);                     // two different cars on the whole street, in at the far kerb, facing us
    if (k % 3 === 2) lot.put(hoop, u0 + 13.4, 14, 0.5, 1, [3, 3, 0.9]);
    if (k === 1) for (let i = 0; i < 4; i++) { if (i === 1) continue; lot.put(fence, u0 + 42 + 2.6 + i * 4.4, 12.3, L); }     // a picket fence along one front yard (a gap for the path)
    if (k === 2 || k === 4) for (let i = 0; i < 4; i++) { if (i === 1) continue; lot.put(fence, u0 + 26 - 2.6 - i * 4.4, -20.3, L); }
  }
  drift(lot, { n: 14, tex: leafTex(), cols: [0xe08a2a, 0xf2c23c, 0xc4622a, 0x9cb84a, 0xe0a030], size: [0.5, 1.0], tall: 0.6, x: [-18, 12], y: [0.15, 5], far: [6, 120], ride: 1, wind: 1.6, bob: 0.5, spin: 2.6 });
  drift(lot, { n: 3, tex: birdTex(), cols: [0x2a3344], size: [5, 8], tall: 0.5, x: [-150, 150], y: [58, 95], far: [330, 400], ride: 0, wind: 3.5, bob: 2, flap: 7, fog: false, opacity: 0.8 });
  return () => { const g = new THREE.Group(), m = new THREE.Mesh(stop.geo, stop.mat), sh = new THREE.Mesh(lot.blob.geo, lot.blob.mat); sh.scale.set(3, 1, 3); sh.position.set(0.8, 0.08, 0); g.add(m, sh); g.rotation.y = -0.25; g.position.set(8.0, lot.GY, -36); return g; };
}

/** a city block for stop 2 (Luke 2026-12-13: "more of a city", it looked too like the street): a tall box, brick or
 *  stone or glass, rows of windows with some lit for the evening, a shop front along the bottom with an awning stripe */
function tower(seed: number, len: number, tall: number, deep: number, body: string, trim: string, shop: string): Model {
  let s = seed * 7919 + 13; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const cols = Math.max(3, Math.round(len / 3.4)), rows = Math.max(4, Math.round(tall / 3.9)), W = 256, H = Math.round(256 * tall / len / 2) * 2 || 256;
  const lit: [number, number][] = [];
  const draw = (g: CanvasRenderingContext2D, glow: boolean) => {
    g.fillStyle = glow ? '#000' : body; g.fillRect(0, 0, W, H);
    if (!glow) { for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '0,0,0'},${0.03 + rnd() * 0.04})`; g.fillRect(0, rnd() * H, W, 2 + rnd() * 10); } g.fillStyle = trim; g.fillRect(0, 0, W, H * 0.025); }
    const top = H * 0.05, bot = H * (1 - 3.6 / tall), cw = W / cols, rh = (bot - top) / (rows - 1);
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols; c++) {
      const x = c * cw + cw * 0.2, y = top + r * rh + rh * 0.18, w = cw * 0.6, h = rh * 0.62, on = glow ? lit.some(([a, b]) => a === r && b === c) : false;
      if (glow) { if (on) { g.fillStyle = '#ffcf7a'; g.fillRect(x, y, w, h); } continue; }
      const l = rnd() < 0.3; if (l) lit.push([r, c]);
      g.fillStyle = trim; g.fillRect(x - 3, y - 3, w + 6, h + 6);
      const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, l ? '#ffe2a0' : '#4a5878'); gr.addColorStop(1, l ? '#f0a85a' : '#25304a'); g.fillStyle = gr; g.fillRect(x, y, w, h);
      if (!l) { g.fillStyle = 'rgba(255,200,150,.25)'; g.fillRect(x, y, w * 0.35, h); }
    }
    // the shop along the street: a glass front lit from inside and a striped awning
    const sy = bot + rh * 0.15;
    if (glow) { g.fillStyle = '#ffd890'; g.fillRect(W * 0.06, sy + (H - sy) * 0.42, W * 0.88, (H - sy) * 0.5); return; }
    g.fillStyle = trim; g.fillRect(0, sy, W, H - sy);
    g.fillStyle = '#ffe6b0'; g.fillRect(W * 0.06, sy + (H - sy) * 0.42, W * 0.88, (H - sy) * 0.5);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fbf6e8' : shop; g.fillRect(i * W / 8, sy + (H - sy) * 0.12, W / 8, (H - sy) * 0.24); }
  };
  const map = canvas(W, H, (g) => draw(g, false)), em = canvas(W, H, (g) => draw(g, true));
  map.anisotropy = 4;
  const geo = new THREE.BoxGeometry(deep, tall, len); geo.translate(0, tall / 2, 0);
  const mat = new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: em, emissiveIntensity: 0.85, roughness: 0.85 });
  return { geo, mat, d: new THREE.Vector3(deep, tall, len) };
}
/** stop 2, downtown at sunset: the street runs between tall blocks, the gas station tucked in among them, the lamps just coming on, a skyline behind */
async function town(lot: Lot) {
  const [gas, lamp, board, pickup, pole, hydrant, bins, hatch] = await Promise.all([
    model('gas', 25, 'w', 0.14), model('lamp', 9.5, 'h', 0.25), model('board', 13, 'w', 0.06),
    model('pickup', 10.4, 'w', 0.08, CAR.pickup), model('pole', 15, 'h', 0.05), model('hydrant', 2.3, 'h', 0.05), model('bins', 3.1, 'h', 0.05), model('hatch', 8.6, 'w', 0.08, CAR.hatch),
  ]);
  const TW = [
    tower(1, 17, 38, 16, '#9a4a3a', '#5a2a24', '#c8352f'), tower(2, 15, 54, 16, '#c9b89a', '#8a7a62', '#2f6a3a'), tower(3, 19, 30, 16, '#6c7a8c', '#3a4454', '#e0a020'),
    tower(4, 14, 70, 16, '#3c5a78', '#22344a', '#3f8fd9'), tower(5, 18, 44, 16, '#b07a4a', '#6a4426', '#7a3a8a'), tower(6, 16, 26, 16, '#d8cdb4', '#9a8a6a', '#c8352f'),
  ];
  const warm = lightOf(0xffc46a, 0.6);
  const pool: Model = { geo: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat: lightMat(0xffb45a, 0.3), d: new THREE.Vector3(1, 0, 1) };      // the light a lamp lays on the pavement
  const long = (u: number, x: number, L: number) => lot.add(lot.blob, u - L * 0.21, x - L / 2, lot.GY + 0.08, 0.398, L * 1.08, 1, 1.1);                      // a thin evening shadow, back toward us and to the left
  const LAMPS = [[4], [36], [], [20], [52]], POLES = [[8], [], [30], [], [14]];
  const T = [words(['WORLD’S BIGGEST FORK', 'NEXT EXIT'], '#f4ead0', '#b0302a'), words(['LAST GAS', 'WE MEAN IT'], '#ffd23c', '#14122a'), words(['YOU ARE', 'NOT THERE YET'], '#fbf8f0', '#14122a')];
  // a row of blocks down each side, shoulder to shoulder with a narrow gap, the heights all different
  const row = (side: 1 | -1, x0: number, skip: (u: number) => boolean, off: number) => {
    let u = 0, i = off;
    while (u < LOOP - 6) { const t = TW[i % TW.length]; i += side > 0 ? 1 : 2; const len = t.d.z; if (!skip(u + len / 2)) lot.add(t, u + len / 2, side * (x0 + t.d.x / 2), lot.GY, 0, 1, 1, 1); u += len + 2.2; }
  };
  const gasAt = (u: number) => (u % LOOP) > 4 && (u % LOOP) < 30;                       // one gap on the right for the gas station
  row(1, 13.5, gasAt, 0); row(-1, 19.5, () => false, 3);
  lot.put(gas, 17, 15.5 + gas.d.z * 0.5, -0.62); lot.glow(lightOf(0xff9a3a, 0.26), 14, 15, 3.2, 16);
  for (let k = 0; k < LOOP / TILE; k++) {
    const u0 = k * TILE;
    for (const a of LAMPS[k]) { lot.put(lamp, u0 + a, 7.6, 0); lot.glow(warm, u0 + a - 0.4, 7.6 + LAMP[0] * lamp.d.y, LAMP[1] * lamp.d.y, 5); lot.add(pool, u0 + a, 5.2, lot.GY + 0.1, 0, 13, 1, 13); long(u0 + a, 7.6, 22); }
    for (const a of POLES[k]) { lot.put(pole, u0 + a, -16, 0.2 + k); long(u0 + a, -16, 20); }
    if (k % 2 === 0 && k) lot.board(board, T[k / 2], u0 + 36.5, -16.5, 0.3, false);      // a couple of boards up against the blocks, each joke once
    if (k === 1) park(lot, pickup, u0 + 21); if (k === 3) park(lot, hatch, u0 + 12);
    if (k === 1) lot.put(hydrant, u0 + 28.5, 7.5, k, 1, [2.2, 2.2, -0.5]); if (k === 4) lot.put(bins, u0 + 62, 10.4, R, 1, [4.4, 3, -0.9]);
  }
  { const sun = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), lightMat(0xffa850, 0.55)); sun.scale.set(300, 190, 1); sun.position.set(46, lot.GY + 26, -420); lot.group.add(sun); }       // the sun going down behind the city
  { // the skyline far down the road: towers against the sunset, a few windows lit
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const map = canvas(1024, 256, (g) => {
      for (const [col, base, hmax, wmax] of [['rgba(120,70,120,.55)', 256, 200, 70], ['rgba(70,40,84,.85)', 256, 150, 60]] as [string, number, number, number][]) {
        let x = -20; while (x < 1030) { const w = 26 + rnd() * wmax, h = 40 + rnd() * hmax; g.fillStyle = col; g.fillRect(x, base - h, w, h); if (rnd() < 0.3) g.fillRect(x + w * 0.45, base - h - 22, 3, 22);
          if (col.includes('.85')) for (let y = base - h + 8; y < base - 6; y += 9) for (let xx = x + 5; xx < x + w - 5; xx += 8) if (rnd() < 0.16) { g.fillStyle = 'rgba(255,214,140,.9)'; g.fillRect(xx, y, 3, 4); g.fillStyle = col; }
          x += w + rnd() * 6; }
      }
    });
    const sk = new THREE.Mesh(new THREE.PlaneGeometry(900, 225), new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, depthWrite: false, toneMapped: false }));
    sk.position.set(0, lot.GY + 112 - 6, -400); sk.renderOrder = -1; lot.group.add(sk);
  }
  drift(lot, { n: 14, tex: dotTex(), cols: [0xfff0a0, 0xffd870, 0xe8ff9a], size: [0.9, 1.8], x: [-30, 24], y: [0.8, 8], far: [8, 130], ride: 1, wind: 0.25, bob: 0.9, blink: 1.6, glow: true });
  drift(lot, { n: 3, tex: birdTex(), cols: [0x2a2240], size: [4, 6], tall: 0.5, x: [-150, 150], y: [58, 95], far: [330, 400], ride: 0, wind: 3.5, bob: 2, flap: 7, fog: false, opacity: 0.7 });
  return () => { const g = new THREE.Group(), m = new THREE.Mesh(gas.geo, gas.mat); m.scale.setScalar(1.15); const l = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), lightMat(0xffb04a, 0.55)); l.scale.setScalar(22); l.position.set(-2, 4, 4); g.add(m, l); g.rotation.y = -0.55; g.position.set(17.5, lot.GY, -165); return g; };
}
// where the lamp's light hangs, as parts of the lamp's height: [out to the side, up]
const LAMP: [number, number] = [-0.22, 0.8];

/** stop 3, the highway through wheat country at noon: barns, silos, bales, cows, a scarecrow, turbines far off */
async function farm(lot: Lot) {
  const [barn, silos, bale, cow, house, tractor, windmill, scare, rail, board, pole, tree] = await Promise.all([
    model('barn', 30, 'w'), model('silos', 22, 'w'), model('bale', 3.4, 'h'), model('cow', 4.6, 'h'), model('farmhouse', 28, 'w'), model('tractor', 9.5, 'w'),
    model('windmill', 17, 'h'), model('scarecrow', 6.4, 'h'), model('rail', 5.2, 'w'), model('board', 13, 'w'), model('pole', 15, 'h'), model('tree', 20),
  ]);
  const T = [words(['CORN MAZE', '12 MILES. GOOD LUCK'], '#f4ead0', '#2f6a3a'), words(['FRESH EGGS', 'OLD EGGS TOO'], '#fbf8f0', '#b0302a'), words(['HAY'], '#ffd23c', '#14122a'), words(['SEE THE FORK', 'YOU PASSED IT'], '#2a2f5a', '#ffd23c')];
  const bales = (u: number, x: number, s: number) => [[0, 0], [3.4, 3.8], [1.2, 8], [5.6, -0.6]].forEach(([dx, du], j) => lot.put(bale, u + du, x + dx * s, h01(u + j) * 3, 1, [4.4, 3.6, 0.2]));
  const cows = (u: number, x: number, s: number) => [[0, 0], [4, 5.5], [-1.5, 11]].forEach(([dx, du], j) => lot.put(cow, u + du, x + dx * s, s * (1.1 + h01(u + j) * 1.2), 0.9 + h01(u * 3 + j) * 0.25, [3.6, 4.6, 0.2]));
  const BIG: [number, number, number] = [0, 0, 0];
  for (let k = 0; k < LOOP / TILE; k++) {
    const u0 = k * TILE;
    if (k === 0) { lot.put(barn, u0 + 26, 15 + barn.d.z * 0.55, -0.62, 1, [26, 22, 0.5]); lot.put(silos, u0 + 44, 25, -0.4, 1, [18, 12, 0.5]); cows(u0 + 40, -25, -1); }
    if (k === 1) { lot.put(house, u0 + 14, -22 - house.d.z * 0.55, 0.62, 1, [24, 22, 0.5]); lot.put(windmill, u0 + 1, -23, 0.4, 1, [5, 5, 0.2]); lot.put(tree, u0 + 27, -25, k, 0.8, [13, 13, 0.4]); bales(u0 + 44, 14.5, 1); }
    if (k === 2) { lot.put(tractor, u0 + 9, 15.8, -0.9, 1, [8, 7, 0.3]); lot.put(scare, u0 + 54, 14.4, -0.5, 1, [2.4, 2.4, 0.1]); lot.board(board, T[0], u0 + 30, -25.6, 0.3); }
    if (k === 3) { lot.put(silos, u0 + 22, 24, -0.5, 1, [18, 12, 0.5]); bales(u0 + 40, 15, 1); lot.put(barn, u0 + 46, -22 - barn.d.z * 0.55, 0.62, 1, [26, 22, -0.5]); cows(u0 + 6, -24, -1); lot.board(board, T[1], u0 + 2, 16, -0.3); }
    if (k === 4) { lot.board(board, T[3], u0 + 34, 15.8, -0.3); lot.put(windmill, u0 + 12, 27, -0.4, 1, [5, 5, 0.2]); bales(u0 + 14, -22, -1); lot.put(scare, u0 + 28, -22.4, 0.5, 1, [2.4, 2.4, 0.1]); lot.put(tree, u0 + 58, 24, k, 0.85, [13, 13, 0.4]); }
    for (const a of [[30], [], [62], [], [46]][k]) lot.put(pole, u0 + a, -17.6, k + a, 1, [1.8, 1.6, 0.2]);      // a pole now and then, not a fence of them
    // a rail fence along the verge for a stretch, one side then the other
    if (k % 2 === 0) for (let i = 0; i < 6; i++) lot.put(rail, u0 + 3 + i * 5.2, 12.25, L); else for (let i = 0; i < 6; i++) lot.put(rail, u0 + 30 + i * 5.2, -20.2, L);
    void BIG;
  }
  // wind turbines far out in the wheat, turning
  const white = new THREE.MeshStandardMaterial({ color: 0xf6f8fa, roughness: 0.5 });
  for (const [u, x] of [[60, 52], [170, -58], [250, 66], [300, -74], [110, 80]]) {
    const g = new THREE.Group(), p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.7, 30, 8), white); p.position.y = 15; const hub = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), white); hub.position.set(0, 30, 1); hub.scale.z = 1.6;
    const sp = new THREE.Group(); for (let j = 0; j < 3; j++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 13, 0.14), white); bl.geometry.translate(0, 6.5, 0); bl.rotation.z = j * 2.094; sp.add(bl); } sp.position.set(0, 30, 1.8);
    g.add(p, hub, sp); g.position.set(x, lot.GY, 0); lot.extras.push({ o: g, u, spin: sp });
  }
  drift(lot, { n: 20, tex: dotTex(), cols: [0xfff2c0, 0xffe090, 0xffffff], size: [0.2, 0.42], x: [-22, 16], y: [0.4, 8], far: [6, 110], ride: 1, wind: 2.4, bob: 0.6, blink: 2.2, opacity: 0.9 });
  drift(lot, { n: 3, tex: birdTex(), cols: [0x2a3344], size: [5, 8], tall: 0.5, x: [-160, 160], y: [50, 100], far: [340, 420], ride: 0, wind: -3, bob: 2, flap: 6.5, fog: false, opacity: 0.8 });
  const rest = words(['REST AREA', 'CLEAN-ISH WASHROOMS'], '#2f7a4c', '#fbf8f0');
  return () => arrivalBoard(lot, board, rest);
}
function arrivalBoard(lot: Lot, board: Model, text: Model, extra?: THREE.Object3D) {
  const g = new THREE.Group(), W = Math.max(board.d.x, board.d.z), m = new THREE.Mesh(board.geo, board.mat), t = new THREE.Mesh(text.geo, text.mat);
  t.scale.set(W * PANEL[0], W * PANEL[1], 1); t.position.set(0, board.d.y * PANEL[2], W * PANEL[3]); g.add(m, t); if (extra) g.add(extra);
  g.rotation.y = -0.3; g.scale.setScalar(1.25); g.position.set(12.5, lot.GY, -148); return g;      // the car rolls on about 50 more as it slows: this ends up ahead on the right, in plain view
}

/** stop 4, the storm: a wet black road through tall pines, a cabin with a light on */
async function storm(lot: Lot) {
  const [pineA, pineB, rocks, guard, warn, cabin, snag, pole, board] = await Promise.all([
    model('pineA', 26, 'h'), model('pineB', 26, 'h'), model('rocks', 8, 'w'), model('guard', 5.2, 'w'), model('warn', 6.2, 'h'), model('cabin', 17, 'w', 0.25), model('snag', 15, 'h'), model('pole', 15, 'h'), model('board', 13, 'w'),
  ]);
  const win = lightOf(0xff9a3a, 0.8);
  // the same places as PINES in art/pipeline/world/prep2.py (the dark under each is in the paint)
  const PINES: [number, number][] = [[11.5, 3], [14.5, 12], [10.8, 31], [13.5, 40], [11.8, 58], [19, 6], [22, 34], [18.5, 47], [25, 56], [-19.5, 8], [-22, 17], [-19, 27], [-23.5, 36], [-19.8, 52], [-21, 61], [-28, 4], [-30, 24], [-29, 55], [-34, 40]];
  for (let k = 0; k < LOOP / TILE; k++) {
    const u0 = k * TILE;
    PINES.forEach(([x, a], j) => { const far = Math.abs(x + 4) > 22, it = lot.put((j + k) % 3 === 1 ? pineB : pineA, u0 + a, x, h01(k * 31 + j) * 6.283, (far ? 1.05 : 0.62) * (0.85 + h01(k * 7 + j * 3) * 0.35)); it.sway = h01(j + k * 5) * 6.283; });
    if (k % 2 === 1) { lot.put(cabin, u0 + 20, 23.5, -0.62); lot.glow(win, u0 + 17.5, 19, 2.6, 6); }
    if (k % 2 === 0) { lot.put(rocks, u0 + 50, 12.5, k, 1); lot.put(snag, u0 + 44, -22, k * 2, 1); lot.put(warn, u0 + 22, 8.2, 0.1); for (let i = 0; i < 4; i++) lot.put(guard, u0 + 26 + i * 5.2, 7.4, L); }
    else { lot.put(rocks, u0 + 12, -18.5, k, 0.8); for (let i = 0; i < 4; i++) lot.put(guard, u0 + 44 + i * 5.2, -15.4, L); }
    if (k === 1 || k === 3) { const p = lot.put(pole, u0 + 33, -17, k); p.m.multiply(M1.makeRotationZ(0.07)); }
  }
  drift(lot, { n: 16, tex: leafTex(), cols: [0x2e4a32, 0x4a3a26, 0x3a5a3a, 0x5a4a2a], size: [0.45, 0.9], tall: 0.6, x: [-22, 16], y: [0.2, 7], far: [6, 100], ride: 1, wind: -9, bob: 1.2, spin: 5 });
  drift(lot, { n: 5, tex: blobTex(), cols: [0x8aa394], size: [60, 95], tall: 0.16, x: [-60, 60], y: [2.5, 7], far: [40, 200], ride: 0.5, wind: -1.5, bob: 0.6, opacity: 0.2, fog: false });
  const motel = words(['MOTEL', 'POOL-SHAPED AREA'], '#1c1830', '#ff6a8a');
  return () => arrivalBoard(lot, board, motel);
}

/** the windshield itself: a tinted shade band along the top, a soft sheen, darker corners, a little dust. So you can tell there IS glass */
export function glassArt() {
  const t = canvas(512, 1024, (g) => {
    g.clearRect(0, 0, 512, 1024);
    const band = g.createLinearGradient(0, 0, 0, 190); band.addColorStop(0, 'rgba(14,44,72,.5)'); band.addColorStop(0.55, 'rgba(14,50,80,.2)'); band.addColorStop(1, 'rgba(14,50,80,0)'); g.fillStyle = band; g.fillRect(0, 0, 512, 190);
    for (const [cx, cy] of [[0, 0], [512, 0], [0, 1024], [512, 1024]]) { const v = g.createRadialGradient(cx, cy, 20, cx, cy, 380); v.addColorStop(0, 'rgba(8,16,30,.3)'); v.addColorStop(1, 'rgba(8,16,30,0)'); g.fillStyle = v; g.fillRect(0, 0, 512, 1024); }
    g.save(); g.translate(256, 512); g.rotate(-0.5);
    const sh = g.createLinearGradient(-90, 0, 150, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.45, 'rgba(255,255,255,.055)'); sh.addColorStop(0.55, 'rgba(255,255,255,.075)'); sh.addColorStop(0.62, 'rgba(255,255,255,.02)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(-90, -900, 240, 1800);
    const s2 = g.createLinearGradient(190, 0, 240, 0); s2.addColorStop(0, 'rgba(255,255,255,0)'); s2.addColorStop(0.5, 'rgba(255,255,255,.06)'); s2.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s2; g.fillRect(190, -900, 50, 1800);
    g.restore();
    let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${0.05 + rnd() * 0.1})`; g.beginPath(); g.arc(rnd() * 512, rnd() * 1024, 0.6 + rnd() * 1.3, 0, 6.3); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.035)'; g.lineWidth = 2; for (const r of [820, 835, 1010]) { g.beginPath(); g.arc(200, 1060, r, -1.9, -0.75); g.stroke(); }      // where the wipers stop
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
