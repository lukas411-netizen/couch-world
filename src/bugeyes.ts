// Big glossy 3D eyes for the bugs (?eyes test, Luke 2026-12-13): real eyeballs set into each sculpt's face where its painted
// eyes were, with lids in the bug's own skin colour. They roll to follow Dad, sit half-lidded and smug, glare when he's close,
// go wide when the cup comes, and spin dizzy after the bug hits the glass. No Meshy credits: it's all done here in code.
import * as THREE from 'three';

const Q = new URLSearchParams(location.search);
/** which bugs get the new eyes: ?eyes = the four test bugs, ?eyes=all = every bug that has a face */
export const EYES: Set<string> | 'all' | null = !Q.has('eyes') ? null : Q.get('eyes') === 'all' ? 'all' : new Set((Q.get('eyes') || 'grub,tick,stink,roach').split(','));
/** ?bob: the bobblehead-finish remakes (clean glazed vinyl body, goo belly kept, big eyes) stand in for these bugs (Luke 2026-12-13) */
export const BOB = new Set(Q.has('bob') ? (Q.get('bob') || 'grub,moth,fuzz,beetle,bean,tick,stink,dot,fly3,roach').split(',') : []);
export const hasEyes = (key: string) => BOB.has(key) || (!!EYES && (EYES === 'all' || EYES.has(key)));   // the bobblehead bugs always get the big eyes (Luke: "they look so alive")

const scleraM = new THREE.MeshPhysicalMaterial({ color: 0xfffdf4, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0x2a2822 });
const pupilM = new THREE.MeshPhysicalMaterial({ color: 0x050407, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const glintM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
const sphG = new THREE.SphereGeometry(1, 36, 24);
const upG = new THREE.SphereGeometry(1, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2);   // top half: the upper lid
const loG = new THREE.SphereGeometry(1, 36, 10, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38);   // a small cap: the lower lid

/** the skin colour the painted eye sits in: read off the sculpt's own texture just round the landmark */
function skinNear(mesh: THREE.Mesh, at: THREE.Vector3, r: number) {
  const mat = mesh.material as THREE.MeshStandardMaterial, img = mat.map?.image as CanvasImageSource & { width: number; height: number } | undefined;
  const g = mesh.geometry, pos = g.attributes.position, uv = g.attributes.uv; if (!img || !uv) return new THREE.Color(0x6a7a3a);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const cx = cv.getContext('2d', { willReadFrequently: true })!; cx.drawImage(img, 0, 0, 256, 256);
  const px = cx.getImageData(0, 0, 256, 256).data, acc = [0, 0, 0], v = new THREE.Vector3(); let n = 0;
  for (let i = 0; i < pos.count; i += 3) {
    v.fromBufferAttribute(pos, i); const d = v.distanceTo(at); if (d < r * 1.6 || d > r * 3.2 || v.z < at.z - r * 1.5) continue;   // a ring round the eye: the face, not the eye paint
    const x = Math.min(255, Math.max(0, Math.floor(uv.getX(i) * 256))), y = Math.min(255, Math.max(0, Math.floor((mat.map!.flipY ? 1 - uv.getY(i) : uv.getY(i)) * 256))), o = (y * 256 + x) * 4;
    acc[0] += px[o]; acc[1] += px[o + 1]; acc[2] += px[o + 2]; n++;
  }
  if (!n) return new THREE.Color(0x6a7a3a);
  return new THREE.Color().setRGB(acc[0] / n / 255, acc[1] / n / 255, acc[2] / n / 255, THREE.SRGBColorSpace);
}

/** one eyeball: white, a big black pupil that rolls, two fixed glints, an upper and a lower lid */
function eye(R: number, skin: THREE.Color, side: number) {
  const e = new THREE.Group(); e.name = 'eye'; e.userData.side = side;
  const w = new THREE.Mesh(sphG, scleraM); w.scale.setScalar(R); e.add(w);
  const look = new THREE.Group(); look.name = 'look'; e.add(look);
  const p = new THREE.Mesh(sphG, pupilM); p.name = 'pupil'; p.position.z = R * 0.76; p.scale.set(R * 0.5, R * 0.5, R * 0.3); look.add(p);
  const g1 = new THREE.Mesh(sphG, glintM); g1.position.set(-R * 0.36, R * 0.42, R * 0.86); g1.scale.setScalar(R * 0.15); e.add(g1);
  const g2 = new THREE.Mesh(sphG, glintM); g2.position.set(R * 0.3, -R * 0.2, R * 0.93); g2.scale.setScalar(R * 0.07); e.add(g2);
  const hsl = { h: 0, s: 0, l: 0 }; skin.getHSL(hsl); const lc = new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.25), hsl.l * 0.85);   // a touch richer than the paint: lids catch less light
  const lidM = new THREE.MeshPhysicalMaterial({ color: lc, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.3, emissive: lc.clone().multiplyScalar(0.28) });
  const tilt = new THREE.Group(); tilt.name = 'tilt'; e.add(tilt);   // the angle of the lid: slants in for a glare
  const up = new THREE.Mesh(upG, lidM); up.name = 'up'; up.scale.setScalar(R * 1.07); tilt.add(up);
  const lo = new THREE.Mesh(loG, lidM); lo.name = 'lo'; lo.scale.setScalar(R * 1.05); e.add(lo);
  return e;
}

