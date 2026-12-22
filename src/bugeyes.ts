// Big glossy 3D eyes for the bugs (?eyes test, Luke 2026-12-13): real eyeballs set into each sculpt's face where its painted
// eyes were, with lids in the bug's own skin colour. They roll to follow Dad, sit half-lidded and smug, glare when he's close,
// go wide when the cup comes, and spin dizzy after the bug hits the glass. No Meshy credits: it's all done here in code.
import * as THREE from 'three';

const Q = new URLSearchParams(location.search);
/** which bugs get the new eyes: ?eyes = the four test bugs, ?eyes=all = every bug that has a face */
export const EYES: Set<string> | 'all' | null = !Q.has('eyes') ? null : Q.get('eyes') === 'all' ? 'all' : new Set((Q.get('eyes') || 'grub,tick,stink,roach').split(','));
/** ?bob: the bobblehead-finish remakes (clean glazed vinyl body, goo belly kept, big eyes) stand in for these bugs (Luke 2026-12-13) */
export const BOB = new Set(Q.has('oldbugs') ? [] : (Q.get('bob') || 'grub,moth,fuzz,beetle,puff,spike,bean,tick,skeeter,firefly,stink,dot,fly3,aphid,honey,maggot,june,cricket,roach,batbug,angler,pillbug,molecricket,porc,thorn,jack,zap,storm,bee3,spider3,frog3,hopper,stalk,devil,peanut,herc,rosy,leaf,rainbow,hop,prionus,tenline,mantis,gobeetle,ghchrome,ghemerald,ghcopper,ghlava,tick2,stalk2,stalk3,cricket2,skeeter2,pill2,gob2').split(','));   // the normal look since Luke 2026-12-13 12:31 PM; ?oldbugs = the old sculpts
export const hasEyes = (key: string) => BOB.has(key) || (!!EYES && (EYES === 'all' || EYES.has(key)));   // the bobblehead bugs always get the big eyes (Luke: "they look so alive")

