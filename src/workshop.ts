// Bob's Workshop: a viewer for looking at Bob, trying colours, posing him,
// and checking how he reads at phone size. This is the tool we use to approve
// each new version of the model before it goes in the game.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import BOB_GLB from './bob_glb';
import { Bob, Pose } from './bob';
import { ALL_PALETTES, SKINS } from './palettes';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const bgs: Record<string, number> = { studio: 0x2a2f3a, sky: 0x8fdcff, dark: 0x0b0b12, pink: 0xff9fd0 };
scene.background = new THREE.Color(bgs.studio);

const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 100);
camera.position.set(1.6, 1.2, 3.2);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.8, 0);
controls.enableDamping = true;

scene.add(new THREE.HemisphereLight(0xcdeeff, 0x332244, 1.2));
const key = new THREE.DirectionalLight(0xfff1d6, 3);
key.position.set(3, 5, 4);
const fill = new THREE.DirectionalLight(0x7fe3ff, 1.6);
fill.position.set(-4, 2, -3);
const back = new THREE.DirectionalLight(0xff8ad0, 1.8);
back.position.set(0, 3, -6);
scene.add(key, fill, back);

const grid = new THREE.GridHelper(6, 24, 0x667, 0x445);
(grid.material as THREE.Material).transparent = true;
(grid.material as THREE.Material).opacity = 0.5;
scene.add(grid);

const $ = (id: string) => document.getElementById(id)!;
let bob!: Bob;
let wire = false;
let turntable = true;
let pose: Pose | 'flip' = 'idle';
let t = 0;

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== w || canvas.height !== h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
}

function buildPalettes() {
  const grid = $('palettes');
  const ten = new Set(SKINS.map((s) => s.id));
  for (const [id, p] of Object.entries(ALL_PALETTES)) {
    const b = document.createElement('button');
    b.className = 'sw' + (ten.has(id) ? ' ten' : '');
    b.title = `${id} — ${p.label}${ten.has(id) ? ' (in the game)' : ''}`;
    b.style.setProperty('--a', p.shell[0]);
    b.style.setProperty('--b', (p.pod ?? p.shell)[0]);
    b.style.setProperty('--j', p.joint[0]);
    b.style.setProperty('--g', p.glow[0]);
    b.onclick = () => {
      bob.setPalette(id);
      $('pname').textContent = `${id} · ${p.label}`;
      document.querySelectorAll('.sw').forEach((e) => e.classList.remove('on'));
      b.classList.add('on');
    };
    grid.appendChild(b);
  }
}

function applyPose(dt: number) {
  switch (pose) {
    case 'idle': bob.play('idle', 0.2); bob.thrust = 0; bob.spin = 0; break;
    case 'crouch': bob.play('crouch', 0.1); bob.thrust = 0; break;
    case 'boost': bob.play('boost', 0.1); bob.thrust = 1.1; break;
    case 'fall': bob.play('fall', 0.2); bob.thrust = 0; break;
    case 'land': bob.play('land', 0.1); bob.thrust = 0; break;
    case 'wave': bob.play('wave', 0.2); bob.thrust = 0; break;
    case 'flip': if (!bob.busy('flip')) { bob.actions['flip']?.reset(); bob.pose = 'idle'; bob.play('flip', 0.05); } bob.thrust = 0; break;
    case 'cheer': bob.play('cheer', 0.2); bob.thrust = 0; break;
  }
}

(async () => {
  bob = await Bob.load(BOB_GLB);
  scene.add(bob.root);
  bob.setPalette('emerald');
  $('loading').remove();
  buildPalettes();

  $('wire').onclick = () => {
    wire = !wire;
    bob.model.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => ((x as any).wireframe = wire)); });
  };
  $('turn').onclick = () => { turntable = !turntable; };
  $('rockets').onclick = () => { bob.showRockets = !bob.showRockets; };
  $('phone').onclick = () => { document.body.classList.toggle('phone'); resize(); };
  for (const p of ['idle', 'crouch', 'boost', 'fall', 'land', 'wave', 'flip', 'cheer']) {
    $('p_' + p).onclick = () => {
      pose = p as Pose | 'flip';
      document.querySelectorAll('.pose').forEach((e) => e.classList.remove('on'));
      $('p_' + p).classList.add('on');
      if (p === 'land') bob.kick(8);
      if (p === 'boost') bob.kick(-6);
    };
  }
  for (const b of ['bg_studio', 'bg_sky', 'bg_dark', 'bg_pink']) {
    $(b).onclick = () => { scene.background = new THREE.Color(bgs[b.slice(3)]); };
  }
  $('shot').onclick = () => {
    renderer.render(scene, camera);
    const a = document.createElement('a');
    a.download = 'bob.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
  };
  const info = $('info');
  let tris = 0, meshes = 0;
  bob.model.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry.index) { tris += m.geometry.index.count / 3; meshes++; } });
  info.textContent = `${Math.round(tris).toLocaleString()} triangles · ${meshes} meshes · ${Object.keys(bob.nodes).length} named parts`;

  let last = performance.now();
  (function loop(now: number) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    resize();
    applyPose(dt);
    if (turntable) bob.twirl += dt * 0.6;
    bob.update(dt);
    controls.update();
    renderer.render(scene, camera);
  })(performance.now());
})();
