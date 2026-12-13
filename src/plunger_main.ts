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

const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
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
const vibrate = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };

(async () => {
  const [{ DAD_GLB }] = await Promise.all([import('./dad_glb'), Promise.race([Promise.all(["900 20px 'Nunito'", "800 20px 'Nunito'", "400 20px 'Alfa Slab One'", "400 20px 'Special Elite'"].map((f) => (document as any).fonts?.load(f).catch(() => 0))), new Promise((r) => setTimeout(r, 2500))])]);
  const dad = await CastHero.load(DAD_GLB);
  shrinkTextures(dad.root, 1024);   // Dad is a few hundred px tall on a phone: his 2048 skin was a big share of the graphics memory
  dad.showRockets = false; dad.root.remove(dad.flameLight);
  for (const [name, o] of Object.entries(dad.nodes)) if (/_(shades|lenses|nozzles|jets|flame_[LR])$/.test(name)) o.visible = false;
  const game = new RoadTrip({ renderer, env, audio, vibrate, done: () => game.start(dad) });
  onRestore = () => game.swapEnv(roomLight());
  await game.ready;   // the street art (or 9 s, whichever comes first)
  game.start(dad);
  document.getElementById('loading')?.remove();
  (window as any).__phone = { get p() { return game; } };
  let last = performance.now();
  const loop = (now: number) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; game.autoStep(); game.update(dt); game.render(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})();