const scleraM = new THREE.MeshPhysicalMaterial({ color: 0xfffdf4, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0x2a2822 });
const pupilM = new THREE.MeshPhysicalMaterial({ color: 0x050407, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -0.5 });
const glintM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
// golden bugs are gold all over, eyes too (Luke 2026-12-14): pale gold whites, gold lids, a deep amber pupil and the same bright glints so they still look alive
const goldScleraM = new THREE.MeshPhysicalMaterial({ color: 0xffe28a, metalness: 0.8, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04, emissive: 0x6a4800, emissiveIntensity: 0.55 });
const goldIrisM = new THREE.MeshPhysicalMaterial({ color: 0xd4840e, metalness: 0.7, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0x4a2600, emissiveIntensity: 0.6, polygonOffset: true, polygonOffsetFactor: -0.25, polygonOffsetUnits: -0.25 });
const goldPupilM = new THREE.MeshPhysicalMaterial({ color: 0x2e1402, metalness: 0.3, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, emissive: 0x1a0a00, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -0.5 });
const goldLidM = new THREE.MeshStandardMaterial({ color: 0xf2b422, metalness: 1, roughness: 0.24, emissive: 0x7a4c00, emissiveIntensity: 0.6 });
/** turn the big eyes under root gold (call on the bug's own copy: it swaps materials, never edits the shared ones) */
export function goldEyes(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || !m.userData.eye || m.material === glintM) return;
    m.material = m.name === 'pupil' ? goldPupilM : m.name === 'iris' ? goldIrisM : m.name === 'up' || m.name === 'lo' ? goldLidM : goldScleraM;
  });
}
const sphG = new THREE.SphereGeometry(1, 36, 24);
// THE LIDS (2026-12-15 close-up pass, Luke: "their eyelids look bad"): real thick lids with a soft rolled edge, not paper-thin
// half shells. Each is a lathe: the outside of a sphere from th0 round to the edge at th1, a little round bead at the edge,
// then back along the inside, so from any angle the edge reads as a fleshy lid and never as a hairline arc
function lidGeo(th0: number, th1: number, n: number) {
  const pts: THREE.Vector2[] = [], b = 0.075, dir = Math.sign(th1 - th0), at = (th: number, r: number) => new THREE.Vector2(Math.max(0, Math.sin(th) * r), Math.cos(th) * r);
  for (let i = 0; i <= n; i++) pts.push(at(th0 + (th1 - th0) * i / n, 1));
  const c = at(th1, 1 - b);   // the bead: half a circle round the edge, from the outside to the inside
  const tx = Math.cos(th1) * dir, ty = -Math.sin(th1) * dir;   // along the lid, past the edge
  for (let i = 1; i < 10; i++) { const a = Math.PI * i / 10, nx = Math.sin(th1), ny = Math.cos(th1); pts.push(new THREE.Vector2(c.x + (nx * Math.cos(a) + tx * Math.sin(a)) * b, c.y + (ny * Math.cos(a) + ty * Math.sin(a)) * b)); }
  for (let i = n; i >= 0; i--) pts.push(at(th0 + (th1 - th0) * i / n, 1 - 2 * b));
  if (dir > 0) pts.reverse();   // outside faces out
  const g = new THREE.LatheGeometry(pts, 48); g.computeVertexNormals(); return g;
}
const upG = lidGeo(0, Math.PI / 2, 16);   // top half: the upper lid
const loG = lidGeo(Math.PI, Math.PI * 0.64, 8);   // a small cap: the lower lid
// the pupil and the iris are thin caps lying ON the white (2026-12-15): the old squashed balls cut through it and left a
// dotted ring round every pupil up close
function capG(ang: number, rgb?: [THREE.Color, THREE.Color]) {
  const g = new THREE.SphereGeometry(1, 48, 10, 0, Math.PI * 2, 0, ang); g.rotateX(Math.PI / 2);
  if (rgb) {   // the iris: a darker ring at its edge, brighter toward the middle
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { const t = Math.acos(Math.min(1, pos.getZ(i))) / ang; c.copy(rgb[1]).lerp(rgb[0], THREE.MathUtils.smoothstep(t, 0.45, 0.95)); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  return g;
}
const pupilGs = new Map<number, THREE.BufferGeometry>();
/** the pupil cap for a size (0.5 = half the eye's width): cached in small steps, so it always lies exactly on the white */
const pupilG = (sz: number) => { const q = Math.round(THREE.MathUtils.clamp(sz, 0.06, 0.92) * 40) / 40; let g = pupilGs.get(q); if (!g) { g = capG(Math.asin(q)); pupilGs.set(q, g); } return g; };

/** the skin colour the painted eye sits in: read off the sculpt's own texture just round the landmark */
function skinNear(mesh: THREE.Mesh, at: THREE.Vector3, r: number) {
  const mat = mesh.material as THREE.MeshStandardMaterial, img = mat.map?.image as CanvasImageSource & { width: number; height: number } | undefined;
  const g = mesh.geometry, pos = g.attributes.position, uv = g.attributes.uv; if (!img || !uv) return new THREE.Color(0x6a7a3a);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const cx = cv.getContext('2d', { willReadFrequently: true })!; cx.drawImage(img, 0, 0, 256, 256);
  const px = cx.getImageData(0, 0, 256, 256).data, rs: number[] = [], gs: number[] = [], bs: number[] = [], v = new THREE.Vector3(); let n = 0;
  for (let i = 0; i < pos.count; i += 3) {
    v.fromBufferAttribute(pos, i); const d = v.distanceTo(at); if (d < r * 1.6 || d > r * 4 || v.z < at.z - r * 1.5) continue;   // a ring round the eye: the face, not the eye paint
    const x = Math.min(255, Math.max(0, Math.floor(uv.getX(i) * 256))), y = Math.min(255, Math.max(0, Math.floor((mat.map!.flipY ? 1 - uv.getY(i) : uv.getY(i)) * 256))), o = (y * 256 + x) * 4;
    const rr = px[o], gg = px[o + 1], bb = px[o + 2], mx = Math.max(rr, gg, bb), mn = Math.min(rr, gg, bb);
    if (mx < 40 || (mn > 200) || mx - mn < 18) continue;   // eye paint, teeth, shadow: not skin
    rs.push(rr); gs.push(gg); bs.push(bb); n++;
  }
  if (n < 5) return new THREE.Color(0x6a7a3a);
  const med = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1];   // the median: one dark crease can't pull the lid brown
  return new THREE.Color().setRGB(med(rs) / 255, med(gs) / 255, med(bs) / 255, THREE.SRGBColorSpace);
}

/** each bug's own eyes (Luke 2026-12-13: "eyes can't all be the same and behave the same way") */
interface Kind {
  size: number; mis?: number; iris?: number; irisR?: number; glow?: number; pupil: number; sclera?: number;
  lid0: number; lo0: number; glare0?: number; blink: [number, number]; flutter?: boolean;
  sculpt?: boolean;   // 2026-12-18 new-rules bugs: the eyeballs are part of the sculpt (Luke: "the eyes in all the B's are great"): no code white, the pupils and lids ride on the sculpted ball (lm r = its real radius)
  carve?: number;   // also drop sculpt bits lying over the top front of the eye out to this many eye radii (Stan's antenna tips)
  jiggle?: number; dart?: number; indep?: boolean; cross?: boolean; lazy?: boolean; doze?: boolean; drift?: boolean; follow: number; roll?: number;
  near: 'wide' | 'glare' | 'smug' | 'nervous' | 'snap';
  daze?: 'swirl' | 'shut' | 'flutter' | 'cross' | 'droop' | 'wobble';   // how it takes the hit on the glass (swirl, the two going round opposite ways, is for a few only)
}
const KIND: Record<string, Kind> = {
  grub:   { size: 1.05, pupil: 1.1, lid0: 0.06, lo0: 0, blink: [2, 5], jiggle: 1, follow: 1, near: 'wide', daze: 'swirl' },                                                // Doug: happy goof, googly
  moth:   { size: 1, iris: 0x9b5cff, irisR: 0.62, pupil: 0.55, lid0: 0.4, lo0: 0.1, blink: [3, 6], drift: true, follow: 0.4, near: 'smug', daze: 'droop' },                   // Linda: dreamy, drifts off to the light
  fuzz:   { size: 0.92, iris: 0xd8761e, irisR: 0.55, pupil: 0.5, lid0: 0.46, lo0: 0.32, glare0: 0.6, blink: [4, 8], follow: 1, near: 'glare', daze: 'shut' },                // Gary: the grump
  beetle: { size: 1.1, mis: 1.3, carve: 2.4, pupil: 0.95, lid0: 0.08, lo0: 0, blink: [2, 4], jiggle: 0.8, cross: true, follow: 0.8, near: 'wide', daze: 'swirl' },                      // Stan: goofy, one eye bigger, goes cross-eyed
  bean:   { size: 0.95, iris: 0xc08a2a, irisR: 0.55, pupil: 0.6, lid0: 0.62, lo0: 0.25, blink: [5, 9], doze: true, follow: 0.35, near: 'snap', daze: 'droop' },                // Walt: half asleep, nods off
  tick2:  { sculpt: true, size: 1, iris: 0x2a4c9a, irisR: 0.54, pupil: 0.74, lid0: 0, lo0: 0, blink: [1.2, 3], dart: 2, follow: 0.6, near: 'nervous', daze: 'flutter' },   // the new-rules tick (2026-12-18): Gord's nerves; Luke 8:43 AM PT: smaller dark navy iris, big black pupil, like his B picture
  tick:   { size: 0.9, pupil: 0.38, lid0: 0, lo0: 0, blink: [0.8, 2], dart: 2.4, follow: 0.5, near: 'nervous', daze: 'flutter' },                                              // Gord: nervous wreck, darting
  stink:  { size: 1, iris: 0xa8c020, irisR: 0.6, pupil: 0.65, lid0: 0.4, lo0: 0.36, glare0: 0.55, blink: [3, 6], follow: 1, roll: 7, near: 'glare', daze: 'shut' },       // Earl: the stink-eye
  dot:    { size: 1.05, iris: 0x2f86ff, irisR: 0.74, pupil: 0.6, lid0: 0.04, lo0: 0, blink: [1.5, 3.5], flutter: true, follow: 1, near: 'wide', daze: 'flutter' },              // Dot: sweet, big blue eyes, flutters
  fly3:   { size: 1.15, sclera: 0xe0503c, pupil: 0.28, lid0: 0.12, lo0: 0, blink: [3, 6], dart: 3, indep: true, follow: 0.3, near: 'nervous', daze: 'wobble' },               // Barry: red fly domes, each eye its own way
  roach:  { size: 1, iris: 0x7a4422, irisR: 0.55, pupil: 0.75, lid0: 0.42, lo0: 0.2, glare0: 0.2, blink: [3, 6], lazy: true, follow: 0.8, roll: 4, near: 'smug', daze: 'cross' }, // Ray: sleazy, a lazy eye, rolls them a lot
  // the rest of the cast (Luke 2026-12-13: "give all of them the treatment")
  puff:   { size: 1.3, iris: 0xff4fa0, irisR: 0.6, pupil: 0.6, lid0: 0, lo0: 0, blink: [4, 8], follow: 1, near: 'wide', daze: 'flutter' },                                   // Pam: one big eye, holds her breath
  spike:  { size: 0.95, iris: 0xe8362c, irisR: 0.5, pupil: 0.45, lid0: 0.38, lo0: 0.3, glare0: 0.55, blink: [3, 6], follow: 1, near: 'glare', daze: 'shut' },          // Rick: spiky little punk
  skeeter:{ size: 1, iris: 0xa0102a, irisR: 0.55, pupil: 0.7, lid0: 0.18, lo0: 0.05, blink: [3, 7], dart: 0.8, follow: 1, near: 'wide', daze: 'cross' },               // Dwayne: hungry stare
  firefly:{ size: 1, iris: 0xffd21f, irisR: 0.62, glow: 2.5, pupil: 0.5, lid0: 0.52, lo0: 0.15, blink: [4, 7], follow: 0.7, near: 'smug', daze: 'droop' },              // Lou: glowing gold, too cool
  aphid:  { size: 1, pupil: 0.7, lid0: 0.1, lo0: 0.28, blink: [1, 2.5], follow: 0.8, near: 'nervous', daze: 'flutter' },                                                  // Sue: the worrier
  honey:  { size: 1.1, iris: 0xffa020, irisR: 0.74, pupil: 0.62, lid0: 0.02, lo0: 0, blink: [1.5, 3.5], flutter: true, follow: 1, near: 'wide', daze: 'wobble' },        // Bev: big sweet eyes
  maggot: { size: 1.05, mis: 1.25, pupil: 1, lid0: 0.12, lo0: 0, blink: [2, 4], jiggle: 0.6, lazy: true, follow: 0.6, near: 'wide', daze: 'swirl' },                   // Kyle: dopey
  june:   { size: 1, iris: 0x3aa0ff, irisR: 0.6, pupil: 0.6, lid0: 0.05, lo0: 0, blink: [2, 4], flutter: true, jiggle: 0.4, follow: 1, near: 'wide', daze: 'cross' },   // June: sunny
  cricket:{ size: 0.95, iris: 0x8a6a30, irisR: 0.5, pupil: 0.5, lid0: 0.56, lo0: 0.42, glare0: 0.3, blink: [5, 9], follow: 0.6, near: 'glare', daze: 'shut' },         // Clint: the cowboy squint
  batbug: { size: 1, iris: 0xff2030, irisR: 0.6, glow: 2, pupil: 0.3, lid0: 0.3, lo0: 0.15, glare0: 0.3, blink: [5, 9], follow: 1, near: 'glare', daze: 'droop' },      // Vlad: red eyes in the dark
  angler: { size: 0.75, sclera: 0xfff0a0, pupil: 0.25, lid0: 0, lo0: 0, blink: [6, 10], dart: 1.5, follow: 0.4, near: 'nervous', daze: 'wobble' },                     // Marlene: small creepy eyes
  pillbug:{ size: 1, iris: 0x5a6a8a, irisR: 0.5, pupil: 0.8, lid0: 0.25, lo0: 0.1, blink: [1.5, 3], follow: 0.3, near: 'nervous', daze: 'shut' },                    // Phil: shy, won't look at you
  molecricket: { size: 0.95, iris: 0x7a4a2a, irisR: 0.5, pupil: 0.55, lid0: 0.5, lo0: 0.3, glare0: 0.4, blink: [4, 8], follow: 1, near: 'glare', daze: 'shut' },     // Dale: grumpy miner
  porc:   { size: 1, iris: 0xff6020, irisR: 0.55, pupil: 0.42, lid0: 0.35, lo0: 0.35, glare0: 0.75, blink: [4, 8], follow: 1, near: 'glare', daze: 'cross' },            // Gus: fierce
  thorn:  { size: 1, iris: 0x60d040, irisR: 0.55, pupil: 0.55, lid0: 0.5, lo0: 0.2, glare0: 0.15, blink: [3, 6], follow: 0.8, roll: 6, near: 'smug', daze: 'droop' },  // Trent: smug and cool
  jack:   { size: 1.05, pupil: 0.4, lid0: 0, lo0: 0, blink: [2, 5], jiggle: 1, dart: 1, cross: true, follow: 0.6, near: 'wide', daze: 'swirl' },                      // Bert: manic
  zap:    { size: 1, iris: 0x40f0ff, irisR: 0.6, glow: 2.5, pupil: 0.35, lid0: 0, lo0: 0, blink: [1, 3], dart: 2, follow: 0.5, near: 'nervous', daze: 'flutter' },         // Rod: crackling with it
  storm:  { size: 1, iris: 0x7ab0ff, irisR: 0.6, glow: 1.5, pupil: 0.5, lid0: 0.1, lo0: 0, blink: [2, 5], dart: 1.2, indep: true, follow: 0.5, near: 'glare', daze: 'wobble' },   // the storm bug: wild
  bee3:   { size: 1, iris: 0x3a2410, irisR: 0.55, pupil: 0.6, lid0: 0.4, lo0: 0.35, glare0: 0.8, blink: [4, 8], follow: 1, near: 'glare', daze: 'shut' },              // the bee: always furious
  spider3:{ size: 1, iris: 0x50e050, irisR: 0.55, pupil: 0.6, lid0: 0.45, lo0: 0.2, glare0: 0.2, blink: [3, 6], follow: 1, roll: 5, near: 'smug', daze: 'cross' },    // the spider: sly
  frog3:  { size: 1.05, iris: 0xd8b020, irisR: 0.6, pupil: 0.7, lid0: 0.38, lo0: 0.05, blink: [3, 6], jiggle: 0.3, follow: 0.5, near: 'wide', daze: 'swirl' },          // the frog: heavy-lidded, dopey
  // the weird bugs (Luke 2026-12-13)
  hopper: { size: 1, iris: 0x8a5a2a, irisR: 0.5, pupil: 0.45, lid0: 0.05, lo0: 0.2, blink: [1, 2.5], dart: 1.6, follow: 0.7, near: 'nervous', daze: 'flutter' },      // Norm the treehopper: worried, that thing on his head
  stalk2: { sculpt: true, size: 1, iris: 0x4a86d0, irisR: 0.5, pupil: 0.7, lid0: 0, lo0: 0, blink: [2, 4], indep: true, follow: 1, near: 'wide', daze: 'wobble' },   // the new-rules stalk-eye fly (2026-12-21), the B picture's blue eyes
  skeeter2: { sculpt: true, size: 1, iris: 0x8a2a22, irisR: 0.56, pupil: 0.6, lid0: 0, lo0: 0, blink: [2, 5], follow: 1, near: 'wide', daze: 'wobble' }, pill2: { sculpt: true, size: 1, iris: 0x5a6a88, irisR: 0.56, pupil: 0.62, lid0: 0, lo0: 0, blink: [2, 5], follow: 1, near: 'wide', daze: 'wobble' }, gob2: { sculpt: true, size: 1, iris: 0x58b8e8, irisR: 0.56, pupil: 0.6, lid0: 0, lo0: 0, blink: [2, 5], follow: 1, near: 'wide', daze: 'wobble' },
  cricket2: { sculpt: true, size: 1, iris: 0xb06a22, irisR: 0.56, pupil: 0.6, lid0: 0, lo0: 0, blink: [2, 5], follow: 1, near: 'wide', daze: 'wobble' },   // cave cricket B (2026-12-21), amber eyes like his picture
  stalk3: { sculpt: true, size: 1, iris: 0x4a86d0, irisR: 0.5, pupil: 0.7, lid0: 0, lo0: 0, blink: [2, 4], indep: true, follow: 1, near: 'wide', daze: 'wobble' },   // the new-rules stalk-eye fly (2026-12-21), the B picture's blue eyes
  stalk:  { size: 1.15, pupil: 0.8, lid0: 0.1, lo0: 0, blink: [2, 4], jiggle: 1.2, indep: true, follow: 1, near: 'wide', daze: 'wobble' },                            // Lyle the stalk-eyed fly: eyes on poles, each its own way
  devil:  { size: 0.95, iris: 0xff7a20, irisR: 0.55, pupil: 0.5, lid0: 0.42, lo0: 0.25, glare0: 0.5, blink: [4, 8], follow: 1, roll: 6, near: 'smug', daze: 'cross' },   // Rocco the horned devil: up to something
  peanut: { size: 0.95, iris: 0x7a8a40, irisR: 0.5, pupil: 0.55, lid0: 0.55, lo0: 0.3, blink: [5, 9], doze: true, follow: 0.4, near: 'snap', daze: 'droop' },          // Wade the peanut-head: deadpan
  herc:   { size: 0.95, iris: 0x5a4a20, irisR: 0.5, pupil: 0.5, lid0: 0.45, lo0: 0.3, glare0: 0.7, blink: [4, 8], follow: 1, near: 'glare', daze: 'shut' },            // Hank the hercules beetle: the big lug
  rosy:   { size: 1.05, iris: 0xff5aa8, irisR: 0.7, pupil: 0.6, lid0: 0.08, lo0: 0, blink: [1.5, 3.5], flutter: true, drift: true, follow: 0.6, near: 'wide', daze: 'flutter' },   // Rosie the rosy maple moth: sweet, flutters
  rainbow: { size: 1.1, iris: 0x8a3aff, irisR: 0.6, pupil: 0.55, lid0: 0.1, lo0: 0, blink: [2, 4], jiggle: 0.6, follow: 0.8, near: 'smug', daze: 'swirl' },   // Roy the rainbow scarab: pleased with himself
  hop:     { size: 1.05, iris: 0x6a4a20, irisR: 0.45, pupil: 0.5, lid0: 0.05, lo0: 0.1, blink: [1, 2.5], dart: 1.8, follow: 0.8, near: 'nervous', daze: 'wobble' },   // Skip the grasshopper: jumpy
  prionus: { size: 0.95, iris: 0xd07020, irisR: 0.55, pupil: 0.5, lid0: 0.5, lo0: 0.3, glare0: 0.9, blink: [5, 9], follow: 1, near: 'glare', daze: 'shut' },   // Bruce the Okanagan prionus: big grumpy bruiser
  tenline: { size: 1.1, pupil: 0.7, lid0: 0.02, lo0: 0, blink: [2, 5], jiggle: 1, follow: 0.9, near: 'wide', daze: 'swirl' },   // Lenny the ten-lined June beetle: always startled
  mantis:  { size: 1.05, iris: 0x3a7a20, irisR: 0.6, pupil: 0.55, lid0: 0.35, lo0: 0.1, blink: [4, 8], drift: true, follow: 1, roll: 9, near: 'smug', daze: 'droop' },   // Amos the mantis: calm, watching you
  ghchrome: { size: 1.05, iris: 0x6a4a20, irisR: 0.45, pupil: 0.5, lid0: 0.05, lo0: 0.1, blink: [1, 2.5], dart: 1.8, follow: 0.8, near: 'nervous', daze: 'wobble' },
  ghemerald: { size: 1.05, iris: 0x6a4a20, irisR: 0.45, pupil: 0.5, lid0: 0.05, lo0: 0.1, blink: [1, 2.5], dart: 1.8, follow: 0.8, near: 'nervous', daze: 'wobble' },
  ghcopper: { size: 1.05, iris: 0x6a4a20, irisR: 0.45, pupil: 0.5, lid0: 0.05, lo0: 0.1, blink: [1, 2.5], dart: 1.8, follow: 0.8, near: 'nervous', daze: 'wobble' },
  ghlava: { size: 1.05, iris: 0x6a4a20, irisR: 0.45, pupil: 0.5, lid0: 0.05, lo0: 0.1, blink: [1, 2.5], dart: 1.8, follow: 0.8, near: 'nervous', daze: 'wobble' },
  gobeetle: { size: 1.1, pupil: 0.85, lid0: 0.05, lo0: 0, blink: [2, 4], jiggle: 0.8, follow: 0.9, near: 'wide', daze: 'swirl' },   // Wally the GO beetle: happy, ready to go
  leaf:   { size: 1, iris: 0x5a9a30, irisR: 0.55, pupil: 0.55, lid0: 0.5, lo0: 0.15, blink: [4, 8], drift: true, follow: 0.5, roll: 7, near: 'smug', daze: 'droop' },  // Cliff the walking leaf: laid back
};
const K0: Kind = { size: 1, pupil: 1, lid0: 0.3, lo0: 0.1, blink: [2, 5], follow: 1, roll: 8, near: 'glare' };
const kindOf = (key: string) => KIND[key] ?? K0;

/** one eyeball: white (or tinted), a coloured iris if it has one, a pupil that rolls, two fixed glints, an upper and a lower lid */
function eye(R: number, skin: THREE.Color, side: number, kd: Kind) {
  const e = new THREE.Group(); e.name = 'eye'; e.userData.side = side; e.userData.R = R;
  const w = new THREE.Mesh(sphG, kd.sclera ? scleraM.clone() : scleraM); if (kd.sclera) { (w.material as THREE.MeshPhysicalMaterial).color.set(kd.sclera); (w.material as THREE.MeshPhysicalMaterial).emissive.set(kd.sclera).multiplyScalar(0.18); } w.scale.setScalar(R); w.name = 'white'; w.visible = !kd.sculpt; e.add(w);
  const look = new THREE.Group(); look.name = 'look'; e.add(look);
  if (kd.iris) { const ic = new THREE.Color(kd.iris), ir = new THREE.Mesh(capG(Math.asin(Math.min(0.9, kd.irisR ?? 0.6)), [ic.clone().multiplyScalar(0.45), ic.clone().lerp(new THREE.Color(0xffffff), 0.18)]), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, emissive: ic.clone().multiplyScalar(0.25 * (kd.glow ?? 1)) })); ir.name = 'iris'; ir.scale.setScalar(R * 1.004); look.add(ir); }
  const p = new THREE.Mesh(pupilG(0.5), pupilM); p.name = 'pupil'; p.scale.setScalar(R * 1.008); look.add(p);
  const g1 = new THREE.Mesh(sphG, glintM); g1.position.set(-R * 0.36, R * 0.42, R * 0.86); g1.scale.setScalar(R * 0.15); e.add(g1);
  const g2 = new THREE.Mesh(sphG, glintM); g2.position.set(R * 0.3, -R * 0.2, R * 0.93); g2.scale.setScalar(R * 0.07); e.add(g2);
  const hsl = { h: 0, s: 0, l: 0 }; skin.getHSL(hsl); const lc = new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.25), hsl.l * 0.85);   // a touch richer than the paint: lids catch less light
  const lidM = new THREE.MeshPhysicalMaterial({ color: lc, side: THREE.DoubleSide, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.25, emissive: lc.clone().multiplyScalar(0.18) });
  const tilt = new THREE.Group(); tilt.name = 'tilt'; e.add(tilt);   // the angle of the lid: slants in for a glare
  const up = new THREE.Mesh(upG, lidM); up.name = 'up'; up.scale.setScalar(R * 1.1); tilt.add(up);
  const lo = new THREE.Mesh(loG, lidM); lo.name = 'lo'; lo.scale.setScalar(R * 1.09); e.add(lo);
  return e;
}

