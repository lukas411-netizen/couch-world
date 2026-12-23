// The world behind the glass, made to look like a studio made it (graphics pass, segments 1 and 2, 2026-12-12).
// Real sculpted houses, trees and street furniture (art/pipeline/world), a painted sky, a street baked from painted
// tiles, soft shadows. road.ts scrolls it: everything beside the road keeps its place along a loop, so the driveways
// painted on the street stay under their houses.
import * as THREE from 'three';
import { gltfLoader } from './gltf';
import { shrinkTextures } from './gltex';
import { codeHouse, codeTree, houseMat } from './tthouse';

const DIR = 'plunge/world/';
export const TILE = 64;     // the street art repeats every 64 along the road
export const LOOP = 320;    // the things beside the road come round again every 5 tiles

// THE WORLD'S FINISH (Luke 2026-12-13: "i like the clay but i also like the shiny toy town ... i'd like to try both"): ?world=clay = a matte clay
// playset (soft, pale, no fine detail, so the glossy bugs stay the shiniest thing), ?world=toy = a shiny plastic toy town (bright, clean, glossy).
// Same street and the same models: their paint is drawn tiny (which melts the detail away), re-coloured in the shader, and the finish changed.
// the world is matte clay (Luke 2026-12-13: "Plunger A with clay"); ?world=toy is the shiny toy town, ?world=old the painted one
type Finish = '' | 'clay' | 'toy';
const QS = new URLSearchParams(location.search), WQ = (QS.get('world') || '').toLowerCase();
export const WSTYLE = ((v) => (v === 'toy' ? 'toy' : v === 'old' ? '' : 'clay'))(WQ) as Finish;
const WSS = { '': null, clay: { px: 28, street: 384, rough: 1, sat: 0.85, gain: 0.95, lift: 0.07, veil: 0.5 }, toy: { px: 36, street: 512, rough: 0.16, sat: 1.7, gain: 1.15, lift: 0.0, veil: 0.45 } };
type WSet = (typeof WSS)['clay'] | null;
// Luke 2026-12-14: the Gas Station is a small-town MAIN STREET in the shiny toy finish, every other stop stays clay. ?world=clay|toy|old still forces
// one finish on every stop. ?gas=city brings back the old city blocks (kept for a future full-on city level: city() below)
const CITY = QS.get('gas') === 'city';
const STOP_FINISH: Record<number, Finish> = {};   // Luke 2026-12-14 4 PM: tried Main Street in toy, back to clay ("I'd like to try it clay")
const finishOf = (w: number): Finish => (TT && w === 0) ? 'toy' : (WQ === 'toy' || WQ === 'old' || WQ === 'clay' ? WSTYLE : STOP_FINISH[w] ?? WSTYLE);
// Luke 2026-12-14: thin the haze on the Driveway (clay) so the houses show their clay like the clouds do. ?haze=old = the old thick haze
const THIN = QS.get('haze') !== 'old';
// ?crisp (Luke 2026-12-15: "the backgrounds look a little low resolution"): keep the props' full paint (no melting to a few dots) and no blur behind the glass
export const CRISP = QS.has('crisp') || QS.has('tt');
// ?tt (Luke 2026-12-14 11:16 PM: "Chunky toy town looks awesome"): first test of the chunky toy-town Driveway, one new house + one new tree, the toy sky and street
export const TT = QS.has('tt');
// THE DIORAMA DRIVEWAY (Luke 2026-12-22: "It's gotta be way different ... the hybrid diorama and 3d approach", "I don't want it blurred or softened anymore.
// Vibrant", picked look A "painted ride boards"): stop 1 is a set of flat painted plywood boards standing in rows, like an old theme-park car ride.
// Dad, the bugs and the truck stay 3D. ?olddrive = the clay street it replaces
/** ONE LOOK (Luke 2026-12-23 handed over every look decision): the world is flat paint that goes pale with distance, a light calm road;
 *  everything on the glass is a glossy toy, the brightest and richest thing on screen. ?oldlook = before */
