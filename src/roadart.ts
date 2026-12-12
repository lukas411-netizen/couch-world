// The world behind the glass, made to look like a studio made it (graphics pass, segment 1, 2026-12-12).
// Real sculpted houses, trees and street furniture (art/pipeline/world), a painted sky, a street baked from painted
// tiles, soft shadows. road.ts scrolls it: everything beside the road keeps its place along a loop, so the driveways
// painted on the street stay under their houses.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const DIR = 'plunge/world/';
export const TILE = 64;     // the street art repeats every 64 along the road
export const LOOP = 320;    // the things beside the road come round again every 5 tiles

export interface Street {
  group: THREE.Group;                                          // the street and everything on it (lives in the world group)
  step(odo: number): void;                                     // put everything where it stands, `odo` down the road
  streetT: THREE.Texture; grassT: THREE.Texture;
  sky: THREE.Mesh; fog: [number, number, number];
  dashT: THREE.Texture; hoodT: THREE.Texture;          // the car's own nose: the dashboard this side of the glass, the hood beyond it
  stopSign(): THREE.Object3D;                           // the end of our street
}
export const NOSE = 1376 / 368;   // how wide the nose art is for its height

async function tex(file: string, aniso: number) {
  const t = await new THREE.TextureLoader().loadAsync(DIR + file); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t;
}
interface Model { geo: THREE.BufferGeometry; mat: THREE.Material; d: THREE.Vector3 }
/** a model's one mesh, stood on the ground at the middle of its footprint, `size` tall (by 'h') or long (by 'w') */
async function model(name: string, size: number, by: 'h' | 'w' = 'h'): Promise<Model> {
  const sc = (await new GLTFLoader().loadAsync(DIR + name + '.glb')).scene; sc.updateMatrixWorld(true);
  let mesh: THREE.Mesh | null = null; sc.traverse((o) => { if (!mesh && (o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh; });
  const m = mesh! as THREE.Mesh, geo = m.geometry.clone(); geo.applyMatrix4(m.matrixWorld); geo.computeBoundingBox();
  const b = geo.boundingBox!, c = b.getCenter(new THREE.Vector3()), d = b.getSize(new THREE.Vector3()), s = size / (by === 'h' ? d.y : Math.max(d.x, d.z));
  geo.translate(-c.x, -b.min.y, -c.z); geo.scale(s, s, s);
  const mat = m.material as THREE.MeshStandardMaterial; mat.metalness = 0; mat.roughness = 0.82;
  return { geo, mat, d: d.multiplyScalar(s) };
}
function canvas(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const blobTex = () => canvas(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 6, 64, 64, 62); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.55, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });

export async function loadStreet(renderer: THREE.WebGLRenderer, GY: number): Promise<Street> {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const [streetT, grassT, skyT, dashT, hoodT, houseA, houseB, houseC, tree, van, mail, bins, fence, hydrant, hoop, bush, stop] = await Promise.all([
    tex('street0.jpg', aniso), tex('grass0.jpg', aniso), tex('sky0.jpg', 1), tex('dash.webp', 1), tex('hood.webp', 1),
    model('houseA', 31, 'w'), model('houseB', 29, 'w'), model('houseC', 34, 'w'), model('tree', 20), model('minivan', 11.5, 'w'),
    model('mailbox', 3.4), model('bins', 3.1), model('fence', 4.4, 'w'), model('hydrant', 2.3), model('hoop', 8.5), model('bush', 2.9), model('stop', 9.5),
  ]);
  for (const t of [skyT, dashT, hoodT]) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const group = new THREE.Group();
  // the street itself: 64 wide (x from -38 to 26), the same art over and over down the road. Shadows of what always stands
  // in the same place (houses, street trees, bushes, mailboxes) are in the paint
  streetT.repeat.set(1, 700 / TILE);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(64, 700), new THREE.MeshStandardMaterial({ map: streetT, roughness: 0.92 })); street.rotation.x = -Math.PI / 2; street.position.set(-6, GY + 0.03, -352); group.add(street);
  // everything else is drawn as a handful of instanced meshes (one draw call a kind, however many stand along the road)
  const blob: Model = { geo: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat: new THREE.MeshBasicMaterial({ map: blobTex(), color: 0x16233a, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), d: new THREE.Vector3(1, 0, 1) };
  const puts = new Map<Model, { u: number; m: THREE.Matrix4 }[]>(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  const add = (src: Model, u: number, x: number, y: number, ry: number, sx: number, sy: number, sz: number) => { const l = puts.get(src) ?? []; puts.set(src, l); l.push({ u: ((u % LOOP) + LOOP) % LOOP, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, 0), q.setFromAxisAngle(Y, ry).clone(), new THREE.Vector3(sx, sy, sz)) }); };
  const put = (src: Model, u: number, x: number, ry = 0, sc = 1, sh?: [number, number, number]) => { add(src, u, x, GY, ry, sc, sc, sc); if (sh) add(blob, u, x + sh[2], GY + 0.08, 0, sh[0], 1, sh[1]); };
  const R = -Math.PI / 2, L = Math.PI / 2, H = [houseA, houseB, houseC], h01 = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  for (let k = 0; k < LOOP / TILE; k++) {
    const u0 = k * TILE;
    // the right side: driveways at 10 and 42. Houses are turned a little toward us, the way a storybook street is drawn
    [10, 42].forEach((a, j) => {
      const h = H[(k * 2 + j) % 3];
      put(h, u0 + a + 9, 14 + h.d.z * 0.62, -0.62);
      put(bush, u0 + a + 2.4, 13.2, h01(k + j) * 6, 0.9 + h01(k * 3 + j) * 0.4); if ((k + j) % 2) put(bush, u0 + a + 16, 13.4, h01(k + j + 9) * 6, 1 + h01(k * 5 + j) * 0.3);
      put(mail, u0 + a + 3.6, 7.5, R);
    });
    // the left side: driveways at 26 and 58
    [26, 58].forEach((a, j) => {
      const h = H[(k * 2 + j + 1) % 3];
      put(h, u0 + a - 5, -20.5 - h.d.z * 0.58, 0.62);
      put(bush, u0 + a + 3.4, -21.2, h01(k + j + 3) * 6, 0.9 + h01(k * 7 + j) * 0.4); if ((k + j) % 2) put(bush, u0 + a - 15, -21.4, h01(k + j + 5) * 6, 1 + h01(k * 11 + j) * 0.3);
      put(mail, u0 + a - 3.6, -15.5, L);
    });
    // young street trees on the grass strips, big old ones behind the houses
    const trees: [number, number, number][] = [[31, 7.8, 0.5], [14, -15.8, 0.52], [46, -15.8, 0.56], [33, 40, 1.5], [37, -49, 1.5]];
    trees.forEach(([a, x, big], j) => put(tree, u0 + a, x, h01(k * 17 + j) * 6.283, big * (0.85 + h01(k * 13 + j * 7) * 0.3)));
    if (k % 2 === 0) put(bins, u0 + 6.2, 7.7, R + 0.2, 1, [4.4, 3, 0.9]); else put(hydrant, u0 + 36.5, 7.4, k, 1, [2.2, 2.2, 0.5]);
    if (k % 2 === 0) put(van, u0 + 44, -11.6, 0, 1, [7.5, 13, 1.3]);                              // parked across the street, facing us
    if (k % 3 === 2) put(hoop, u0 + 13.4, 14, 0.5, 1, [3, 3, 0.9]);
    if (k % 2 === 1) for (let i = 0; i < 4; i++) { if (i === 1) continue; put(fence, u0 + 42 + 2.6 + i * 4.4, 12.3, L); }     // a picket fence along one front yard (a gap for the path)
    if (k % 2 === 0) for (let i = 0; i < 4; i++) { if (i === 1) continue; put(fence, u0 + 26 - 2.6 - i * 4.4, -20.3, L); }
  }
  const kinds: { mesh: THREE.InstancedMesh; list: { u: number; m: THREE.Matrix4 }[] }[] = [];
  for (const [src, list] of puts) { const mesh = new THREE.InstancedMesh(src.geo, src.mat, list.length); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; if (src === blob) mesh.renderOrder = 1; group.add(mesh); kinds.push({ mesh, list }); }
  const step = (odo: number) => { for (const k of kinds) { k.list.forEach((it, i) => { it.m.elements[14] = 20 - ((((it.u - odo) % LOOP) + LOOP) % LOOP); k.mesh.setMatrixAt(i, it.m); }); k.mesh.instanceMatrix.needsUpdate = true; } };
  step(0);
  // the sky: one painting, far away, never fogged. road.ts sizes it to the screen
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1376 / 768, 1), new THREE.MeshBasicMaterial({ map: skyT, fog: false, toneMapped: false, depthWrite: false })); sky.renderOrder = -10;
  const stopSign = () => { const g = new THREE.Group(), m = new THREE.Mesh(stop.geo, stop.mat), sh = new THREE.Mesh(blob.geo, blob.mat); sh.scale.set(3, 1, 3); sh.position.set(0.8, 0.08, 0); g.add(m, sh); return g; };
  return { group, step, streetT, grassT, sky, fog: [0x86b2c0, 95, 345], dashT, hoodT, stopSign };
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