/** set a pair of eyes into a freshly loaded sculpt. top = the bug's top group (unrotated), lm = its face landmarks */
export function addEyes(top: THREE.Object3D, lm: { eyes: number[][] }, key = '') {
  let mesh: THREE.Mesh | undefined; top.traverse((m) => { if (!mesh && (m as THREE.Mesh).isMesh) mesh = m as THREE.Mesh; }); if (!mesh) return;
  top.updateMatrixWorld(true); const kd = kindOf(key);
  const two = [...lm.eyes].sort((a, b) => b[3] - a[3]).slice(0, 2).sort((a, b) => a[0] - b[0]); if (!two.length) return;
  const toTop = new THREE.Matrix4().copy(top.matrixWorld).invert().multiply(mesh.matrixWorld), k = new THREE.Vector3().setFromMatrixScale(toTop).x;
  const at = two.map((e) => new THREE.Vector3(e[0], e[1], e[2]).applyMatrix4(toTop));
  const gap = at.length > 1 ? at[0].distanceTo(at[1]) : 1;
  // big: about a quarter of the bug's height between the two, but the two eyes always touch rather than overlap
  const R = Math.min(Math.max(two[0][3] * k * 1.7, 0.17) * kd.size, gap * 0.72 * Math.max(1, kd.size), 0.28);
  const holder = new THREE.Group(); holder.name = 'eyes';
  two.forEach((e, i) => {
    const skin = skinNear(mesh!, new THREE.Vector3(e[0], e[1], e[2]), e[3]);
    const r = kd.sculpt ? e[3] * k : R * (kd.mis && i === 1 ? kd.mis : 1) / (kd.mis ? Math.sqrt(kd.mis) : 1);   // Stan: one eye bigger than the other
    const g = eye(r, skin, two.length > 1 ? (i ? 1 : -1) : 0, kd); const c = at[i];
    if (kd.sculpt) g.position.set(c.x, c.y, c.z - r * 0.8); else g.position.set(c.x + (two.length > 1 ? (i ? 1 : -1) * r * 0.1 : 0), c.y + r * 0.2, c.z - r * 0.25);   // sunk into the face so the lids meet the skin
    holder.add(g);
  });
  holder.traverse((m) => { m.userData.eye = true; }); top.add(holder);
  if (!kd.sculpt) carveEyes(mesh, toTop, holder, kd.carve ?? 0);
}