export const ONELOOK = !QS.has('oldlook');
export const DIO = !TT && WQ === '' && !QS.has('olddrive');
// the stops whose street and sky have been repainted in the finish (public/plunge/world/street<w>-<finish>.jpg, sky<w>-<finish>.jpg, art/pipeline/world/restyle.py):
// their grass colour, haze and light. The other stops only get the re-coloured paint
const WS_ART: Record<string, Record<number, { grass: number; fog: number; veil: number; bgc: number; key: [number, number]; hemi: [number, number, number] }>> = {
  clay: { 0: { grass: 0xa6d09e, fog: 0xc4d4d4, veil: 0xe6f0f4, bgc: 0xa3bcc1, key: [0xfff2e0, 1.7], hemi: [0xe8f2ff, 0xa8b89a, 1.25] },
    1: CITY ? { grass: 0xb09271, fog: 0xe0996a, veil: 0xffcfa8, bgc: 0x614997, key: [0xffa868, 1.6], hemi: [0xc4aee6, 0x9a6e5a, 0.95] }      // the city at sunset (sky1city-clay.jpg, street1city-clay.jpg)
      : { grass: 0xb4cc98, fog: 0xc6dce2, veil: 0xeef4f2, bgc: 0x8cc4e2, key: [0xfff2e0, 1.8], hemi: [0xe8f2ff, 0xb0b496, 1.2] },     // Main Street, late morning (Luke: "We just left the house ... It can't be night already"): sky1-clay.jpg Meshy i2i from sky0-clay, street1-clay.jpg by mainstreet.py clay
    2: { grass: 0xd6ae5c, fog: 0xc0dcea, veil: 0xe6f2f8, bgc: 0x2e8cc7, key: [0xfff4e0, 1.9], hemi: [0xdcecff, 0xb8a468, 1.1] },      // noon
    3: { grass: 0x5c8652, fog: 0x7a92a0, veil: 0xa6bcc6, bgc: 0x4e6076, key: [0xdce6ff, 1.4], hemi: [0xbccfe0, 0x44583f, 1.25] } },   // the storm in clay (Luke 2026-12-14 "Yes clay pass"): moss and slate, lighter, so the clay pines read through the rain
  toy: { 0: { grass: 0x68ce60, fog: 0xa8dcf4, veil: 0xe4f4ff, bgc: 0x61b8eb, key: [0xffffff, 2.6], hemi: [0xd8ecff, 0x8ac27a, 1.1] },
    1: { grass: 0xd8a070, fog: 0xf2b486, veil: 0xffd4ac, bgc: 0x5a3c9a, key: [0xffc890, 2.3], hemi: [0xdcc4f4, 0xb07a5a, 1.05] },     // Main Street at sunset (Luke 2026-12-14: toy here): sky1-toy.jpg (Meshy i2i from sky1-clay + sky0-toy), street1-toy.jpg by art/pipeline/world/mainstreet.py
    2: { grass: 0xf0c040, fog: 0xa8dcf4, veil: 0xe4f4ff, bgc: 0x1f7fd8, key: [0xffffff, 2.6], hemi: [0xd8ecff, 0xc8b060, 1.1] },
    3: { grass: 0x2e6a3a, fog: 0x6a8aa0, veil: 0x8aa8c0, bgc: 0x3a4a6a, key: [0xd0e4ff, 1.3], hemi: [0xa8c4e0, 0x2a4a3a, 1.05] } },
};
const flatTex = (c: number) => { const t = canvas(4, 4, (g) => { g.fillStyle = '#' + c.toString(16).padStart(6, '0'); g.fillRect(0, 0, 4, 4); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const melted = new WeakSet<THREE.Texture>();
/** re-colour a material's paint: less or more colour, brighter or darker, lifted toward white (pastel) */
function finish(mat: THREE.Material, WS: WSet, px: number, k = 1) {
  if (!WS) return; const m = mat as THREE.MeshStandardMaterial;
  if (m.map && !melted.has(m.map) && !CRISP) {   // its paint drawn tiny: the planks, bricks and leaves melt into soft patches of colour
    const t = m.map, im = t.image as { width: number; height: number }, k = Math.min(1, px / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
    const g = c.getContext('2d'); if (g) { try { g.drawImage(t.image as CanvasImageSource, 0, 0, c.width, c.height); t.image = c; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; melted.add(t); } catch { /* keep the paint as it is */ } }
  }
  if (m.isMeshStandardMaterial) m.roughness = WS.rough;
  const sat = (1 + (WS.sat - 1) * k).toFixed(3), gain = (1 + (WS.gain - 1) * k).toFixed(3), lift = (WS.lift * k).toFixed(3);
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n{ float wl = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = clamp(mix(vec3(wl), diffuseColor.rgb, ${sat}) * ${gain} + ${lift}, 0.0, 1.0); }`); };
  m.customProgramCacheKey = () => 'ws' + WS.rough + sat + gain + lift; m.needsUpdate = true;
}
export interface Street {
  group: THREE.Group;                                          // the street and everything on it (lives in the world group)
  step(odo: number, t: number): void;                          // put everything where it stands, `odo` down the road
  streetT: THREE.Texture; groundT: THREE.Texture; gu: number;  // the baked street; the plain ground beyond it and how big one tile of that is
  sky: THREE.Mesh; fog: [number, number, number]; bgc: number; // the painted sky, the haze, the colour behind the sky
  veil: [number, number];                                      // the world sits back behind Dad and the bugs: the colour of its haze, and how much of it (road.ts softens and washes the picture)
  key: [number, number, number, number, number]; hemi: [number, number, number];   // the sun (colour, strength, where from) and the sky light
  sharp?: boolean;                                             // drawn full size, no blur, no wash (the diorama)
  soft?: [number, number];                                     // this stop's own blur and colour for the world (road.ts SOFT otherwise)
  arrival(): THREE.Object3D;                                   // what the car pulls up to at the end of the stop
  flash(k: number): void;                                      // lightning lights the clouds
  sleep(): void;                                               // give the pictures back to the phone while another stop is up
}
export const NOSE = 1376 / 368;
// the thinner haze (THIN): fog starts and ends further off, less of the wash, a lighter blur. Only the stops listed
const HAZE: Record<number, { fog: [number, number]; veil: number; soft: [number, number] }> = { 0: { fog: [95, 420], veil: 0.35, soft: [1.6, 0.95] }, 1: { fog: [90, 420], veil: 0.35, soft: [1.6, 0.95] }, 2: { fog: [110, 470], veil: 0.35, soft: [1.6, 0.95] }, 3: { fog: [70, 330], veil: 0.45, soft: [1.6, 0.95] } };   // the storm keeps a little more weather than the sunny stops   // how wide the nose art is for its height

async function tex(file: string, aniso: number) {
  const t = await new THREE.TextureLoader().loadAsync(DIR + file); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t;
}
/** the car's own nose: the dashboard this side of the glass, the hood beyond it */
export async function loadNose(sub = '') {
  const [dashT, hoodT, dogT] = await Promise.all([tex(sub + 'dash.webp', 1), tex(sub + 'hood.webp', 1), tex(sub + 'doghead.webp', 1)]); for (const t of [dashT, hoodT, dogT]) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return { dashT, hoodT, dogT };
}
interface Model { geo: THREE.BufferGeometry; mat: THREE.Material; d: THREE.Vector3; cast?: boolean }   // cast = throws a real shadow (toy town)
const files = new Map<string, Promise<THREE.Mesh>>(), modelMats = new WeakSet<THREE.Material>();
/** a model's one mesh, stood on the ground at the middle of its footprint, `size` tall (by 'h') or long (by 'w'). `lit` = how much it glows by itself (windows, lamps at dusk) */
async function model(name: string, size: number, by: 'h' | 'w' = 'h', lit = 0, turn = 0): Promise<Model> {
  let f = files.get(name); const own = name.startsWith('tt_');   // the toy-town pieces keep their own clean paint, sharp
  if (!f) { f = gltfLoader().loadAsync(DIR + name + '.glb').then((g) => { const sc = g.scene; sc.updateMatrixWorld(true); shrinkTextures(sc, own ? 1024 : 512); let mesh: THREE.Mesh | null = null; sc.traverse((o) => { if (!mesh && (o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh; }); return mesh! as THREE.Mesh; }); files.set(name, f); }
  const m = await f, geo = m.geometry.clone(); geo.applyMatrix4(m.matrixWorld); if (turn) geo.rotateY(turn); geo.computeBoundingBox();
  const b = geo.boundingBox!, c = b.getCenter(new THREE.Vector3()), d = b.getSize(new THREE.Vector3()), s = size / (by === 'h' ? d.y : Math.max(d.x, d.z));
  geo.translate(-c.x, -b.min.y, -c.z); geo.scale(s, s, s);
  const mat = (m.material as THREE.MeshStandardMaterial).clone(); mat.metalness = 0; mat.roughness = 0.82;
  if (own) { mat.roughness = 0.55; return { geo, mat, d: d.multiplyScalar(s), cast: true }; }
  modelMats.add(mat);   // its finish is put on by the stop that uses it (Lot.done), each stop can have its own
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

interface Item { u: number; m: THREE.Matrix4; rise?: boolean; sway?: number; swayK?: number; c?: number; g?: [number, number, number] }   // g = a shuffle spot [spot id, this one's place, how many]: each time round, the spot shows one of its models   // c = a tint, so one model can come in a few colours
/** stands things along the road: every kind becomes one instanced mesh (one draw call a kind, however many there are) */
class Lot {
  group = new THREE.Group(); puts = new Map<Model, Item[]>(); extras: { o: THREE.Object3D; u: number; spin?: THREE.Object3D }[] = []; fx: ((odo: number, t: number) => void)[] = [];
  blob: Model = { geo: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat: new THREE.MeshBasicMaterial({ map: blobTex(), color: 0x16233a, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), d: new THREE.Vector3(1, 0, 1) };
  private q = new THREE.Quaternion(); private kinds: { mesh: THREE.InstancedMesh; list: Item[] }[] = [];
  constructor(public GY: number, public ws: WSet = null) { }
  add(src: Model, u: number, x: number, y: number, ry: number, sx: number, sy: number, sz: number) { const l = this.puts.get(src) ?? []; this.puts.set(src, l); const it: Item = { u: ((u % LOOP) + LOOP) % LOOP, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, 0), this.q.setFromAxisAngle(UP, ry).clone(), new THREE.Vector3(sx, sy, sz)) }; l.push(it); return it; }
  /** a model on the ground; `sh` = a soft round shadow under it [wide, deep, shifted in x] */
  put(src: Model, u: number, x: number, ry = 0, sc = 1, sh?: [number, number, number]) { const it = this.add(src, u, x, this.GY, ry, sc, sc, sc); if (sh) this.add(this.blob, u, x + sh[2], this.GY + 0.08, 0, sh[0], 1, sh[1]); return it; }
  /** a shuffle spot (Luke 2026-12-14: "I see the same mailbox 50 times"): every model in `pick` waits here, one shows, and each
   *  time the spot comes round again (far down the road, in the haze) it re-picks, so the street never repeats the same way.
   *  `place(m)` = [x, turn, size] for that model; null in `pick` = an empty lawn this time */
  slot(pick: (Model | null)[], u: number, place: (m: Model) => [number, number, number], sh?: (m: Model) => [number, number, number]) {
    const id = ++this.slots, n = pick.length;
    pick.forEach((m, k) => { if (!m) return; const [x, ry, sc] = place(m); const it = this.put(m, u, x, ry, sc); it.g = [id, k, n]; if (sh) { const sp = this.add(this.blob, u, x + sh(m)[2], this.GY + 0.08, 0, sh(m)[0], 1, sh(m)[1]); sp.g = [id, k, n]; } });
  }
  private slots = 0;
  /** a soft light in the air (a lamp, a lit window): always faces down the road at us */
  glow(src: Model, u: number, x: number, y: number, size: number) { this.add(src, u, x, this.GY + y, 0, size, size, 1); }
  /** a billboard with words on it */
  board(board: Model, text: Model, u: number, x: number, ry: number, sh = true) {
    const W = Math.max(board.d.x, board.d.z); this.put(board, u, x, ry, 1, sh ? [W * 0.9, 2.4, 0] : undefined);
    this.add(text, u - Math.cos(ry) * W * PANEL[3], x + Math.sin(ry) * W * PANEL[3], this.GY + board.d.y * PANEL[2], ry, W * PANEL[0], W * PANEL[1], 1);
  }
  done() {
    for (const [src, list] of this.puts) {
      if (modelMats.has(src.mat) && this.ws) finish(src.mat, this.ws, this.ws.px);
      const mesh = new THREE.InstancedMesh(src.geo, src.mat, list.length); if (src.cast) { mesh.castShadow = true; mesh.receiveShadow = true; } if (list.some((it) => it.c !== undefined)) { const c = new THREE.Color(); list.forEach((it, i) => mesh.setColorAt(i, c.set(it.c ?? 0xffffff))); } mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; if (src === this.blob) mesh.renderOrder = 1; if ((src.mat as THREE.MeshBasicMaterial).blending === THREE.AdditiveBlending) mesh.renderOrder = 2; this.group.add(mesh); this.kinds.push({ mesh, list }); }
    for (const e of this.extras) this.group.add(e.o);
  }
  step(odo: number, t: number) {
    const z = (u: number) => 20 - ((((u - odo) % LOOP) + LOOP) % LOOP);
    for (const k of this.kinds) {
      k.list.forEach((it, i) => { if (it.g) { const lap = Math.floor((odo - it.u) / LOOP); if (Math.floor(h01(it.g[0] * 7.31 + lap * 3.17) * it.g[2]) !== it.g[1]) { k.mesh.setMatrixAt(i, ZERO); return; } } let m = it.m; if (it.sway !== undefined) { m = M2.multiplyMatrices(it.m, M1.makeRotationZ((Math.sin(t * 2.1 + it.sway) * 0.03 + Math.sin(t * 5.3 + it.sway * 3) * 0.008) * (it.swayK ?? 1))); } const zz = z(it.u); if (it.rise && zz < -250) { const r = Math.max(0, (zz + LOOP - 20) / 50), e = r * r * (3 - 2 * r); if (m === it.m) m = M2.copy(it.m); m.elements[4] *= e; m.elements[5] *= e; m.elements[6] *= e; }   // a ride board swings up as it comes into view, far down the road
        m.elements[14] = zz; k.mesh.setMatrixAt(i, m); });
      k.mesh.instanceMatrix.needsUpdate = true;
    }
    for (const e of this.extras) { e.o.position.z = z(e.u); if (e.spin) e.spin.rotation.z = t * 1.6 + e.u; }
    for (const f of this.fx) f(odo, t);
  }
}
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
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
  const fin = finishOf(w), WS = WSS[fin], own = WS ? WS_ART[fin][w] : undefined, sfx = own ? '-' + fin : '';
  const dio = DIO && (w === 0 || (ONELOOK && w <= 3 && !(w === 1 && CITY)));   // ONE LOOK: every outdoor stop is a painted ride set now, not only the Driveway
  const [streetT, groundT, skyT] = dio ? [dioStreetTex(aniso, w), flatTex(DIOPAL[w].grass), dioSkyTex(w)] : await Promise.all([tex(TT && !w ? 'street0-tt.jpg' : `street${w === 1 && CITY ? '1city' : w}${sfx}.jpg`, aniso), own ? flatTex(own.grass) : tex(w ? `ground${w}.jpg` : 'grass0.jpg', aniso), tex(TT && !w ? 'sky0-tt.jpg' : `sky${w === 1 && CITY ? '1city' : w}${sfx}.jpg`, 1)]);
  skyT.wrapS = skyT.wrapT = THREE.ClampToEdgeWrapping;
  const lot = new Lot(GY, WS), group = lot.group;
  // the street itself: 64 wide (x from -38 to 26), the same art over and over down the road. Shadows of what always stands
  // in the same place are in the paint
  streetT.repeat.set(1, 700 / TILE);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(64, 700), new THREE.MeshStandardMaterial({ map: streetT, roughness: own ? (fin === 'toy' ? 0.3 : 1) : 0.92 })); if (WS && !own) finish(street.material, WS, WS.street); street.rotation.x = -Math.PI / 2; street.position.set(-6, GY + 0.03, -352); street.receiveShadow = TT && !w; if (dio) street.position.z += 26;   /* the diorama's camera rides low: the painted floor has to run right up under the hood */ group.add(street);
  const arrive = await (dio && w > 0 ? (l: Lot) => dioStop(l, w) : [dio ? dioStreet : TT ? toyStreet : driveway, CITY ? city : mainStreet, farm, storm][w])(lot);
  lot.done(); lot.step(0, 0);
  // the sky: one painting, far away, never fogged. road.ts sizes it to the screen
  const skyM = new THREE.MeshBasicMaterial({ map: skyT, fog: false, toneMapped: false, depthWrite: false });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1376 / 768, 1), skyM); sky.renderOrder = -10; if (WS && !own) finish(skyM, WS, 1376, 0.6);
  const look: Pick<Street, 'fog' | 'bgc' | 'key' | 'hemi' | 'gu' | 'veil'> = [
    { fog: [0x86b2c0, 46, 270], veil: [0xd6eaf0, 0.34], bgc: 0x2f7fd0, key: [0xffe9c4, 2.3, -9, 8, 5], hemi: [0xcfe4ff, 0x86955a, 1.05], gu: 4 },          // morning, the sun on the left
    { fog: [0xe98a52, 44, 265], veil: [0xffc49a, 0.3], bgc: 0x292961, key: [0xff9a58, 1.7, 9, 3.4, -3], hemi: [0xb9a0e0, 0x8a5a4a, 0.85], gu: 4 },        // sunset, the sun low ahead on the right
    { fog: [0xc6dce2, 60, 330], veil: [0xeef4f2, 0.3], bgc: 0x8cc4e2, key: [0xfff2e0, 2.0, -7, 10, 5], hemi: [0xe8f2ff, 0xb0b496, 1.1], gu: 4 },       // Main Street, late morning, the sun up on the left
    { fog: [0xd4e6ee, 60, 340], veil: [0xeaf4f6, 0.3], bgc: 0x005ba7, key: [0xfff6e2, 2.1, -2, 10, 3], hemi: [0xd8ecff, 0xb09a50, 1.0], gu: 8 },        // noon
    { fog: [0x5f7566, 40, 200], veil: [0x93a79c, 0.26], bgc: 0x2a3a44, key: [0xb8d0c8, 0.9, -3, 8, 6], hemi: [0x9ab4b4, 0x2c3a30, 1.0], gu: 8 },           // the storm
  ].filter((_, i) => i !== (CITY ? 2 : 1))[w] as Pick<Street, 'fog' | 'bgc' | 'key' | 'hemi' | 'gu' | 'veil'>;
  if (WS) look.veil = [look.veil[0], look.veil[1] * WS.veil];
  if (own) { look.fog = [own.fog, look.fog[1], look.fog[2]]; look.veil = [own.veil, look.veil[1]]; look.bgc = own.bgc; look.key = [own.key[0], own.key[1], look.key[2], look.key[3], look.key[4]]; look.hemi = own.hemi; }
  const haze = THIN && fin ? HAZE[w] : undefined;
  if (haze) { look.fog = [look.fog[0], haze.fog[0], haze.fog[1]]; look.veil = [look.veil[0], look.veil[1] * haze.veil]; (look as Street).soft = haze.soft; }
  if (TT && !w) { look.fog = [0xf4dcc4, 140, 560]; look.veil = [0xfbe6d2, 0.08]; look.key = [0xffe2b4, 2.5, -14, 11, -9]; look.hemi = [0xdfe8ff, 0xc4b08a, 1.15]; (look as Street).soft = [0, 1]; }   // the mock-up's light: warm low sun from the left, a pale warm distance, hardly any haze
  if (dio) { look.fog = ONELOOK ? [DIOPAL[w].haze, 25, 1000] : [0x4fd0e6, 900, 3000]; look.veil = [0xffffff, 0]; look.bgc = DIOPAL[w].bgc; look.key = [0xffffff, 0.9, -10, 14, 12]; look.hemi = [0xffffff, 0xf2ffe8, 1.3]; (look as Street).soft = [0, 1]; (look as Street).sharp = true; }   // flat bright show light, no haze at all
  const maps = new Set<THREE.Texture>([streetT, groundT, skyT]); for (const src of lot.puts.keys()) { const mp = (src.mat as THREE.MeshStandardMaterial).map; if (mp) maps.add(mp); }
  return { group, step: (odo, t) => lot.step(odo, t), streetT, groundT, sky, ...look, soft: (look as Street).soft, sharp: (look as Street).sharp, arrival: arrive, flash: (k) => { skyM.color.setScalar(1 + k * 1.6); }, sleep: () => { for (const t of maps) t.dispose(); } };
}

// which way each car model has to be turned so that it points down the road at us (the sculpts all come out lying across it)
const CAR = { minivan: -Math.PI / 2, pickup: -Math.PI / 2, hatch: -Math.PI / 2 };
/** a car parked along the far kerb, right in against it, its shadow under it */
function park(lot: Lot, car: Model, u: number) { const w = Math.min(car.d.x, car.d.z), len = Math.max(car.d.x, car.d.z); lot.put(car, u, -13.75 + w / 2, 0, 1, [w * 1.25, len * 1.12, 0.5]); }
/** stop 1 in CHUNKY TOY TOWN (?tt, Luke 2026-12-14 picked mock-up C, plunge/backgrounds/7-*): every house, tree and yard a shuffle
 *  spot, so nothing comes round the same; the sun low on the left throws long shadows across the road; a big retro sign far ahead */
async function toyStreet(lot: Lot) {
  const T = (n: string, size: number, by: 'h' | 'w' = 'h', turn = 0) => model('tt_' + n, size, by, 0, turn).catch(() => null);
  const got = await Promise.all([T('h1', 24, 'w'), T('h2', 21, 'w'), T('h3', 18), T('h4', 22, 'w'), T('h5', 26, 'w'), T('h6', 21), T('t1', 12), T('t2', 13), T('t3', 12), T('t4', 14),
    T('rv', 11, 'w'), T('flamingo', 2.6), T('shed', 5.5), T('swing', 5), T('tramp', 6, 'w'), T('boat', 9, 'w'), T('lemon', 4.2), T('sign', 36), model('minivan', 10, 'w', 0, CAR.minivan), model('hatch', 8.6, 'w', 0, CAR.hatch)]);
  const [h1, h2, h3, h4, h5, h6, t1, t2, t3, t4, rv, flam, shed, swing, tramp, boat, lemon, sign, van, hatch] = got;
  const ok = <T,>(l: (T | null)[]) => l.filter((m): m is T => !!m);
  // Luke 2026-12-15: houses built in code to match the mock-up (solid walls, belly band, chunky trim, a few big shingles); ?ttmeshy = the Meshy ones
  const coded = (seed: number, size: number): Model => { const geo = codeHouse(seed); geo.computeBoundingBox(); const d = geo.boundingBox!.getSize(new THREE.Vector3()), s = size / Math.max(d.x, d.z); geo.scale(s, s, s); return { geo, mat: houseMat(), d: d.multiplyScalar(s), cast: true }; };
  const tree = (seed: number, sw: boolean): Model => { const geo = codeTree(seed, sw); geo.computeBoundingBox(); const d = geo.boundingBox!.getSize(new THREE.Vector3()), s = 1.25; geo.scale(s, s, s); return { geo, mat: houseMat(), d: d.multiplyScalar(s), cast: true }; };
  const HS = QS.has('ttmeshy') ? ok([h1, h2, h3, h4, h5, h6]) : [1, 2, 3, 4, 5, 6, 7, 8].map((k) => coded(k * 3 + 1, 19 + h01(k * 7) * 5)), TR = QS.has('ttmeshy') ? ok([t1, t3, t4, t1, t2, t3]) : [1, 2, 3, 4, 5, 6, 7, 8].map((k) => tree(k * 5 + 2, k === 3 || k === 7)),
    YD: (Model | null)[] = [...ok([flam, shed, flam, swing, tramp, flam, lemon, boat, rv]), null];   // flamingos come up often (Luke: "a flamingo on the lawn")
  // the houses: big and close, turned a little toward us like a storybook street. Right side x > 0, left side x < 0
  const house = (side: 1 | -1) => (m: Model): [number, number, number] => [side > 0 ? 13 + m.d.z * 0.55 : -19.5 - m.d.z * 0.55, side > 0 ? -0.55 : 0.55, 1];
  for (let k = 0; k < LOOP / TILE; k++) {
    const u0 = k * TILE;
    [10, 42].forEach((a) => lot.slot(HS, u0 + a + 9, house(1)));
    [26, 58].forEach((a) => lot.slot(HS, u0 + a - 5, house(-1)));
    // the yards between: a flamingo, a shed, a swing set... or just lawn
    lot.slot(YD, u0 + 26, (m) => [11.5 + m.d.z * 0.5, -0.4 + h01(k) * 0.3, 1]);
    lot.slot(YD, u0 + 42, (m) => [-17.5 - m.d.z * 0.5, 0.4 - h01(k + 5) * 0.3, 1]);
    // trees: on the far grass strip, and big ones behind the houses, every colour; long shadows across the road from the left
    lot.slot(TR, u0 + (k % 2 ? 46 : 14), () => [-15.8, h01(k * 17) * 6.283, 0.8 + h01(k * 13) * 0.25]);
    lot.slot(TR, u0 + 33, () => [36, h01(k * 19) * 6.283, 1.4]);
    lot.slot(TR, u0 + 37, () => [-45, h01(k * 23) * 6.283, 1.4]);
    lot.slot(TR, u0 + 2, () => [-22, h01(k * 29) * 6.283, 1.1]);
  }
  void van; void hatch;   // Luke 2026-12-15: no cars on the street, keep it clean
  // raised curbs along both sides of the road, cream, with the left one's shadow lying on the asphalt (the sun is up on the left)
  { const kerb = new THREE.MeshStandardMaterial({ color: 0xeee2c8, roughness: 0.9 }), sh = new THREE.MeshBasicMaterial({ color: 0x1c2438, transparent: true, opacity: 0.28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (const x of [-14.25, 6.0]) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 700), kerb); k.castShadow = k.receiveShadow = true; k.position.set(x, lot.GY + 0.22, -330); lot.group.add(k); }
    const s1 = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 700).rotateX(-Math.PI / 2), sh); s1.position.set(-14.25 + 0.9, lot.GY + 0.05, -330); lot.group.add(s1); }
  // the landmark: one big retro sign far down the road, always there (it doesn't come round, it is where we're headed)
  if (sign) { const m = new THREE.Mesh(sign.geo, sign.mat); m.position.set(12, lot.GY, -400); m.rotation.y = -0.2; lot.group.add(m); }
  return () => { const g = new THREE.Group(); if (shed) { const m = new THREE.Mesh(shed.geo, shed.mat); g.add(m); } g.position.set(8.0, lot.GY, -36); return g; };
}
// ---- the diorama Driveway ----
/** the painted floor of the ride: a matte grey road (no centre line), cream curbs and sidewalks, mown stripes on bright lawns, a few floorboard seams */
/** ONE LOOK palettes, a stop each: the same paint box, a different time and place. road = the calm light playfield the bugs sit over */
const DIOPAL: { grass: number; g: string; walk: string; kerb: string; road: string; line: string; dash?: string; sky: [string, string, string]; haze: number; bgc: number }[] = [
  { grass: 0x56c93f, g: '#56c93f', walk: '#f3e3bd', kerb: '#d9c79c', road: ONELOOK ? '#9399c2' : '#5f6380', line: 'rgba(255,255,255,.75)', sky: ['#22b6e2', ONELOOK ? '#8fe4ec' : '#5fd8ea', ONELOOK ? '#d6f6ee' : '#8ae6ee'], haze: 0xdcf5f0, bgc: 0x35c4e4 },   // the Driveway: a bright morning
  { grass: 0x7cc95a, g: '#7cc95a', walk: '#ead9b8', kerb: '#cdb98f', road: '#a3a0bd', line: 'rgba(255,255,255,.75)', dash: 'rgba(255,224,110,.9)', sky: ['#3aa6e6', '#9adcf0', '#fbeed0'], haze: 0xf6ecd8, bgc: 0x58b8ea },                                              // Main Street: late morning, a warm horizon
  { grass: 0xe6c455, g: '#e6c455', walk: '#b9d66a', kerb: '#9cc25a', road: '#a9a7b4', line: 'rgba(255,255,255,.8)', dash: 'rgba(255,224,110,.95)', sky: ['#2f9fe8', '#8fd6f2', '#fdf3c8'], haze: 0xfbf0cf, bgc: 0x4fb2ee },                                               // the Highway: noon over the wheat
  { grass: 0x4f8f62, g: '#4f8f62', walk: '#6fa776', kerb: '#5d9468', road: '#8f95ad', line: 'rgba(240,244,255,.7)', dash: 'rgba(255,224,110,.8)', sky: ['#4a5878', '#7f8fae', '#c3cfd6'], haze: 0xb9c7d0, bgc: 0x5f6f8c },                                                // the Hailstorm: slate sky over the pines
];
function dioStreetTex(aniso: number, w = 0) {
  const P = DIOPAL[w];
  const t = canvas(1024, 1024, (g) => {
    const X = (x: number) => ((x + 38) / 64) * 1024; /* the street plane runs from x -38 to 26; the ride's road is narrow, -7 to 7, so the boards stand close in */ let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = P.g; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,140,.10)' : 'rgba(0,70,30,.10)'; g.fillRect(0, i * 128, 1024, 128); }                       // mown stripes
    const strip = (a: number, b: number, c: string) => { g.fillStyle = c; g.fillRect(X(a), 0, X(b) - X(a), 1024); };
    strip(-10, 10, P.walk);                                                                                                                              // sidewalks (grass verges out of town)
    if (w < 2) for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(150,110,60,.35)'; g.fillRect(X(-10), i * 85.33, X(-7.4) - X(-10), 3); g.fillRect(X(7.4), i * 85.33 + 30, X(10) - X(7.4), 3); }
    strip(-7.4, 7.4, P.kerb); strip(-7, 7, P.road);                                                                                                  // the curb's edge, then the road
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '20,20,50'},${0.03 + rnd() * 0.04})`; g.fillRect(X(-7 + rnd() * 12), rnd() * 1024, 40 + rnd() * 160, 3 + rnd() * 5); }   // brush marks down the paint
    g.fillStyle = 'rgba(30,30,60,.16)'; for (let i = 0; i < 4; i++) g.fillRect(X(-7), i * 256 + 40, X(7) - X(-7), 3);                                    // floorboard seams
    g.fillStyle = P.line; g.fillRect(X(-6.6), 0, 4, 1024); g.fillRect(X(6.6) - 4, 0, 4, 1024);                                                // a painted white edge line each side
    if (P.dash) { g.fillStyle = P.dash; for (let i = 0; i < 4; i++) g.fillRect(X(0) - 2.5, i * 256 + 90, 5, 110); }                                       // out on the road: a painted centre line
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t;
}
/** the painted sky wall at the back of the set: flat colour, a little lighter low down, faint seams between its panels */
function dioSkyTex(w = 0) {
  const S = DIOPAL[w].sky;
  return canvas(688, 384, (g) => { const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, S[0]); gr.addColorStop(0.75, S[1]); gr.addColorStop(1, S[2]); g.fillStyle = gr; g.fillRect(0, 0, 688, 384);
    g.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 1; i < 8; i++) g.fillRect(i * 86, 0, 2, 384); });
}
interface Bd { b: Model; s: Model; w: number; h: number }
/** one painted board: a flat cut-out standing on the ground, `size` tall (or wide), and the hard shadow it throws */
async function bd(name: string, size: number, by: 'h' | 'w' = 'h', aniso = 4): Promise<Bd> {
  const t = await new THREE.TextureLoader().loadAsync(DIR + 'dio/' + name + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  const im = t.image as { width: number; height: number }, k = size / (by === 'h' ? im.height : im.width), w = im.width * k, h = im.height * k;
  const geo = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0);
  const mat = new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, fog: !/^(sun|cloud|s\ds0[1-4])/.test(name), toneMapped: false });   // ONE LOOK (2026-12-23): the boards take the painted distance haze (the scene fog), so the far rows go pale and the glass pops; sharp as ever
  const sm = new THREE.MeshBasicMaterial({ map: t, color: 0x000000, alphaTest: 0.5, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  return { b: { geo, mat, d: new THREE.Vector3(w, h, 0) }, s: { geo, mat: sm, d: new THREE.Vector3(w, h, 0) }, w, h };
}
/** stop 1 as a dark-ride set (Luke 2026-12-22 picked "A painted ride boards"): rows of flat painted boards either side of the road, each row
 *  further back than the last, so they slide past one another as we drive; every spot re-picks its board each time round, so the street never
 *  repeats; far hills slide sideways at two speeds, clouds hang on wires in front of a painted sky wall. No haze, no blur */
async function dioStreet(lot: Lot) {
  const [h1, h2, h3, h4, h5, h6, t1, t2, t3, t4, t5, t6, t7, t8, T1, T2, T3, T4, T5, T6, T7, fence, bush, hedge, flam, mail, gnome, shed, hyd, lemon, bins, hoop, rv, c1, c2, c3, sun, hill1, hill2] = await Promise.all([
    bd('h1', 19, 'w'), bd('h2', 21, 'w'), bd('h3', 13, 'w'), bd('h4', 22, 'w'), bd('h5', 19, 'w'), bd('h6', 17.5, 'w'),
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => bd('t' + i, 11)), ...[1, 2, 3, 4, 5, 6, 7].map((i) => bd('t' + i, 30)),
    bd('fence', 3.6, 'w'), bd('bush', 2.3), bd('hedge', 5, 'w'), bd('flamingo', 2.5), bd('mailbox', 2.6), bd('gnome', 1.9), bd('shed', 5.6), bd('hydrant', 1.8), bd('lemon', 4.2), bd('bins', 1.9, 'w'), bd('hoop', 6.5), bd('rv', 8.5, 'w'),
    bd('cloud1', 1, 'w'), bd('cloud2', 1, 'w'), bd('cloud3', 1, 'w'), bd('sun', 1, 'w'), bd('hill1', 1, 'w'), bd('hill2', 1, 'w'),
  ]), stop = await model('stop', 9.5);
  let ids = 1000;
  /** stand a board at `u` down the road, `x` across; its shadow lies on the ground toward us and to the right (the show light is up behind on the left) */
  const stand = (B: Bd, u: number, x: number, o: { g?: [number, number, number]; sway?: number; swayK?: number; ry?: number; sc?: number } = {}) => {
    const sc = o.sc ?? 1, it = lot.put(B.b, u, x, o.ry ?? 0, sc); it.rise = true; it.g = o.g; if (o.sway !== undefined) { it.sway = o.sway; it.swayK = o.swayK ?? 0.5; }
    const sh = lot.add(B.s, u - 0.05, x, lot.GY + 0.07, 0, 1, 1, 1); sh.m.set(sc, 0.5 * sc, 0, x, 0, 0, 1, lot.GY + 0.07, 0, 0.42 * sc, 0, 0, 0, 0, 0, 1); sh.rise = true; sh.g = o.g;
  };
  /** a shuffle spot: one of `pick` shows here, a different one each time the spot comes round. null = nothing this time */
  const spot = (pick: (Bd | null)[], u: number, x: (B: Bd) => number, o: { sway?: boolean; sc?: number } = {}) => { const id = ++ids; pick.forEach((B, k) => { if (B) stand(B, u, x(B), { g: [id, k, pick.length], sc: o.sc, sway: o.sway ? h01(id * 3.3 + k) * 6.283 : undefined }); }); };
  const HS = [h1, h2, h3, h4, h5, h6], ST = [t1, t2, t3, t4, t5, t6, t7, t8], BT = [T1, T2, T3, T4, T5, T6, T7];
  const YARD: (Bd | null)[] = [shed, rv, lemon, hoop, hedge, t8, t2, null], LAWN: (Bd | null)[] = [flam, gnome, bush, flam, bush, null], KERB: (Bd | null)[] = [hyd, bins, null, null];
  for (let k = 0; k < LOOP / TILE; k++) {
    const u0 = k * TILE;
    [16, 48].forEach((a, j) => {   // the right side of the street, front row to back row
      spot(HS, u0 + a, (B) => 11 + B.w / 2);
      spot(BT, u0 + a + 7, () => 24 + h01(k * 3 + j) * 10, { sway: true });
      stand(fence, u0 + a - 5, 12.4); stand(fence, u0 + a - 5, 16); stand(mail, u0 + a - 7, 8.4, { sway: k + j, swayK: 0.35 });
      spot(LAWN, u0 + a - 8, () => 11 + h01(k * 7 + j) * 2.5, { sway: true });
      spot(YARD, u0 + a + 16, (B) => 11.5 + B.w / 2);
      spot(KERB, u0 + a + 21, () => 8.3);
    });
    [0, 32].forEach((a, j) => {    // the left side
      spot(HS, u0 + a, (B) => -11 - B.w / 2);
      spot(BT, u0 + a + 7, () => -24 - h01(k * 5 + j) * 10, { sway: true });
      stand(fence, u0 + a - 5, -12.4); stand(fence, u0 + a - 5, -16); stand(mail, u0 + a - 7, -8.4, { sway: k + j + 3, swayK: 0.35 });
      spot(LAWN, u0 + a - 8, () => -11 - h01(k * 11 + j) * 2.5, { sway: true });
      spot(YARD, u0 + a + 16, (B) => -11.5 - B.w / 2);
      spot(ST, u0 + a + 23, () => -8.7, { sway: true });   // a young tree on the far grass strip
    });
  }
  // the back of the set: these never come past, they only slide sideways (the far ones slower), the way a ride's painted layers do
  const far = (B: Bd, wide: number, x: number, y: number, z: number, order: number) => { const m = new THREE.Mesh(B.b.geo, B.b.mat); m.scale.setScalar(wide); m.position.set(x, lot.GY + y, z); m.renderOrder = order; m.frustumCulled = false; lot.group.add(m); return m; };
  const row = (B: Bd, n: number, wide: number, gap: number, y: number, z: number, speed: number, order: number, flip = false) => {
    const ms = Array.from({ length: n }, (_, i) => { const m = far(B, wide * (0.85 + h01(i * 3.7 + z) * 0.3), 0, y - h01(i * 9.1 + z) * wide * 0.05, z - i * 0.4, order); if (flip && i % 2) m.scale.x *= -1; return m; }), span = n * gap;
    lot.fx.push((odo) => ms.forEach((m, i) => { m.position.x = ((((i * gap + odo * speed) % span) + span) % span) - span / 2; }));
  };
  row(hill2, 6, 120, 105, -6, -470, 0.05, -6, true); row(hill1, 6, 100, 95, -10, -440, 0.11, -5, true);
  { const s = far(sun, 46, 40, 118, -500, -8); lot.fx.push((_o, t) => { s.rotation.z = Math.sin(t * 0.5) * 0.12; }); }
  // clouds on wires: each bobs a little on its wire and drifts across, its flat shadow on the sky wall behind it
  const wire = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, fog: false, toneMapped: false, depthWrite: false });
  const CL: [Bd, number, number, number][] = [[c1, 44, -40, 120], [c2, 52, 44, 92], [c3, 32, 4, 150], [c1, 36, 110, 134], [c3, 30, -110, 100]];
  CL.forEach(([B, wide, x, y], i) => {
    const g = new THREE.Group(), m = new THREE.Mesh(B.b.geo, B.b.mat), sh = new THREE.Mesh(B.s.geo, new THREE.MeshBasicMaterial({ map: (B.b.mat as THREE.MeshBasicMaterial).map, color: 0x0a4a8a, alphaTest: 0.5, transparent: true, opacity: 0.35, depthWrite: false, fog: false, toneMapped: false }));
    m.scale.setScalar(wide); sh.scale.setScalar(wide); sh.position.set(wide * 0.1, -wide * 0.1, -6); m.renderOrder = -7; sh.renderOrder = -9;
    for (const dx of [-0.25, 0.25]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 200), wire); w.position.set(dx * wide, B.h * wide * 0.8 + 100, -0.5); w.renderOrder = -8; g.add(w); }
    g.add(sh, m); g.traverse((o) => { o.frustumCulled = false; }); lot.group.add(g);
    lot.fx.push((odo, t) => { const span = 320; g.position.set(((((x + odo * 0.02 + 160) % span) + span) % span) - 160, lot.GY + y + Math.sin(t * 0.8 + i * 1.7) * 2.2, -480); g.rotation.z = Math.sin(t * 0.6 + i) * 0.03; });
  });
  return () => { const g = new THREE.Group(), m = new THREE.Mesh(stop.geo, stop.mat), sh = new THREE.Mesh(lot.blob.geo, lot.blob.mat); sh.scale.set(3, 1, 3); sh.position.set(0.8, 0.08, 0); g.add(m, sh); g.rotation.y = -0.25; g.position.set(7.9, lot.GY, -36); return g; };
}
/** ONE LOOK: stops 2-4 as the same kind of painted ride set as the Driveway (boards cut from the same sheet style, art/pipeline/world/dio).
 *  1 Main Street (shop fronts close in), 2 the Highway (open wheat, farms far back, poles ticking by), 3 the Hailstorm (pines and slate cloud) */
