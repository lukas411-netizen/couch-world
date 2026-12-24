// The plunger game on its own page (Luke 2026-12-09: "separate it from the other dad game so that we don't have to load
// everything. We'll skip the living room stuff for now"). Only Dad, the sounds and the game: no living room, no climb.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/nunito/latin-900.css';
import '@fontsource/alfa-slab-one/latin-400.css';
import '@fontsource/special-elite/latin-400.css';
import '@fontsource/permanent-marker/latin-400.css';   // the masking-tape labels in the glovebox
import { CastHero } from './cast';
import { Audio } from './audio';
import { RoadTrip } from './road';
import { shrinkTextures } from './gltex';
import { DADBOB, WHO, CHARS, TINY, ONECAST } from './plunge';
import { DadFace, DAD_FACE, ONE_FACES } from './dadface';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
// adaptive sharpness (2026-12-14 polish): start at the sharpness this device last kept up with; if frames run slow for a few seconds, draw
// fewer dots (1.75 -> 1.4 -> 1.1). Never goes back up in a session; a fast phone never notices. ?dpr=1.75 pins it for tests
const DPR_PIN = +(new URLSearchParams(location.search).get('dpr') || 0);
const DPR_STEPS = [1.75, 1.4, 1.1], DPR_GAP = +(new URLSearchParams(location.search).get('dprgap') || 0.25);   // a frame longer than this is a hiccup (tab switch, loading), not slowness; tests raise it
let dprI = 0; try { dprI = Math.min(DPR_STEPS.length - 1, Math.max(0, +(localStorage.getItem('cw.road.dpr') || 0) | 0)); } catch { /* storage blocked */ }
const dprSet = () => renderer.setPixelRatio(Math.min(window.devicePixelRatio, DPR_PIN || DPR_STEPS[dprI]));
dprSet();
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const roomLight = () => new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const env = roomLight();
// iPhones can take the page's graphics away when memory runs short and hand them back a moment later. three.js re-uploads every
// picture by itself then (they are kept as canvases, see gltex.ts); the room light is rendered, so it is made again
let onRestore: (() => void) | null = null;
canvas.addEventListener('webglcontextrestored', () => { onRestore?.(); });
const size = () => renderer.setSize(window.innerWidth, window.innerHeight, false);
window.addEventListener('resize', size); size();
const audio = new Audio();
const vibrate = (ms: number) => { try { if (localStorage.getItem('cw.road.buzz') !== '0') navigator.vibrate?.(ms); } catch { /* not supported */ } };   // the pause menu's BUZZ switch

(async () => {
  const fonts = Promise.race([Promise.all(["900 20px 'Nunito'", "800 20px 'Nunito'", "400 20px 'Alfa Slab One'", "400 20px 'Special Elite'"].map((f) => (document as any).fonts?.load(f).catch(() => 0))), new Promise((r) => setTimeout(r, 2500))]);
  // Luke 2026-12-13 "i agree with bobblehead dad": the toy Dad (big head, tired eyes, bold checks, long arms for hanging) the Dad of this game since 2026-12-13 (?dad=old = the first one).
  // The first Dad (6 MB) only downloads when he is the one asked for, or the toy can't be had (2026-12-14: every phone was pulling him for nothing)
  const bobUrl = DADBOB ? fetch('./plunge/' + (CHARS.find((c) => c.id === WHO)?.file ?? 'dadbob2.glb')).then(async (r) => { if (!r.ok) throw new Error('dadbob2 ' + r.status); const u8 = new Uint8Array(await r.arrayBuffer()); let b = ''; for (let i = 0; i < u8.length; i += 0x8000) b += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return 'data:model/gltf-binary;base64,' + btoa(b); }).catch(() => null) : Promise.resolve(null);
  const [got] = await Promise.all([bobUrl, fonts]);
  const bob = !!got, dadUrl = got ?? (await import('./dad_glb')).DAD_GLB;
  const dad = await CastHero.load(dadUrl);
  if (bob) { dad.limiter = null; dad.shoulders = null; dad.root.traverse((o: any) => { if (o.isMesh && o.material?.isMeshStandardMaterial) { o.material.color.setScalar(ONECAST ? 1 : !TINY ? 0.8 : 0.92); o.material.roughness = ONECAST ? (CHARS.find((c) => c.id === WHO)?.rough ?? 0.3) : !TINY ? 0.42 : 0.6; o.material.metalness = 0; } }); }   // a toy: his arms arch round his big head, which a person's joints would not allow
  if (bob && !TINY) { const k = +(new URLSearchParams(location.search).get('arm') || CHARS.find((c) => c.id === WHO)?.arm || 1); if (k !== 1) for (const n of ['UpperArm_L', 'UpperArm_R']) dad.nodes[n]?.scale.setScalar(k); }   // ONE LOOK cast: big heads need toy-long arms so both fists reach the stick above the head, like Dad's
  if (bob && TINY) { const k = +(new URLSearchParams(location.search).get('arm') || 1.6); for (const n of ['UpperArm_L', 'UpperArm_R']) dad.nodes[n]?.scale.setScalar(k); }   // tiny-body bobbleheads: toy-long arms like Dad's, so both fists reach the stick over the big head
  const face = bob && dad.nodes.Head && (ONECAST ? ONE_FACES[WHO] : WHO === 'dad') ? new DadFace(dad.nodes.Head, ONECAST ? ONE_FACES[WHO] : DAD_FACE) : null;   // his eyes, brows and mouth move (dadbob2.glb has the painted brows and mouth taken off)
  shrinkTextures(dad.root, 1024);   // Dad is a few hundred px tall on a phone: his 2048 skin was a big share of the graphics memory
  dad.showRockets = false; dad.root.remove(dad.flameLight);
  for (const [name, o] of Object.entries(dad.nodes)) if (/_(shades|lenses|nozzles|jets|flame_[LR])$/.test(name)) o.visible = false;
  const game = new RoadTrip({ renderer, env, audio, vibrate, done: () => game.start(dad) });
  game.face = face;
  onRestore = () => game.swapEnv(roomLight());
  await game.ready;   // the street art (or 9 s, whichever comes first)
  game.start(dad);
  document.getElementById('loading')?.remove();
  (window as any).__phone = { get p() { return game; } };
  let last = performance.now();
  let slowT = 0, fastT = 0;
  const loop = (now: number) => {
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; game.autoStep(); game.update(dt); game.render(); requestAnimationFrame(loop);
    if (!DPR_PIN && raw < DPR_GAP && !document.hidden && !game.paused && dprI < DPR_STEPS.length - 1) {   // under ~40 fps for 3 s of play: one step less sharp
      if (raw > 1 / 40) slowT += raw; else fastT += raw;
      if (slowT + fastT > 4) { if (slowT > 3) { dprI++; dprSet(); size(); try { localStorage.setItem('cw.road.dpr', String(dprI)); } catch { /* blocked */ } } slowT = 0; fastT = 0; }
    }
  };
  requestAnimationFrame(loop);
})();