/** anything of the sculpt that sits inside a big eyeball (Stan's antennae, old painted eye bumps) poked through the white as
 *  chunks (Luke 2026-12-15). Triangles wholly inside an eyeball are dropped from the sculpt, so whatever grows there now comes
 *  out of the eye's surface instead of through it */
function carveEyes(mesh: THREE.Mesh, toTop: THREE.Matrix4, holder: THREE.Object3D, wide: number) {
  const g = mesh.geometry, pos = g.attributes.position; if (!pos) return;
  const inv = toTop.clone().invert(), k = new THREE.Vector3().setFromMatrixScale(toTop).x;
  const balls = holder.children.map((e) => { const R = (e.userData.R as number) / k; return { c: e.position.clone().applyMatrix4(inv), R, r2: (R * 0.985) ** 2, w2: (R * wide) ** 2 }; });
  // wide: over the top front of the eye too (above its middle, in front of its back), where nothing of the face should be
  const v = new THREE.Vector3(), inside = (i: number) => { v.fromBufferAttribute(pos, i); return balls.some((b) => { const d2 = v.distanceToSquared(b.c); return d2 < b.r2 || (d2 < b.w2 && v.y > b.c.y - b.R * 0.1 && v.z > b.c.z - b.R * 0.6); }); };
  const idx = g.index; let cut = 0;
  if (idx) { const a = idx.array; for (let t = 0; t + 2 < a.length; t += 3) if (inside(a[t]) && inside(a[t + 1]) && inside(a[t + 2])) { a[t + 1] = a[t]; a[t + 2] = a[t]; cut++; } if (cut) idx.needsUpdate = true; }
  else { for (let t = 0; t + 2 < pos.count; t += 3) if (inside(t) && inside(t + 1) && inside(t + 2)) { v.fromBufferAttribute(pos, t); pos.setXYZ(t + 1, v.x, v.y, v.z); pos.setXYZ(t + 2, v.x, v.y, v.z); cut++; } if (cut) pos.needsUpdate = true; }
}