async function dioStop(lot: Lot, w: number) {
  const B = async (list: [string, number, ('h' | 'w')?][]) => Promise.all(list.map(([n, sz, by]) => bd(n, sz, by ?? 'h')));
  const K = `s${w}`;
  const [c1, c2, c3] = await B([[K + 's01', 1, 'w'], [K + 's02', 1, 'w'], [K + 's03', 1, 'w']]);
  let ids = 5000;
  const stand = (b: Bd, u: number, x: number, o: { g?: [number, number, number]; sway?: number; swayK?: number; sc?: number } = {}) => {
    const sc = o.sc ?? 1, it = lot.put(b.b, u, x, 0, sc); it.rise = true; it.g = o.g; if (o.sway !== undefined) { it.sway = o.sway; it.swayK = o.swayK ?? 0.5; }
    const sh = lot.add(b.s, u - 0.05, x, lot.GY + 0.07, 0, 1, 1, 1); sh.m.set(sc, 0.5 * sc, 0, x, 0, 0, 1, lot.GY + 0.07, 0, 0.42 * sc, 0, 0, 0, 0, 0, 1); sh.rise = true; sh.g = o.g;
  };
  const spot = (pick: (Bd | null)[], u: number, x: (b: Bd) => number, o: { sway?: boolean; sc?: number } = {}) => { const id = ++ids; pick.forEach((b, k) => { if (b) stand(b, u, x(b), { g: [id, k, pick.length], sc: o.sc, sway: o.sway ? h01(id * 3.3 + k) * 6.283 : undefined }); }); };
  const far = (b: Bd, wide: number, x: number, y: number, z: number, order: number) => { const m = new THREE.Mesh(b.b.geo, b.b.mat); m.scale.setScalar(wide); m.position.set(x, lot.GY + y, z); m.renderOrder = order; m.frustumCulled = false; lot.group.add(m); return m; };
  const row = (b: Bd, n: number, wide: number, gap: number, y: number, z: number, speed: number, order: number) => {
    const ms = Array.from({ length: n }, (_, i) => { const m = far(b, wide * (0.85 + h01(i * 3.7 + z) * 0.3), 0, y - h01(i * 9.1 + z) * wide * 0.05, z - i * 0.4, order); if (i % 2) m.scale.x *= -1; return m; }), span = n * gap;
    lot.fx.push((odo) => ms.forEach((m, i) => { m.position.x = ((((i * gap + odo * speed) % span) + span) % span) - span / 2; }));
  };
  const clouds = (CL: [Bd, number, number, number][], tint: number) => {
    const wire = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, fog: false, toneMapped: false, depthWrite: false });
    CL.forEach(([b, wide, x, y], i) => {
      const g = new THREE.Group(), m = new THREE.Mesh(b.b.geo, b.b.mat), sh = new THREE.Mesh(b.s.geo, new THREE.MeshBasicMaterial({ map: (b.b.mat as THREE.MeshBasicMaterial).map, color: tint, alphaTest: 0.5, transparent: true, opacity: 0.35, depthWrite: false, fog: false, toneMapped: false }));
      m.scale.setScalar(wide); sh.scale.setScalar(wide); sh.position.set(wide * 0.1, -wide * 0.1, -6); m.renderOrder = -7; sh.renderOrder = -9;
      for (const dx of [-0.25, 0.25]) { const wr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 200), wire); wr.position.set(dx * wide, b.h * wide * 0.8 + 100, -0.5); wr.renderOrder = -8; g.add(wr); }
      g.add(sh, m); g.traverse((o) => { o.frustumCulled = false; }); lot.group.add(g);
      lot.fx.push((odo, t) => { const span = 320; g.position.set(((((x + odo * 0.02 + 160) % span) + span) % span) - 160, lot.GY + y + Math.sin(t * 0.8 + i * 1.7) * 2.2, -480); g.rotation.z = Math.sin(t * 0.6 + i) * 0.03; });
    });
  };
  const arrive = (b: Bd, x: number, z: number, sc = 1) => () => { const g = new THREE.Group(), m = new THREE.Mesh(b.b.geo, b.b.mat); m.scale.setScalar(sc); g.add(m); g.position.set(x, lot.GY, z); return g; };
  const N = LOOP / TILE;
  if (w === 1) {
    const [gas, diner, hard, movie, motel, donut, lamp, plant, bench, news, mailb, meter, barber, bill1, bill2, tyres, sign, pickup, cone, sun, hillA, hillB] = await B([['s1h01', 24, 'w'], ['s1h02', 19, 'w'], ['s1h03', 18, 'w'], ['s1h04', 20, 'w'], ['s1h05', 24, 'w'], ['s1h06', 17, 'w'],
      ['s1p01', 9], ['s1p02', 5], ['s1p03', 3.4, 'w'], ['s1p04', 2.4], ['s1p05', 2.6], ['s1p06', 2.5], ['s1p07', 3.2], ['s1p08', 7], ['s1p09', 7.5], ['s1p10', 2.6], ['s1p11', 5.5], ['s1p12', 9.5, 'w'], ['s1p13', 1.7], ['s1s04', 1, 'w'], ['s1s05', 1, 'w'], ['s1s06', 1, 'w']]);
    const BT = await B([1, 2, 3, 4, 5, 6, 7].map((i) => ['t' + i, 30] as [string, number]));
    const SHOP = [diner, hard, movie, motel, donut, gas], WALK: (Bd | null)[] = [bench, news, mailb, barber, plant, null], KERB: (Bd | null)[] = [meter, meter, cone, tyres, null], LOTS: (Bd | null)[] = [bill1, bill2, pickup, sign, plant, null];
    for (let k = 0; k < N; k++) {
      const u0 = k * TILE;
      for (const side of [1, -1]) [side > 0 ? 14 : 0, side > 0 ? 46 : 32].forEach((a, j) => {
        spot(SHOP, u0 + a, (b) => side * (11 + b.w / 2));
        spot(BT, u0 + a + 8, () => side * (27 + h01(k * 3 + j + side) * 9), { sway: true });
        if (j === 0) stand(lamp, u0 + a - 9, side * 8.3, { sc: 0.85 });
        spot(WALK, u0 + a - 6, () => side * (10.6 + h01(k * 7 + j + side) * 1.5));
        spot(LOTS, u0 + a + 16, (b) => side * (11.5 + b.w / 2));
        spot(KERB, u0 + a + 21, () => side * 8.3);
      });
    }
    row(hillB, 6, 120, 105, -4, -470, 0.05, -6); row(hillA, 6, 100, 95, -10, -440, 0.11, -5);
    { const s = far(sun, 46, -46, 122, -500, -8); lot.fx.push((_o, t) => { s.rotation.z = Math.sin(t * 0.5) * 0.12; }); }
    clouds([[c1, 44, -40, 120], [c2, 52, 44, 92], [c3, 32, 4, 150], [c1, 36, 110, 134], [c3, 30, -110, 100]], 0x0a4a8a);
    return arrive(gas, 22, -165, 1.15);
  }
  if (w === 2) {
    const [barn, house, silos, mill, tractor, coop, bale, cow, crow, pole, bill, rail, wheat, sunf, tree, tank, strip, hsign, sun, hillA, hillB] = await B([['s2h01', 22, 'w'], ['s2h02', 20, 'w'], ['s2h03', 14, 'w'], ['s2h04', 15], ['s2h05', 8.5, 'w'], ['s2h06', 12, 'w'],
      ['s2p01', 3.4], ['s2p02', 3.6], ['s2p03', 4.6], ['s2p04', 11], ['s2p05', 7.5], ['s2p06', 5.2, 'w'], ['s2p07', 3.2], ['s2p08', 3.6], ['s2p09', 13], ['s2p10', 11], ['s2p11', 13, 'w'], ['s2p12', 6.5], ['s2s04', 1, 'w'], ['s2s05', 1, 'w'], ['s2s06', 1, 'w']]);
    const FARM: (Bd | null)[] = [barn, house, silos, mill, coop, tank, null], FIELD: (Bd | null)[] = [bale, cow, crow, tractor, sunf, cow, bale, null], EDGE: (Bd | null)[] = [bill, hsign, tree, null, null];
    for (let k = 0; k < N; k++) {
      const u0 = k * TILE;
      for (const side of [1, -1]) {
        const o = side > 0 ? 0 : 16;
        for (let i = 0; i < 4; i++) { stand(strip, u0 + o + i * 16, side * (17 + (i % 2) * 2.5)); stand(strip, u0 + o + i * 16 + 6, side * 31, { sc: 1.25 }); stand(strip, u0 + o + i * 16 + 11, side * 46, { sc: 1.5 }); }   // rows of wheat, back and back
        if (side < 0) stand(pole, u0 + o + 4, side * 10.5); for (let i = 0; i < 2; i++) { stand(rail, u0 + o + 12 + i * 32, side * 12.2); stand(rail, u0 + o + 12 + i * 32, side * 17.4); }                                              // poles tick by, a rail fence between them
        spot(FARM, u0 + o + 24, (b) => side * (30 + b.w / 2), { sc: 1.1 });
        spot(FIELD, u0 + o + 8, () => side * (13 + h01(k * 7 + side) * 6)); spot(FIELD, u0 + o + 42, () => side * (14 + h01(k * 5 + side) * 9));
        spot(EDGE, u0 + o + 52, (b) => side * (10.5 + b.w / 2));
        stand(wheat, u0 + o + 30, side * 9.6, { sway: k + side, swayK: 0.5 }); stand(wheat, u0 + o + 58, side * 10.2, { sway: k + side + 2, swayK: 0.5 });
      }
    }
    row(hillB, 6, 130, 110, -2, -470, 0.05, -6); row(hillA, 6, 110, 100, -12, -440, 0.11, -5);
    { const s = far(sun, 46, 20, 128, -500, -8); lot.fx.push((_o, t) => { s.rotation.z = Math.sin(t * 0.5) * 0.12; }); }
    clouds([[c1, 48, -50, 116], [c2, 60, 50, 90], [c3, 34, 0, 146], [c2, 44, 118, 130], [c3, 30, -112, 98]], 0x0a4a8a);
    return arrive(hsign, 11.5, -60, 1.5);
  }
  const [cabin, tower, rocks, pineA, pineB, pineC, snag, sap, rock, tent, guard, ysign, log, fern, wood, moose, picnic, pineD, psign, bolt, mtA, mtB, peaks] = await B([['s3h01', 17, 'w'], ['s3h02', 19], ['s3h03', 10, 'w'], ['s3h04', 26], ['s3h05', 26], ['s3h06', 26], ['s3h07', 13],
    ['s3p01', 4.5], ['s3p02', 3.4, 'w'], ['s3p03', 5.5, 'w'], ['s3p04', 5, 'w'], ['s3p05', 4.4], ['s3p06', 4.2, 'w'], ['s3p07', 1.9], ['s3p08', 2.4], ['s3p09', 6.2], ['s3p10', 4.4, 'w'], ['s3p11', 15], ['s3p12', 4.6], ['s3s04', 1, 'w'], ['s3s05', 1, 'w'], ['s3s06', 1, 'w'], ['s3s07', 1, 'w']]);
  void bolt;
  const WOODS = [pineA, pineB, pineC, pineA, pineB], CLEAR: (Bd | null)[] = [cabin, tower, rocks, snag, tent, pineD, null], FLOOR: (Bd | null)[] = [rock, log, fern, wood, moose, picnic, sap, fern, null], EDGE: (Bd | null)[] = [ysign, psign, sap, null, null];
  for (let k = 0; k < N; k++) {
    const u0 = k * TILE;
    for (const side of [1, -1]) {
      const o = side > 0 ? 0 : 16;
      for (let i = 0; i < 4; i++) { spot(WOODS, u0 + o + i * 16 + 5, () => side * (24 + h01(k * 3 + i + side) * 6), { sway: true }); spot(WOODS, u0 + o + i * 16 + 12, () => side * (38 + h01(k * 5 + i + side) * 8), { sway: true, sc: 1.2 }); }   // the dark wall of pines, two rows deep
      for (let i = 0; i < 2; i++) { stand(guard, u0 + o + 10 + i * 32, side * 9.0); stand(pineD, u0 + o + 20 + i * 32, side * (12.5 + h01(k + i) * 3), { sway: k + i, swayK: 0.4 }); }
      spot(CLEAR, u0 + o + 28, (b) => side * (12 + b.w / 2));
      spot(FLOOR, u0 + o + 6, () => side * (10.5 + h01(k * 7 + side) * 4)); spot(FLOOR, u0 + o + 44, () => side * (11 + h01(k * 11 + side) * 5));
      spot(EDGE, u0 + o + 54, () => side * 9.4);
    }
  }
  row(peaks, 5, 150, 130, 14, -480, 0.04, -7); row(mtB, 6, 120, 105, -2, -465, 0.07, -6); row(mtA, 6, 110, 95, -12, -440, 0.11, -5);
  clouds([[c1, 70, -40, 112], [c2, 80, 50, 96], [c3, 44, 4, 150], [c1, 60, 118, 130], [c2, 64, -116, 138], [c3, 40, 70, 150]], 0x1a2238);
  return arrive(psign, 10.5, -60, 1.7);
}
/** stop 1, our own street in the morning */
async function driveway(lot: Lot) {
  const [houseA, houseB, houseC, tree, van, mail, bins, fence, hydrant, hoop, bush, stop, hatch] = await Promise.all([
    model('houseA', 31, 'w'), model('houseB', 29, 'w'), model('houseC', 34, 'w'), model('tree', 20), model('minivan', 10, 'w', 0, CAR.minivan),
    model('mailbox', 3.4), model('bins', 3.1), model('fence', 4.4, 'w'), model('hydrant', 2.3), model('hoop', 8.5), model('bush', 2.9), model('stop', 9.5), model('hatch', 8.6, 'w', 0, CAR.hatch),
  ]);
  const H = [houseA, houseB, houseC], tree2 = tree;
  for (let k = 0; k < LOOP / TILE; k++) {
    const u0 = k * TILE;
    // the right side: driveways at 10 and 42. Houses are turned a little toward us, the way a storybook street is drawn
    [10, 42].forEach((a, j) => {
      const h = H[(k * 2 + j) % H.length];
      lot.put(h, u0 + a + 9, 14 + h.d.z * 0.62, -0.62);
      lot.put(bush, u0 + a + 2.4, 13.2, h01(k + j) * 6, 0.9 + h01(k * 3 + j) * 0.4); if ((k + j) % 2) lot.put(bush, u0 + a + 16, 13.4, h01(k + j + 9) * 6, 1 + h01(k * 5 + j) * 0.3);
      lot.put(mail, u0 + a + 3.6, 7.5, R);
    });
    // the left side: driveways at 26 and 58
    [26, 58].forEach((a, j) => {
      const h = H[(k * 2 + j + 3) % H.length];
      lot.put(h, u0 + a - 5, -20.5 - h.d.z * 0.58, 0.62);
      lot.put(bush, u0 + a + 3.4, -21.2, h01(k + j + 3) * 6, 0.9 + h01(k * 7 + j) * 0.4); if ((k + j) % 2) lot.put(bush, u0 + a - 15, -21.4, h01(k + j + 5) * 6, 1 + h01(k * 11 + j) * 0.3);
      lot.put(mail, u0 + a - 3.6, -15.5, L);
    });
    // young street trees on the grass strips, big old ones behind the houses
    const trees: [number, number, number][] = [[k % 2 ? 46 : 14, -15.8, 0.54], [33, 40, 1.5], [37, -49, 1.5]];     // one young tree a tile on the far strip (none on ours: they came by too big and too close)
    trees.forEach(([a, x, big], j) => { const it = lot.put(tree2, u0 + a, x, h01(k * 17 + j) * 6.283, big * (0.85 + h01(k * 13 + j * 7) * 0.3), big < 1 ? [9, 8, 2.2] : undefined); it.sway = h01(k * 3 + j) * 6.283; it.swayK = 0.45; });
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
/** a sheet of shop signs: every sign of one shape lives on one picture, so all of them are one draw call. Each sign's
 *  part of the picture rides on its instance (uvr = offset x, y, size x, y), set in the order the signs are put down */
class Signs {
  tex: THREE.CanvasTexture; model: Model; private n = 0; private uvr: THREE.InstancedBufferAttribute; private g: CanvasRenderingContext2D;
  constructor(private cw: number, private ch: number, private cols: number, private rows: number) {
    const c = document.createElement('canvas'); c.width = cw * cols; c.height = ch * rows; this.g = c.getContext('2d')!;
    this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(1, 1); this.uvr = new THREE.InstancedBufferAttribute(new Float32Array(cols * rows * 4), 4); geo.setAttribute('uvr', this.uvr);
    const mat = new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false });
    mat.onBeforeCompile = (sh) => { sh.vertexShader = 'attribute vec4 uvr;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vMapUv * uvr.zw + uvr.xy;'); };
    mat.customProgramCacheKey = () => 'signs';
    this.model = { geo, mat, d: new THREE.Vector3(1, 1, 0) };
  }
  /** paint the next sign: painted letters on a coloured board, one or two lines; returns nothing, the next put of this.model gets it */
  paint(lines: string[], bg: string, fg: string) {
    const i = this.n++, cx = (i % this.cols) * this.cw, cy = Math.floor(i / this.cols) * this.ch, g = this.g, W = this.cw, H = this.ch;
    g.save(); g.translate(cx, cy); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = fg; g.globalAlpha = 0.8; g.lineWidth = Math.max(3, H * 0.04); const m = H * 0.08; g.strokeRect(m, m, W - 2 * m, H - 2 * m); g.globalAlpha = 1;
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const fam = "'Alfa Slab One','Rockwell',serif", two = lines.length > 1;
    lines.forEach((l, j) => { let px = H * (two ? (j ? 0.26 : 0.4) : 0.58); g.font = `${px}px ${fam}`; const fw = g.measureText(l).width; if (fw > W * 0.84) { px = Math.floor(px * W * 0.84 / fw); g.font = `${px}px ${fam}`; } g.fillText(l, W / 2, two ? H * (j ? 0.72 : 0.4) : H * 0.54); });
    g.restore(); this.tex.needsUpdate = true;
    // the canvas's top row is the texture's top (flipY): v counts up from the bottom
    this.uvr.setXYZW(i, cx / (W * this.cols), 1 - (cy + H) / (H * this.rows), 1 / this.cols, 1 / this.rows); this.uvr.needsUpdate = true;
  }
}
// where the blank sign board sits on each shop sculpt, as parts of its width and height: [across, up, wide, tall]
const MARQUEE: [number, number, number, number] = [-0.019, 0.397, 0.575, 0.108];
const SIGN: Record<string, [number, number, number, number]> = { msA: [0, 0.543, 0.59, 0.1], msB: [0, 0.835, 0.48, 0.215], msC: [-0.19, 0.652, 0.38, 0.204] };
/** how far forward of the middle the front of a model is at a spot on its face (so a sign goes right on it) */
function frontAt(src: Model, xf: number, yf: number) {
  const m = new THREE.Mesh(src.geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), rc = new THREE.Raycaster(new THREE.Vector3(xf * src.d.x, yf * src.d.y, src.d.z * 2), new THREE.Vector3(0, 0, -1));
  const h = rc.intersectObject(m)[0]; return h ? h.point.z : src.d.z / 2;
}
/** stop 2, MAIN STREET, late morning in clay (Luke 2026-12-14 picked it; tried toy at sunset, then: "too busy and too dark ... It can't be night already. I'd like to try it clay"; "a bit of variety ... rather than repeating everything
 *  frequently ... so it doesn't look too factory line built"): a sleepy small-town main street, shop after shop, each its own colour, sign,
 *  height and set-back, a few gaps and alleys, one movie theatre, one diner, a donut shop, the corner gas station, a water tower over the roofs,
 *  string lights across the street. Nothing in the middle of the road (the bugs read on it) */