/** set a pair of eyes into a freshly loaded sculpt. top = the bug's top group (unrotated), lm = its face landmarks */
export function addEyes(top: THREE.Object3D, lm: { eyes: number[][] }) {
  let mesh: THREE.Mesh | undefined; top.traverse((m) => { if (!mesh && (m as THREE.Mesh).isMesh) mesh = m as THREE.Mesh; }); if (!mesh) return;
  top.updateMatrixWorld(true);
  const two = [...lm.eyes].sort((a, b) => b[3] - a[3]).slice(0, 2).sort((a, b) => a[0] - b[0]); if (!two.length) return;
  const toTop = new THREE.Matrix4().copy(top.matrixWorld).invert().multiply(mesh.matrixWorld), k = new THREE.Vector3().setFromMatrixScale(toTop).x;
  const at = two.map((e) => new THREE.Vector3(e[0], e[1], e[2]).applyMatrix4(toTop));
  const gap = at.length > 1 ? at[0].distanceTo(at[1]) : 1;
  // big: about a quarter of the bug's height between the two, but the two eyes always touch rather than overlap
  const R = Math.min(Math.max(two[0][3] * k * 1.7, 0.17), gap * 0.72, 0.26);
  const holder = new THREE.Group(); holder.name = 'eyes';
  two.forEach((e, i) => {
    const skin = skinNear(mesh!, new THREE.Vector3(e[0], e[1], e[2]), e[3]);
    const g = eye(R, skin, two.length > 1 ? (i ? 1 : -1) : 0); const c = at[i];
    g.position.set(c.x + (two.length > 1 ? (i ? 1 : -1) * R * 0.1 : 0), c.y + R * 0.2, c.z - R * 0.25);   // sunk into the face so the lids meet the skin
    holder.add(g);
  });
  holder.traverse((m) => { m.userData.eye = true; }); top.add(holder);
}

export interface EyeState { look: THREE.Vector2; lid: number; lo: number; glare: number; pupil: number; dizzy: number; t: number }
/** lid: 0 wide open .. 1 shut. glare 0..1 slants the lids in. pupil = pupil size. dizzy > 0 spins the pupils round */
export function poseEyes(body: THREE.Object3D, s: EyeState) {
  const h = body.getObjectByName('calm')?.getObjectByName('eyes'); if (!h) return;
  for (const e of h.children) {
    const side = e.userData.side as number, look = e.getObjectByName('look')!, tilt = e.getObjectByName('tilt')!, up = e.getObjectByName('up')!, lo = e.getObjectByName('lo')!;
    let lx = s.look.x, ly = s.look.y;
    if (s.dizzy > 0) { const a = s.t * 13 * (side || 1); lx = Math.cos(a) * 0.55 * s.dizzy; ly = Math.sin(a) * 0.55 * s.dizzy; }   // round and round, the two going opposite ways
    look.rotation.set(-ly, lx, 0);
    const p = look.getObjectByName('pupil')!, R = (e.children[0] as THREE.Mesh).scale.x; p.scale.set(R * 0.5 * s.pupil, R * 0.5 * s.pupil, R * 0.3);
    // upper lid: rotation.x -1.25 = tucked up out of the way, 0 = halfway down (smug), +1.5 = shut
    up.rotation.x = -1.25 + s.lid * 2.75; tilt.rotation.z = side * 0.42 * s.glare;
    lo.rotation.x = 0.25 - s.lo * 0.8;
  }
}