/** what one bug's eyes are doing right now */
export interface EyeState { key: string; t: number; lid: number[]; lo: number; glare: number; pupil: number; dizzy: number; look: THREE.Vector2[]; jv: THREE.Vector2[]; jx: THREE.Vector2[]; tgt: THREE.Vector2[]; blT: number; bl2: boolean; rollT: number; dartT: number; dozeT: number; crossT: number }
export function newEyes(key: string): EyeState {
  const kd = kindOf(key), V = () => [new THREE.Vector2(), new THREE.Vector2()];
  return { key, t: Math.random() * 9, lid: [kd.lid0, kd.lid0], lo: kd.lo0, glare: kd.glare0 ?? 0, pupil: kd.pupil, dizzy: 0, look: V(), jv: V(), jx: V(), tgt: V(), blT: 1 + Math.random() * 3, bl2: false, rollT: (kd.roll ?? 99) * (0.5 + Math.random()), dartT: 0, dozeT: 3 + Math.random() * 4, crossT: 4 + Math.random() * 5 };
}
/** the world as the bug sees it this frame */
export interface EyeCtx { dt: number; flying: boolean; dizzy: number; cup: boolean; near: boolean; dx: number; dy: number; dv: number }
/** drives one bug's eyes in its own character. Returns true while it's giving Dad the stink-eye */
export function driveEyes(body: THREE.Object3D, s: EyeState, c: EyeCtx) {
  const kd = kindOf(s.key), dt = c.dt; s.t += dt;
  const cl = THREE.MathUtils.clamp, fx = cl(c.dx * 0.22, -0.6, 0.6) * kd.follow, fy = cl(c.dy * 0.16, -0.45, 0.45) * kd.follow;
  // blinks: their own rhythm. Dot flutters, two quick ones
  s.blT -= dt; let bl = 0; if (s.blT < 0.16) bl = Math.sin(Math.max(0, s.blT) / 0.16 * Math.PI); if (s.blT <= 0) { s.bl2 = kd.flutter ? !s.bl2 : false; s.blT = s.bl2 ? 0.22 : kd.blink[0] + Math.random() * (kd.blink[1] - kd.blink[0]); }
  let lid = kd.lid0, lo = kd.lo0, glare = kd.glare0 ?? 0, pupil = kd.pupil, glr = false;
  const tg = [new THREE.Vector2(fx, fy), new THREE.Vector2(fx, fy)];
  // darting: Gord and Barry never look at one thing for long
  if (kd.dart) { s.dartT -= dt; if (s.dartT <= 0) { s.dartT = (0.25 + Math.random() * 0.7) * 2.4 / kd.dart; for (let i = 0; i < 2; i++) if (i === 0 || kd.indep) s.tgt[i].set((Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * 0.8); if (!kd.indep) s.tgt[1].copy(s.tgt[0]); } tg.forEach((v, i) => v.add(s.tgt[i])); }
  if (kd.drift) { const a = s.t * 0.4; tg.forEach((v) => v.add(new THREE.Vector2(Math.sin(a) * 0.35, 0.3 + Math.sin(a * 0.7) * 0.15))); }   // Linda: away with the porch light
  if (kd.lazy) tg[1].add(new THREE.Vector2(0.32, -0.12));                                                                              // Ray: that one eye has its own plans
  if (kd.cross) { s.crossT -= dt; if (s.crossT < 0) { tg[0].set(0.45, -0.05); tg[1].set(-0.45, -0.05); if (s.crossT < -1.1) s.crossT = 5 + Math.random() * 6; } }   // Stan goes cross-eyed
  if (kd.doze) { s.dozeT -= dt; if (s.dozeT < 0) { lid = Math.min(0.97, kd.lid0 + (-s.dozeT) * 0.5); if (s.dozeT < -1.6) { s.dozeT = 3 + Math.random() * 5; s.blT = 0.16; } } }   // Walt nods off... and snaps back
  if (kd.roll) { s.rollT -= dt; if (s.rollT < 0) { const u = Math.min(1, -s.rollT); tg.forEach((v) => v.set(Math.sin(u * Math.PI) * 0.55 - 0.27, 0.62)); lid = Math.min(lid, 0.12); if (s.rollT < -1) s.rollT = kd.roll * (0.7 + Math.random() * 0.6); } }   // ugh, Dad
  // Dad comes close: everyone takes it their own way
  if (c.near && !c.cup) {
    if (kd.near === 'glare') { lid = 0.42; lo = 0.4; glare = 1; pupil = kd.pupil * 1.05; glr = true; }
    else if (kd.near === 'smug') { lid = 0.52; lo = 0.25; glare = 0.35; glr = true; }
    else if (kd.near === 'wide') { lid = 0; lo = 0; pupil = kd.pupil * 1.15; }
    else if (kd.near === 'nervous') { lid = 0; lo = 0; pupil = kd.pupil * 0.7; tg.forEach((v) => v.add(new THREE.Vector2(Math.sin(s.t * 47) * 0.08, 0))); }
    else if (kd.near === 'snap') { lid = 0.05; lo = 0; pupil = kd.pupil * 0.8; }
  }
  if (c.flying) { lid = 0; lo = 0; pupil = kd.pupil * 0.55; tg.forEach((v) => v.set(0, 0)); }
  else if (c.dizzy > 0) {   // knocked silly, each in its own way
    const dz = kd.daze ?? 'droop', q = c.dizzy; glare = 0;
    if (dz === 'swirl') { lid = 0.35; lo = 0.3; }
    else if (dz === 'shut') { lid = 0.75 + 0.25 * q; lo = 0.6; }                                                  // squeezed shut
    else if (dz === 'flutter') { lid = Math.sin(s.t * 34) > 0 ? 0.95 : 0.1; lo = 0.2; }                         // blinks like mad
    else if (dz === 'cross') { lid = 0.3; lo = 0.25; tg[0].set(0.5, -0.1 + Math.sin(s.t * 20) * 0.05); tg[1].set(-0.5, -0.1 + Math.sin(s.t * 20) * 0.05); }   // cross-eyed, shaking
    else if (dz === 'droop') { lid = 0.62 + 0.2 * Math.sin(s.t * 3); lo = 0.3; tg.forEach((v) => v.set(Math.sin(s.t * 2.2) * 0.3, -0.35)); }   // heavy and woozy
    else if (dz === 'wobble') { lid = 0.15; lo = 0.1; tg.forEach((v) => v.set(Math.sin(s.t * 16) * 0.55 * q, 0.05)); }   // pupils swinging side to side together
  }
  else if (c.cup) { lid = 0; lo = 0; pupil = kd.pupil * 0.6; glare = 0; }
  if (!c.flying && c.dizzy <= 0) lid = Math.max(lid, bl);
  const fast = bl > 0.2 || (c.dizzy > 0 && kd.daze === 'flutter');
  const e = Math.min(1, dt * 14);
  for (let i = 0; i < 2; i++) {
    const li = lid + (kd.lazy && i === 1 ? 0.12 : 0); s.lid[i] += (li - s.lid[i]) * (fast ? 1 : e);
    // the pupils chase their target; googly ones overshoot and wobble about
    if (kd.jiggle) { const j = kd.jiggle; s.jv[i].x += ((tg[i].x - s.look[i].x) * 160 - s.jv[i].x * (9 - 5 * j)) * dt; s.jv[i].y += ((tg[i].y - s.look[i].y) * 160 - s.jv[i].y * (9 - 5 * j) - c.dv * 40 * j) * dt; s.look[i].addScaledVector(s.jv[i], dt); }
    else s.look[i].lerp(tg[i], Math.min(1, dt * (kd.dart ? 22 : 8)));
  }
  s.lo += (lo - s.lo) * e; s.glare += (glare - s.glare) * e; s.pupil += (pupil - s.pupil) * e; s.dizzy = (kd.daze ?? 'droop') === 'swirl' ? c.dizzy : 0;
  poseEyes(body, s); return glr;
}

/** lid: 0 wide open .. 1 shut. glare 0..1 slants the lids in. pupil = pupil size. dizzy > 0 spins the pupils round */
export function poseEyes(body: THREE.Object3D, s: EyeState) {
  const h = body.getObjectByName('calm')?.getObjectByName('eyes'); if (!h) return;
  h.children.forEach((e, i) => {
    const side = e.userData.side as number, R = e.userData.R as number, look = e.getObjectByName('look')!, tilt = e.getObjectByName('tilt')!, up = e.getObjectByName('up')!, lo = e.getObjectByName('lo')!;
    let lx = s.look[i].x, ly = s.look[i].y;
    if (s.dizzy > 0) { const a = s.t * 13 * (side || 1); lx = Math.cos(a) * 0.55 * s.dizzy; ly = Math.sin(a) * 0.55 * s.dizzy; }   // round and round, the two going opposite ways
    look.rotation.set(-THREE.MathUtils.clamp(ly, -0.8, 0.8), THREE.MathUtils.clamp(lx, -0.8, 0.8), 0);
    const p = look.getObjectByName('pupil') as THREE.Mesh; p.geometry = pupilG(0.5 * s.pupil);   // the cap grows across the white, always lying on it
    // upper lid: rotation.x -1.25 = tucked up out of the way, 0 = halfway down (smug), +1.5 = shut. Tucked right up it is
    // hidden, so a wide-open eye has no thin lid edge sitting over it
    up.rotation.x = -1.25 + s.lid[i] * 2.75; up.visible = s.lid[i] > 0.13 || s.glare > 0.2; tilt.rotation.z = side * 0.42 * s.glare;
    lo.rotation.x = 0.25 - s.lo * 0.8;
  });
}