async function mainStreet(lot: Lot) {
  const [A, B, C, theatre, tower, gas, diner, donut, lamp, tree, hydrant, bins, mail, van, hatch, pickup, bush] = await Promise.all([
    model('msA', 24, 'h', 0.02), model('msB', 16, 'h', 0.02), model('msC', 23, 'h', 0.02), model('msTheatre', 26, 'h', 0.04), model('msTower', 44, 'h'),
    model('gas', 25, 'w', 0.03), model('diner', 24, 'w', 0.03), model('donut', 17, 'w', 0.03), model('lamp', 9.5, 'h', 0.25), model('tree', 20), model('hydrant', 2.3), model('bins', 3.1), model('mailbox', 3.4),
    model('minivan', 10, 'w', 0, CAR.minivan), model('hatch', 8.6, 'w', 0, CAR.hatch), model('pickup', 10.4, 'w', 0.05, CAR.pickup), model('bush', 2.9),
  ]);
  const wide = new Signs(512, 104, 2, 16), box = new Signs(320, 150, 3, 12);   // msA's long board; msB's and msC's squarer ones
  const SHOP = { A, B, C } as Record<string, Model>, SNAME = { A: 'msA', B: 'msB', C: 'msC' } as Record<string, string>;
  // every sign is different. Plain small-town shops, a couple of them with Dad's kind of joke
  const WORDS: Record<string, string[][]> = {
    A: [['HARDWARE'], ['PHARMACY'], ['FEED & SEED'], ['VIDEO RENTAL'], ['FURNITURE'], ['SHOE REPAIR'], ['ANTIQUES'], ['TAXES'], ['LAUNDROMAT'], ['SECOND HAND'], ['BAIT & COFFEE'], ['VACUUM REPAIR'], ['HOBBY SHOP'], ['TV REPAIR'], ['INSURANCE'], ['TOYS'], ['GROCERY'], ['DIME STORE']],
    B: [['BAKERY', 'FRESH-ISH'], ['FLOWERS'], ['ICE CREAM'], ['CAFE'], ['PIES'], ['FABRIC'], ['GIFTS', 'MOSTLY MUGS'], ['FUDGE'], ['PETS'], ['THRIFT'], ['BOOKS'], ['YARN'], ['CANDY'], ['DELI']],
    C: [['BARBER'], ['CUTS', 'WALK-INS'], ["BOB'S CUTS"], ['CLIPS', 'NO TALKING'], ['HAIR', 'BY DEB'], ['BARBER', 'SINCE 1961'], ['TRIMS']],
  };
  const COL = [['#fbf3dc', '#9a3a32'], ['#fff8ec', '#2f5a3a'], ['#f4ead6', '#2f4a6a'], ['#fbf3dc', '#5a3a2a'], ['#efe4cc', '#7a3a4a']];   // calm: cream boards, dark painted letters
  const TINT: Record<string, number[]> = { A: [0xffffff, 0xffe2c8, 0xf2dcea, 0xe6e2f2, 0xfff0d8], B: [0xffffff, 0xdcefff, 0xfff0c8, 0xffe4ec], C: [0xffffff, 0xfff2e2, 0xeef4dc, 0xffe6d6] };
  let s = 41; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const used = { A: 0, B: 0, C: 0 } as Record<string, number>, wi = { A: 0, B: 0, C: 0 } as Record<string, number>;
  /** a sign on a model's board, wherever the model stands and however it is turned */
  const signOn = (src: Model, u: number, x: number, ry: number, sc: number, tall: number, at: [number, number, number, number], fz: number, sg: Signs, w: string[], col: string[]) => {
    const [xf, yf, wf, hf] = at; sg.paint(w, col[0], col[1]);
    const lx = xf * src.d.x * sc, lz = fz * sc + 0.06, cs = Math.cos(ry), sn = Math.sin(ry);
    lot.add(sg.model, u - (-lx * sn + lz * cs), x + (lx * cs + lz * sn), lot.GY + yf * src.d.y * sc * tall, ry, wf * src.d.x * sc, hf * src.d.y * sc * tall, 1);
  };
  const front: Record<string, number> = {}; for (const k of ['A', 'B', 'C']) { const [xf, yf] = SIGN[SNAME[k]]; front[k] = frontAt(SHOP[k], xf, yf); }
  /** one shop on one side: its own size and tint, a little turned toward us, its own sign on its board */
  const shop = (k: string, u: number, side: 1 | -1) => {
    const src = SHOP[k], sc = 0.92 + rnd() * 0.18, tall = 0.94 + rnd() * 0.16, ry = -side * (0.5 + rnd() * 0.14), back = rnd() * 1.4;
    const x = side > 0 ? 13.6 + back + src.d.z * sc * 0.5 : -19.6 - back - src.d.z * sc * 0.5;
    const it = lot.add(src, u, x, lot.GY, ry, sc, sc * tall, sc); it.c = TINT[k][used[k]++ % TINT[k].length];
    lot.add(lot.blob, u, x - side * 0.6, lot.GY + 0.08, ry, src.d.x * sc * 1.25, 1, src.d.z * sc * 1.2);
    const col = COL[Math.floor(rnd() * COL.length)];
    signOn(src, u, x, ry, sc, tall, SIGN[SNAME[k]], front[k], k === 'A' ? wide : box, WORDS[k][wi[k]++ % WORDS[k].length], col);
    return Math.abs(Math.cos(ry)) * src.d.x * sc + Math.abs(Math.sin(ry)) * src.d.z * sc;     // how much street it takes
  };
  /** a whole side of the street, near to far round the loop: shops in a shuffled order that never repeats the same one twice running,
   *  the landmarks at their spots, now and then a gap (an alley with a tree, bins, a bench of bushes) */
  const side = (sd: 1 | -1, marks: [number, number, (u: number) => void][]) => {
    let u = 2 + rnd() * 3, last = '';
    while (u < LOOP - 6) {
      const mk = marks.find(([a]) => u >= a - 4 && u < a + 4); if (mk) { mk[2](u); u += mk[1]; marks = marks.filter((m) => m !== mk); continue; }
      const next = marks.find(([a]) => a > u)?.[0] ?? LOOP; if (next - u < 16) { u = next; continue; }
      if (rnd() < 0.3 && last !== 'gap') {   // an alley or a little green gap (calmer: Luke 2026-12-14 "too busy")
        const g = 9 + rnd() * 7; if (rnd() < 0.75) { const t = lot.put(tree, u + g / 2, sd > 0 ? 18 + rnd() * 3 : -23 - rnd() * 3, rnd() * 6.283, 0.6 + rnd() * 0.2, [8, 8, 0]); t.sway = rnd() * 6.283; t.swayK = 0.4; } else lot.put(bins, u + g / 2, sd > 0 ? 14.5 : -20.5, sd > 0 ? R : L, 1, [4.4, 3, 0]);
        u += g; last = 'gap'; continue;
      }
      let k = pick(['A', 'A', 'B', 'B', 'C']); if (k === last) k = k === 'A' ? 'B' : 'A';
      const len = shop(k, u + 11, sd); u += Math.max(17, len * 0.8) + 0.6 + rnd() * 2.5; last = k;
    }
  };
  // the right side: the diner early, the corner gas station with its open forecourt, a donut shop. The left: the theatre, the donut shop
  side(1, [
    [70, 30, (u) => { lot.put(diner, u + 13, 15.2 + diner.d.z * 0.5, -0.62, 1, [26, 20, 0.4]); }],
    [196, 36, (u) => { lot.put(gas, u + 17, 15.5 + gas.d.z * 0.5, -0.62, 1, [24, 20, 0.5]); lot.put(bush, u + 31, 13.8, 1, 1.2); lot.put(bush, u + 2, 13.6, 2, 1.1); }],
  ]);
  side(-1, [
    [130, 30, (u) => { const x = -19.6 - theatre.d.z * 0.5; lot.put(theatre, u + 14, x, 0.55, 1, [24, 20, -0.4]); signOn(theatre, u + 14, x, 0.55, 1, 1, MARQUEE, frontAt(theatre, MARQUEE[0], MARQUEE[1]), wide, ['NOW SHOWING', 'ARE WE THERE YET'], ['#fff8e8', '#7a1a2a']); }],
    [252, 22, (u) => { lot.put(donut, u + 10, -19.8 - donut.d.z * 0.5, 0.6, 1, [10, 9, -0.4]); }],
  ]);
  // the water tower standing over the roofs behind the right side
  lot.put(tower, 150, 52, -0.3, 1, [14, 14, 0]);
  // lamps along our sidewalk, uneven; a hydrant, mail box, a few cars at the far kerb, all different
  const warm = lightOf(0xffc46a, 0.6), pool: Model = { geo: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat: lightMat(0xffb45a, 0.26), d: new THREE.Vector3(1, 0, 1) };
  for (const a of [14, 141, 243]) lot.put(lamp, a, 7.6, 0); void warm; void pool;   // daytime: the lamps are off
  lot.put(hydrant, 33, 7.5, 1, 1, [2.2, 2.2, 0]); lot.put(mail, 118, 7.6, R); lot.put(hydrant, 226, 7.4, 2, 1, [2.2, 2.2, 0]);
  park(lot, van, 40); park(lot, hatch, 210); void pickup;
  // string lights hung across the street here and there: a wire that sags, warm bulbs along it
  const bulb = lightOf(0xffd890, 0.9), wire = (() => {
    const pts: THREE.Vector3[] = []; for (let i = 0; i <= 16; i++) { const t = i / 16, x = -18.5 + t * 31; pts.push(new THREE.Vector3(x, 14 - Math.sin(t * Math.PI) * 2.6, 0)); }
    return { geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.045, 4, false), mat: new THREE.MeshBasicMaterial({ color: 0x6a5060 }), d: new THREE.Vector3(31, 2, 0), pts } as Model & { pts: THREE.Vector3[] };
  })();
  for (const a of [] as number[]) { lot.add(wire, a, 0, lot.GY, 0, 1, 1, 1); for (let i = 1; i < 16; i++) { const p = wire.pts[i]; lot.glow(bulb, a, p.x, p.y - 0.25, 0.9 + (i % 3) * 0.25); } }
  drift(lot, { n: 3, tex: birdTex(), cols: [0x2a3344], size: [4, 6], tall: 0.5, x: [-150, 150], y: [58, 95], far: [330, 400], ride: 0, wind: 3.5, bob: 2, flap: 7, fog: false, opacity: 0.7 });
  return () => { const g = new THREE.Group(), m = new THREE.Mesh(gas.geo, gas.mat); m.scale.setScalar(1.2); g.add(m); g.rotation.y = -0.55; g.position.set(17.5, lot.GY, -165); return g; };
}

/** the CITY: downtown at sunset, the street between tall blocks, a gas station tucked in among them, the lamps just coming on, a skyline behind.
 *  It was stop 2 until 2026-12-14 (Luke: "the city background gets dumped ... save a city background for a potential future level and really go
 *  full Tokyo lights and billboards"). Kept for that level; ?gas=city shows it at the Gas Station again */
async function city(lot: Lot) {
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
