import './boot';   // first: who the two kids are, and the player's words for them (ship round 6b)
import { APP, onBack, onSleep } from './app';
import * as THREE from 'three';
import { kids as madeKids, kidsMade, setPlaying, STORE } from './kids';
import { applyLook, meetBodies } from './look';
import { IntroPlayer, markIntroSeen, introSeen } from './intro';
import { FAMILY_INTRO, makeFamilyIntro } from './intro_family';
import { COUCH_INTRO, makeCouchIntro } from './intro_couch';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Scenery } from './scenery';
import type { Bob } from './bob';   // loaded on demand: the standalone never draws Bob (saves 1.6 MB)
import { Kid, KEIRA, MILA, makeOwl } from './kid';
import { Pug } from './pug';
import { skyStops, lookAt, wallTex, MOTES, WALL_TILE, type Pat } from './looks';
import { LANDMARKS, dropLandmark, makeShafts } from './landmarks';
import { CAST_SCALE, CastHero } from './cast';

// The birthday edition (keira.html) plays as Keira or Mila instead of Bob.
const BDAY = document.body.dataset.edition === 'bday';
import { Audio, SFX } from './audio';
import { Particles, makeSky, makeStars, makeCloud, popText, WEIRD_STAGES, cloudMat } from './fx';
import { WeirdScenery } from './weird';
import { makeCouchWall, makeFurniture, FINDS, zoneAt, ZONES, SPECIAL, PLAT_STYLE, SPRING_HALF, SEATS } from './couch';
const FIND_NAMES: Record<string, string> = Object.fromEntries(FINDS.map((f) => [f.id, f.name]));
import { Gaze } from './eye';
import { Book, ENTRIES as BOOK_ENTRIES, bookId } from './book';
const BOOK_TOTAL = BOOK_ENTRIES.length;
import { seeded, daySeed, checkIn, finish as finishDaily, streakNow, loadDaily, today as dayKey } from './daily';
import { makeBrickMan } from './lost';
import { LIFE, LIFE_WORD, LIFE_EVERY, makeLife, lifeBoxes } from './life';
import { TUNE } from './tuning';
import { makeCrumb } from './lost';
import { standOut } from './world';
import { Level, Platform, PLAT_H, CATCH, Hazard, Power, Bolt, setWeirdPlatforms, makePeeper, makeMoth, makeSnapper, makeLantern, makePower, makePlatform, makePenny, SNAP_CYCLE, SNAP_OPEN } from './world';
import * as clash from './clash';
import { SOLO, boxAdd, boxLoad, FAMILY, unlocked, FLOORS, floorAt, goalsLoad, goalsStore, goalsDone, settingsLoad, settingsStore, GEORGE_M, MOM_M, REMOTE_M, JOIN_M, oldPlayer, DAD_ONLY } from './solo';
import type { GoalKind, Member } from './solo';
import * as meta from './meta';
import * as pull from './pull';
import { makeRewards, type Rewards } from './family';
import * as E from './entry';
import { makeRoom, loadCouch, makeCan, hipHeight, snapFaces, SEAT_Y, SPOT, CRACK, COUCH_HALF, DAD_SIT, MOM_SIT, ARM_X, SEAT_FRONT } from './family';
import type { Room } from './family';
import { popWrap, quarterLean, pressSlipper, zipTo } from './newthings';
import { makeHand } from './hand';
import * as spot from './spot';
import * as banter from './banter';
import { popKernel, SPOON_HOLD, spoonDip, COMB_STEP, Comb, homeThing, HOME_KINDS, HomeKind, makeSockWorm, makeLolly, makeBall, makeTeeth, makeComb, makeKeys, makeThing } from './stuff';
import { SKINS, ALL_PALETTES } from './palettes';
import { load as loadSave, store, K, STAGE } from './save';
import { fontsReady } from './fonts';
import { BossFight, makeArena, bossCss } from './boss';
import { CheeseFight } from './boss2';
import { DonFight, preloadDon } from './boss3';
import { kit, missing } from './levelkit';
import { Flood } from './flood';
import * as LVL from './levels';
import { Minis, MINI_WORD, preloadMinis, miniOrder } from './minis';
import { makeLevelsUi, type LevelsUi } from './levelsui';
import { makeTruck } from './truck';
import { makeCheese } from './cheese';
import { makeKnife } from './knife';
import * as PK from './pickups';
import { buttonPicURL } from './coins';
import { Flap } from './flap';
import { Plunge } from './plunge';
import { PhonePlunge } from './phone';
import { HoneyDo, showCard as honeyCard, hideCard as honeyCardOff, homeTalk as honeyTalk, noteButton as honeyNote, paintNote as honeyPaint } from './honeydo';
if (SOLO) document.documentElement.style.setProperty('--btn-img', `url(${buttonPicURL()})`);   // every flat button on the page = the 3D one's picture

// ---------------------------------------------------------------- tuning
const G = 32;            // gravity
const BOUNCE = 15.5;     // normal bounce speed  (apex ≈ 3.75 up)
const BOOST = 12.5;      // rocket boost kick    (≈ +2.4 up)
const PERFECT_BONUS = 2.5;
const SPRING = 26;       // spring pad
const BUNNY = 31;        // a dust bunny: springier than a spring (apex about 15 up)
const POP = 18.6;        // a popcorn kernel going off under her
const FLING = 24.5;      // the spoon catapult (apex about 9.4 up)
// Fork and spoon launches (Luke 2026-12-01: "shoot you a bit higher and a little diagonal and send you flailing a bit").
// Tune here. up: how much more the fork's tip adds to a normal bounce (was 0.32). side: sideways speed the launch adds,
// which then dies away at `fade` per second (steering still works on top of it). spoon: extra up speed on the fling.
const LAUNCH = { forkUp: 0.5, forkSide: 4.6, spoonUp: 2.2, spoonSide: 3.6, fade: 2.0,
  footrest: 25, bandUp: 0.45, quarterSide: 4.2, batterySide: 3.8 };   // round 4's new things
let shove = 0;           // sideways push left over from a launch
// round 6, feel: a few hundredths of a second of stillness when something is hit (hitStop), the camera easing back on a
// big launch (punch, in degrees of lens) and a short trail of sparks behind whoever was launched (trailT)
let hitStop = 0, punch = 0, trailT = 0;
function launchFx(k = 1) { punch = Math.max(punch, 4.5 * k); trailT = 0.75; }
const COMB_RUN = 9;      // how fast she runs up the comb's teeth
const STEER_MAX = 10;
/** degrees of lean past the 2 degree rest zone that give full speed sideways. Was 14 (16 degrees in all); playthrough round 1 made it 8
 *  (about 10 degrees), because Keira, used to Doodle Jump, found side to side too slow on the phone */
const TILT_FULL = 8;
const DIVE_TIME = BDAY ? 2.7 : 2.1;   // the "into the screen" super jump (Couch World: the warm breath, rare and giant)
const DIVE_RISE = BDAY ? 40 : 26;
const MAGNET_TIME = 8;
const RUSH_TIME = 2.6;  // being carried: a rocket in Jet Set Go, a lost thing going home in Couch World
const RUSH_SPEED = 20;
const HOME_TIME = 1.6;  // how long a lost thing going home carries her (about 64 m)
const HEAR_M = 8;        // a hassle is heard from this many metres above the top of the screen
const METERS = 2;        // world units → displayed metres

// ---------------------------------------------------------------- renderer & scene
const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

// Play camera: pulled well back (Doodle Jump style), narrow lens so it looks flat and calm.
const FOV = 42, CAM_DIST = 23.5;
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 600);
// inside the couch the 'sky' is just the dim haze between the cushions; it sets the fog colour
const COUCH_STAGES = [
  { h: 0,    top: '#2a1a26', mid: '#3a2632', bot: '#4a3020' },
  { h: 300,  top: '#1e1222', mid: '#2e1c30', bot: '#2a2030' },
  { h: 700,  top: '#120a16', mid: '#1e1222', bot: '#2a1424' },
  { h: 1200, top: '#06030a', mid: '#0e0812', bot: '#180a14' },
];
void WEIRD_STAGES;
const sky = makeSky(SOLO ? skyStops() : BDAY ? COUCH_STAGES : undefined);
scene.add(sky.mesh);
const stars = makeStars();
scene.add(stars);
if (BDAY) stars.visible = false;
const couchWall = BDAY ? makeCouchWall() : null;
if (couchWall) scene.add(couchWall.wall);

const hemi = new THREE.HemisphereLight(0xe4f0ff, 0xf2e6e0, 1.3);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
sun.position.set(4, 8, 9);
scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight(0xdbeeff, 1.1);
rim.position.set(-6, 3, -6);
scene.add(rim, rim.target);
for (const l of [hemi, sun, rim]) l.layers.enableAll();

// The players draw in a second pass over everything else, so platforms, enemies and
// scenery never hide them (they used to slip behind tiles mid-jump).
const HERO_LAYER = 1;
function onHeroLayer(o: THREE.Object3D) {
  o.traverse((c) => { if ((c as THREE.Light).isLight) c.layers.enableAll(); else c.layers.set(HERO_LAYER); });
}
function draw() {
  camera.layers.set(0);
  renderer.render(scene, camera);
  const bg = scene.background; scene.background = null;
  renderer.autoClear = false;
  renderer.clearDepth();
  camera.layers.set(HERO_LAYER);
  renderer.render(scene, camera);
  renderer.autoClear = true; scene.background = bg;
  camera.layers.set(0);
}

// glow: anything bright (rocket flames, jelly cores, stars, trims) blooms
const useBloom = new URLSearchParams(location.search).has('bloom'); // off: washed the scene out; revisit with selective bloom
const composer = new EffectComposer(renderer);
// the Studio's idea board asks for a photo of the game as it is right now
// the Studio's "tap it in the game": what is under this point of the screen (-1..1 each way)? A few rays close together, so a near miss still counts.
(window as any).__pick = (nx: number, ny: number): { kind: string; id: string } | null => {
  const rc = new THREE.Raycaster(); rc.layers.enableAll(); const best: Record<string, number> = {}, what: Record<string, { kind: string; id: string }> = {};
  for (const [dx, dy] of [[0, 0], [0.04, 0], [-0.04, 0], [0, 0.03], [0, -0.03], [0.08, 0], [-0.08, 0], [0, 0.06], [0, -0.06]]) {
    rc.setFromCamera(new THREE.Vector2(nx + dx, ny + dy), camera);
    for (const hit of rc.intersectObjects(scene.children, true)) {
      let o: THREE.Object3D | null = hit.object, vis = true; for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) vis = false; if (!vis) continue;
      while (o && !o.userData?.studio) o = o.parent; if (!o) continue;
      const s = o.userData.studio as { kind: string; id: string }, k = s.kind + ':' + s.id; best[k] = (best[k] ?? 0) + (dx === 0 && dy === 0 ? 3 : 1); what[k] = s; break;
    }
  }
  const top = Object.entries(best).sort((a, b) => b[1] - a[1])[0]; return top ? what[top[0]] : null;
};
(window as any).__snap = () => { if (useBloom) composer.render(); else draw(); return canvas.toDataURL('image/jpeg', 0.9); };
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.3, 1.6);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const scenery = BDAY ? new WeirdScenery(scene) : new Scenery(scene);
if (BDAY) {
  // Up to No Good: moonlight, cool fog, dim violet clouds, stone platforms, mysterious music
  // inside the couch: warm lamplight leaking down through the cushions, a cool eerie rim
  hemi.color.set(0xe8c8b0); hemi.groundColor.set(0x2a1828); hemi.intensity = 1.2;
  sun.color.set(0xffd2a0); sun.intensity = 2.3;
  rim.color.set(0x7fd6c4); rim.intensity = 1.3;
  scene.fog = SOLO ? new THREE.Fog(0x3a2632, 27, 62) : new THREE.Fog(0x3a2632, 24, 80);   // standalone: the far things sink into the haze
  cloudMat.color.set(0x52546e); cloudMat.sheenColor.set(0x9fb0d8); cloudMat.emissive.set(0x1c2244); cloudMat.emissiveIntensity = 0.35;
  setWeirdPlatforms();
}

const particles = new Particles();
scene.add(particles.mesh);

const audio = new Audio();
if (BDAY) audio.style = 'weird';
const save = loadSave();
const params = new URLSearchParams(location.search);
if (params.has('bolts')) { save.bolts = Math.max(save.bolts, parseInt(params.get('bolts')!) || 0); store(save); }
const autopilot = params.has('autopilot'); const APX = { off: false }; (window as any).__apOff = (v = true) => { APX.off = v; };
audio.muted = save.muted;

// ---------------------------------------------------------------- DOM
const $ = (id: string) => document.getElementById(id)!;
const ui = {
  loading: $('loading'), title: $('title'), menu: $('menu'), hud: $('hud'), over: $('over'),
  skins: $('skins'), pops: $('pops'), flash: $('flash'), pause: $('paused'),
  height: $('height'), hudBolts: $('hudBolts'), boostPip: $('boostPip'), wallet: $('walletN'),
  overScore: $('overScore'), overBest: $('overBest'), overBolts: $('overBolts'), newBest: $('newBest'),
  skinGrid: $('skinGrid'), skinName: $('skinName'), skinAction: $('skinAction') as HTMLButtonElement,
  skinBuy: $('skinBuy') as HTMLButtonElement, toast: $('toast'), soundBtn: $('soundBtn'), hint: $('hint'),
};

// ---------------------------------------------------------------- world objects
type Hero = Bob | Kid | Pug | CastHero;
type Buddy = Kid | Pug | CastHero;
let bob!: Hero;
let kids: Buddy[] = [];        // the playable pair: Keira and Mila
let pug!: Buddy;               // George, now a companion you adopt in the house
// Keira left, Mila right; a companion naps or perches in front
// CONTACT (Luke 2026-12-06, floating "at the root"): how deep Dad's seat sits into a cushion and his soles into a floor. Scenes
// say what he rests on; cast.ts contact() measures his skin and moves him onto it every frame. CONTACT keeps the last moves for tests.
const SEAT_SINK = 0.115, FEET_SINK = +(params.get('feetsink') ?? 0); const CONTACT = { room: 0, boss: 0 };
const ROOM_Y = -200;            // the standalone's living room sits far below the climb, out of sight of it
const TITLE_X = SOLO ? [SPOT.kids[0].x, SPOT.kids[1].x] : [-0.5, 0.55];
const TITLE_Z = SOLO ? [SPOT.kids[0].z, SPOT.kids[1].z] : [0, 0];
const TITLE_Y = SOLO ? [ROOM_Y + SEAT_Y, ROOM_Y + SEAT_Y] : [0, 0];
let room: Room | null = null;   // the living room and the couch (standalone only)
let inRoom = false;             // the title is the family on the couch; a run is inside it
let faces: string[] = [];       // a snapshot of each of the family, for the picker
const hipH: number[] = [];      // how high each one's hips are when standing
/** whoever is playing, as the standalone's family member (the family's own game: the two girls, same feel for both) */
const me = (): Member => {
  const f = FAMILY[SOLO ? Math.max(0, kids.indexOf(bob as Buddy)) : 0], base = perked[f.id] ?? f;
  if (!SOLO || FEEL.id === 'now') return base;
  let c = feelMade.get(base);   // round 21: the feel picked on the pause card, on top of whoever is playing
  if (!c || c.f !== FEEL) { c = { f: FEEL, m: { ...base, steer: base.steer * FEEL.steer, grip: base.grip * FEEL.grip, bounce: base.bounce * FEEL.bounce } }; feelMade.set(base, c); }
  return c.m;
};
// round 5: what this climb has going for it (worked out when it starts): jar perks, upgrades bought with pennies
let perked: Partial<Record<string, Member>> = {};
const run = { bounce: 1, catches: 0, magnetT: 8, magnetR: 5, kickPay: 5, sockPay: 0, launch: 19, base: 0, startM: 0, goalPay: 0, extra: 1, jars: new Set<string>() };
let halfStart = 0;   // a start at the halfway mark, bought on the ticket (Luke 2026-12-07)
function setupRun(startM: number) {
  fbClear(); garbSaid = false; kickSaid = false;
  const full = meta.jarsFull(), has = (id: string) => full.has(id);
  perked = {};
  for (const f of FAMILY) {
    const c = { ...f };
    if (f.id === 'dad' && has('flannel')) c.reach += 0.7;
    if (f.id === 'mom' && has('hair')) c.fall = 0.5;
    if (f.id === 'lulu' && has('pony')) { c.steer += 1.5; c.grip += 4; }
    if (f.id === 'iris' && has('drawing')) c.reach += 0.45;
    perked[f.id] = c;
  }
  run.jars = full;
  run.bounce = 1 + 0.025 * meta.upLevel('spring');
  run.catches = SOLO ? 0 : meta.upLevel('catch') + (has('cake') ? 1 : 0);   // round 12: no pillow saves in Couch World (Luke)
  run.magnetT = MAGNET_TIME + 3 * meta.upLevel('magnet'); run.magnetR = 5 + 0.7 * meta.upLevel('magnet');
  run.kickPay = SOLO ? (has('mouse') ? 1 : 0) : has('mouse') ? 10 : 5; run.sockPay = has('puppet') ? 5 : 0;   // round 11: a kick is not a pay day any more
  run.launch = has('castle') ? 23.5 : 19;
  run.extra = has('glasses') ? 1.1 : 1;
  run.startM = startM; run.base = startM / METERS; run.goalPay = 0;
  level.findRate = has('bed') ? 1.35 : 1; level.silverRate = has('game') ? 1.6 : 1; level.magnetRate = has('band') ? 1.8 : 1;
}
const meId = () => (SOLO ? me().id : isMila() ? 'lulu' : 'iris');
const PUG_TITLE = new THREE.Vector3(-0.02, 0.04, 0.42);
// Companions come from the house (kmhouse.v1.companion); ?companion= overrides for testing
type CompanionId = 'george' | 'owl' | null;
function readCompanion(): CompanionId {
  const q = new URLSearchParams(location.search).get('companion');
  if (q === 'george' || q === 'owl') return q;
  if (q === 'none') return null;
  try { const h = JSON.parse(localStorage.getItem(K('kmhouse.v1')) || 'null'); if (h && (h.companion === 'george' || h.companion === 'owl')) return h.companion; } catch { /* no house save */ }
  return null;
}
let companion: CompanionId = null;
let pugCharge = 1;                          // George's ground pound, once per landing
const owlFetch = { target: null as null | Bolt, cd: 1 };
const FROM_HOUSE = !SOLO && new URLSearchParams(location.search).get('from') === 'house';
// Ship round 6c (S11): sound and music are switched in ONE place, the Settings page of the house notebook. Coming from the
// house, Couch World follows those two switches and shows no speaker button of its own. Opened on its own it keeps the button.
if (FROM_HOUSE) {
  try { audio.sfxOff = localStorage.getItem('kmhouse.sound.off') === '1'; audio.musicOff = localStorage.getItem('kmhouse.music.off') === '1'; } catch { /* private mode */ }
  audio.muted = false; ui.soundBtn.style.display = 'none';   // the saved speaker setting is left exactly as it was, for when the game is opened on its own
}
// the way home. A test copy of the house can name itself (a plain relative folder only); otherwise it is the real house
const HOUSE_URL = (() => { const b = new URLSearchParams(location.search).get('back') || ''; return /^\.\.?\/[\w-]+\/$/.test(b) ? b : STORE ? (import.meta as any).env?.VITE_HOUSE || '../store-next/' : STAGE ? '../house-next/' : 'house/'; })();
// a store game has no kids until the maker in the house has been through: nobody to play here yet, so go there
if (STORE && BDAY && !kidsMade()) location.replace(HOUSE_URL);
const owl = makeOwl();
const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.95, 32, 20),
  new THREE.MeshPhysicalMaterial({ color: 0xff7fc8, transparent: true, opacity: 0.35, roughness: 0.05, clearcoat: 1, depthWrite: false }));
bubble.visible = false;
const spellRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 48),
  new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
let spellT = 0;
const isMila = () => BDAY && bob === kids[1];
let airMove = 1;             // George's extra hop, Mom's lift, Dad's cannonball: once per jump
const isKeira = () => BDAY && bob === kids[0];
let zzzT = 0;
// (left from the tag-team days: each girl once had her own boost charge; nothing shows them now)
const MAX_CHARGES = [1, 2];
const charges = [1, 2];
let swapCD = 0;
let landT = 9, landTop = 0, landD = 0;   // a beat of contact with the cushion before she springs off (drawn, not simulated)
let pound = false;          // George's ground pound is underway
// Held for a moment by one of the lost things: sitting in the spoon's bowl before it flings, or running up the comb.
let hold: null | { kind: 'spoon'; t: number; p: Platform } | { kind: 'comb'; t: number; c: Comb; n: number } = null;
let justLanded = false;     // she touched down this very step
let gum = false, stuck = 0; // the fuzzy lollipop: a weak next bounce, and slow feet for a moment
let chan = 4;               // what the old remote is showing
let met = new Set<string>();   // lost things already noted in the Book this run
// A lost thing going home, while she is hanging on to it (and for a moment after, as it carries on without her).
const rides = {} as Record<HomeKind, THREE.Group>;
const ride = { m: null as THREE.Group | null, free: false, vy: 0 };
const handA = new THREE.Vector3(), handB = new THREE.Vector3();
function startRide(kind: HomeKind) {
  if (ride.m) ride.m.visible = false;
  const m = rides[kind]; if (!m) return;
  ride.m = m; ride.free = false; m.visible = true; m.rotation.set(0, 0, 0); m.scale.setScalar(0.62); m.position.set(B.x, B.y + 1.9, 0.05);
}
function endRide() { if (ride.m && !ride.free) { ride.free = true; ride.vy = RUSH_SPEED + 3; } }
function stopRide() { if (ride.m) ride.m.visible = false; ride.m = null; for (const k of kids) (k as any).hang = 0; }
function updateRide(dt: number) {
  const m = ride.m; if (!m) return;
  if (ride.free) {
    // she has let go: it carries on up and out of sight. Somebody is waiting for it.
    ride.vy += 26 * dt; m.position.y += ride.vy * dt; m.rotation.z += dt * 0.5 * Math.sign(m.rotation.z || 1);
    if (m.position.y > camY + halfH + 4) { m.visible = false; ride.m = null; }
    return;
  }
  let hx = B.x, hy = B.y + (meId() === 'george' ? 1.2 : 1.95);
  const nd = (bob as any).nodes as Record<string, THREE.Object3D> | undefined;
  if (nd?.Hand_L && nd?.Hand_R) { bob.root.updateMatrixWorld(true); nd.Hand_L.getWorldPosition(handA); nd.Hand_R.getWorldPosition(handB); hx = (handA.x + handB.x) / 2; hy = (handA.y + handB.y) / 2 + 0.07; }
  m.scale.setScalar(Math.min(1.3, m.scale.x + dt * 6));
  m.position.set(hx, hy, B.z + 0.05);
  m.rotation.z = -bob.lean * 0.2 + Math.sin(time * 4.1) * 0.05;
  m.rotation.y = Math.sin(time * 2.3) * 0.25;
}
// The power move: a tap throws it (Keira's spin kick, Mila's flying punch). Anything inside its
// reach while it is out is knocked flying, from any side.
const KICK_CD = 0.34, KICK_R = 1.7;
let kickFoot: null | { x: number; y: number } = null;   // round 25: the little kick only reaches round his foot (offset from his feet)
let kickR = KICK_R;        // how far this player's move reaches (the standalone's family each have their own)   // KICK_CD is only the length of the move itself: no waiting between kicks
let kickCD = 0, kickT = 0, kickHits = 0;
// Close call combo: skim past creatures without touching them to build a penny multiplier
let combo = 0, comboT = 0, bestCombo = 0;
const COMBO_TIME = 3.5;
const mult = () => (BDAY && !SOLO ? 1 + combo : 1);   // the standalone has no combo (Luke 2026-12-01)
// ---- ROUND 14: FLOOR SCENES. First these were pit stops (a little bubble mid-climb); Luke 2026-12-02: "not liking the pit
// stop, kind of disruptive. Every time you clear a floor maybe a fade in to a scene, more of a close up like the living
// room scene but in the game. Really make it fun." So: on the first plain seat of each new floor the screen fades, and comes
// back close on whoever is climbing, sat down, with the family shouting down the crack. A tap moves it on; it fades back.
type FsLine = [string, string];
let pit: null | { t: number; x: number; top: number; i: number; lines: FsLine[]; li: number; lt: number; ld: number; cut: boolean; out: number; isNew: boolean; side: number; nap: number; woke: boolean; zN: number; dream: boolean; first?: boolean; ring?: number } = null;
// ---- ROUND 17: REST STOPS (Luke: "instead of a cut scene he lands on a platform and stops bouncing. the camera zooms in on
// him.. just a little rest.. maybe he takes a nap zzzzz.. then he's gotta do or say something funny and off he goes, cam
// zooms out... there should be a point to it" -> "a pit stop being good for one restart at that position, just one").
// Every 500 m the next plain seat is a rest stop: he sits, nods off, wakes with a snort, the family has its say (the old
// floor banter, Luke: "I like some of the old pit stop banter too, the one about the cracker"), and he is off again. No
// fade, no bars: the climb just holds its breath. That seat is then held as ONE restart: the next fall wakes him up on it.
const REST_EVERY = Math.max(20, Number(params.get('rest')) || 500), NAP = 2.9;
let restNext = REST_EVERY, cp: null | { x: number; y: number; w: number } = null, rst: null | { t: number; done: boolean } = null, pitZoom = 0;
const pitCam = { x: 0, top: 0 };
let cpEl: HTMLElement | null = null;
function cpChip() {
  if (!cpEl) { cpEl = document.createElement('div'); cpEl.id = 'cpChip'; cpEl.setAttribute('aria-label', 'One restart from your rest stop'); cpEl.innerHTML = '<svg viewBox="0 0 44 30" aria-hidden="true"><path d="M4 22c0-7 5-10 18-10s18 3 18 10c0 4-5 5-18 5S4 26 4 22z" fill="#fbf6ea" stroke="#3a2a1c" stroke-width="2.2"/><path d="M26 3h7l-7 7h7M14 6h5l-5 5h5" fill="none" stroke="#3a2a1c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; document.body.appendChild(cpEl); }
  cpEl.classList.toggle('on', !!cp && state === 'play');
}
let pitDue = false, pitFloor = 0, pitSeen = new Set<number>();
const FS = { root: null as HTMLElement | null, black: null as unknown as HTMLElement, title: null as unknown as HTMLElement, up: null as unknown as HTMLElement, me: null as unknown as HTMLElement, tag: null as unknown as HTMLElement };
function fsDom() {
  if (FS.root) return;
  const r = document.createElement('div'); r.id = 'fsc';
  r.innerHTML = '<div class="fs-black"></div><div class="fs-bar top"><div class="fs-title"></div></div><div class="fs-bar bot"><span>tap</span></div><div class="fs-up"><b></b><span></span></div><div class="fs-me"></div><div class="fs-new">NEW QUOTE</div>';
  document.body.appendChild(r); FS.root = r;
  FS.black = r.querySelector('.fs-black')!; FS.title = r.querySelector('.fs-title')!; FS.up = r.querySelector('.fs-up')!; FS.me = r.querySelector('.fs-me')!; FS.tag = r.querySelector('.fs-new')!;
}
function pitReset() { pit = null; pitDue = false; pitSeen = new Set(); if (FS.root) FS.root.className = ''; cp = null; rst = null; pitZoom = 0; restNext = (Math.floor(run.startM / REST_EVERY) + 1) * REST_EVERY; cpChip(); }
function pitLines(): { id: string; lines: FsLine[] } {
  const id = meId() as 'dad' | 'mom' | 'iris' | 'lulu', heard = banter.heardLoad();
  // Dad, the first time he sits in a floor: that floor's own scene. After that (and for the others) one line of their own
  // round 17: rest stops come every 500 m, not every floor, so the scene is the lowest floor's he has not heard yet
  const RL = LK().restLines;   // a level with its own rest lines uses only those (level 1's floor scenes talk about couches)
  if (id === 'dad' && RL) { const fresh = RL.map((t, i) => i).filter((i) => !heard.has(`p-l${LV.n}-${i}`)), i = fresh.length ? fresh[Math.floor(Math.random() * fresh.length)] : Math.floor(Math.random() * RL.length); return { id: `p-l${LV.n}-${i}`, lines: [['dad', RL[i]]] }; }
  if (id === 'dad') for (let f = 1; f <= pitFloor; f++) { const sc = banter.FLOOR_SCENES[f]; if (sc && !heard.has('f-' + f)) return { id: 'f-' + f, lines: sc as FsLine[] }; }
  const ls = banter.PIT[id] ?? banter.PIT.dad;
  const fresh = ls.map((t, i) => i).filter((i) => !heard.has(`p-${id}-${i}`));
  const i = fresh.length ? fresh[Math.floor(Math.random() * fresh.length)] : Math.floor(Math.random() * ls.length);
  return { id: `p-${id}-${i}`, lines: [[id, ls[i]]] };
}
const FS_IN = 0.2, FS_UP = 0.42, PIT_Z = +(new URLSearchParams(location.search).get('pitz') ?? 0.3);
const DREAM: Record<string, string[]> = {
  dad: ['I dreamt I fell.', 'Huh. Weird dream.', 'Not again.', 'I was falling. There was a raisin.', "I'm up. I'm up."],
  mom: ['Goodness. I must have dozed.', 'What a peculiar dream.'], iris: ['That was a dream. Statistically.', 'Noted: do not do that again.'], lulu: ['I DREAMED I COULD FLY! ...Down.', 'Again! No. Not again.'],
};
function pitStart(top: number, p?: Platform, dream = false, first = false) {
  pitDue = false; fsDom(); const h = bob as CastHero, idx = Math.max(0, kids.indexOf(bob as Buddy));
  let sc: { id: string; lines: FsLine[] }, isNew = false;
  if (first) sc = { id: '', lines: E.FIRST_INSIDE.map((l) => [l[0], l[1]] as FsLine) };
  else if (dream) { const ls = DREAM[meId()] ?? DREAM.dad; sc = { id: '', lines: [[meId(), ls[Math.floor(Math.random() * ls.length)]]] }; }
  else { sc = pitLines(); isNew = banter.heardAdd(sc.id); if (isNew) R14.newQuotes++; }
  pit = { t: 0, x: B.x, top, i: idx, lines: sc.lines, li: -1, lt: 0, ld: 0, cut: true, out: -1, isNew, side: B.x > 0 ? -1 : 1, nap: dream ? 1.5 : NAP, woke: first, zN: 0, dream, first };
  if (first) { pit.lt = -0.9; }
  pitCam.x = B.x; pitCam.top = top;
  h.settle(); h.seat = 'kid'; h.play('idle', 0.15); h.twirl = pit.side * 0.38;   // turned a little, so he reads as sitting
  h.steady = 0; (h as any).flop = 0; h.eyeShut = first ? 1.3 : dream ? 0.1 : 0.55;
  h.root.position.y = top - (hipH[idx] ?? 0.8) * bob.root.scale.y + 0.04;
  h.root.position.z = B.z + PIT_Z;   // sat at the front edge, so the knees hang over it and not through the cushion
  if (first) { audio.flump(); particles.emit(B.x, top + 0.05, 0.2, 14, { color: [0xd9c3a0, 0xf2e6cf], speed: 1.8, up: 1.1, size: 0.1, life: 0.6, grow: 1 }); }
  else if (!dream) { audio.flump(); audio.yawn(); particles.emit(B.x, top + 0.05, 0.2, 10, { color: [0xd9c3a0, 0xf2e6cf], speed: 1.6, up: 1, size: 0.1, life: 0.5, grow: 1 }); }
  // this seat is the one restart (a fall after a dream restart is a real fall)
  if (!dream && !first && p && bossCp > 0) { cp = { x: p.x, y: p.y, w: p.w }; cpChip(); }
  FS.up.classList.remove('on'); FS.me.classList.remove('on'); FS.tag.classList.remove('on');
  FS.root!.className = 'on live';
}
function pitSay() {
  if (!pit) return; const [w, text] = pit.lines[pit.li], mine = w === meId();
  if (w === 'ring') {
    // round 20, the first time inside: somewhere above him, a phone. He looks up at it.
    pit.lt = 0; pit.ld = 1.7; FS.me.classList.remove('on'); FS.up.classList.remove('on'); audio.life('phone');
    FS.up.querySelector('b')!.textContent = 'A phone, upstairs'; FS.up.querySelector('span')!.textContent = 'RING RING. RING RING.'; FS.up.dataset.who = 'mom'; void FS.up.offsetWidth; FS.up.classList.add('on'); pit.ring = 1; return;
  }
  pit.lt = 0; pit.ld = THREE.MathUtils.clamp(1.0 + text.length * 0.05, 1.4, 3.0);
  const el = mine ? FS.me : FS.up, other = mine ? FS.up : FS.me;
  other.classList.remove('on'); el.classList.remove('on'); void el.offsetWidth;
  if (mine) el.textContent = text; else { el.querySelector('b')!.textContent = ({ dad: 'Dad', mom: 'Mom', iris: 'Iris', lulu: 'Lulu', geo: 'George' } as any)[w] + ', upstairs'; el.querySelector('span')!.textContent = text; el.dataset.who = w; }
  el.classList.add('on');
  audio.blip(w === 'dad' ? 180 : w === 'mom' ? 330 : w === 'iris' ? 520 : 620);
  if (mine) (bob as CastHero).lean = 0.12;
  if (pit.isNew && pit.li === pit.lines.length - 1) FS.tag.classList.add('on');
}
/** a tap: on to the next line, and after the last one, back to the climb */
function pitTap() {
  if (!pit || pit.out >= 0 || pit.t < 0.35) return;
  if (!pit.woke) { pit.nap = Math.min(pit.nap, pit.t); return; }   // a tap wakes him
  if (pit.li < pit.lines.length - 1) { pit.li++; pitSay(); } else pitOut();
}
function pitOut() { if (!pit || pit.out >= 0) return; pit.out = 0; FS.up.classList.remove('on'); FS.me.classList.remove('on'); FS.tag.classList.remove('on'); }
const FI = { up: 0, ov: { Head: [0, 0, 0], Neck: [0, 0, 0] } as Record<string, E.V3> };
function pitEnd() {
  if (!pit) return; const h = bob as CastHero; h.ov = null; h.lookAt = 0; FI.up = 0;
  h.seat = ''; h.eyeShut = null; h.twirl = 0; h.lean = 0; h.settle(); h.play('jump', 0.05); bob.kick(-6);
  pit = null; FS.root!.className = '';
  h.root.position.z = B.z; audio.spring(); refill(); launchFx(0.5);
}
function pitStep(dt: number) {
  if (!pit) return; pit.t += dt;
  const h = bob as CastHero;
  h.update(dt);
  h.lean += (Math.sin(pit.t * 3.2) * 0.04 - h.lean) * Math.min(1, dt * 5);   // he breathes; a line gives him a little nod
  if (pit.out >= 0) { pit.out += dt; if (pit.out >= FS_IN) pitEnd(); return; }
  if (!pit.woke) {
    // nodding off: the eyes go, the head drops, a z drifts up with every breath
    const u = Math.min(1, pit.t / 0.7);
    h.eyeShut = pit.dream ? 0.1 : 0.55 - 0.45 * u; h.lean = 0.1 + Math.sin(pit.t * 2.1) * 0.05;
    const n = Math.floor((pit.t - 0.45) / 0.75);
    if (pit.t > 0.45 && n >= pit.zN) {
      pit.zN = n + 1; const q = toScreen(pit.x + pit.side * 0.25 + n * 0.12, pit.top + 1.75 + n * 0.14, 0.4);
      pop(n % 3 === 2 ? 'Z' : 'z', 'zzz', q); if (n % 2 === 0) audio.snoreZ();
    }
    if (pit.t >= pit.nap) {
      pit.woke = true; h.eyeShut = 1.25; h.lean = 0; bob.kick(7); audio.snort(); vibrate(20);
      particles.emit(pit.x, pit.top + 1.5, 0.3, 6, { color: [0xffffff, 0xf2e6cf], speed: 1.4, up: 1.2, size: 0.05, life: 0.4 });
      pit.t = Math.max(pit.t, 0); pit.lt = -0.45;
    }
    return;
  }
  if (pit.li < 0) { pit.lt += dt; if (pit.lt >= 0) { pit.li = 0; pitSay(); } return; }
  if (pit.li >= 0) {
    pit.lt += dt;
    if (pit.first) {
      // where am I: a slow look one way, then the other; it's quiet: he settles; the phone: he looks up; nope: eyes front
      const li = pit.li, k = Math.min(1, dt * 5);
      h.lookAt += ((li === 0 ? Math.sin(pit.lt * 2.6) * 0.75 : 0) - h.lookAt) * k;
      const up = pit.ring ? (li === 3 ? 1 : 0.15) : 0; pit.ring = pit.ring ? pit.ring : 0;
      FI.up += (up - FI.up) * k; FI.ov.Head[0] = -0.75 * FI.up; FI.ov.Neck[0] = -0.2 * FI.up; h.ov = FI.up > 0.01 ? FI.ov : null; h.ovW = 1;
      h.eyeShut = li === 2 ? 0.45 : li === 4 ? 0.7 : 1.25;
    }
    // his own bubble sits over his head, wherever the close-up puts it
    const head = h.nodes?.Head, v = new THREE.Vector3(); if (head) head.getWorldPosition(v); else v.set(pit.x, pit.top + 1.2, 0);
    const q = toScreen(v.x, v.y + 0.34, v.z), off = (CW() - VW()) / 2;
    FS.me.style.left = THREE.MathUtils.clamp(q.x, 150 - off, VW() + off - 150) + 'px'; /* #fsc sits in the page column, as toScreen does */ FS.me.style.top = Math.max(window.innerHeight * 0.3, q.y) + 'px';
    if (pit.lt >= pit.ld + (pit.li === pit.lines.length - 1 ? 0.35 : 0)) { if (pit.li < pit.lines.length - 1) { pit.li++; pitSay(); } else pitOut(); }
    if (h.eyeShut !== null && h.eyeShut > 1) h.eyeShut = Math.max(1, h.eyeShut - dt * 0.5);
  }
}
function refill() { B.boostReady = true; airMove = 1; if (BDAY) { for (let i = 0; i < charges.length; i++) charges[i] = MAX_CHARGES[i]; pugCharge = 1; } }
function kick() {
  if (pit && state === 'play' && !paused) { pitTap(); return; }   // round 14: a tap gets him up off a pit stop
  if (BOSS && state === 'play' && !paused) { if (!bossTap()) return; }
  if (!kickOwned()) return;   // the kick is won from the first boss   // the boss fight: a tap on the ground is a jump; in the air it is his move
  if (state !== 'play' || paused || kickCD > 0 || B.rush > 0 || hold || dead > 0) return;
  const who = me(), id = meId();
  if (id === 'dad') return dadTap();
  kickFoot = null; kickCD = Math.max(KICK_CD, who.moveTime + 0.1); kickT = who.moveTime; kickHits = 0; kickR = who.reach;
  const dir = Math.abs(B.vx) > 0.4 ? Math.sign(B.vx) : cartDir; cartDir = dir;
  bob.spin = 0; B.spinV = 0; bob.play(B.vy > 0 ? 'jump' : 'fall', 0.04);   // drop any somersault: the kick starts upright
  // Keira throws her spin kick. Mila lays out flat with one fist in front, the way she arrived in the world.
  // Same rules for both: it is instant, and it clears anything inside its reach, from any side.
  const hb = bob as any;
  if (id === 'mom') {
    // Mom's twirl: wide, slow and graceful, and the first one of a jump lifts her a little
    hb.twirlOut?.(dir, 0.5);
    if (airMove > 0 && B.vy < 4) { airMove = 0; B.vy = 4; }
  } else if (id === 'george') {
    // George's zoomies: a spin and a bark, and the first one of a jump is an extra hop off nothing at all
    hb.spinKick?.(dir, 1, 0.3);
    if (airMove > 0) {
      airMove = 0; B.vy = Math.max(B.vy, 0) * 0.35 + 11.5; bob.kick(-6);
      pop('ZOOM!', 'boost'); particles.emit(B.x, B.y, 0, 12, { color: [0xffffff, 0xf3d9d2, 0xffc66b], speed: 3, up: -2, size: 0.13, life: 0.45, grow: 1 });
    }
  } else if (id === 'lulu' && hb.flyPunch) hb.flyPunch(dir, 0.34); else hb.spinKick?.(dir, 1, 0.34);
  spellT = 0.2; spellRing.position.set(B.x, B.y + 0.7, 0.1);
  if (id === 'lulu') audio.punch(); else audio.swish();
  if (id === 'george') audio.blip(330);
  vibrate(12);
  particles.emit(B.x, B.y + 0.7, 0, 14, { color: who.color, speed: 6, size: 0.07, life: 0.3, spread: 2 });
  show(ui.hint, false);
  setKickUi();
}
function kickHit(h: Hazard) {
  h.alive = false; kickHits++;
  const hy = hazY(h);
  // round 35 (Luke: 'he should say "thats how the cookie crumbles" when he kills the cookie'): it takes the place of the kick shout
  if (SOLO && h.life === 'cookie') { ui.pops.querySelectorAll('.pop.say').forEach((o) => { if (KICK_SAY.includes(o.textContent ?? '')) o.remove(); }); pop("That's how the cookie crumbles.", 'say talk', toScreen(B.x, B.y + 2.1)); }
  // it flies off the way it was hit
  h.fly = Math.sign(h.x - B.x || (cartDir || 1)) * 9;
  const word = { iris: 'POW!', lulu: 'WHAM!', george: 'WOOF!', mom: 'SWISH!', dad: DAD_HIT[dadMove] }[meId()];
  pop(kickHits > 1 ? 'DOUBLE ' + word : word, 'boing', toScreen(h.x, hy + 0.7));
  goal(h.kind === 'sock' ? 'sock' : 'kick'); if (h.kind === 'sock') goal('kick');
  collect(h.rare === 'golden' ? 25 : h.rare === 'ghost' ? 15 : SOLO ? run.kickPay + (h.kind === 'sock' ? run.sockPay : 0) : 5, true);
  if (SOLO && h.kind === 'sock' && run.sockPay) pop('+' + run.sockPay, 'perfect', toScreen(h.x, hazY(h) + 1.2));
  book.stomp(h); addCombo(toScreen(h.x, hy + 1.5), 'KICK');
  if (kickFoot) audio.sfx('kickHit'); else audio.thwack(); vibrate(35); shake = Math.max(shake, 0.3); hitStop = 0.06;
  if (!h.life) particles.emit(h.x, hy, 0, 22, { color: [0xffffff, 0xffe14a, 0xff2d55], speed: 7, size: 0.12, life: 0.5 });
}
function heroIdx() { return kids.indexOf(bob as Buddy); }
// ---- the standalone's floor goals: each floor counts one kind of thing, and only what happens on that floor
/** pennies for finishing a floor's goal (round 5): more the higher the floor */
const goalPay = (i: number) => (SOLO ? 5 + 3 * i : 25 + 15 * i);
let askDone = false;      // Dad's ask was finished on this climb
const goals = SOLO ? goalsLoad() : [];
let runGoals: number[] = [];       // floors whose goal was finished on this climb
// Luke 2026-12-02: "eliminate the goals per floor. It's too much and I never look at the goals." The floors stay (names,
// scenery, sights, scenes); nothing is counted on them any more. What was saved under cw.goals is left exactly as it is.
const GOALS_OFF = SOLO;
function goalSet(i: number, n: number) {
  if (GOALS_OFF) return;
  const f = FLOORS[i]; if (!f || goals[i] >= f.need) return;
  goals[i] = Math.min(f.need, n);
  if (goals[i] < f.need) return;
  goalsStore(goals); runGoals.push(i); run.goalPay += goalPay(i);
  audio.milestone(); vibrate(30);
  pop('FLOOR ' + (i + 1) + ' GOAL DONE', 'milestone', { x: VW() / 2, y: window.innerHeight * 0.36 });
}
function goal(kind: GoalKind, n = 1, atM = B.y * METERS) {
  if (!SOLO || (state !== 'play' && state !== 'dive')) return;
  const i = floorAt(Math.max(0, atM)), f = FLOORS[i];
  if (f.kind !== kind || goals[i] >= f.need) return;
  const was = goals[i]; goalSet(i, was + n);
  // a small count as it goes (pennies only every ten, or it never stops)
  void was;   // round 6: the count lives on the goal chip under the pause button now, not in a pop over her head
}
const FLAT: Record<string, { spring?: number; creature?: any; thing?: string; silver?: number }> = { spring: { spring: 0.15 }, sock: { creature: 'sock' }, silver: { silver: 0.2 }, channel: { thing: 'remote' }, bunny: { thing: 'bunny' }, none: {} };
const level = new Level(scene, () => playHalfW);
// Level 1's three mini bosses (Luke 2026-12-07, flat pictures that move: minis.ts). Only on level 1 for now; ?nominis turns them off.
Object.assign(LIFE_WORD, MINI_WORD);
const minis = new Minis(scene, LVL.MINI_M, METERS); (window as any).__minis = minis; (window as any).__world = level; (window as any).__cam = () => camY; (window as any).__dadAt = () => toScreen(B.x, B.y + 0.8); (window as any).__climbing = () => state === 'play' && !pit && !rst && dead <= 0 && B.y > run.base + 3; (window as any).__die = () => { const h = level.hazards.find((q) => q.alive && q.life) ?? ({ kind: 'life', life: 'garbage', x: B.x + 0.5, y: B.y, vx: 0, m: new THREE.Group(), alive: true, t: 0, range: [0, 0] } as Hazard); killedBy({ ...h, x: B.x + 0.6, y: B.y + 0.5 }); };
if (SOLO) preloadMinis();
level.weird = BDAY;
if (SOLO) level.bias = (m) => FLAT[FLOORS[floorAt(m)].kind] ?? FLAT.none;
// The Eye in the Seam is Harold the Finder, looking for something very small. His lamp sweeps the climb
// now and then. He thinks anything he finds down here is lost, and he sends lost things back down.
// round 19 (Luke: "we should lose the eyeball that shoots the laser"): the Eye in the Seam and its lamp are gone from Couch World
const gaze = BDAY && !SOLO ? new Gaze(scene) : null;
type Curse = 'mirror' | 'floaty' | 'tiny' | 'rain';
const curse = { kind: '' as Curse | '', t: 0 };
const CURSE_TIME = 6;
const CURSE_NAMES: Record<Curse, string> = { mirror: 'BACKWARDS!', floaty: 'MOON GRAVITY!', tiny: 'SHRUNK!', rain: 'BUTTON RAIN!' };
// Book of Weird Things and the daily tower
const book = new Book();
let runNew: string[] = [];
let runCurses: string[] = [], runBites: string[] = [];
let lastHurt = { kind: '', rare: '', t: -99 };
// round 19 (Luke: "you should die if you make contact with the enemies unless you stomp them from above or do a power move"):
// seconds since a creature got him (0 = fine). While it runs he is out of it: no steering, no landing, no moves, and down he goes.
let dead = 0;   // what went wrong this run, for the note home
book.onNew = (e) => {
  if (state !== 'play' && state !== 'dive') return;
  runNew.push(e.id);
  if (SOLO) return;   // Luke 2026-12-01: no "New:" cards in the standalone, the page just goes in the Book
  toast(tip(e.id) ?? (FIND_NAMES[e.id] ? (SOLO ? 'It goes in your Lost and Found box.' : 'It comes home to the house with you.') : 'A new page for your Book.'), 'New: ' + e.name, 3400);
};
if (scenery instanceof WeirdScenery && !SOLO) scenery.onSpot = (id) => { if (state === 'play' || state === 'dive') book.see(id); };
let dailyRun = false;
// couch finds picked up this run; they go straight into the house's inbox so nothing is lost
let runFinds: string[] = [];
function sendToHouse(id: string) {
  if (SOLO) { boxAdd(id); return; }
  try {
    const h = JSON.parse(localStorage.getItem(K('kmhouse.v1')) || '{}') || {};
    h.inbox = Array.isArray(h.inbox) ? h.inbox : [];
    h.inbox.push(id);
    localStorage.setItem(K('kmhouse.v1'), JSON.stringify(h));
  } catch { /* storage blocked */ }
}
/** Bertram's brass key: does the house want it (he has asked, and it is in no bag and not on its way home), or is it done with */
function keySync() {
  let want = false, done = SOLO;
  if (!SOLO) try {
    const h = JSON.parse(localStorage.getItem(K('kmhouse.v1')) || 'null') || {}, f: string[] = Array.isArray(h.found) ? h.found : [];
    const held = ['keira', 'mila'].some((k) => Array.isArray(h.bags?.[k]) && h.bags[k].some((s: any) => s && (s.id === 'key' || s.id === 'mirrorKey'))) || (Array.isArray(h.inbox) && h.inbox.includes('key'));
    done = f.includes('bertramKey') || held; want = f.includes('bertram') && !done;
  } catch { /* no house save: luck only, as before */ }
  if (SOLO) { const got = boxLoad().includes('remote'); want = !got; done = got; level.sureId = 'remote'; level.sureM = REMOTE_M; }
  level.wantKey = want; level.keyDone = done;
  specialSync();
}
/** one-of-a-kind finds the house already has: in a bag, on the way home, or put back where it belongs. They stop
 *  turning up in the couch until they are lost again (thrown away). No house save (the store test): nothing is had. */
function specialSync() {
  const have = new Set<string>();
  if (SOLO) for (const id of boxLoad()) if (SPECIAL.includes(id)) have.add(id);
  if (!SOLO) try {
    const h = JSON.parse(localStorage.getItem(K('kmhouse.v1')) || 'null') || {}, f: string[] = Array.isArray(h.found) ? h.found : [];
    const ids = new Set<string>([...(Array.isArray(h.inbox) ? h.inbox : [])]);
    for (const k of ['keira', 'mila']) if (Array.isArray(h.bags?.[k])) for (const sl of h.bags[k]) if (sl && sl.id) ids.add(sl.id);
    for (const id of SPECIAL) {
      if (ids.has(id) || f.includes('home:' + id)) have.add(id);
    }
    // the odd sock is Tuppence's six-toed one: had once the house has turned it into hers, or she has it back
    if (ids.has('sock6') || f.includes('sock6') || f.includes('tupOut')) have.add('sock');
  } catch { /* no house save */ }
  for (const id of runFinds) if (SPECIAL.includes(id)) have.add(id);
  level.have = have;
}
// the start platform: a cloud in Jet Set Go, a big old sofa inside the couch
const startCloud = BDAY ? (() => { const g = new THREE.Group(); const so = makeFurniture('normal', 0, 0, 3.0, 0).group; so.position.set(0, 0.62 - 0.17, 0); g.add(so); return g; })() : makeCloud(1.15, 0.37);
scene.add(startCloud);

const bgClouds: THREE.Group[] = [];
for (let i = 0; i < (BDAY ? 0 : 16); i++) {
  const c = makeCloud(1 + Math.random() * 1.6, Math.random());
  const near = false; // foreground clouds hid the action; keep them all behind
  // foreground wisps stay out at the edges so they never hide Bob
  const x = near ? (Math.random() < 0.5 ? -1 : 1) * (5.5 + Math.random() * 2) : (Math.random() * 2 - 1) * 16;
  c.position.set(x, Math.random() * 60 - 10, near ? 3 + Math.random() : -8 - Math.random() * 30);
  if (near) c.scale.multiplyScalar(0.45);
  bgClouds.push(c);
  scene.add(c);
}

// ---------------------------------------------------------------- state
type State = 'loading' | 'intro' | 'title' | 'jumpin' | 'launch' | 'play' | 'dive' | 'over' | 'skins' | 'out' | 'honey' | 'flap' | 'plunge' | 'phone';
let state: State = 'loading';
let paused = false;
const B = { float: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, steer: 0, dragDX: 0, boostReady: true, boostTrail: 0, spinV: 0, magnet: 0, rush: 0, hurt: 0 };
let perfectStreak = 0;
let wrapW = 3;
const BAND_IN = 1.0;   // how far inside the wrap line the unseen elastic sides are (Dad stays whole on the screen)
let bandT = 0;
const BAND_ON = false;   // Luke 2026-12-04, an hour later: "the elastic band on the sides of the game was a terrible idea of mine. lets go back to the way it was". Off: out one side, in the other.
// tilt.gamma is the phone's sideways lean in degrees; tilt.zero is how it was being held
// when the run started, so steering is measured from the player's own resting pose
const tilt = { active: false, gamma: 0, zero: 0, calib: 0, sum: 0, n: 0 };
function tiltSample(deg: number) {
  tilt.gamma = deg;
  if (tilt.calib > 0) { tilt.sum += deg; tilt.n++; tilt.zero = tilt.sum / tilt.n; }
}
function tiltRecenter() { tilt.calib = 0.5; tilt.sum = 0; tilt.n = 0; tilt.zero = tilt.gamma; tiltS.g = 0; tiltS.on = 0; }
// Round 12 (Luke 2026-12-02: tilt "doesn't feel quite right for the characters... I prefer the keys"). Four feels to try on the
// phone, picked on the pause card, saved in tiltfeel.v2 (v1 held the first try-out picks; v2 started when Both became the default so
// everyone lands on it; never rename). The keys give full speed or none at once; old tilt gave a
// share of the speed for a share of the lean, straight off a jittery sensor, so a small lean only crept and every hand shake
// showed. dead: degrees of rest; full: degrees past rest for full speed; curve: below 1 a small lean already moves well;
// smooth: seconds of sensor smoothing; grip: times the person's own grip (how fast they get up to speed and stop again);
// keys: past `on` degrees it is full speed like a key held, back under `off` it lets go.
const TILT_FEELS = {
  now: { name: 'Now', dead: 2, full: TILT_FULL, curve: 1, smooth: 0, grip: 1, keys: 0, on: 0, off: 0 },
  snappy: { name: 'Snappy', dead: 1.5, full: 6, curve: 0.6, smooth: 0.06, grip: 1.8, keys: 0, on: 0, off: 0 },
  keys: { name: 'Like keys', dead: 0, full: 1, curve: 1, smooth: 0.04, grip: 1.3, keys: 1, on: 4, off: 2.5 },
  steady: { name: 'Steady', dead: 2.5, full: 10, curve: 0.8, smooth: 0.1, grip: 1.4, keys: 0, on: 0, off: 0 },
  // Luke 2026-12-02 15:58: "I like steady when you're not moving around much... something faster works when you're jumping long
  // horizontal distances. Can we have both?" Steady's gentle, smooth curve near level; past about 6 degrees it climbs fast to
  // full speed by 9.5, with Snappy's grip and lighter smoothing on a big lean. (blend: 1 = the two-part curve below)
  both: { name: 'Both', dead: 2.5, full: 7, curve: 0.8, smooth: 0.1, grip: 1.4, keys: 0, on: 0, off: 0, blend: 1 },
  // round 21: the lean IS the speed, straight and even over a wide lean, nothing held back near level (the old phone jumpers)
  doodle: { name: 'Doodle', dead: 0.4, full: 15, curve: 1, smooth: 0.03, grip: 2.2, keys: 0, on: 0, off: 0 },
  // round 23 (Luke: "what people end up doing is not tilting the phone but these micro tilts"): Doodle for small wrists. Full speed by
  // 8 degrees, and a quick flick counts for a little more than where the phone has got to (lead: seconds of looking ahead)
  wrist: { name: 'Small tilts', dead: 0.3, full: 8, curve: 0.9, smooth: 0.03, grip: 2.4, keys: 0, on: 0, off: 0, lead: 0.07 },
} as const;
type TiltFeel = keyof typeof TILT_FEELS;
const tiltS = { g: 0, on: 0, prev: 0, rate: 0 };
function tiltFeelId(): TiltFeel {
  const q = params.get('tilt') as TiltFeel | null; if (q && q in TILT_FEELS) return q;
  try { const v = JSON.parse(localStorage.getItem('tiltfeel.v2') || 'null'); if (v in TILT_FEELS) return v; } catch { /* storage blocked */ }
  return 'both';
}
let tiltFeel: TiltFeel = tiltFeelId();
// ---- round 21 (Luke: "throw ten different jumping movements (the tilt movement) in the pause menu. it's still not there so i
// want to keep trying different ones"). Ten whole feels, picked on the pause card, saved in feel.v1 (never rename). Each one is
// a tilt curve plus how he moves: steer = top speed sideways, grip = how fast he gets up to it and stops, tempo = how fast the
// up and down runs (under 1 hangs in the air longer, over 1 is quicker; the HEIGHT of every bounce stays the same, so the
// climb is never out of reach), bounce = times the height (only ever up).
const FEELS = [
  { id: 'now', name: 'Like now', tilt: 'both', steer: 1, grip: 1, tempo: 1, bounce: 1 },
  { id: 'floaty', name: 'Floaty', tilt: 'both', steer: 1, grip: 0.8, tempo: 0.84, bounce: 1 },
  { id: 'quick', name: 'Quick', tilt: 'snappy', steer: 1.05, grip: 1.5, tempo: 1.16, bounce: 1 },
  { id: 'fast', name: 'Fast sides', tilt: 'both', steer: 1.35, grip: 1.25, tempo: 1, bounce: 1 },
  { id: 'slow', name: 'Slow sides', tilt: 'steady', steer: 0.78, grip: 1, tempo: 1, bounce: 1 },
  { id: 'slide', name: 'Slidey', tilt: 'both', steer: 1.1, grip: 0.4, tempo: 1, bounce: 1 },
  { id: 'tight', name: 'Tight', tilt: 'now', steer: 1, grip: 2.8, tempo: 1.05, bounce: 1 },
  { id: 'big', name: 'Big bounce', tilt: 'both', steer: 1.05, grip: 1, tempo: 0.94, bounce: 1.1 },
  { id: 'keys', name: 'All or nothing', tilt: 'keys', steer: 1, grip: 1.3, tempo: 1, bounce: 1 },
  { id: 'doodle', name: 'Doodle', tilt: 'doodle', steer: 1.45, grip: 2.2, tempo: 1.06, bounce: 1 },
  { id: 'wrist', name: 'Small tilts', tilt: 'wrist', steer: 1.45, grip: 2.2, tempo: 1.06, bounce: 1 },
] as const;
type Feel = typeof FEELS[number];
// the Studio: the feel Luke saved there (tuning.json) is the one the game starts with, until one is picked on the pause card
const TUNED_FEEL = TUNE.jump?.steer ? ({ id: 'studio', name: 'Studio', tilt: TUNE.jump.tilt ?? 'both', steer: TUNE.jump.steer, grip: TUNE.jump.grip ?? 1, tempo: TUNE.jump.tempo ?? 1, bounce: TUNE.jump.bounce ?? 1 } as unknown as Feel) : null;
let FEEL: Feel = (() => { const q = params.get('feel'); let v: string | null = q; if (!v) try { v = JSON.parse(localStorage.getItem('feel.v1') || 'null'); } catch { /* storage blocked */ } return FEELS.find((f) => f.id === v) ?? TUNED_FEEL ?? FEELS.find((f) => f.id === 'doodle')!; })();   // round 23 (Luke: "the doodle one in the jump category feels the best"): Doodle is where everyone starts
if (FEEL.id !== 'now' && !params.get('tilt')) tiltFeel = FEEL.tilt;
function feelSet(f: Feel) { FEEL = f; tiltFeel = f.tilt; tiltS.g = tilt.gamma - tilt.zero; tiltS.on = 0; try { localStorage.setItem('feel.v1', JSON.stringify(f.id)); } catch { /* storage blocked */ } }
const feelMade = new WeakMap<Member, { f: Feel; m: Member }>();
function tiltFeelSet(id: TiltFeel) { tiltFeel = id; try { localStorage.setItem('tiltfeel.v2', JSON.stringify(id)); } catch { /* storage blocked */ } }
/** how hard to steer from the lean, -1..1, and how much quicker than usual to get there */
function tiltWant(dt: number): [number, number] {
  const f = TILT_FEELS[tiltFeel];
  const raw = tilt.gamma - tilt.zero;   // lean away from how the phone was held at the start
  const blend = 'blend' in f;
  const sm = blend ? f.smooth - 0.05 * Math.min(1, Math.abs(raw) / 10) : f.smooth;   // a big lean answers sooner
  tiltS.g = sm > 0 ? tiltS.g + (raw - tiltS.g) * Math.min(1, dt / sm) : raw;
  if (dt > 0) { tiltS.rate += ((tiltS.g - tiltS.prev) / dt - tiltS.rate) * Math.min(1, dt * 14); tiltS.prev = tiltS.g; }
  const g = tiltS.g + ('lead' in f ? THREE.MathUtils.clamp(tiltS.rate * f.lead, -3, 3) : 0), a = Math.abs(g);
  if (tilt.calib > 0) return [0, f.grip];
  if (f.keys) {
    if (tiltS.on && (a < f.off || Math.sign(g) !== tiltS.on)) tiltS.on = 0;
    if (!tiltS.on && a > f.on) tiltS.on = Math.sign(g);
    return [tiltS.on, f.grip];
  }
  if (a < f.dead) return [0, f.grip];
  if (blend) {
    const x = Math.min(1, (a - f.dead) / f.full), w = Math.min(1, 0.55 * Math.pow(x, f.curve) + 0.45 * x * x * x);
    return [Math.sign(g) * w, f.grip + 0.5 * w];
  }
  return [Math.sign(g) * Math.min(1, Math.pow((a - f.dead) / f.full, f.curve)), f.grip];
}
let camY = 0, camTargetY = 0, camBlend = 0, camBlendTarget = 0, shake = 0, fovKick = 0;
let maxY = 0, runBolts = 0, boltCombo = 0, boltComboT = 0, nextMilestone = 100;
let launchT = 0, diveT = 0, overT = 0;
const dive = { x0: 0, y0: 0 };
let halfH = 6, playHalfW = 2.6;
const portals: THREE.Mesh[] = [];
let time = 0;
let previewSkin = save.skin;

// ---------------------------------------------------------------- layout
// On wide screens the game lives in a phone-shaped column (see the page CSS), so sizes come from the page body.
function VW() { return document.body.clientWidth || window.innerWidth; }
/** the width the picture is drawn at: the whole window in the standalone, the column otherwise */
function CW() { return SOLO ? window.innerWidth : VW(); }
function resize() {
  const w = CW(), h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_DIST;
  const visW = halfH * camera.aspect;
  wrapW = Math.min(visW + 0.4, 4.7);
  playHalfW = Math.min(visW - 0.3, 4.3);
  composer.setSize(w, h);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  bloom.resolution.set(w / 2, h / 2);
  for (const p of portals) p.visible = !SOLO && visW > wrapW + 0.2;
  for (const w2 of sideWalls) w2.visible = visW > wrapW - 0.6;
}
// The standalone on a wide screen (a tablet): the climb is the same width as on a phone, and either side of it is the
// inside of the couch itself, two great quilted walls going up out of sight. Go out through one and you come in through the other.
const sideWalls: THREE.Mesh[] = [];
let sideTex: THREE.Texture | null = null;
if (SOLO && couchWall) {
  sideTex = couchWall.tex.clone(); sideTex.needsUpdate = true; sideTex.wrapS = sideTex.wrapT = THREE.RepeatWrapping;
  const W = 14, H = 64, tile = couchWall.tileH * 0.16;
  sideTex.repeat.set(W / tile, H / tile);
  const mat = new THREE.MeshStandardMaterial({ map: sideTex, color: 0x8a6a78, roughness: 1 });
  for (const sd of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat); m.userData.side = sd; m.userData.w = W; m.userData.tile = tile;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.34, H, 1.3), new THREE.MeshStandardMaterial({ color: 0x3a2430, roughness: 1 })); edge.position.set(-sd * (W / 2 - 0.02), 0, -0.4); m.add(edge);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, H, 10), new THREE.MeshStandardMaterial({ color: 0xd8b46a, roughness: 0.8 })); pipe.position.set(-sd * (W / 2 - 0.02), 0, 0.26); m.add(pipe);
    sideWalls.push(m); scene.add(m);
  }
}
// side portals: only visible on wide screens where the wrap edge is on screen
for (const s of [-1, 1]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 40), new THREE.MeshBasicMaterial({ color: s < 0 ? 0xff3d8b : 0x2fd4ff, transparent: true, opacity: 0.75 }));
  m.userData.side = s;
  portals.push(m); scene.add(m);
}
window.addEventListener('resize', resize);
resize();

// ---------------------------------------------------------------- helpers
function toScreen(x: number, y: number, z = 0) {
  const v = new THREE.Vector3(x, y, z).project(camera);
  return { x: (v.x * 0.5 + 0.5) * CW() - (CW() - VW()) / 2, y: (-v.y * 0.5 + 0.5) * window.innerHeight };   // page furniture is measured from the column's left edge
}
// Standalone (Luke 2026-12-01): no shouted words (BOING!, TWANG!, CHOMP!...), the sounds say it. Only numbers, the channel,
// floor names, goals and finds stay, and the big banners wait their turn instead of piling up on top of each other.
const POP_KEEP = /^(FLOOR |FOUND|CH \d|\d+ \/ \d+$|z+$)/;
const BANNER = /^(FLOOR |FOUND)/;
let bannerFree = 0;
function pop(text: string, cls = '', at?: { x: number; y: number }) {
  if (SOLO && !cls.startsWith('zone') && !cls.startsWith('say') && !POP_KEEP.test(text)) {
    const n = text.match(/\+\d+/); if (!n) return;
    text = n[0];
  }
  const p = at ?? toScreen(B.x, B.y + 1.6, B.z);
  if (SOLO && (cls.startsWith('zone') || BANNER.test(text))) {
    const now = performance.now(), wait = Math.max(0, bannerFree - now);
    bannerFree = Math.max(now, bannerFree) + 1500;
    if (wait > 4500) { bannerFree -= 1500; return; }   // too many at once (a big launch through several floors): skip the extras
    if (wait > 0) { setTimeout(() => { if (state === 'play' || state === 'dive') keepClear(popText(ui.pops, text, p.x, p.y, cls)); }, wait); return; }
  }
  const el = popText(ui.pops, text, p.x, p.y, cls);
  if (SOLO && (cls.startsWith('zone') || cls.startsWith('say') || cls === 'find')) keepClear(el);
}
// round 10: two labels never sit on top of each other. A banner, a sight tag or a speech bubble that would cover another
// one (or the card at the top) drops down until it is clear. Sizes come from the layout, not the drawn box, because a
// label is still tiny in the first frame of its pop-up.
function keepClear(el: HTMLElement) {
  // and never half off the side of the screen (a find near the wall used to have its name cut off)
  { const w = el.offsetWidth, x = parseFloat(el.style.left) || 0, lim = w / 2 + 10; if (w < VW() - 20) el.style.left = Math.max(lim, Math.min(VW() - lim, x)) + 'px'; }
  const box = (o: HTMLElement) => { const w = o.offsetWidth, h = o.offsetHeight, x = parseFloat(o.style.left) || 0, y = parseFloat(o.style.top) || 0; return { l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2 }; };
  const top0 = parseFloat(el.style.top) || 0, H = window.innerHeight;
  if (!(top0 > -50 && top0 < H + 50)) return;   // not on the screen at all: leave it be
  for (let n = 0; n < 6; n++) {
    const r = box(el); let moved = false;
    const others: { l: number; r: number; t: number; b: number }[] = [];
    ui.pops.querySelectorAll<HTMLElement>('.pop.zone, .pop.sight, .pop.say, .pop.find').forEach((o) => { if (o === el) return; const q = box(o); if (q.b > 0 && q.t < H) others.push(q); });
    if (ui.toast.classList.contains('show')) { const q = ui.toast.getBoundingClientRect(); others.push({ l: q.left, r: q.right, t: q.top, b: q.bottom }); }
    for (const q of others) if (r.l < q.r + 6 && r.r > q.l - 6 && r.t < q.b + 10 && r.b > q.t - 10) { el.style.top = (parseFloat(el.style.top) || 0) + (q.b + 12 - r.t) + 'px'; moved = true; break; }
    if (!moved) break;
  }
  // never pushed off the bottom: if there is no room below, it goes back where it was
  if ((parseFloat(el.style.top) || 0) > Math.min(H - 150, top0 + 300)) el.style.top = top0 + 'px';
}
function flash() { ui.flash.classList.remove('go'); void ui.flash.offsetWidth; ui.flash.classList.add('go'); }
let toastT = 0;
function toast(msg: string, kicker = '', ms = 2200) {
  ui.toast.textContent = '';
  if (kicker) { const b = document.createElement('b'); b.textContent = kicker; ui.toast.appendChild(b); }
  ui.toast.appendChild(document.createTextNode(msg));
  ui.toast.classList.add('show');
  if (SOLO) ui.pops.querySelectorAll<HTMLElement>('.pop.zone, .pop.sight, .pop.say, .pop.find').forEach((o) => keepClear(o));   // round 10: labels already up make room for the card
  clearTimeout(toastT); toastT = window.setTimeout(() => ui.toast.classList.remove('show'), ms);
}
// the first time you meet something, one line on what to do about it
const TIPS: Record<string, string> = {
  peeper: 'Bounce on its head, or kick it.', moth: 'Bounce on it, or kick it away.',
  flytrap: 'Bounce on it when it is zipped shut. Or kick it.', brick: 'He shuffles along his seat, arms out. Kick him off it.',
  crumb: 'Bounce on it, or kick it.', crayon: 'He zigzags. Time your kick.', lantern: 'Grab the glowing lure for buttons. Dodge the fish.',
  golden: 'Catch it for 25 buttons!', ghost: 'Catch it for 15 buttons!', eye: 'Keep moving! He sends lost things back down.',
  sockworm: 'Slow and woolly. Bounce on it, or kick it.', lolly: 'Sticky! Kick it off the seat, or keep off it.', ball: 'It rolls from wall to wall. Bounce on it, or kick it.',
  teeth: 'They hop and chatter. Bounce on them, or kick them.', bunny: 'The friendly kind. Land on it for a huge boing.', home: 'Somebody is looking for it. Grab on and up you go.',
  breath: 'Step into the warm air and it lifts you.', kernel: 'One bounce and it pops.', fork: 'Bounce on the far end to go higher.', spoon: 'Land in the bowl and hold on.',
  comb: 'Touch it and {A:she/he} runs up the teeth.', carkeys: 'Not yet. They are not ready to come home.', overdue: 'Too far back to reach. It will come home when it is time.',
  oldremote: 'Every landing changes the channel.', king: 'It slides. Time your landing.', puff: 'It only holds you once.', tvdinner: 'Still warm. A good wide place to land.',
};
// the same tips, in the words of whoever is playing: Keira kicks, Mila punches
if (SOLO) TIPS.comb = 'Touch it to run up the teeth.';
function tip(id: string) { return TIPS[id]; }   // playthrough round 4: Mila kicks too now (a sideways somersault kick)
const moveWord = () => (SOLO ? ({ iris: 'kick', lulu: 'kick', george: 'zoom', mom: 'twirl', dad: 'move' } as Record<string, string>)[meId()] : 'kick');
function setWallet() { ui.wallet.textContent = String(save.bolts); }
function show(el: HTMLElement, on: boolean) { el.classList.toggle('hidden', !on); }
function vibrate(ms: number) { if (SOLO && !settingsLoad().buzz) return; try { navigator.vibrate?.(ms); } catch { /* not supported */ } }

// ---------------------------------------------------------------- run control
function toTitle() {
  state = 'title'; fbClear(); bossOff(); goBig(false); goQ = false;
  keySync(); level.reset(1.2);
  particles.clear();
  B.x = 0; B.y = 0; B.z = 0; B.vx = 0; B.vy = 0; B.steer = 0; B.magnet = 0; B.rush = 0; B.hurt = 0; shove = 0;
  scenery.reset(); if (SOLO) lmReset();
  camY = camTargetY = 3.5;
  camBlendTarget = 0;
  startCloud.position.set(0, -0.62, 0); startCloud.visible = true; startCloud.scale.setScalar(BDAY ? 1 : 1.15);
  bob.idle = true; bob.spin = 0; bob.twirl = 0; bob.lean = 0; bob.play('idle', 0.3);
  bob.setPalette(save.skin);
  if (BDAY) {
    companion = readCompanion();
    for (const [i, k] of kids.entries()) { k.root.visible = true; k.spin = 0; k.twirl = 0; k.lean = 0; k.play('idle'); if (i < 2) k.root.position.set(TITLE_X[i], TITLE_Y[i], TITLE_Z[i]); (k as any).tuck = 0; }
    if (SOLO) enterRoom();
    pug.root.visible = companion === 'george'; pug.spin = 0; pug.lean = 0; pug.thrust = 0; pug.idle = true; pug.play('idle'); pug.root.position.copy(PUG_TITLE);
    pug.root.scale.setScalar(pug instanceof Pug ? 0.72 : 1);
    owlFetch.target = null;
    setHouseUi();
  }
  B.float = 0; bubble.visible = false; pound = false; combo = 0; comboT = 0; jump = null; outro = null;
  hold = null; gum = false; stuck = 0; stopRide(); tvOff(); handReset(0); GEO.st = 'off';
  gaze?.reset(); curse.kind = ''; curse.t = 0; document.body.classList.remove('stare');
  for (const k of kids) k.root.scale.setScalar(1);
  if (teamEl) show(teamEl, false); if (comboEl) show(comboEl, false); if (curseEl) show(curseEl, false); if (kickEl) show(kickEl, false);
  show(ui.title, true); show(ui.menu, true); show(ui.hud, false); show(ui.over, false); show(ui.skins, false);
  ui.title.classList.remove('out');
  show($('wallet'), !BDAY);
  setWallet();
  if (BDAY) setDailyLabel();
  audio.setIntensity(0);
}

// ---------------------------------------------------------------- the standalone's living room
const fadeEl = document.getElementById('fade');
function setLayer(o: THREE.Object3D, n: number) { o.traverse((c) => { if ((c as THREE.Light).isLight) c.layers.enableAll(); else c.layers.set(n); }); }
const LIGHTS = { hemi: 1.2, sun: 2.3, rim: 1.3 };
/** the title: everybody on the couch in the living room, drawn with real depth so the cushions hide what sinks into them */
function enterRoom() {
  if (!room) return;
  inRoom = true; room.group.visible = true; room.curb.visible = false; room.sign.visible = false; room.indoors.visible = true;
  hemi.intensity = 0.62; sun.intensity = 1.05; rim.intensity = 0.5;
  camBlend = camBlendTarget = 0;
  const [, , george, mom, dad] = kids as CastHero[];
  for (const [i, k] of (kids as CastHero[]).entries()) {
    setLayer(k.root, 0); k.root.scale.setScalar(1); k.root.rotation.set(0, 0, 0); k.seat = ''; k.sip = 0; k.lookAt = 0; k.eyeShut = null; k.napping = false; k.hang = 0; k.airVy = null; k.soft = false; k.crouchOv = null; k.tuck = 0;
    if (i >= 2) k.play('idle', 0);
  }
  dad.seat = 'dad'; dad.eyeShut = 0.5; dad.root.position.set(SPOT.dad.x, ROOM_Y + SEAT_Y + DAD_SIT - hipH[4], SPOT.dad.z);
  mom.seat = 'mom'; mom.root.position.set(SPOT.mom.x, ROOM_Y + SEAT_Y + MOM_SIT - hipH[3], SPOT.mom.z);
  george.napping = true; george.twirl = 0; george.root.position.set(SPOT.george.x, ROOM_Y + SPOT.george.y, SPOT.george.z);
  fam.sipT = 3 + Math.random() * 3; fam.momT = 2.5; fam.jig = 0; fam.hum = 0; fam.jolt = -1;
  if (couchSY) room.couch.scale.y = couchSY;
}
/** down the back of the couch: the same family, but now in the hero pass over the climb */
// round 17 (Luke: "each character should be drawn either in front or behind the others. they keep clashing on the couch"):
// in the living room everybody has a layer, back to front: Iris, Mom, George and Lulu, Dad, and whoever is the star of the
// Shop in front of them all. A layer is drawn as if it stood a foot nearer the camera than it does, so where two of them
// overlap (an arm through a shoulder, a shoe through a head) the one in front simply covers the other, whole.
const FAM_LAYER = [0, 1, 1, 2, 3];   // Luke 2026-12-07: Lulu's hand went in front of Mom when she bounces: Mom is in front of Lulu now (was [0, 2, 2, 1, 3])
function famLayers(on: boolean) {
  const d = Math.max(2, camera.position.distanceTo(new THREE.Vector3(0, ROOM_Y + 1, 0.3))), step = 0.3 * (0.1 / (d * d)) / 5.96e-8;
  kids.forEach((k, i) => {
    const L = !on ? 0 : SP.on && i === SP.who ? 5 : FAM_LAYER[i] ?? 0;
    k.root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; for (const mt of Array.isArray(m.material) ? m.material : [m.material]) { mt.polygonOffset = on && L > 0; mt.polygonOffsetFactor = 0; mt.polygonOffsetUnits = on ? -L * step : 0; } });
  });
}
function leaveRoom() {
  if (!room) return;
  famLayers(false);
  inRoom = false; room.group.visible = false; banterStop();
  hemi.intensity = LIGHTS.hemi; sun.intensity = LIGHTS.sun; rim.intensity = LIGHTS.rim;
  room.lamp.intensity = 0; room.tv.intensity = 0;
  for (let i = 0; i < kids.length; i++) clipAt(i, null);
  for (const k of kids as CastHero[]) { setLayer(k.root, HERO_LAYER); k.seat = ''; k.sip = 0; k.lookAt = 0; k.eyeShut = null; k.napping = false; k.root.scale.setScalar(1); k.root.rotation.set(0, 0, 0); k.spin = 0; k.twirl = 0; }
}
const fam = { sipT: 4, sip: 0, momT: 3, momOpen: 0, jig: 0, hum: 0, jolt: -1, joltX: 0, crook: 0, said: false, n: 0, pickT: 0, pickX: 0, momUp: 0, bestSay: 0 };
let couchSY = 0;
/** everybody who is not bouncing: Dad's can, Mom's bliss, George's dreams, and the little jolt when a kid lands */
function roomStep(dt: number) {
  if (!room) return;
  const [iris, lulu, george, mom, dad] = kids as CastHero[];
  // Dad: dazed at the TV. Every so often the can comes up, by itself, like he does not know it is happening.
  fam.sipT -= dt;
  const sipping = fam.sipT < 0 && fam.sipT > -2.2;
  if (fam.sipT < -2.2) fam.sipT = 5 + Math.random() * 5;
  fam.sip += ((sipping ? 1 : 0) - fam.sip) * Math.min(1, dt * (sipping ? 3.2 : 4.5));
  const jw = jump ? jump.who : outro ? outro.who : -1;
  if (jw !== 4) { dad.sip = fam.sip; dad.eyeShut = heroSel === 4 ? 0.8 : 0.5; dad.lookAt = 0; }
  const cheer = !!outro && outro.landed;   // somebody just came back up out of the couch: everybody is awake for that
  if (cheer && jw !== 4) { dad.eyeShut = 1; dad.lookAt = 0.35; }
  // Mom: eyes closed, smiling. Now and then she opens them to look along the couch at everybody, and closes them again.
  fam.momT -= dt;
  if (fam.momT < -2.6) fam.momT = 4 + Math.random() * 4;
  const open = fam.momT < 0 || heroSel === 3;
  fam.momOpen += ((open ? 1 : 0) - fam.momOpen) * Math.min(1, dt * 5);
  if (jw !== 3) { mom.eyeShut = cheer ? 1 : 0.16 + 0.84 * fam.momOpen; mom.lookAt = cheer ? -0.4 : heroSel === 3 ? 0 : -0.5 * fam.momOpen; }
  // round 10: Mom and Dad notice who is picked. Mom opens her eyes and looks along the couch at them; Dad's eyes come
  // off the TV for a second and the can tips their way. Poke Mom and she looks at you.
  if (fam.pickT > 0 || fam.momUp > 0) {
    fam.pickT = Math.max(0, fam.pickT - dt); fam.momUp = Math.max(0, fam.momUp - dt);
    const e = Math.min(1, fam.pickT / 0.3), turn = (x: number) => THREE.MathUtils.clamp((fam.pickX - x) * 0.7, -0.7, 0.7) * e;
    if (jw !== 3 && heroSel !== 3 && fam.pickT > 0) { mom.eyeShut = Math.max(mom.eyeShut ?? 0, 0.16 + 0.84 * e); mom.lookAt = turn(SPOT.mom.x); }
    if (jw !== 3 && fam.momUp > 0) { const u = Math.min(1, fam.momUp / 0.3); mom.eyeShut = Math.max(mom.eyeShut ?? 0, 0.16 + 0.9 * u); mom.lookAt = 0; }
    if (jw !== 4 && heroSel !== 4 && fam.pickT > 0) { dad.eyeShut = 0.5 + 0.45 * e; dad.lookAt = turn(SPOT.dad.x) * 0.6; dad.sip = Math.max(dad.sip, 0.22 * Math.sin(Math.PI * Math.min(1, (1.7 - fam.pickT) / 0.9)) ); }
  }
  // Dad has seen the new best. He is not going to make a thing of it.
  if (fam.bestSay > 0 && state === 'title' && inRoom && !sheetUp) { const b = fam.bestSay; fam.bestSay = 0; setTimeout(() => { if (state === 'title' && inRoom) { fam.pickT = 1.4; fam.pickX = SPOT.kids[0].x; say(`${b.toLocaleString()} m. Huh.`, SPOT.dad.x + 0.3, ROOM_Y + SEAT_Y + 1.85, SPOT.dad.z, 0); } }, 900); }
  // George: asleep unless it is his turn
  if (jw !== 2) { george.napping = heroSel !== 2 && !cheer && poke.geoUp <= 0; george.twirl = 0.0; }
  if (NO_PUG && george !== (bob as any)) george.root.visible = false;   // Luke's v1 answers 2026-12-06: "Pug GONE" (?pug brings him back)
  pokeStep(dt);
  // a kid lands: the whole couch gives a little, and so does everybody on it
  fam.jig += (0 - fam.jig) * Math.min(1, dt * 9);
  const j = fam.jig * 0.022;
  if (jw !== 4) { dad.root.position.y = ROOM_Y + SEAT_Y + DAD_SIT - hipH[4] - j; if (dad.seat === 'dad' && (!outro || outro.landed)) CONTACT.room = dad.contact('seat', ROOM_Y + SEAT_Y - SEAT_SINK - j); }   // contact rule: his seat sits in the cushion
  if (jw !== 3) mom.root.position.y = ROOM_Y + SEAT_Y + MOM_SIT - hipH[3] - j * 0.7;
  // round 8: SOMEBODY JUST LANDED ON THE COUCH. Nobody sleeps through that. Everybody is thrown off the seat in a wave
  // going out from where she came down, Dad's pop jumps out of the can, George leaves the arm, the couch itself gives,
  // and the lake picture swings on its nail (and hangs a little more crooked every time, until the game is opened again).
  if (fam.jolt >= 0) {
    fam.jolt += dt; const t = fam.jolt;
    const up = (t0: number, T: number, H: number) => { const u = (t - t0) / T; return u > 0 && u < 1 ? 4 * H * u * (1 - u) : 0; };
    const look = (x: number) => THREE.MathUtils.clamp((fam.joltX - x) * 0.8, -0.85, 0.85) * Math.min(1, t / 0.25);
    const late = (x: number) => Math.abs(x - fam.joltX) * 0.07;
    if (jw !== 4) {
      const d = late(SPOT.dad.x);
      dad.root.position.y += up(d, 0.42, 0.21) + up(d + 0.42, 0.24, 0.045);
      dad.eyeShut = 1.3; dad.lookAt = look(SPOT.dad.x);
      dad.sip = Math.max(fam.sip, Math.sin(Math.PI * THREE.MathUtils.clamp((t - d) / 0.55, 0, 1)) * 0.5);
      if (!fam.said && t > d + 0.12) {
        fam.said = true;
        const hand = (dad as any).nodes?.Hand_R as THREE.Object3D | undefined, v = new THREE.Vector3(SPOT.dad.x + 0.2, ROOM_Y + SEAT_Y + 0.5, SPOT.dad.z + 0.3);
        if (hand) hand.getWorldPosition(v);
        particles.emit(v.x, v.y + 0.1, v.z + 0.05, 12, { color: [0xe89a3a, 0xf4c070, 0xfff0d0], speed: 0.9, up: 2.6, size: 0.032, life: 0.75, g: 9, spread: 0.5 });
        audio.pop();
        const got = boxLoad().includes('remote'), lines = got ? ['My pop!', 'Hey!', 'Again?'] : ['My pop!', 'Remote?', 'Hey!'];
        say(lines[fam.n++ % lines.length], SPOT.dad.x - 0.45, ROOM_Y + SEAT_Y + 1.85, SPOT.dad.z, 0);
      }
    }
    if (jw !== 3) {
      const d = late(SPOT.mom.x);
      mom.root.position.y += up(d, 0.4, 0.16) + up(d + 0.4, 0.22, 0.035);
      mom.eyeShut = 1.25; mom.lookAt = look(SPOT.mom.x);
      if (jw === 4 && !fam.said && t > d + 0.12) { fam.said = true; say(['Oh!', 'Dear.', 'Again?'][fam.n++ % 3], SPOT.mom.x, ROOM_Y + SEAT_Y + 1.45, SPOT.mom.z, 0); }
    }
    if (jw !== 2) {
      const d = late(SPOT.george.x);
      george.napping = false;
      george.root.position.y = ROOM_Y + SPOT.george.y + up(d, 0.5, 0.3) + up(d + 0.5, 0.26, 0.06);
      george.spin = t > d && t < d + 0.5 ? Math.sin((t - d) / 0.5 * Math.PI) * -0.35 : 0;
    }
    if (!couchSY) couchSY = room.couch.scale.y;
    room.couch.scale.y = couchSY * (1 - 0.055 * Math.sin(Math.PI * THREE.MathUtils.clamp(t / 0.22, 0, 1)) + 0.02 * Math.sin(t * 22) * Math.exp(-t * 6));
    const f = room.frames[0]; if (f) f.rotation.z = f.userData.rz + fam.crook + Math.sin(t * 7.5) * 0.11 * Math.exp(-t * 1.6);
    const f2 = room.frames[1]; if (f2) f2.rotation.z = f2.userData.rz + Math.sin(t * 9 + 1) * 0.07 * Math.exp(-t * 2);
    if (t > 4) { fam.jolt = -1; room.couch.scale.y = couchSY; }
  }
  if (state === 'title' && !SP.on && !NO_PUG && Math.floor(time / 1.9) !== Math.floor((time - dt) / 1.9) && heroSel !== 2) pop('z', 'zzz', toScreen(SPOT.george.x - 0.1, ROOM_Y + SPOT.george.y + 0.5, SPOT.george.z));
  void iris; void lulu;
  banterIdle(dt);
  // the couch hums. Nobody has noticed.
  if (!ACT.kind && GAP.k > 0) gapSet(GAP.k < 0.02 ? 0 : GAP.k * Math.exp(-dt * 7));   // the back cushion falls back into place
  fam.hum += ((state === 'jumpin' ? (ACT.kind ? 0.25 : 1) : 0) - fam.hum) * Math.min(1, dt * 5);
  room.update(dt, time, fam.hum);
  room.lamp.intensity = 3.3; 
  if (Math.random() < 0.02 + fam.hum * 0.5) particles.emit((Math.random() - 0.5) * 1.9, ROOM_Y + SEAT_Y + 0.05, 0.1, 1, { color: [0x9fffe0, 0xffffff, 0xffe0a0], speed: 0.15, up: 0.5 + fam.hum * 1.2, size: 0.035, life: 1.6, g: -0.1 });
}
// JUMP IN: whoever is picked hops up, tips over, and goes head first down the back of the couch, getting smaller all the way
// round 13 (Luke: "the entry and exit from the couch needs to be drawn better", "dad is clashing with the couch"): a real
// dive now. Up onto the seat (Mom and Dad stand up out of their place first, so no legs go through the cushions), turn
// to face the back, a little spring, over head first, and down into the crack between the seat and the back. Whatever
// has gone into the crack is hidden by a clip plane at the seat, so the couch swallows them a bit at a time while their
// legs kick. Each grown-up uses their own end of the crack, so nobody goes through the girls.
let jump: null | { who: number; daily: boolean; t: number; from: THREE.Vector3; gone: boolean; flail?: boolean; tipped?: boolean; fade?: number; first?: boolean; honey?: boolean } = null;
const JUMP_UP = 0.42, JUMP_TIP = 0.68, JUMP_IN = 1.22, JUMP_END = 1.5;
const heroClip: THREE.Plane[] = [];
/** every player gets a clip plane of their own (set once, so no shader is ever rebuilt mid-dive); clipAt moves it */
function setupClip() {
  renderer.localClippingEnabled = true;
  for (const k of kids) {
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6); heroClip.push(pl);
    k.root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; for (const mt of (Array.isArray(m.material) ? m.material : [m.material])) mt.clippingPlanes = [pl]; });
  }
}
/** hide everything of kids[who] below world height y (null: show all) */
function clipAt(who: number, y: number | null) { const pl = heroClip[who]; if (pl) pl.constant = y === null ? 1e6 : -y; }
/** where along the crack each one goes in and comes out */
function crackX(who: number) { return who === 4 ? -0.62 : who === 3 ? 0.62 : who === 0 ? -0.36 : who === 1 ? 0.38 : CRACK.x; }
function jumpStep(dt: number) {
  const j = jump; if (!j) return;
  if (SOLO && j.who === 4) { entryStep(dt); return; }   // round 20: Dad goes in a bit at a time, with something to say about it
  j.t += dt;
  const h = kids[j.who] as CastHero, cx = crackX(j.who);
  const ss = (x: number) => { x = THREE.MathUtils.clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const seatTop = ROOM_Y + SEAT_Y, onSeat = new THREE.Vector3(cx, seatTop, CRACK.z + 0.2);
  const L = h.height * CAST_SCALE, hc = L * 0.52;
  if (j.t < JUMP_UP) {
    // up onto the seat in front of the crack, turning round to face the back of the couch on the way
    const u = j.t / JUMP_UP, e = ss(u);
    h.seat = ''; h.napping = false; h.soft = true; h.crouchOv = null; h.eyeShut = null; h.sip = 0;   // soft: a neat hop, no flailing yet
    h.play('jump', 0.08); h.airVy = 7 * (1 - 2 * u);
    const from = j.from.clone(); from.y = Math.max(from.y, seatTop);   // a sitter stands up first: feet on the cushion, not in it
    h.root.position.lerpVectors(from, onSeat, e); h.root.position.y += Math.sin(Math.PI * u) * 0.32;
    h.twirl = NOFLIP || j.who === 3 ? 0 : Math.PI * ss((u - 0.15) / 0.8); h.spin = 0;
  } else if (j.t < JUMP_TIP) {
    // a spring, and over she goes head first (the far side of the turn is toward the back cushion)
    if (!j.tipped) { j.tipped = true; h.settle(); h.soft = false; h.twirl = Math.PI; audio.whoosh(); }
    const u = (j.t - JUMP_UP) / (JUMP_TIP - JUMP_UP), e = ss(u);
    if (NOFLIP || j.who === 3) {
      // Mom does not go in head first. A neat little spring, arms up, and in feet first like a lady stepping into a lift.
      h.play('jump', 0.12); h.twirl = 0; h.spin = 0;
      h.root.position.set(cx, seatTop + Math.sin(Math.PI * u) * 0.38, THREE.MathUtils.lerp(onSeat.z, CRACK.z, e));
      return;
    }
    h.play('fall', 0.12); h.airVy = null; h.twirl = Math.PI;
    const s = -Math.PI * e; h.spin = s;
    // the middle of the body travels from over the seat to just over the crack, in a small hop
    const P = new THREE.Vector3(cx, seatTop + hc + (0.3 - 0.0) * e + Math.sin(Math.PI * u) * 0.25, THREE.MathUtils.lerp(onSeat.z, CRACK.z, e));
    h.root.position.set(P.x, P.y - hc * Math.cos(s), P.z - hc * Math.sin(s));
  } else if (j.t < JUMP_IN) {
    // in: straight down into the crack, the couch taking a bit more of her every frame, legs going
    const u = (j.t - JUMP_TIP) / (JUMP_IN - JUMP_TIP), e = Math.pow(u, 1.5);
    if (NOFLIP || j.who === 3) {
      // feet first, turning slowly on the way down (her twirl), the couch swallowing her from the feet up
      // round 17 (Luke: "no more flips coming in and out of the couch"): everybody goes in this way now, standing up; only
      // Mom turns, the others wriggle
      if (!j.flail) { j.flail = true; audio.thwung(0.6); fam.jig = 0.5; }
      h.play('fall', 0.1); h.spin = 0; h.twirl = j.who === 3 ? Math.PI * 2 * e : Math.sin(u * 17) * 0.3 * (1 - u);
      h.root.position.set(cx, seatTop - (L + 0.15) * e, CRACK.z); clipAt(j.who, seatTop - 0.005);
      if (Math.random() < 0.5) particles.emit(cx + (Math.random() - 0.5) * 0.3, seatTop + 0.03, CRACK.z + 0.08, 1, { color: [0xd9c3a0, 0xf2e6cf, 0xffffff], speed: 0.6, up: 1.1, size: 0.045, life: 0.6 });
    } else if (!j.flail) { j.flail = true; h.flailOut(1, 0.7, 0); audio.thwung(0.6); fam.jig = 0.7; }
    if (NOFLIP || j.who === 3) { /* done above */ } else {
    h.spin = -Math.PI + Math.sin(u * 19) * 0.06 * (1 - u); h.twirl = Math.PI;
    const sc = 1 - 0.3 * e; h.root.scale.setScalar(sc);
    const headY = seatTop + 0.3 - (0.3 + L * sc + 0.12) * e;
    h.root.position.set(cx + Math.sin(u * 23) * 0.015 * (1 - u), headY + L * sc, CRACK.z);
    clipAt(j.who, seatTop - 0.005);
    if (Math.random() < 0.5) particles.emit(cx + (Math.random() - 0.5) * 0.3, seatTop + 0.03, CRACK.z + 0.08, 1, { color: [0xd9c3a0, 0xf2e6cf, 0xffffff], speed: 0.6, up: 1.1, size: 0.045, life: 0.6 });
    }
  } else if (!j.gone) {
    j.gone = true; h.root.visible = false; h.spin = 0; h.twirl = 0; clipAt(j.who, null);
    audio.magic(); audio.whoosh(); vibrate(30);
    particles.emit(cx, seatTop + 0.05, CRACK.z + 0.1, 26, { color: [0x9fffe0, 0xffffff, 0xffe0a0], speed: 2.2, up: 1.6, size: 0.06, life: 0.8, spread: 1.2 });
    fam.jig = 1;
    fadeEl?.classList.add('on');
  }
  if (j.t >= JUMP_END) {
    const { who, daily } = j; jump = null; state = 'title';
    h.twirl = 0; h.root.scale.setScalar(1);
    play(who, daily, true);
    setTimeout(() => fadeEl?.classList.remove('on'), 60);
  }
}

// ---- ROUND 20: DAD'S WAY IN AND OUT, ACTED OUT (Luke: "Dad just quickly and clunkily jumps in and out. I think he should
// reach his hand in, say something, then his head, say something again, then his legs are only sticking out and he says
// something else then finally all the way in. The girls say something funny."). entry.ts has the poses and the scripts;
// this runs one: a list of steps (move to a pose, somebody says a line, a pause), a tap hurries the line that is up.
// The first time is the long one with every line; after that it is the three second one with one line that changes.
const ACT = { fast: false, lp: { G: 17, v0: 0, tu: 0 }, kind: '' as '' | 'in' | 'out', steps: [] as E.Step[], i: -1, st: 0, dur: 0, hop: 0, from: E.blankPose(), to: E.blankPose(), cur: E.blankPose(), live: {} as Record<string, E.V3>,
  el: null as HTMLElement | null, t: 0, zoom: 0, over: false, onFx: (_n: string) => {}, freeze: -1 };
const SIT_B: Record<string, E.V3> = { Hips: [-0.66, 0, 0], Spine: [0.27, 0, 0], Chest: [0.2, 0, 0], Neck: [0.16, 0, 0], Head: [0.06, 0, 0.07],
  UpperLeg_L: [-0.86, 0, 0.36], LowerLeg_L: [1.42, 0, 0], Foot_L: [0.1, 0.3, 0], UpperLeg_R: [-0.86, 0, -0.36], LowerLeg_R: [1.42, 0, 0], Foot_R: [0.1, -0.3, 0],
  UpperArm_L: [-0.38, 0, 0.12], LowerArm_L: [-0.85, -0.5, 0], Hand_L: [0, 0, 0], UpperArm_R: [-0.5, 0, -0.2], LowerArm_R: [-0.75, 0, 0], Hand_R: [0, 0, 0] };
// the slot he goes down: the back cushion at Dad's end tips back and a dark gap shows between it and the seat cushion
const GAP = { k: 0, back: null as THREE.Object3D | null, z0: 0, slot: null as THREE.Mesh | null };
function gapSet(k: number) {
  if (!room) return;
  if (!GAP.back) {
    GAP.back = room.couch.getObjectByName('back_0') ?? null; if (!GAP.back) return; GAP.z0 = GAP.back.position.z;
    // in the couch model's own metres (it is scaled after): a strip of dark on the seat top, under where the cushion stands
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.69, 0.25), new THREE.MeshBasicMaterial({ color: 0x2b170c })); m.rotation.x = -Math.PI / 2; m.position.set(GAP.back.position.x, 0.6035, -0.18); m.visible = false;
    GAP.back.parent!.add(m); GAP.slot = m;
  }
  GAP.k = k; const e = k * k * (3 - 2 * k);
  GAP.back.position.z = GAP.z0 - 0.25 * e; GAP.back.rotation.x = -0.1 * e;
  if (GAP.slot) GAP.slot.visible = false;   // Luke 2026-12-07: the dark slot plane read as a black line across the couch; the open gap is enough
}
// his pop: left standing on the arm of the couch while he is at it, back in his hand when he is in the climb or sat down again
const CANP = { parent: null as THREE.Object3D | null, pos: new THREE.Vector3(), rot: new THREE.Euler(), scl: new THREE.Vector3(), rest: null as THREE.Vector3 | null };
let DAD_BARE = false, DAD_FB = false;   // DAD_FB: he has the old football gear on (round 24: a tap throws a football)
/** round 20 (Luke: "holes in his pants on the backside"): his bare legs live inside his jeans and poke through when he folds right over, so they are simply not drawn while he acts (unless he is in his beach outfit). */
function legSkin(on: boolean) { const o = kids[4]?.root.getObjectByName('Dad_skin'); if (o) o.visible = on || DAD_BARE; }
// Luke 2026-12-04: "can you make his bum a little more round when he's digging in the couch, looks like two triangles right now".
// Bent double his jeans pull into two flat wedges, so while it is stuck up in the air two round cheeks sit on his hip bone, in
// the colour of the jeans (the same material, so the couch's clip plane hides them like the rest of him). k 0..1 grows them.
const BUM = { g: null as THREE.Group | null };
/** in his hip bone's own units (about 1.2 of them to the metre): where a cheek sits (x to the side, y up, z forward) and how big */
const BUM_AT = [0.062, -0.035, -0.05], BUM_R = [0.08, 0.09, 0.085];
/** the pocket on a cheek's own picture: centre u, centre v, width, height (0..1) */
const BUM_POCKET = [0.75, 0.58, 0.22, 0.3, 0.06];   // ... and how far the denim is lifted toward grey-white to match his lit jeans
function bumSet(k: number) {
  const h = kids[4] as CastHero | undefined, hips = h?.nodes?.Hips; if (!h || !hips) return;
  if (!BUM.g) {
    if (k <= 0.01) return;
    const src = h.root.getObjectByName('Dad_shorts') as THREE.Mesh | undefined; if (!src) return;
    const mat = (src.material as THREE.MeshStandardMaterial).clone(); mat.clippingPlanes = heroClip[4] ? [heroClip[4]] : null;
    const col = src.geometry.getAttribute('color');
    if (col && mat.vertexColors) {
      // the denim itself: the commonest colour on the jeans (an average comes out grey, the stitching and pocket edges are pale)
      const n: Record<string, number> = {}; let best = '', bi = 0;
      for (let i = 0; i < col.count; i++) { const k = Math.round(col.getX(i) * 24) + ',' + Math.round(col.getY(i) * 24) + ',' + Math.round(col.getZ(i) * 24); if ((n[k] = (n[k] ?? 0) + 1) > (n[best] ?? 0)) { best = k; bi = i; } }
      mat.vertexColors = false; mat.color.setRGB(col.getX(bi), col.getY(bi), col.getZ(bi));
    }
    // Luke 2026-12-04: "his bum ... doesn't have the pockets anymore and it looks like his blue underwear are showing through".
    // The round cheeks covered the pockets, so each cheek now wears its own back pocket: the denim painted into a little
    // picture with a pale stitched pocket on the side that faces backwards.
    {
      const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d')!;
      mat.color.lerp(new THREE.Color(0xc8d2e6), BUM_POCKET[4]);
      const den = '#' + mat.color.getHexString(), lite = '#' + mat.color.clone().lerp(new THREE.Color(0xffffff), 0.1).getHexString(), edge = '#' + mat.color.clone().lerp(new THREE.Color(0xffffff), 0.55).getHexString();
      g.fillStyle = den; g.fillRect(0, 0, 256, 256);
      const cx = BUM_POCKET[0] * 256, cy = BUM_POCKET[1] * 256, w = BUM_POCKET[2] * 256, hh = BUM_POCKET[3] * 256;
      g.beginPath(); g.moveTo(cx - w / 2, cy - hh / 2); g.lineTo(cx + w / 2, cy - hh / 2); g.lineTo(cx + w / 2, cy + hh * 0.3); g.lineTo(cx, cy + hh / 2); g.lineTo(cx - w / 2, cy + hh * 0.3); g.closePath();
      g.fillStyle = lite; g.fill(); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = edge; g.stroke();
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; mat.map = t; mat.color.set(0xffffff); mat.needsUpdate = true;
    }
    const geo = new THREE.SphereGeometry(1, 20, 14), grp = new THREE.Group();
    for (const sd of [-1, 1]) { const m = new THREE.Mesh(geo, mat); m.position.set(sd * BUM_AT[0], BUM_AT[1], BUM_AT[2]); m.scale.set(BUM_R[0], BUM_R[1], BUM_R[2]); grp.add(m); }
    hips.add(grp); BUM.g = grp;
  }
  BUM.g.visible = k > 0.01 && !DAD_BARE; BUM.g.scale.setScalar(Math.max(0.001, k));
}
function canPark() {
  legSkin(false);
  const can = R17.can, h = kids[4] as CastHero; if (!can || !room || CANP.parent) return;
  h.root.updateWorldMatrix(true, true);
  if (!CANP.rest) { CANP.rest = can.getWorldPosition(new THREE.Vector3()); CANP.rest.y -= ROOM_Y; }
  CANP.parent = can.parent; CANP.pos.copy(can.position); CANP.rot.copy(can.rotation); CANP.scl.copy(can.scale);
  room.group.attach(can); can.position.set(CANP.rest.x, CANP.rest.y + ROOM_Y - room.group.position.y, CANP.rest.z);
}
function canBack() { legSkin(true); const can = R17.can; if (!can || !CANP.parent) return; CANP.parent.add(can); can.position.copy(CANP.pos); can.rotation.copy(CANP.rot); can.scale.copy(CANP.scl); CANP.parent = null; }
function dadSitPose(): E.Pose { const q = E.blankPose(); q.p = [SPOT.dad.x, SEAT_Y + DAD_SIT - hipH[4], SPOT.dad.z]; q.yaw = 0; q.clip = false; for (const k of E.BONES) q.b[k] = (SIT_B[k] ?? [0, 0, 0]).slice() as E.V3; return q; }
function actPose(id: string) { return id === 'sit' ? dadSitPose() : E.POSES[id]; }
function actStart(kind: 'in' | 'out', steps: E.Step[], from: E.Pose, onFx: (n: string) => void) {
  ACT.kind = kind; ACT.steps = steps; ACT.fast = false; ACT.i = -1; ACT.st = 0; ACT.dur = 0; ACT.t = 0; ACT.over = false; ACT.onFx = onFx;
  ACT.cur = E.clonePose(from); ACT.cur.clip = from.clip; ACT.from = E.clonePose(from); ACT.to = ACT.cur;
  canPark();
  const h = kids[4] as CastHero; h.seat = ''; h.napping = false; h.soft = false; h.crouchOv = null; h.airVy = null; h.sip = 0; h.spin = 0; h.lean = 0; h.settle(); h.play('idle', 0.15); h.root.scale.setScalar(1);
  actNext(); actApply(0);
}
function actSayOff() { if (ACT.el) { const el = ACT.el; ACT.el = null; el.remove(); if (rowEl === el) { rowEl = null; rowHead = null; if (askEl) askEl.style.visibility = ''; } } }
function actNext() {
  actSayOff();
  for (;;) {
    ACT.i++; ACT.st = 0; ACT.hop = 0;
    const s = ACT.steps[ACT.i];
    if (!s) { ACT.over = true; return; }
    if ('fx' in s) { ACT.onFx(s.fx); continue; }
    if ('wait' in s) { ACT.dur = s.wait; return; }
    if ('leap' in s) {
      // out of the couch in one go: a real throw (straight up out of the slot, forward over the cushion, down into his seat)
      const sit = dadSitPose(), G = 17, apex = SEAT_Y - 0.36 /* tucked, his soles clear the cushion by a hand */, y0 = ACT.cur.p[1];
      const tu = Math.sqrt(2 * Math.max(0.05, apex - y0) / G), td = Math.sqrt(2 * Math.max(0.05, apex - sit.p[1]) / G);
      ACT.from = E.clonePose(ACT.cur); ACT.to = sit; ACT.dur = tu + td; ACT.lp = { G, v0: G * tu, tu };
      ACT.onFx('sfx:out'); return;
    }
    if ('to' in s) {
      ACT.from = E.clonePose(ACT.cur); ACT.to = actPose(s.to); ACT.dur = s.dur;
      // getting up off the seat and dropping back into it is a little hop, so his shins go over the cushion and not through it
      if (s.to === 'sit') ACT.hop = 0.2;   // (the hop up onto his knees is gone: Luke, "he can't appear to be floating")
      if (s.to === 'sit') ACT.cur.clip = false; else if (ACT.kind === 'out') ACT.cur.clip = true;
      if (s.sfx) ACT.onFx('sfx:' + s.sfx);
      return;
    }
    // a line. Dad's bubble rides over his head; once his head is down the back it rides over what is left of him
    const h = kids[4] as CastHero, wi = WHO_I[s.say] ?? 4, k = kids[wi] as CastHero;
    ACT.dur = Math.max(s.min ?? 0, THREE.MathUtils.clamp(0.95 + s.text.length * 0.05, 1.5, 2.9));
    let at: THREE.Object3D | null = k.nodes?.Head ?? null, x = k.root.position.x, z = k.root.position.z;
    if (wi === 4) {
      const v = new THREE.Vector3(); h.root.updateWorldMatrix(true, true); h.nodes.Head?.getWorldPosition(v);
      if (!h.root.visible) { at = null; x = E.DAD.CX; z = E.DAD.EZ; }
      else if (v.y < ROOM_Y + SEAT_Y + 0.12) at = ACT.cur.kick! > 0.5 ? (h.nodes.LowerLeg_L ?? null) : (h.nodes.Hips ?? null);
    }
    ACT.el = roomSay(s.text, x, z, ACT.dur * 1000 + 250, ['iris', 'lulu', 'geo', 'mom', 'dad'][wi] + (s.muf ? ' muf' : ''), at, !h.root.visible && wi === 4 ? 0.55 : undefined);
    audio.blip(wi === 4 ? (s.muf ? 120 : 180) : wi === 3 ? 330 : wi === 0 ? 520 : 620);
    fam.pickT = Math.max(fam.pickT, ACT.dur * 0.8); fam.pickX = x;
    return;
  }
}
/** a tap: the line that is up has been read, on with it */
function actTap() { const s = ACT.steps[ACT.i]; if (ACT.kind && s && 'say' in s && ACT.st > 0.15) { ACT.st = ACT.dur; ACT.fast = true; } }
function actApply(dt: number) {
  const h = kids[4] as CastHero, c = ACT.cur, t = ACT.t, L = ACT.live;
  for (const k of E.BONES) { const a = c.b[k], o = L[k] ?? (L[k] = [0, 0, 0]); o[0] = a[0]; o[1] = a[1]; o[2] = a[2]; }
  const g = c.grope ?? 0, kk = c.kick ?? 0;
  if (g > 0.01) {
    // feeling about down there: the arm works, the shoulders go with it, and his head comes round to tell them about it
    L.UpperArm_L[0] += Math.sin(t * 9) * 0.1 * g; L.UpperArm_L[2] += Math.sin(t * 6.3) * 0.09 * g; L.Spine[2] += Math.sin(t * 6.3) * 0.05 * g; L.Hips[0] += Math.sin(t * 9) * 0.03 * g;
  }
  if (kk > 0.01) for (const [sd, ph] of [['L', 0], ['R', Math.PI]] as const) {
    // only his legs left: they pedal at nothing
    const a = t * 11 + ph; L['UpperLeg_' + sd][0] += (-0.25 + 0.45 * Math.sin(a)) * kk; L['LowerLeg_' + sd][0] += (0.45 + 0.45 * Math.cos(a)) * kk; L['UpperLeg_' + sd][2] += (sd === 'L' ? 1 : -1) * 0.1 * kk;
  }
  h.eyeSide = c.eye ?? 0; if ((c.eye ?? 0) > 0.3) h.eyeShut = 0.7;
  h.ov = L; h.ovW = 1; h.seat = ''; h.twirl = c.yaw; h.spin = 0; h.lean = 0;
  { let nm = ''; for (let i = Math.min(ACT.i, ACT.steps.length - 1); i >= 0; i--) { const s = ACT.steps[i] as any; if (s && (s.to || s.leap)) { nm = s.to ?? 'leap'; break; } } h.sprHint = nm || (ACT.kind === 'out' ? 'under' : 'kneel'); h.sprSeatY = ROOM_Y + SEAT_Y; }   // the 2D Dad: which picture
  const u = ACT.dur > 0 ? Math.min(1, ACT.st / ACT.dur) : 1;
  h.root.position.set(c.p[0], ROOM_Y + c.p[1] + Math.sin(Math.PI * u) * ACT.hop, c.p[2]);
  clipAt(4, c.clip ? ROOM_Y + SEAT_Y - 0.004 : null); gapSet(c.gap ?? 0); bumSet(c.bum ?? 0);
  if ((g > 0.3 || kk > 0.3) && Math.random() < dt * 14) particles.emit(c.p[0] + (Math.random() - 0.5) * 0.3, ROOM_Y + SEAT_Y + 0.03, E.DAD.EZ, 1, { color: [0xd9c3a0, 0xf2e6cf, 0xffffff], speed: 0.5, up: 0.9, size: 0.04, life: 0.6 });
}
function actStep(dt: number) {
  if (!ACT.kind || ACT.over) return;
  ACT.t += dt; if (ACT.freeze >= 0) { actApply(dt); return; }
  const s = ACT.steps[ACT.i];
  if (s && 'say' in s) ACT.fast = false;
  ACT.st += dt * (ACT.fast && s && !('leap' in s) ? 2.5 : 1);   // round 21: after a tap, straight on to the next line
  if (s && 'to' in s) { E.lerpPose(ACT.from, ACT.to, ACT.st / ACT.dur, ACT.cur); if (ACT.st >= ACT.dur) ACT.cur.clip = ACT.to.clip; }
  if (s && 'leap' in s) {
    const L = ACT.lp, t = Math.min(ACT.st, ACT.dur), u = t / ACT.dur, tk = E.POSES.tuck, c = ACT.cur, sm = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    const ua = L.tu / ACT.dur;                      // where the top of the throw is
    if (u < ua) E.lerpPose(ACT.from, tk, u / ua * 1.15, c); else E.lerpPose(tk, ACT.to, (u - ua) / (1 - ua), c);
    c.p[0] = ACT.from.p[0] + (ACT.to.p[0] - ACT.from.p[0]) * u;
    c.p[1] = u >= 1 ? ACT.to.p[1] : ACT.from.p[1] + L.v0 * t - 0.5 * L.G * t * t;
    // straight up while he is still in the slot, then forward over the cushion
    c.p[2] = ACT.from.p[2] + (ACT.to.p[2] - ACT.from.p[2]) * sm((u - ua * 0.55) / (1 - ua * 0.55));
    c.yaw = 0; c.gap = 1 - sm((u - ua) / (1 - ua) * 1.5); c.eye = 0; c.bum = 0; c.grope = 0; c.kick = 0;
    c.clip = u < ua;                                // his feet are out of the slot by the top
  }
  actApply(dt);
  if (ACT.st >= ACT.dur) actNext();
}
function actEnd() { const h = kids[4] as CastHero; h.sprHint = ''; actSayOff(); ACT.kind = ''; h.ov = null; h.eyeSide = 0; h.twirl = 0; clipAt(4, null); bumSet(0); canBack(); }
function entryCount() { try { return Number(localStorage.getItem('entry.v1')) || 0; } catch { return 0; } }
function entryStep(dt: number) {
  const j = jump!, h = kids[4] as CastHero;
  j.t += dt;
  if (!ACT.kind) {
    const n = entryCount(); try { localStorage.setItem('entry.v1', String(n + 1)); } catch { /* storage blocked: the long one plays again */ }
    const long = n === 0 || params.has('entrylong');
    j.first = n === 0;
    actStart('in', long ? E.ENTRY_FULL : E.entryQuick(n - 1), dadSitPose(), (fx) => {
      if (fx === 'sfx:in') { audio.thwung(0.5); fam.jig = Math.max(fam.jig, 0.5); }
      else if (fx === 'sfx:slip') { audio.thwung(0.7); fam.jig = Math.max(fam.jig, 0.8); vibrate(15); }
      else if (fx === 'sfx:gone') audio.whoosh();
      else if (fx === 'gone') {
        j.gone = true; h.root.visible = false; audio.magic(); vibrate(30); fam.jig = 1;
        particles.emit(E.DAD.CX, ROOM_Y + SEAT_Y + 0.05, E.DAD.EZ, 26, { color: [0x9fffe0, 0xffffff, 0xffe0a0], speed: 2.2, up: 1.6, size: 0.06, life: 0.8, spread: 1.2 });
      }
    });
  }
  actStep(dt);
  if (ACT.over && !j.fade) { j.fade = j.t; fadeEl?.classList.add('on'); }
  if (j.fade && j.t >= j.fade + 0.3) {
    const { who, daily, first } = j; jump = null; state = 'title'; actEnd(); h.root.visible = true;
    if (j.honey) { honeyBegin(); setTimeout(() => fadeEl?.classList.remove('on'), 60); return; }   // the Honey-Do list: the couch spits him out into the jobs
    firstInside = !!first || params.has('firstin');
    play(who, daily, true);
    setTimeout(() => fadeEl?.classList.remove('on'), 60);
  }
}
let firstInside = false;

// Tilt steering. Phones report tilt through deviceorientation; some browsers only send
// devicemotion, so that is a fallback. Inside an embedded preview the browser may block
// both, in which case we say so once and drag steering takes over.
let tiltSource: 'none' | 'orientation' | 'motion' = 'none';
function screenAngle() { return (screen.orientation?.angle ?? (window as any).orientation ?? 0) as number; }
function enableTilt() {
  const DOE = (window as any).DeviceOrientationEvent;
  const DME = (window as any).DeviceMotionEvent;
  if (!DOE && !DME) return;
  const onOrient = (e: DeviceOrientationEvent) => {
    if (e.gamma === null || e.gamma === undefined) return;
    tiltSource = 'orientation'; tilt.active = true;
    // Sideways lean worked out from gravity, not the raw gamma angle: raw gamma flips by
    // 180 degrees when the phone goes past vertical (lying back with it overhead), which
    // sent the player shooting off to one side.
    const be = THREE.MathUtils.degToRad(e.beta ?? 0), ga = THREE.MathUtils.degToRad(e.gamma);
    const ang = screenAngle();
    const side = ang === 90 ? Math.sin(be) : ang === -90 || ang === 270 ? -Math.sin(be) : Math.cos(be) * Math.sin(ga);
    tiltSample(THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(side, -1, 1))));
  };
  const onMotion = (e: DeviceMotionEvent) => {
    if (tiltSource === 'orientation') return;
    const a = e.accelerationIncludingGravity;
    if (!a || a.x === null || a.y === null) return;
    tiltSource = 'motion'; tilt.active = true;
    const ang = screenAngle();
    const side = ang === 90 ? a.y! : ang === -90 || ang === 270 ? -a.y! : -a.x!;
    tiltSample(THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(side / 9.81, -1, 1))));
  };
  const listen = () => {
    if (DOE) window.addEventListener('deviceorientation', onOrient);
    if (DME) window.addEventListener('devicemotion', onMotion);
  };
  const asks: Promise<string>[] = [];
  if (DOE && typeof DOE.requestPermission === 'function') asks.push(DOE.requestPermission().catch(() => 'denied'));
  if (DME && typeof DME.requestPermission === 'function') asks.push(DME.requestPermission().catch(() => 'denied'));
  Promise.all(asks).then((r) => { if (!r.length || r.includes('granted')) listen(); });
  // touch devices only: if nothing arrives, tell the player to drag instead
  if (matchMedia('(pointer: coarse)').matches) setTimeout(() => {
    if (!tilt.active) {
      toast('No tilt here. Drag to steer.');
      if (state === 'play') ui.hint.textContent = `Drag to steer · Tap to ${moveWord()}`;
    }
  }, 1800);
}
let tiltAsked = false;
const NOFLIP = SOLO;   // round 17 (Luke): nobody somersaults going into the couch, coming out of it, or bouncing on it

// ---------------------------------------------------------------- the Honey-Do list (test, honeydo.ts)
let honey: HoneyDo | null = null;
function honeyGet() {
  if (!honey) honey = new HoneyDo({ renderer, env: scene.environment, audio, vibrate, done: honeyDone });
  return honey;
}
/** the note on the home screen: Dad dives into the couch the usual way, and comes out in the jobs */
function honeyStart() {
  if (!SOLO || state !== 'title' || !inRoom || jump || outro || SP.on || kids.length < 5) return;
  honeyCardOff(); banterStop();
  if (!tiltAsked) { tiltAsked = true; enableTilt(); }
  audio.unlock(); audio.click();
  state = 'jumpin'; jump = { who: 4, daily: false, t: 0, from: kids[4].root.position.clone(), gone: false, honey: true };
  ui.title.classList.add('out'); show(ui.menu, false);
}
function honeyBegin() {
  leaveRoom();
  kids.forEach((k, i) => { k.root.visible = i === 4; });
  show(ui.hud, false); show(ui.over, false); ui.title.classList.add('out'); show(ui.menu, false);
  state = 'honey';
  honeyGet().start(kids[4] as CastHero);
}
function honeyDone(r: import('./honeydo').HoneyResult | null) {
  const dad = kids[4] as CastHero;
  scene.add(dad.root); dad.ov = null;
  toTitle();
  honeyPaint(document.getElementById('honeyBtn'));
  if (!r) return;
  // back on the couch: a word from the family, then the card to send
  let at = 700;
  for (const [i, line] of honeyTalk(r.done)) { const ms = 1700 + line.length * 40; setTimeout(() => { if (state === 'title' && inRoom) talk(i, line, ms); }, at); at += ms + 150; }
  setTimeout(() => { if (state === 'title' && inRoom) honeyCard(r, faces[4], () => honeyStart(), () => honeyPaint(document.getElementById('honeyBtn'))); }, at);
}

// ---------------------------------------------------------------- level 2 as a pop can ride (test, flap.ts)
let flap: Flap | null = null;
function flapStart() {
  if (!SOLO || kids.length < 5) return;
  if (!flap) flap = new Flap({ renderer, env: scene.environment, audio, vibrate, done: flapDone });
  honeyCardOff(); banterStop(); jump = null;
  audio.unlock();
  leaveRoom();
  kids.forEach((k, i) => { k.root.visible = i === 4; });
  show(ui.hud, false); show(ui.over, false); ui.title.classList.add('out'); show(ui.menu, false);
  state = 'flap';
  flap.start(kids[4] as CastHero);
}
function flapDone() {
  const dad = kids[4] as CastHero;
  scene.add(dad.root); dad.ov = null; dad.root.position.set(0, 0, 0); dad.root.rotation.set(0, 0, 0);
  toTitle();
}

// ---------------------------------------------------------------- level 4 test: the plunger on the window (plunge.ts)
let plunge: Plunge | null = null;
function plungeStart() {
  if (!SOLO || kids.length < 5) return;
  if (!plunge) plunge = new Plunge({ renderer, env: scene.environment, audio, vibrate, done: plungeDone });
  honeyCardOff(); banterStop(); jump = null;
  audio.unlock();
  leaveRoom();
  kids.forEach((k, i) => { k.root.visible = i === 4; });
  show(ui.hud, false); show(ui.over, false); ui.title.classList.add('out'); show(ui.menu, false);
  state = 'plunge';
  plunge.start(kids[4] as CastHero);
}
function plungeDone() {
  const dad = kids[4] as CastHero;
  scene.add(dad.root); dad.ov = null; dad.root.position.set(0, 0, 0); dad.root.rotation.set(0, 0, 0);
  toTitle();
}

// ---------------------------------------------------------------- plunger test 2: Dad on the phone screen (phone.ts)
let phoneG: PhonePlunge | null = null;
function phoneStart() {
  if (!SOLO || kids.length < 5) return;
  if (!phoneG) phoneG = new PhonePlunge({ renderer, env: scene.environment, audio, vibrate, done: plungeDone });
  honeyCardOff(); banterStop(); jump = null;
  audio.unlock();
  leaveRoom();
  kids.forEach((k, i) => { k.root.visible = i === 4; });
  show(ui.hud, false); show(ui.over, false); ui.title.classList.add('out'); show(ui.menu, false);
  state = 'phone';
  phoneG.start(kids[4] as CastHero);
}

function play(who?: number, daily?: boolean, now = false) {
  if (SOLO && state === 'jumpin') return;
  if (SOLO && state === 'title' && !now && inRoom) {
    // the standalone: first the dive down the back of the couch, then the climb starts
    if (who === undefined) who = heroSel;
    if (!canPlay(who)) who = SOLO ? 4 : 0;
    if (!tiltAsked) { tiltAsked = true; enableTilt(); }     // has to be asked inside the tap itself
    audio.unlock(); audio.click();
    state = 'jumpin'; jump = { who, daily: !!daily, t: 0, from: kids[who].root.position.clone(), gone: false };
    ui.title.classList.add('out'); show(ui.menu, false);
    return;
  }
  if (daily !== undefined) dailyRun = daily;
  if (BDAY) {
    if (who === undefined) who = kids.indexOf(bob as Buddy);
    bob = kids[who];
    kids.forEach((k, i) => { k.root.visible = i === who; (k as any).soft = false; (k as any).crouchOv = null; k.spin = 0; });
    (kids[1] as Kid).splits = false; (pug as Pug).napping = false;
    if (pug instanceof Pug) pug.root.scale.setScalar(0.8);
  }
  if (!tiltAsked) { tiltAsked = true; enableTilt(); }
  goBig(false);
  audio.unlock();
  audio.startMusic(1);
  audio.setIntensity(1);
  audio.click();
  if (state === 'over') toTitle();
  outro = null; levelWon = null; levelDoneT = 0; OPEN.t = 0; OPEN.n = 0;
  if (SOLO) {
    // out of the living room and onto the big sofa at the bottom of the couch (or, by the elevator, at a 500 m mark)
    lvCard.want = !halfStart && !dailyRun && !BOSS_LINK && !lvCard.seen.has(LV.n) && !params.has('nolvcard');
    setupRun(dailyRun ? 0 : halfStart || (BOSS_LINK ? BOSS_MARKS[0] - 6 : Number(params.get('from')) || liftNow())); halfStart = 0;   // ?boss: just under the boss. A boss beaten since the game was opened: from its cushion
    leaveRoom();
    kids.forEach((k, i) => { k.root.visible = i === who; });
    bob.root.scale.setScalar(me().scale); bob.root.position.set(0, run.base, 0);
    B.y = run.base; startCloud.position.set(0, run.base - 0.62, 0); startCloud.visible = true;
    camBlend = 0; camBlendTarget = 0; camY = camTargetY = run.base + 3.5; runGoals = []; openAtStart = canList(); askDone = false; sneezeN = 0; r17Reset(); pitReset();
    stageShown = meta.stageAt(run.startM); stormSaid = false; twistReset();
    if (run.startM > 0 && LK().floorNames) setTimeout(() => pop(zoneOf(run.startM).name.toUpperCase(), 'zone', { x: VW() / 2, y: window.innerHeight * 0.3 }), 500);
    if (dailyRun) setTimeout(() => pop("TODAY'S COUCH", 'zone', { x: VW() / 2, y: window.innerHeight * 0.3 }), 500);
  } else run.base = 0;
  state = 'launch';
  launchT = 0;
  tiltRecenter();
  if (BDAY) { B.x = SOLO ? 0 : bob.root.position.x; B.z = 0; }
  ui.title.classList.add('out');
  show(ui.menu, false);
  show(ui.over, false);
  if (SOLO) { wallet = meta.pennies(); ui.hudBolts.textContent = String(wallet); PK.meter(chipEl, wallet); PK.puffTimer(ui.hud, chipEl, 0, 1); puffReset(); if (params.has('puff')) { puffHeld = true; puffBtnShow(true); } }   // ?puff: start every climb with a cheese puff in hand, to try the jump
  maxY = run.base; runBolts = 0; nextMilestone = Math.floor(run.startM / 100) * 100 + 100; perfectStreak = 0;
  runFinds = []; runNew = []; runCurses = []; runBites = []; lastHurt = { kind: '', rare: '', t: -99 }; dead = 0;
  refill(); combo = 0; comboT = 0; bestCombo = 0; pound = false; swapCD = 0; kickCD = 0; kickT = 0;
  if (SOLO) { ribbonSet(save.best); lastSet(); R10.close = 0; R10.closeT = -9; R10.lastTop = -99; R10.rollTold = false; r9Reset(); lmReset();   /* round 9: the first climb from the title never showed its floor's landmark (it was put and dropped while still in the living room) */ ui.height.classList.remove('gold'); level.kind = run.startM === 0 && !dailyRun && (pull.warmOn() || params.has('kind'));    /* round 10: the kinder start also brings one pillow that catches a fall (wider seats alone barely helped the youngest) */ }
  hold = null; gum = false; stuck = 0; chan = SOLO ? 8 : 4; met = new Set(); stopRide(); tvOff(); H.came = false; handReset(run.startM); geoReset(run.startM); hitStop = 0; punch = 0; trailT = 0; goalKey = '';
  gaze?.reset(); curse.kind = ''; curse.t = 0;
  setTeamUi();
  // platforms spring into existence, bottom to top. The daily tower is built from the date.
  level.rand = BDAY && dailyRun ? seeded(daySeed()) : Math.random;
  if (BDAY && dailyRun) { const c = checkIn(); if (c.grew && c.streak > 1) setTimeout(() => toast(`${c.streak} days in a row!`, "Today's couch"), 1400); }
  floodReset(); keySync(); SEATS.theme = LK().seats; SEATS.fork = !!LK().flood; level.lv = LK().hassles; level.reset(run.base + 1.2); tapeMarks(); bossArm(); minis.reset(run.startM, SOLO && !BOSS_LINK && !params.has('nominis'), LK().minis);
  level.fill(camY + 30); bossClear();
  level.platforms.forEach((p, i) => { p.group.scale.setScalar(0.001); (p as any).born = -0.04 * i; });
  level.bolts.forEach((b) => b.m.scale.setScalar(0.001));
  ui.hint.textContent = BDAY ? (tilt.active || matchMedia('(pointer: coarse)').matches ? `Tilt to steer · Tap to ${moveWord()}` : `Arrows to steer · Space to ${moveWord()}`) : tilt.active ? 'Tilt to steer · Tap to fire your rocket boots' : (matchMedia('(pointer: coarse)').matches ? 'Tilt or drag to steer · Tap to fire your rocket boots' : 'Arrows to steer · Space to fire your rocket boots');
  let runs = 0; try { runs = Number(localStorage.getItem(K('ung_runs')) || 0); localStorage.setItem(K('ung_runs'), String(runs + 1)); } catch { /* storage blocked */ }
  const touchy = matchMedia('(pointer: coarse)').matches;
  show(ui.hint, SOLO ? runs < 1 && !touchy : save.best < 40 || (BDAY && runs < 4));
  if (SOLO && runs < 1 && !touchy) setTimeout(() => show(ui.hint, false), 7000);
  // round 8: the standalone teaches with a moving picture, no sentence. Round 18 (Luke: "lose the tilt graphic. You can show
  // a quick phone tilting the first time you play"): the very first climb only, for a few seconds: a phone rocking side to
  // side where tilt works, the sliding finger where it does not. Never again after that.
  // ship plan: the first climb ever gets one card, "Tilt to steer / Tap to kick" (keys on a computer), for a few seconds. It
  // takes the place of the moving finger and the line of words. ?teach shows it again, ?nohint never
  const fc = document.getElementById('firstCard'), fq = new URLSearchParams(location.search);
  if (SOLO && fc) {
    const on = (runs < 1 || fq.has('teach')) && !fq.has('nohint') && !BOSS_LINK;
    const steer = fc.querySelector('.fc-steer'), kk = fc.querySelector('.fc-kick');
    if (steer) steer.textContent = touchy || tilt.active ? (tilt.active || 'DeviceOrientationEvent' in window ? 'Tilt to steer' : 'Drag to steer') : 'Arrows to steer';
    if (kk) kk.textContent = touchy || tilt.active ? 'Tap to kick' : 'Space to kick';
    fc.querySelector('.fc-ph')?.toggleAttribute('hidden', false);
    show(fc, false); clearTimeout(fcTimer); fcWant = on; if (on) show(ui.hint, false);   // it goes up once he is climbing (fcStep)
  }
  if (SOLO && teachEl && !fc) {
    const q = new URLSearchParams(location.search), on = (runs < 1 && touchy || q.has('teach')) && !q.has('nohint');
    teachEl.classList.toggle('tip', tilt.active || 'DeviceOrientationEvent' in window || q.get('teach') === 'tilt');
    show(teachEl, on); clearTimeout(teachTimer);
    if (on) { setTimeout(() => { if (!tilt.active && q.get('teach') !== 'tilt') teachEl.classList.remove('tip'); }, 1200); teachTimer = window.setTimeout(() => show(teachEl, false), 4500); }
  }
}

function boost() {
  if (BDAY) return kick();   // Couch World has no rocket boots: a tap is her power move
  if (state !== 'play' || !B.boostReady || B.rush > 0) return;
  const perfect = Math.abs(B.vy) < 3.2;
  B.boostReady = false;
  B.vy = Math.max(B.vy, 0) * 0.3 + BOOST + (perfect ? PERFECT_BONUS : 0);
  B.boostTrail = 0.45;
  bob.thrust = 1.2;
  level.target.flame = 0.4;   // moths notice the flame
  bob.play('boost', 0.08);
  bob.kick(-6);
  shake = Math.max(shake, 0.18);
  audio.boost(perfect);
  vibrate(perfect ? 30 : 15);
  particles.emit(B.x, B.y, 0, 18, { color: [0xffffff, 0xffe0f0, 0xd8f4ff], speed: 4, up: -2, size: 0.2, life: 0.6, grow: 1.5 });
  if (perfect) {
    perfectStreak++;
    pop(perfectStreak > 1 ? `PERFECT x${perfectStreak}!` : 'PERFECT!', 'perfect');
    collect(2 + perfectStreak, true);
    if (perfectStreak >= 3) { shake = 0.3; flash(); }
  } else { perfectStreak = 0; pop('BOOST!', 'boost'); }
  show(ui.hint, false);
}

// a coin picked up: a penny chinks, silver rings and says what it was worth
function pickCoin(b: Bolt, quiet = false) {
  if (SOLO) { buttonGot(1, b.x, b.y, quiet); R9.coinless = false; goal('coin', 1, b.y * METERS); particles.emit(b.x, b.y, 0, 22, { color: [0xd63c2c, 0xff8f7c, 0xfff6e0, 0xf2c14e], speed: 5.5, size: 0.09, life: 0.55 }); return; }
  R9.coinless = false;
  goal('coin', b.v, b.y * METERS); if (b.v > 1) goal('silver', 1, b.y * METERS);
  const k3 = tv.t > 0 ? 3 : 1;   // channel 13: everything is worth three
  coinFly(b.x, b.y, b.v > 1);
  if (b.v > 1) {
    collect(b.v * k3, true); if (!quiet) audio.silver(b.v);
    pop('+' + b.v * k3 * mult(), 'perfect', toScreen(b.x, b.y + 0.6));
    particles.emit(b.x, b.y, 0, b.v >= 25 ? 16 : 10, { color: [0xdde3ec, 0xffffff, 0xbfefff], speed: 5, size: 0.09, life: 0.5 });
  } else {
    collect(k3, SOLO || quiet);
    if (SOLO) { if (!quiet) { audio.coin(4); audio.ready(); } pop('+' + k3 * mult(), 'perfect', toScreen(b.x, b.y + 0.6)); }   // round 11: each penny is an event
    particles.emit(b.x, b.y, 0, SOLO ? 14 : 8, { color: [0xe08a4f, 0xffd2a8, 0xffffff], speed: 4, size: 0.08, life: 0.4 });
  }
}
/** buttons are the only money (Luke 2026-12-05): one for each picked up on a climb, kept the moment it is picked up */
let wallet = meta.pennies();
// Luke 2026-12-07: "a big show ... I wanna be reminded I have another button! Only need ten to buy the halfway mark". Each
// button: a click and a chime a step higher than the last (ten steps to ten), a ring and glints where it was, the button
// jumps up big and flies into the counter, the ring round the counter fills a tenth, and a line under it says how many more.
// The tenth: a little fanfare, HALFWAY READY stamped across the screen, the ring goes gold.
const BTN_STEPS = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];   // a major scale, one step a button
function buttonGot(n: number, x: number, y: number, quiet = false) {
  const before = meta.pennies();
  meta.buttonsAdd(n); wallet = meta.pennies(); runBolts += n;
  const have = wallet, ten = before < PK.HALF_PRICE && have >= PK.HALF_PRICE;
  const k = have >= PK.HALF_PRICE ? 9 : Math.max(0, have - 1) % 10;
  if (!quiet) { audio.sfx('penny', 1, Math.pow(2, BTN_STEPS[k] / 12)); audio.sfx('btnCall'); }
  const p = toScreen(x, y);
  PK.ring(ui.pops, p.x, p.y, ten ? 'gold' : 'btn'); PK.sparks(ui.pops, p.x, p.y, ten ? 14 : 10, ten ? 'gold' : 'btn', ten ? 120 : 80);
  PK.callout(ui.pops, p.x, p.y - 105, 'BUTTON COLLECTED!');
  vibrate(ten ? 40 : 15);
  PK.flyTo(ui.pops, p, chipEl, () => {
    ui.hudBolts.textContent = String(wallet); PK.meter(chipEl, wallet);
    if (!quiet) { audio.sfx('kaching'); if (ten) setTimeout(() => audio.sfx('tenButtons'), 300); }
    if (chipEl) { chipEl.classList.remove('bump', 'big'); void chipEl.offsetWidth; chipEl.classList.add(ten ? 'big' : 'bump'); }
    if (state !== 'play') return;
    const [big, small, cls] = PK.buttonLine(wallet); PK.toast(ui.hud, chipEl, big, small, cls);
    if (ten) { PK.banner('HALFWAY READY!', `${PK.HALF_PRICE} buttons = start at ${PK.HALF_M} m`, 'gold'); hitStop = Math.max(hitStop, 0.06); }
  });
}
function collect(n: number, silent = false) {
  if (SOLO) return;   // the old penny payouts (kicks, goals, combos) pay nothing now
  runBolts += n * mult();
  if (DBG_PEN) { const k = (new Error().stack ?? '').split('\n')[2]?.trim().slice(3, 40) ?? '?'; const P = ((window as any).__pen ||= {}); P[k] = (P[k] || 0) + n * mult(); }
  if (!silent) { audio.coin(boltCombo); boltCombo++; boltComboT = 0.6; }
}

function groundPound() {
  // George's companion move: he grabs on and you both drop like a sack of potatoes.
  // Whatever you land on gives a huge bounce, and anything in the way is flattened.
  if (!BDAY || companion !== 'george' || state !== 'play' || pugCharge <= 0 || B.rush > 0) return;
  pugCharge = 0; setTeamUi();
  zzzT = 0;
  pound = true;
  B.vy = -24; B.float = 0;
  bob.play('fall', 0.05); bob.kick(-6);
  pop('GROUND POUND!', 'boost');
  audio.whoosh(); vibrate(20);
}

// Dad's move (round 14, Luke: "the cannonball thing isn't really working... a funny move and maybe he says something"):
// THE BIG SNEEZE. A tap and Dad sneezes, a huge one: his head snaps forward, a cloud of couch dust blows out, and anything
// near him is blown away ("BLESS YOU!"). The first sneeze of a jump kicks him back up a little, the way a big sneeze
// would. He has dust up his nose for the whole climb, so he can sneeze as often as you like.
const SNEEZE_WORDS = ['AH-CHOO!', 'AAH-CHOO!', 'HA-CHOO!', 'AH... AH... CHOO!', 'ACHOO!', 'Ah-CHOO! Sorry.', 'HUP-CHOO!', "CHOO! 'Scuse me."];
let sneezeN = 0;
function sneeze() {
  if (state !== 'play' || paused || B.rush > 0 || hold) return;
  const who = me();
  kickFoot = null; kickCD = Math.max(KICK_CD, who.moveTime + 0.1); kickT = who.moveTime; kickHits = 0; kickR = who.reach;
  const dir = Math.abs(B.vx) > 0.4 ? Math.sign(B.vx) : cartDir; cartDir = dir;
  bob.spin = 0; B.spinV = 0; pound = false; (bob as any).tuck = 0;
  (bob as any).sneeze = 1;   // cast.ts: the head and shoulders snap forward and come back
  if (airMove > 0 && B.vy < 7) { airMove = 0; B.vy = Math.max(B.vy, 0) * 0.3 + 7.5; bob.kick(-5); }
  const w = sneezeN < 2 ? SNEEZE_WORDS[sneezeN] : SNEEZE_WORDS[Math.floor(Math.random() * SNEEZE_WORDS.length)]; sneezeN++;
  { const q = toScreen(B.x, B.y + 2.2); keepClear(popText(ui.pops, w, THREE.MathUtils.clamp(q.x, 90, VW() - 90), q.y, 'boost sneezew')); } audio.sneeze(); vibrate(18);
  // the dust cloud blows out in front of him (toward the camera) and to both sides
  particles.emit(B.x, B.y + 1.15, 0.5, 26, { color: [0xf2e6cf, 0xd9c3a0, 0xffffff], speed: 5.5, up: 0.6, size: 0.16, life: 0.55, grow: 1.6, spread: 1.4 });
  spellT = 0.2; spellRing.position.set(B.x, B.y + 0.9, 0.1);
  show(ui.hint, false); setKickUi();
}

function tag(i: number) {
  if (SOLO) return;   // one of the family per climb
  if (!BDAY || (state !== 'play' && state !== 'dive') || paused) return;
  const cur = heroIdx();
  if (i === cur || swapCD > 0 || i < 0 || i >= kids.length) return;
  swapCD = 0.3;
  const prev = bob;
  prev.root.visible = false; prev.thrust = 0;
  bob = kids[i];
  bob.root.visible = true; bob.spin = 0; bob.twirl = prev.twirl; bob.lean = prev.lean; bob.idle = false;
  bob.root.position.set(B.x, B.y, B.z);
  bob.play(B.vy > 1 ? 'jump' : 'fall', 0.05); bob.kick(-5);
  bubble.visible = false; B.float = 0;
  B.boostReady = charges[i] > 0;
  setTeamUi();
  audio.whoosh(); vibrate(12);
  const col = i === 0 ? [0xc8b4ff, 0xffffff] : i === 1 ? [0x7fffe0, 0xffffff] : [0xffc66b, 0xffffff];
  particles.emit(B.x, B.y + 0.7, 0, 22, { color: col, speed: 4.5, size: 0.11, life: 0.45, grow: 1 });
  pop(['KEIRA!', 'MILA!', 'GEORGE!'][i], 'tag', toScreen(B.x, B.y + 2.1));
}

function addCombo(at: { x: number; y: number }, label: string) {
  combo = Math.min(combo + 1, 9); comboT = COMBO_TIME; bestCombo = Math.max(bestCombo, combo);
  pop(`${label} x${mult()}`, 'combo', { x: at.x, y: at.y - (combo % 3) * 30 });
  audio.coin(combo + 2);
}

const eyeAt = new THREE.Vector3();
function updateGaze(dt: number) {
  if (!gaze) return;
  const active = state === 'play' && maxY * METERS > 90;
  const ws = scenery instanceof WeirdScenery ? scenery : null;
  if (ws) ws.eye.getWorldPosition(eyeAt); else eyeAt.set(0, camY + halfH, -20);
  const ev = gaze.update(dt, active, eyeAt, B.x, B.y + 0.7, time, maxY * METERS);
  if (ev === 'open') {
    audio.rip(); book.see('eye'); vibrate(40); shake = Math.max(shake, 0.25);
    pop('RRRIP!', 'eye', { x: VW() / 2, y: window.innerHeight * 0.2 });
  }
  if (ev === 'lock') audio.lampAim();
  if (ev === 'fire') {
    // his lamp lands where she was. It does not hurt anything: it is warm, and it sends whatever it finds back down.
    audio.lamp(); shake = Math.max(shake, 0.22);
    particles.emit(gaze.tx, gaze.ty, 0, 22, { color: [0xffd9a0, 0xfff3d0, 0xffffff], speed: 3.5, up: -2.5, size: 0.1, life: 0.7 });
    if (state === 'play' && B.hurt <= 0 && B.rush <= 0 && gaze.missBy(eyeAt, B.x, B.y + 0.7) < 0.6) {
      // found: carried back down toward the cushions, which is toward home
      B.hurt = 1.2; B.vy = Math.min(B.vy, -6); pound = false; (bob as any).tuck = 0; hold = null; runBites.push('eye'); lastHurt = { kind: 'eye', rare: '', t: time };
      if (combo > 0) pop('COMBO LOST', 'zzz', toScreen(B.x, B.y + 2.4)); combo = 0; comboT = 0;
      audio.whoosh(); vibrate(60);
      pop('SENT BACK!', 'eye');
    } else if (state === 'play' && B.hurt <= 0) {
      addCombo(toScreen(B.x, B.y + 2.4), 'DODGED');
    }
  }
  if (ws) ws.stare = gaze.stare;
  document.body.classList.toggle('stare', gaze.phase !== 'idle' && (state === 'play' || state === 'dive'));
}

// ---------------------------------------------------------------- team & combo HUD
const teamEl = document.getElementById('team');
const comboEl = document.getElementById('combo');
const curseEl = document.getElementById('curse');
// the kick ring: fills as the kick comes back, glows when it is ready
const kickEl = document.getElementById('kick');
const kickArc = kickEl?.querySelector<SVGCircleElement>('.fg') ?? null;
let kickShown = -1;
function setKickUi() {
  if (!kickEl || !kickArc) return;
  const f = 1 - kickCD / KICK_CD, q = Math.round(f * 200);
  if (q === kickShown) return;
  kickShown = q;
  kickArc.style.strokeDashoffset = String((1 - f) * 157.1);
  kickEl.classList.toggle('ready', kickCD <= 0);
}
function setTeamUi() {
  if (!teamEl) return;
  const cur = heroIdx();
  teamEl.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
    const i = Number(b.dataset.i);
    b.classList.toggle('on', i === cur);
    b.classList.toggle('ready', true);
    const dots = b.querySelector('i');
    if (dots) dots.textContent = '';
  });
  const cb = document.getElementById('compBtn');
  if (cb) {
    cb.className = companion ?? '';
    show(cb, companion !== null);
    cb.classList.toggle('ready', companion === 'george' ? pugCharge > 0 : true);
    cb.innerHTML = companion === 'george' ? `<b>G</b>POUND<i>${pugCharge > 0 ? '•' : ''}</i>` : '<b>O</b>OWL<i>fetch</i>';
  }
}
teamEl?.querySelectorAll<HTMLButtonElement>('button[data-i]').forEach((b) => {
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); tag(Number(b.dataset.i)); });
});
document.getElementById('compBtn')?.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); groundPound(); });

// coming from the house: a way back, and the house can pick who plays
function setHouseUi() {
  for (const id of ['houseBtn', 'overHouse']) { const el = document.getElementById(id); if (el) show(el, FROM_HOUSE); }
}
if (FROM_HOUSE) {
  // they came down the couch from the house, so the way home is as big a ticket as AGAIN, and the start screen is the small one
  const oh = document.getElementById('overHouse'), hm = document.getElementById('home');
  if (oh && hm) { oh.classList.add('gobtn'); oh.innerHTML = 'HOME'; oh.parentElement!.parentElement!.insertBefore(oh, oh.parentElement); hm.innerHTML = '<b>start screen</b>'; }
}
// the swap badges wear the girls' faces (the same pictures as the start screen)
for (const who of ['keira', 'mila']) {
  const face = document.querySelector<HTMLElement>(`.hero.${who} .face`), badge = document.querySelector<HTMLElement>(`#team .${who} b`);
  if (face && badge) { const img = getComputedStyle(face).backgroundImage; if (img && img !== 'none') { badge.style.backgroundImage = img; badge.classList.add('pic'); } }
}
for (const id of ['houseBtn', 'overHouse']) { const el = document.getElementById(id); if (el) el.onclick = () => { audio.click(); location.href = HOUSE_URL; }; }

// the Book page for each lost thing that stands in for a seat
const LOOK_PAGE: Record<string, string> = { footrest: 'footrest', band: 'band', wrap: 'wrap', quarter: 'spinner', battery: 'battery', slipper: 'slipper', kernel: 'kernel', puff: 'puff', fork: 'fork', spoon: 'spoon', remote: 'oldremote', tray: 'tvdinner', card: 'king', bunny: 'bunny', breath: 'breath' };
function meet(id: string) { if (!BDAY || met.has(id)) return false; met.add(id); book.see(id); return true; }

// round 9: a short memory of what just happened, for the bot's fall statistics (tools/solo9) and the fairness checks
const trail: { t: number; tag: string }[] = [];
function ev(tag: string) { trail.push({ t: time, tag }); if (trail.length > 40) trail.shift(); }
// No near misses (Luke): a seat whose top would come up to her head or lower at the top of a jump is a seat
// she makes. While she is rising under one, gravity eases off just enough that the jump tops out a little above it,
// so it reads as a big effort rather than a tug. Anything higher is kept off to the side by the generator (world.ts nearMiss).
const CATCH_MIN_G = 0.4;    // never ease gravity below this share (a late sideways steer under a seat gets no help)
let catching = false;
function reachG(g: number) {
  catching = false;
  if (SOLO) return g;   // round 22 (Luke: "it looks like the game automatically floats you up to it and it doesnt look good"): honest jumps, no help up
  if (B.vy <= 0 || state !== 'play' || B.rush > 0) return g;
  const apex = B.y + (B.vy * B.vy) / (2 * g);
  let best = Infinity;
  for (const p of level.platforms) {
    if (p.broken) continue;
    const top = p.y + PLAT_H / 2;
    if (top <= apex || top > apex + CATCH || top < B.y) continue;
    if (Math.abs(B.x - p.x) >= p.w / 2 + 0.28) continue;
    if (top < best) best = top;
  }
  if (best === Infinity) return g;
  const g2 = (B.vy * B.vy) / (2 * (best + 0.18 - B.y));
  if (g2 < g * CATCH_MIN_G) return g;
  catching = true;
  return g2;
}

function land(p: Platform) {
  ev('land:' + (p.look || p.type));
  if (SOLO) seatLanded(p);
  const top = p.y + PLAT_H / 2;
  if (SOLO && (bob as any).flopped) { audio.flump(); audio.thwung(0.2); shake = Math.max(shake, 0.25); bob.kick(-9); particles.emit(B.x, top + 0.1, 0.2, 14, { color: [0xd9c3a0, 0xf2e6cf, 0xffffff], speed: 2.4, up: 1.6, size: 0.07, life: 0.5, spread: 1.2 }); }   // round 11: Dad, flat on his back
  if (SOLO && state === 'play') { if (top < R10.lastTop - 0.8 && top < camY - halfH + CLOSE_BAND) closeCall(p); R10.lastTop = top; }
  B.y = top;
  B.vy = BOUNCE * (SOLO ? me().bounce * run.bounce : 1);
  if (SOLO) cheesyBounce(top);
  justLanded = true;
  refill(); setTeamUi();
  p.bounce = 1;
  if (p.look) meet(LOOK_PAGE[p.look]);
  if (SOLO && pitDue && state === 'play' && !pound && !hold && B.rush <= 0 && B.hurt <= 0 && p.type === 'normal' && !p.look && !(bob as any).flopped) pitStart(top, p);
  if (pound) {
    // George's ground pound lands: a mega bounce, and crumbly platforms are smashed to bits
    pound = false; (bob as any).tuck = 0;
    B.vy = SOLO ? BOUNCE * 1.34 : SPRING * 0.92;
    if (SOLO) {
      // the thump: everything near where he lands is knocked flying
      kickHits = 0;
      const R = 2.7 + (run.jars.has('flannel') ? 0.7 : 0);
      for (const h of level.hazards) if (h.alive && h.kind !== 'lolly' && Math.hypot(h.x - B.x, hazY(h) - top) < R) kickHit(h);
      spellT = 0.2; kickR = R;
    }
    bob.kick(14); bob.play(SOLO ? 'jump' : 'flip', 0.05);
    shake = Math.max(shake, 0.45); vibrate(50); hitStop = 0.07; launchFx(0.8);
    audio.crumble(); audio.spring();
    if (SOLO && meId() === 'dad') { pop('OOF!', 'boing'); audio.oof(); heroSayOnce('flop', FLOP_LINES, 0.35); } else pop('KA-THUMP!', 'boing');
    particles.emit(B.x, top, 0, 26, { color: [0xffc66b, 0x8a7a6a, 0xffffff], speed: 6, up: 2, size: 0.16, life: 0.6, grow: 1, spread: 2 });
    if (p.type === 'crumble') level.breakPlatform(p);
    if (p.type === 'popcorn') popKernel(p);
    gum = false;
    return;
  }
  bob.kick(9);
  bob.play('land', 0.06);
  (bob as any).landed?.(); landT = 0; landTop = top;
  const colors = p.look === 'puff' ? [0xff9420, 0xffc060, 0xffe0a0] : p.look === 'kernel' ? [0xfff6dc, 0xffffff, 0xf6b62e] : p.look === 'bunny' ? [0xd8d2e6, 0xffffff, 0xbdb6cc]
    : p.type === 'crumble' ? [0xc98a4b, 0x7a4a22] : p.type === 'moving' ? [0xffffff, 0x2fd4ff] : [0xffffff, 0xffd6f2, 0xbff3ff, 0xfff3a0];
  particles.emit(B.x, top, 0, 10, { color: colors, speed: 3, up: 1, size: 0.13, life: 0.45, grow: 1, spread: 1.4 });

  // round 4: the new things down the couch (newthings.ts)
  if (p.look === 'footrest') {
    p.act = 0; B.vy = LAUNCH.footrest; gum = false; goal('spring'); launchFx();
    bob.play('flip', 0.05); (bob as any).flailOut?.(B.x > p.x ? 1 : -1); audio.clunk();
    shove = Math.sign(B.x - p.x || 1) * 1.5;
    shake = Math.max(shake, 0.25); vibrate(25);
    return;
  }
  if (p.look === 'band') {
    const u = THREE.MathUtils.clamp(1 - Math.abs(B.x - p.x) / (p.w / 2), 0, 1);
    B.vy = BOUNCE * (1 + LAUNCH.bandUp * u); gum = false; p.bounce = 0.6 + u;
    audio.thwung(u); vibrate(15);
    if (u > 0.6) bob.play('flip', 0.05);
    return;
  }
  if (p.look === 'wrap') {
    const n = popWrap(p);
    B.vy = BOUNCE * 1.1; gum = false;
    audio.pop(); vibrate(12);
    particles.emit(B.x, top, 0.2, 6, { color: [0xeaf6ff, 0xffffff], speed: 2.5, up: 1, size: 0.07, life: 0.3 });
    if (n >= 3) audio.crumble();
    return;
  }
  if (p.look === 'quarter') {
    const lean = quarterLean(p); (p as any).wob = 1;
    shove = (lean >= 0 ? 1 : -1) * LAUNCH.quarterSide * (0.5 + Math.abs(lean) * 0.5);
    audio.ring(); vibrate(15);
    if (Math.abs(lean) > 0.4) (bob as any).flailOut?.(shove, 0.6);
    return;
  }
  if (p.look === 'battery') {
    shove = Math.sign(p.vx || 1) * LAUNCH.batterySide;
    (bob as any).flailOut?.(shove, 0.5);
    audio.boing(0.7);
    return;
  }
  if (p.look === 'slipper') {
    pressSlipper(p); B.vy = BOUNCE * (SOLO ? me().bounce * run.bounce : 1) * 0.96;
    audio.flump();
    particles.emit(B.x, top, 0.1, 6, { color: [0xd8b898, 0xeee2cc], speed: 1.5, up: 0.6, size: 0.1, life: 0.5, grow: 1 });
    return;
  }
  if (p.type === 'spring' && !(SOLO && !p.look && Math.abs(B.x - p.x) > SPRING_HALF)) {   // round 20 (Luke: "if you land beside it's a normal bounce")
    B.vy = SPRING; gum = false; goal('spring'); launchFx();
    if (SOLO && meta.knobs(top * METERS).snap) {
      // round 5: rusty springs. One good bounce and it snaps
      p.broken = true; p.group.visible = false; audio.crumble();
      particles.emit(p.x, top, 0, 14, { color: [0x8a5a3a, 0xb07a4a, 0x5a4030], speed: 4, up: 1, size: 0.09, life: 0.6, spread: 1.2 });
    }
    bob.play('flip', 0.05);
    audio.spring();
    pop('BOING!', 'boing');
    shake = Math.max(shake, 0.25);
    vibrate(25);
    return;
  }
  if (p.type === 'bunny') {
    // the friendly dust bunny: springier than any spring
    B.vy = BUNNY; gum = false; p.bounce = 1.6; goal('bunny'); launchFx(1.3);
    bob.play('flip', 0.05);
    audio.spring(); audio.boing(1.5);
    pop('BOING!', 'boing');
    particles.emit(B.x, top, 0, 16, { color: [0xd8d2e6, 0xffffff, 0xf2a4b8], speed: 4, up: 2, size: 0.12, life: 0.7, grow: 0.6, spread: 1.6 });
    shake = Math.max(shake, 0.3); vibrate(30);
    return;
  }
  if (p.type === 'popcorn') {
    // one bounce and the kernel goes off under her
    B.vy = POP; gum = false; launchFx(0.5);
    popKernel(p); audio.kernel();
    pop('POP!', 'boing');
    particles.emit(p.x, top, 0, 14, { color: [0xfff6dc, 0xffffff, 0xf6b62e], speed: 5, up: 2, size: 0.12, life: 0.5, spread: 1.5 });
    shake = Math.max(shake, 0.15); vibrate(20);
    return;
  }
  if (p.type === 'fork') {
    // a diving board: the nearer the tip (the far end from where it is stuck in), the bigger the spring
    const u = THREE.MathUtils.clamp((-(p.side ?? 1) * (B.x - p.x) + p.w / 2) / p.w, 0, 1);
    B.vy = BOUNCE * (1 + LAUNCH.forkUp * u); gum = false; p.bounce = 0.5 + u;
    audio.twang(u);
    // out from the wall it is stuck in, toward the open middle
    if (u > 0.3) shove = -(p.side ?? 1) * LAUNCH.forkSide * u;
    if (u > 0.55) { launchFx(0.6); pop('TWANG!', 'boing'); bob.play('flip', 0.05); (bob as any).flailOut?.(-(p.side ?? 1)); vibrate(20); }
    return;
  }
  if (p.type === 'spoon') {
    // she drops into the bowl; a moment later the spoon flings her
    hold = { kind: 'spoon', t: 0, p }; p.act = 0; B.vy = 0; B.vx = 0; gum = false; shove = 0;
    audio.clink();
    return;
  }
  if (p.type === 'crumble') { level.breakPlatform(p); audio.crumble(); if ((PLAT_STYLE === 'a' || LK().seats) && !p.look) fluffPoof(p); }
  if (p.type === 'star' && (p.star || p.look === 'breath')) { gum = false; startDive(); return; }
  if (BDAY && p.look === 'remote') {
    chan = chan >= 13 ? 2 : chan + 1; goal('channel');
    audio.channel(chan); if (SOLO && chan === 13) tv13();
    pop('CH ' + chan, 'perfect', toScreen(p.x, top + 1.1));
  }
  if (BDAY && p.look === 'tray' && !met.has('warm')) {
    met.add('warm'); pop('STILL WARM', 'find', toScreen(p.x, top + 1.2));
    particles.emit(p.x, top + 0.2, 0, 12, { color: [0xffffff, 0xfff3d0], speed: 0.8, up: 1.6, size: 0.14, life: 1.1, grow: 0.8, spread: 1.6 });
  }
  if (gum) {
    // gum on her shoe from the fuzzy lollipop: this bounce barely gets off the seat
    gum = false; B.vy *= 0.58;
  }
  audio.boing(0.9 + Math.random() * 0.25);
}

// What happens while one of the lost things has hold of her (see `hold`).
function holdStep(dt: number) {
  const h = hold; if (!h) return;
  if (B.hurt > 0 || state !== 'play') { hold = null; return; }
  h.t += dt;
  if (h.kind === 'spoon') {
    const top = h.p.y + PLAT_H / 2;
    B.vx = 0; B.vy = 0; B.x += (h.p.x - B.x) * Math.min(1, dt * 22);
    B.y = top - spoonDip(h.t);
    if (h.t >= SPOON_HOLD) {
      hold = null; B.y = top; B.vy = FLING + LAUNCH.spoonUp; launchFx();
      // the bowl swings up and over the thimble, so she goes up and a little toward the handle side
      shove = (h.p.side ?? 1) * LAUNCH.spoonSide;
      bob.play('flip', 0.05); bob.kick(-7); (bob as any).flailOut?.(h.p.side ?? 1);
      audio.fling(); pop('FLING!', 'boing'); shake = Math.max(shake, 0.25); vibrate(25);
      particles.emit(B.x, top, 0, 12, { color: [0xdde3ec, 0xffffff, 0xf0c060], speed: 4, up: 3, size: 0.09, life: 0.45 });
    }
    return;
  }
  // the comb: up the teeth she goes, one pluck at a time
  const c = h.c;
  B.vx = 0; B.vy = 0; B.x += (c.x - B.x) * Math.min(1, dt * 20);
  B.y += COMB_RUN * (c.zip ? 1.25 : 1) * dt;
  if (c.zip) zipTo(c.m, B.y - c.y + 0.35);
  const tooth = Math.floor((B.y - c.y) / (c.zip ? 0.18 : COMB_STEP));
  if (c.zip && tooth !== h.n) { h.n = tooth; audio.zip(tooth); }
  else if (tooth !== h.n) { h.n = tooth; audio.pluck(Math.max(0, tooth)); c.shake = 1; particles.emit(c.x, B.y, 0.1, 2, { color: [0xf09a2c, 0xffe0a0], speed: 1.5, size: 0.06, life: 0.3 }); }
  if (B.y >= c.y + c.h - 0.05) {
    hold = null; B.vy = BOUNCE + 2; refill(); setTeamUi();
    bob.play('jump', 0.05); bob.kick(-6);
    pop('BRRRIP!', 'boing'); vibrate(20);
  }
}

function startDive() {
  state = 'dive';
  diveT = 0;
  dive.x0 = B.x; dive.y0 = B.y;
  if (BDAY) audio.breath(); else audio.dive();
  flash();
  vibrate(60);
  pop(BDAY ? 'WHOOSH!' : 'SUPER BOOST!', 'super', { x: VW() / 2, y: window.innerHeight * 0.32 });
  // a spiral of pennies to scoop up on the way
  level.fill(B.y + DIVE_RISE + 25);
  const nc = SOLO ? 5 : BDAY ? 20 : 14;   // round 11 (Luke): pennies are rare now, a few to aim for
  for (let i = 0; i < nc; i++) {
    const t = i / (nc - 1);
    level.tryBolt(Math.sin(t * Math.PI * 3) * 1.4, B.y + 3 + t * (DIVE_RISE - 6));
  }
}

// The end of a run, told one thing at a time: how high, where that is on the climb, what
// came back with you, and the one next thing to aim for. Tap the sheet to see it all at once.
function countUp(el: HTMLElement, to: number, fmt: (n: number) => string, delay: number, dur = 700) {
  el.textContent = fmt(0);
  const t0 = performance.now() + delay;
  const tick = () => {
    const u = Math.min(1, Math.max(0, (performance.now() - t0) / dur)), e = 1 - Math.pow(1 - u, 3);
    el.textContent = fmt(Math.round(to * e));
    if (u < 1 && state === 'over' && !$('recap').classList.contains('skip')) requestAnimationFrame(tick); else el.textContent = fmt(to);
  };
  requestAnimationFrame(tick);
}
// round 8: A PICTURE TO SEND. One tap on "share" makes a ticket with who, how far and which floor (and today's date when it
// was today's couch, the same couch for everybody that day), and hands it to the phone's own share sheet. Nothing is
// uploaded by the game and there is no account: where there is no share sheet the picture is simply saved.
const teachEl = document.getElementById('teach'); let teachTimer = 0, fcTimer = 0, fcWant = false;
/** the first-play card goes up the moment the climb is his to steer (after the dive and the first-time scene), for 5 s */
function fcStep() {
  if (!fcWant || state !== 'play' || pit || rst || lvCard.want || lvCard.t > 0.3) return; fcWant = false;   // after the level card
  const fc = document.getElementById('firstCard'); if (!fc) return;
  show(fc, true); clearTimeout(fcTimer); fcTimer = window.setTimeout(() => show(fc, false), 5200);
}
let lastRun: null | { m: number; floor: string; idx: number; who: string; face: string; daily: boolean; out: boolean; best: boolean } = null;
async function shareCard(): Promise<HTMLCanvasElement> {
  const r = lastRun!, W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!, SL = "'Alfa Slab One','Rockwell',serif", TY = "'Special Elite','Courier New',monospace";
  try { await Promise.all([(document as any).fonts.load(`80px ${SL}`), (document as any).fonts.load(`40px ${TY}`)]); } catch { /* the fallbacks will do */ }
  // the living room wall, and the back of the couch along the bottom
  g.fillStyle = '#31504a'; g.fillRect(0, 0, W, H);
  for (let x = 30; x < W; x += 120) { g.fillStyle = 'rgba(214,190,130,.16)'; g.fillRect(x, 0, 5, H); g.fillStyle = 'rgba(12,26,24,.2)'; g.fillRect(x + 56, 0, 14, H); }
  const vg = g.createRadialGradient(W / 2, H * 0.45, 200, W / 2, H * 0.45, 900); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#b8683a'; g.beginPath(); g.roundRect(-40, H - 170, W + 80, 260, 70); g.fill();
  g.fillStyle = '#c87a46'; for (let i = 0; i < 3; i++) { g.beginPath(); g.roundRect(20 + i * 350, H - 150, 340, 220, 46); g.fill(); }
  g.fillStyle = 'rgba(60,24,10,.28)'; for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) g.fillRect(40 + i * 350 + k * 36, H - 140, 5, 200);
  // the ticket
  g.save(); g.translate(W / 2, 600); g.rotate(-0.035);
  const tw = 820, th = 960, x0 = -tw / 2, y0 = -th / 2;
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 40; g.shadowOffsetY = 16;
  g.fillStyle = '#f4ecdc'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + tw, y0); g.lineTo(x0 + tw, y0 + th);
  for (let i = 0; i <= 40; i++) g.lineTo(x0 + tw - (i / 40) * tw, y0 + th + (i % 2 ? 0 : 16));
  g.closePath(); g.fill(); g.shadowColor = 'transparent';
  g.fillStyle = '#231a1a'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = `76px ${SL}`; g.fillText('COUCH WORLD', 0, y0 + 120);
  g.font = `30px ${TY}`; g.fillText(r.out ? 'ALL THE WAY UP AND OUT' : r.daily ? "TODAY'S COUCH" : r.best ? 'HIGHEST CLIMB YET' : 'LOST AND FOUND DEPT.', 0, y0 + 172);
  g.setLineDash([10, 9]); g.lineWidth = 3; g.strokeStyle = '#231a1a'; g.beginPath(); g.moveTo(x0 + 50, y0 + 205); g.lineTo(x0 + tw - 50, y0 + 205); g.stroke();
  g.font = `230px ${SL}`; const num = r.m.toLocaleString('en-US'), nw = g.measureText(num).width; g.font = `92px ${SL}`; const mw = g.measureText(' m').width;
  g.font = `230px ${SL}`; g.textAlign = 'left'; g.fillText(num, -(nw + mw) / 2, y0 + 440, tw - 140); g.font = `92px ${SL}`; g.fillText(' m', -(nw + mw) / 2 + Math.min(nw, tw - 140), y0 + 440);
  g.textAlign = 'center'; g.beginPath(); g.moveTo(x0 + 50, y0 + 500); g.lineTo(x0 + tw - 50, y0 + 500); g.stroke(); g.setLineDash([]);
  // who it was: the photo from the picker, on a strip of tape
  const img = new Image(); if (r.face) await new Promise<void>((ok) => { img.onload = () => ok(); img.onerror = () => ok(); img.src = r.face; });
  g.save(); g.translate(x0 + 200, y0 + 715); g.rotate(-0.06);
  g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 14; g.shadowOffsetY = 5; g.fillRect(-120, -140, 240, 300); g.shadowColor = 'transparent';
  g.fillStyle = '#31504a'; g.fillRect(-104, -124, 208, 208);
  if (img.naturalWidth) g.drawImage(img, -104, -124, 208, 208);
  g.fillStyle = '#231a1a'; g.font = "44px 'Permanent Marker','Comic Sans MS',cursive"; g.fillText(r.who, 0, 136);
  g.fillStyle = 'rgba(232,180,79,.85)'; g.fillRect(-52, -160, 104, 36);
  g.restore();
  g.textAlign = 'left'; g.fillStyle = '#231a1a'; g.font = `34px ${TY}`; g.fillText(r.out ? 'climbed out past' : 'climbed to', x0 + 370, y0 + 630);
  g.fillStyle = '#1f6f6a'; g.font = `50px ${SL}`;
  const words = r.floor.split(' '); let line = '', ly = y0 + 700; for (const w of words) { if (line && g.measureText(line + ' ' + w).width > 400) { g.fillText(line, x0 + 370, ly); ly += 60; line = w; } else line = line ? line + ' ' + w : w; } g.fillText(line, x0 + 370, ly);
  g.fillStyle = '#231a1a'; g.font = `30px ${TY}`; g.fillText(`floor ${r.idx} of ${FLOORS.length}`, x0 + 370, ly + 56);
  if (r.daily) {
    const d = new Date(), mo = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][d.getMonth()];
    g.save(); g.translate(x0 + tw - 6, y0 - 6); g.rotate(0.09); g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 10; g.fillRect(-70, -60, 140, 150); g.shadowColor = 'transparent';
    g.fillStyle = '#c8372f'; g.fillRect(-70, -60, 140, 44); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = `28px ${SL}`; g.fillText(mo, 0, -27); g.fillStyle = '#231a1a'; g.font = `74px ${SL}`; g.fillText(String(d.getDate()), 0, 66); g.restore();
  }
  g.textAlign = 'center'; g.fillStyle = '#231a1a'; g.font = `30px ${TY}`; g.fillText(r.daily ? 'Same couch for everybody today.' : 'How far up can you get?', 0, y0 + th - 50);
  g.restore();
  return cv;
}
let sharing = false;
async function shareRun() {
  if (!lastRun || sharing) return; sharing = true; audio.click();
  try {
    const cv = await shareCard();
    const blob: Blob | null = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
    if (!blob) return;
    const file = new File([blob], `couch-world-${lastRun.m}m.png`, { type: 'image/png' }), nav = navigator as any;
    const text = lastRun.daily ? `${lastRun.m.toLocaleString('en-US')} m up today's couch.` : `${lastRun.m.toLocaleString('en-US')} m up the couch.`;
    if (nav.canShare?.({ files: [file] })) await nav.share({ files: [file], text });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  } catch { /* she closed the share sheet: nothing to say */ } finally { sharing = false; }
}
function showRecap(score: number, isBest: boolean, prevBest: number) {
  const recap = $('recap'); recap.classList.remove('skip');
  recap.onclick = (e) => { if (!(e.target as HTMLElement).closest('button')) recap.classList.add('skip'); };
  const zone = zoneOf(score), nz = nextZone(score);
  $('overTitle').textContent = cameOut() && levelWon ? `Level ${levelWon.n} beaten!` : cameOut() ? 'You made it out!' : isBest ? 'Your highest climb yet!' : score >= prevBest * 0.8 && score > 30 ? 'So close to your best' : score < 20 ? 'Oof. Shake it off' : 'Nice climb';
  show(ui.newBest, isBest);
  countUp(ui.overScore, score, (n) => n + ' m', 300);
  if (SOLO) { lastRun = { m: score, floor: zone.name, idx: ZONES.indexOf(zone) + 1, who: me().name, face: faces[Math.max(0, kids.indexOf(bob as Buddy))] ?? '', daily: dailyRun, out: cameOut(), best: isBest }; show($('shareBtn'), true); }
  ui.overBest.textContent = Math.max(prevBest, score) + ' m';
  drawLadder($('overLadder'), prevBest, score);
  // round 9: HOW CLOSE IT WAS. The nearest thing just above where this climb ended (your best, the next floor, the next
  // elevator stop), as a bar that is nearly full. The honest reason to go again.
  if (SOLO) {
    const gapEl = $('overGap'), cands: { d: number; from: number; to: number; label: string }[] = [];
    if (!isBest && prevBest > score) cands.push({ d: prevBest - score + 1, from: 0, to: prevBest + 1, label: 'beats your best' });
    if (nz && LK().floorNames) cands.push({ d: nz.m - score, from: zone.m, to: nz.m, label: `to <b>${nz.name}</b>` });
    else if (!LK().floorNames) { const st = levelStop(score); if (st) cands.push({ d: st.m - score, from: st.from, to: st.m, label: `to <b>${st.name}</b>` }); }
    if (meta.upLevel('lift') && bossCp > 0) { const stop = (Math.floor(score / 500) + 1) * 500; if (stop > bossCp && stop < END_M && stop > Math.max(prevBest, score)) cands.push({ d: stop - score, from: stop - 500, to: stop, label: `to a new elevator stop at <b>${stop.toLocaleString('en-US')} m</b>` }); }
    cands.sort((a, b) => a.d - b.d);
    const c = cands[0], past = isBest && prevBest >= 30 ? score - prevBest : 0;
    show(gapEl, !cameOut() && (!!c || past > 0));
    if (past > 0 && (!c || c.d > 25)) {
      gapEl.className = 'st gold'; gapEl.innerHTML = `<i class="gb"><u style="width:100%"></u></i><p><b>${past} m</b> past your old best of ${prevBest} m</p>`;
    } else if (c) {
      const hot = c.d <= Math.max(12, (c.to - c.from) * 0.12);
      gapEl.className = 'st' + (hot ? ' hot' : '');
      gapEl.innerHTML = `<i class="gb"><u style="width:${Math.max(4, Math.min(97, (score - c.from) / (c.to - c.from) * 100)).toFixed(0)}%"></u></i><p>${hot ? 'Just ' : ''}<b>${c.d} m</b> ${c.label.startsWith('beats') ? 'more ' + c.label : c.label}</p>`;
    }
  }
  const firstTime = isBest && zone.m > 0 && prevBest < zone.m;
  $('overZone').innerHTML = cameOut() && levelWon ? `<b>${levelWon.bossName}</b> is done.` : cameOut() ? 'All the way up and out of the couch.' : !LK().floorNames ? `You climbed <b>${score} m</b> of ${LV.name}.` : firstTime ? `You made it to <b>${zone.name}</b> for the first time!` : `You climbed to <b>${zone.name}</b>.`;
  // what came back with you, one row at a time
  const rows = $('overRows'); rows.innerHTML = '';
  let i = 2;
  const row = (icon: string, title: string, sub: string, kick = '', extra = '') => {
    const d = document.createElement('div'); d.className = 'rrow st'; d.style.setProperty('--i', String(i++));
    d.innerHTML = `<span class="ic">${icon}</span><span>${kick ? `<small class="kick">${kick}</small>` : ''}<b>${title}</b><small>${sub}</small></span>${extra}`;
    rows.appendChild(d); return d;
  };
  const pr = row('<span class="nut"></span>', runBolts > 0 ? `${runBolts} ${runBolts === 1 ? "button" : "buttons"}` : 'No buttons this time', SOLO ? `You have ${meta.pennies()}. ` + (meta.pennies() >= PK.HALF_PRICE ? `Enough for a start at ${PK.HALF_M} m.` : `${PK.HALF_PRICE - meta.pennies()} more for a start at ${PK.HALF_M} m.`) : BDAY ? '' : `Your jar holds ${save.bolts}`);
  if (SOLO && runBolts <= 0) { pr.remove(); i--; }   // round 15: a row that says nothing happened is just more to read
  if (runBolts > 0) countUp(pr.querySelector('b')!, runBolts, (n) => `${n} ${n === 1 ? "button" : "buttons"}`, 1300, 600);
  if (BDAY && runFinds.length) {
    const uniq = [...new Set(runFinds)];
    const thumbs = uniq.slice(0, 4).map((id) => { const p = book.pic(id); return p ? `<img src="${p}" alt="">` : ''; }).join('');
    const fr = row(String(runFinds.length), runFinds.length === 1 ? (FIND_NAMES[uniq[0]] ?? 'A find') : `${runFinds.length} things from the couch`, SOLO ? 'Into the jars' : 'Waiting for you in the house', SOLO ? 'Found' : 'Brought home', `<span class="thumbs">${runFinds.length > 1 ? thumbs : ''}</span>`); fr.dataset.p = '3';
    fr.querySelector('.ic')!.innerHTML = runFinds.length === 1 && book.pic(uniq[0]) ? `<img src="${book.pic(uniq[0])}" alt="">` : String(runFinds.length);
  }
  const pages = runNew.filter((id) => !FIND_NAMES[id]);
  if (BDAY && runNew.length) (row(String(runNew.length), runNew.length === 1 ? book.name(runNew[0]) : `${runNew.length} new pages`, runNew.length === 1 ? 'A new page in your Book' : runNew.slice(0, 3).map((id) => book.name(id)).join(', ') + (runNew.length > 3 ? ' and more' : ''), 'Book of Weird Things')).dataset.p = '1';
  void pages;
  if (SOLO) {
    for (const gi of runGoals) row(String(gi + 1), FLOORS[gi].goal, `${FLOORS[gi].name}`, 'Floor goal done').dataset.p = '6';
    if (runAskPay) { const a = meta.askNow(); const ar = row('', `Brought Dad ${a.word}`, '', "Dad's ask done"); ar.dataset.p = '6'; ar.querySelector('.ic')!.innerHTML = `<img class="mug" src="${faces[4] ?? ''}" alt="">`; }
    if (R9.rollMax >= 5) { const rr = row('', `${R9.rollMax} fresh seats in a row`, (R9.rollRecord ? 'Your longest run yet' : `Longest ever: ${pull.rollBest()}`) + (R9.saves ? ` · ${R9.saves} fingertip ${R9.saves === 1 ? 'save' : 'saves'}` : '') + (R10.close ? ` · ${R10.close} close ${R10.close === 1 ? 'call' : 'calls'}` : ''), R9.rollRecord ? 'New record' : 'On a roll'); rr.dataset.p = R9.rollRecord ? '7' : '5'; rr.querySelector('.ic')!.innerHTML = `<span class="rbtn">${R9.rollMax}</span>`; }
    for (const sec of R9.secrets) { const sr = row('', sec.name, `${sec.what}`, `Secret ${pull.secretsFound().size} of ${pull.SECRETS.length}`); sr.dataset.p = '6'; sr.querySelector('.ic')!.innerHTML = '<span class="q13">?</span>'; }
    if (R9.sights.length) (row(String(R9.sights.length), R9.sights.length === 1 ? pull.SIGHTS[R9.sights[0]][0] : `${R9.sights.length} new sights`, (R9.sights.length === 1 ? pull.SIGHTS[R9.sights[0]][1] : R9.sights.slice(0, 3).map((k) => pull.SIGHTS[k][0]).join(', ') + (R9.sights.length > 3 ? ' and more' : '')), `Sights seen: ${pull.sightsSeen().size} of ${pull.SIGHTS.length}`)).dataset.p = '4';
    for (const j of runJars) { const jr = row('', j.name, j.perk, 'Jar full!'); jr.dataset.p = '8'; jr.querySelector('.ic')!.innerHTML = `<img class="mug" src="${jarPic(j)}" alt="">`; }
    justOpened = canList().map((c, k) => (c && !openAtStart[k] ? k : -1)).filter((k) => k >= 0);
    for (const k of justOpened) { const nr = row('', FAMILY[k].name + ' can play now', (k === 4 ? dadMoveName() : FAMILY[k].move) + '. ' + FAMILY[k].feel, 'New player'); nr.dataset.p = '9'; nr.querySelector('.ic')!.innerHTML = `<img class="mug" src="${faces[k]}" alt="">`; }
  }
  if (SOLO) {
    const said = homeLine(score, isBest);
    const dr = row('', said.text, '', said.who); dr.dataset.p = '2'; dr.querySelector('.ic')!.innerHTML = `<img class="mug" src="${faces[said.face] ?? ''}" alt="">`;
  }
  if (BDAY && !SOLO && bestCombo > 0) row('x' + (bestCombo + 1), `Close call combo x${bestCombo + 1}`, 'Skim past creatures to keep it going');
  if (BDAY && dailyRun && !SOLO) { const f = finishDaily(score); row(String(streakNow()), `Daily tower: ${f.best} m today`, f.isBest && score > 0 ? 'Your best on today\'s tower' : `Day ${streakNow()} of your streak`); }
  if (SOLO && runDaily) (row(String(runDaily.streak), `Best today: ${runDaily.best} m`, (runDaily.streak > 1 ? `${runDaily.streak} days in a row` : 'Come back tomorrow for a new couch'), "Today's couch")).dataset.p = '5';
  const nx = $('overNext'); nx.style.setProperty('--i', String(i));
  nx.innerHTML = SOLO ? '' : !isBest && prevBest - score > 0 && prevBest - score <= 60 ? `Next: just <b>${prevBest - score + 1} m</b> more beats your best.`
    : nz ? `Next: <b>${nz.name}</b> is ${nz.m - score} m higher.` : 'Next: see how far past the light you can get.';
  if (cameOut() && levelWon) { const nxt = LVL.levelDef(levelWon.n + 1); nx.innerHTML = nxt.n > levelWon.n && nxt.ready ? `Next: <b>Level ${nxt.n}, ${nxt.name}</b>` : 'Next: <b>more levels are on the way.</b>'; }
  else if (cameOut()) nx.innerHTML = 'Next: <b>do it again</b> as somebody else.';
  else if (SOLO) {
    // the one next thing: the first goal still open on a floor already reached
    const top = floorAt(Math.max(score, prevBest)), gi = GOALS_OFF ? -1 : FLOORS.findIndex((f, k) => k <= top && goals[k] < f.need);
    if (gi >= 0 && !(nz && nz.m - score <= 25)) nx.innerHTML = `Next: <b>${FLOORS[gi].goal}</b> ${gi === floorAt(score) ? 'on this floor' : 'in ' + FLOORS[gi].name}${FLOORS[gi].need > 1 ? ` (${Math.floor(goals[gi])}/${FLOORS[gi].need})` : ''}.`;
    // something the penny jar can buy right now beats everything else: that is the "one more time"
    const can = meta.UPGRADES.filter((u) => { const p = meta.upPrice(u.id); return p > 0 && p <= meta.pennies(); }).sort((a, b) => meta.upPrice(a.id) - meta.upPrice(b.id))[0];
    if (can) nx.innerHTML = `Next: the button jar can buy <b>${can.name}</b> (${meta.upPrice(can.id)}).`;
    else { const near = nearJar(); if (near) nx.innerHTML = `Next: <b>${near.left}</b> more for <b>${near.jar.name}</b>.`; }
  }
  // Luke 2026-12-06: "back in the living room we have to show that he completed level one and level 2 has opened up".
  // A level win gets its own ticket: a big LEVEL 1 COMPLETE stamp, the next level's card unlocking, and PLAY LEVEL 2.
  { const rc = $('recap'), win = SOLO && cameOut() && !!levelWon, nxt = win ? LVL.levelDef(levelWon!.n + 1) : null, open = !!nxt && nxt.n > levelWon!.n && nxt.ready;
    rc.classList.toggle('lvwin', win); $('again').textContent = win && open ? `PLAY LEVEL ${nxt!.n}` : 'AGAIN'; nextLevelGo = win && open ? nxt : null;
    let lw = document.getElementById('lvWin'); if (!lw) { lw = document.createElement('div'); lw.id = 'lvWin'; $('overRows').before(lw); }
    lw.className = 'st'; lw.style.setProperty('--i', '1'); show(lw, win);
    if (win) {
      $('overTitle').textContent = 'Nice work, Dad'; show(ui.newBest, false);
      lw.innerHTML = `<div class="lw-stamp"><small>Level ${levelWon!.n}</small><b>COMPLETE</b><i>${levelWon!.bossName} is done.</i></div>`
        + (open ? `<div class="lw-next"><span class="lw-lock"><u></u></span><span><small>Now open</small><b>Level ${nxt!.n}</b><i>${nxt!.name}</i></span></div>` : `<div class="lw-next soon"><span><small>Next</small><b>More levels</b><i>are on the way.</i></span></div>`);
      nx.innerHTML = '';
    } }
  // Luke 2026-12-07 (v1 answers: "10 buttons = restart from halfway ... prompt on death"): once Dad has been up to the halfway
  // mark, every fall offers a start there for ten buttons. Short of ten, it says how many more.
  { const hg = $('halfGo'), have = meta.pennies(), ok = have >= PK.HALF_PRICE;
    const can = SOLO && !cameOut() && !dailyRun && !BOSS_LINK && Math.max(score, save.best) >= PK.HALF_M;
    hg.className = 'tapeb' + (ok ? '' : ' no'); show(hg, can);
    hg.innerHTML = ok ? `<span class="nut"></span><span><b>START AT ${PK.HALF_M} m</b><br><small>${PK.HALF_PRICE} buttons (you have ${have})</small></span>`
      : `<span class="nut"></span><span><b>${have}/${PK.HALF_PRICE}</b><br><small>${PK.HALF_PRICE - have} more to start at ${PK.HALF_M} m</small></span>`; }
  if (SOLO) fitRecap();
}
$('halfGo').onclick = () => {
  if (!meta.penniesSpend(PK.HALF_PRICE)) return;
  wallet = meta.pennies(); halfStart = PK.HALF_M; audio.sfx('tenButtons'); vibrate(30); nextLevelGo = null; play();
};
// round 9: AGAIN is always on the screen. A long ticket loses its least important lines (the ladder first, then new
// Book pages, Dad's line, finds, sights...) until the ticket and the buttons both fit.
// round 13 (Luke: "it should be scrollable or we lose some of the clutter"): never more than four rows, and the ticket
// itself scrolls (keira.html) if a short screen still cannot hold it. The penny row always stays.
const RECAP_ROWS = 4;
function fitRecap() {
  const recap = $('recap'), lad = $('overLadder'); lad.style.display = '';
  const room2 = window.innerHeight - 236 - (SOLO ? 116 : 0);   // and room for the big green GO under it
  const rows = () => recap.querySelectorAll('.rrow').length;
  const tall = () => recap.scrollHeight > room2 || rows() > RECAP_ROWS;
  if (recap.scrollHeight > room2 || rows() > RECAP_ROWS - 1) lad.style.display = 'none';
  for (let pr = 1; pr <= 9 && tall(); pr++) for (const r of Array.from(recap.querySelectorAll<HTMLElement>(`.rrow[data-p="${pr}"]`)).reverse()) { if (!tall()) break; r.remove(); }
  recap.scrollTop = 0;
}

// THE WAY OUT (Luke 2026-12-01, add 8): climb past END_M and you come up out of the back of the couch, into the
// living room, full size again, and the family is awake for once. Then the recap. Same room, same crack, the jump-in run backwards.
const END_M = meta.TOP_M;   // round 5 (Luke 2026-12-01): the way out is at the very top, 10,000 m
const OUT_DARK = 0.45, OUT_POP = 1.25, OUT_END = 4.6;
/** the level whose boss was just beaten: the ticket says so, and the next climb is the next level */
let levelWon: LVL.LevelDef | null = null;
let nextLevelGo: LVL.LevelDef | null = null;   // the ticket's PLAY LEVEL N button
let outro: null | { t: number; who: number; lit: boolean; landed: boolean; spit?: boolean; acted?: boolean } = null;
function exitSkip() { ACT.over = true; }
/** true only for the real way out at the top (a fall also ends in the living room now, but nobody made it out) */
function cameOut() { return !!outro && !outro.spit; }
// round 7: A FALL. The couch does not keep you. It spits you back out of the crack between the cushions, you tumble
// up over the family and land on your own cushion, and everybody on the couch gets a jolt. Then the ticket. A tap skips it.
const SPIT_DARK = 0.42, SPIT_POP = 1.22, SPIT_END = 2.45;
function startSpit() {
  if (dead > 0) { dead = 0; bob.spin = 0; }
  if (DX.stars) DX.stars.visible = false; if (DEATH) { const hb = bob as any; hb.dadRoll = 0; hb.twirl = 0; hb.eyeShut = null; hb.squashOv = null; }
  outro = { t: 0, who: Math.max(0, kids.indexOf(bob as Buddy)), lit: false, landed: false, spit: true };
  state = 'out'; hold = null; endRide(); shove = 0; geoOff();
  audio.fall(); vibrate(60); fadeEl?.classList.add('on');
  ui.toast.classList.remove('show'); goBig(!goingHome);
  show(ui.hint, false); if (kickEl) show(kickEl, false);
}
function roomish() { return !!outro && (state === 'out' || state === 'over'); }
function startOutro() {
  outro = { t: 0, who: Math.max(0, kids.indexOf(bob as Buddy)), lit: false, landed: false };
  state = 'out'; hold = null; endRide(); shove = 0; geoOff();
  fadeEl?.classList.add('on'); audio.whoosh(); vibrate(30);
  show(ui.hint, false); if (kickEl) show(kickEl, false);
}
function outroStep(dt: number) {
  const o = outro!; o.t += dt;
  if (state === 'over') overT += dt;
  const h = kids[o.who] as CastHero;
  const ss = (x: number) => { x = THREE.MathUtils.clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const DARK = o.spit ? SPIT_DARK : OUT_DARK, POP = o.spit ? SPIT_POP : OUT_POP, END = o.spit ? SPIT_END : OUT_END;
  if (o.t >= DARK && !o.lit) {
    // the room: everybody where they were, and a crack of light where the back cushion meets the seat
    o.lit = true; show(ui.hud, false);
    level.reset(1.2); particles.clear();
    for (const k of kids) { k.root.visible = true; }
    enterRoom();
    h.seat = ''; h.napping = false; h.root.visible = true; h.root.scale.setScalar(0.07);
    setTimeout(() => fadeEl?.classList.remove('on'), 40);
    if (o.spit) {
      // ptoo: a cough of lint out of the crack, and out she comes
      audio.pop(); audio.thwung(0.9); vibrate(30);
      { const dS = SOLO && o.who === 4 && !params.has('oldexit');   // Dad's cough of lint comes out of his slot behind the cushion, not the middle of the couch
      particles.emit(dS ? E.DAD.CX : CRACK.x, ROOM_Y + CRACK.y + 0.05, dS ? E.DAD.EZ + 0.05 : CRACK.z + 0.1, 26, { color: [0xd9c3a0, 0xf2e6cf, 0xb99f7c, 0xffffff], speed: 1.6, up: 2.6, size: 0.06, life: 0.9, grow: 0.8, spread: 1.4 }); }
    } else audio.magic();
  }
  if (!o.lit) return;
  // round 20: Dad comes back out a bit at a time too (entry.ts EXIT): his pop first, then his head, a look round, and he
  // hauls himself up and drops back into his seat. Then the landing below takes over (the couch jumps, the talk, the ticket).
  // Luke 2026-12-06: "when he's back in the living room lets just have him jump right out of the couch into his seated position"
  // (no peek, no standing on the cushion). Win or fall, Dad comes up out of the crack in one jump and lands sat in his place.
  const dadSits = SOLO && o.who === 4 && !params.has('oldexit');
  if (SOLO && o.spit && o.who === 4 && !o.acted && !dadSits) {
    if (!ACT.kind) { h.root.scale.setScalar(1); actStart('out', E.EXIT, E.POSES.under, (fx) => {
      if (fx === 'sfx:pop') { audio.thwung(0.5); fam.jig = Math.max(fam.jig, 0.6); }
      else if (fx === 'sfx:out') { audio.thwung(0.8); fam.jig = Math.max(fam.jig, 0.8); h.eyeShut = 1.3; }
    }); }
    actStep(dt);
    if (ACT.over) { actEnd(); o.acted = true; o.t = SPIT_POP; } else return;
  }
  const dn = new THREE.Vector3(CRACK.x, ROOM_Y + CRACK.y, CRACK.z);
  // and lands standing on their own place on the couch, so nobody is in front of anybody
  const own = o.who < 2 ? { x: TITLE_X[o.who], z: TITLE_Z[o.who] } : o.who === 2 ? SPOT.george : o.who === 3 ? SPOT.mom : SPOT.dad;
  const stand = new THREE.Vector3(own.x, ROOM_Y + (o.who === 2 ? SPOT.george.y : SEAT_Y), own.z + (o.who >= 3 ? 0.1 : 0));
  const u = (o.t - DARK) / (POP - DARK);
  if (u < 1) {
    // round 13: OUT OF THE CRACK. First the cushions bulge and cough, then she shoots straight up out of the gap at full
    // size (the couch hides what is still inside, the clip plane at the seat), and then the arc over onto her place.
    // A fall turns one tumble on the way, a way out is a proud straight jump. No more growing out of a speck in mid-air.
    const cx = dadSits ? E.DAD.CX : crackX(o.who), cz = dadSits ? E.DAD.EZ : CRACK.z, seatTop = ROOM_Y + SEAT_Y, L = h.height * CAST_SCALE, hc = L * 0.52, U1 = 0.34;
    if (dadSits) gapSet(u < U1 ? 1 : Math.max(GAP.k, 0));   // Luke's rule: in and out through the slot between the seat cushion and the backrest (the back cushion tips back to open it)
    h.root.scale.setScalar(1); h.twirl = 0;
    if (u < U1) {
      const a = ss(u / U1), out = seatTop - L - 0.05 + (L + 0.05 + 0.32) * (1 - (1 - a) * (1 - a));
      h.play('jump', 0.08); h.airVy = 11; h.spin = 0;
      if (dadSits) { h.seat = 'dad'; h.sip = 0; h.seatW = 0.4; h.airVy = 4; }   // he comes up already folding into his seat, not flinging his arms up
      h.root.position.set(cx, out, cz);
      clipAt(o.who, seatTop - 0.005);
      if (Math.random() < 0.7) particles.emit(cx + (Math.random() - 0.5) * 0.35, seatTop + 0.04, cz + 0.08, 1, { color: o.spit ? [0xd9c3a0, 0xf2e6cf, 0xb99f7c] : [0x9fffe0, 0xffffff, 0xffe0a0], speed: 1, up: 1.8, size: 0.05, life: 0.7 });
    } else {
      clipAt(o.who, null);
      const v = (u - U1) / (1 - U1), e = ss(v);
      const sitY = ROOM_Y + SEAT_Y + DAD_SIT - hipH[4];
      const P0 = new THREE.Vector3(cx, seatTop + 0.32 + hc, cz), P1 = dadSits ? new THREE.Vector3(own.x, sitY + hc, SPOT.dad.z) : new THREE.Vector3(stand.x, stand.y + hc, stand.z);
      const P = new THREE.Vector3().lerpVectors(P0, P1, e); P.y += Math.sin(Math.PI * v) * (dadSits ? 0.55 : o.spit ? 0.9 : 0.7);
      if (dadSits) { h.seat = 'dad'; h.sip = 0; h.seatW = 0.4 + 0.6 * ss(v / 0.7); h.twirl = 0; }
      // one tumble for a fall, turning about the middle of the body (not the feet), upright again for the landing
      const s = o.spit && o.who !== 3 && !NOFLIP && !dadSits ? -Math.PI * 2 * ss(v * 1.15) : 0; h.spin = s;   // Mom keeps her dignity (round 17: so does everybody, no flips)
      if (dadSits) { h.play('jump', 0.1); h.airVy = 6 * (1 - 2 * v); } else if (o.spit) { h.play('fall', 0.1); h.airVy = -6 + 10 * (1 - v); } else { h.play('jump', 0.1); h.airVy = 8 * (1 - 2 * v); }
      h.root.position.set(P.x, P.y - hc * Math.cos(s), P.z - hc * Math.sin(s));
      if (o.spit && Math.random() < 0.4) particles.emit(P.x, P.y, P.z, 1, { color: [0xd9c3a0, 0xf2e6cf, 0xe08a4f], speed: 0.6, up: 0.2, size: 0.04, life: 0.6 });
    }
  } else {
    if (!o.landed) {
      o.landed = true; h.spin = 0; h.root.scale.setScalar(1); h.root.position.copy(stand); clipAt(o.who, null);
      h.airVy = null;
      // round 13 (Luke: "dad... just floats in the air"): Mom and Dad do not stand on the cushions after a fall. They
      // drop straight back into their own seat, the way they sat before, and the couch takes it.
      const sits = (o.spit && (o.who === 3 || o.who === 4)) || dadSits; h.seatW = 1;
      if (sits) { h.settle(); h.seat = o.who === 4 ? 'dad' : 'mom'; h.lookAt = 0; h.eyeShut = o.who === 4 ? 1.3 : 1.2; h.sip = 0; }
      if (o.spit || dadSits) {
        // flump. The whole couch jumps, Dad's pop nearly goes over, and George has something to say about it
        h.play('idle', 0.1); (h as any).landed?.(); fam.jig = 2.6; audio.flump(); if (!NO_PUG) audio.woof(0.18); vibrate(50); shake = Math.max(shake, 0.25);
        particles.emit(stand.x, stand.y + 0.05, stand.z + 0.1, 16, { color: [0xd9c3a0, 0xf2e6cf, 0xffffff], speed: 1.8, up: 0.8, size: 0.07, life: 0.7, grow: 0.8, spread: 1.6 });
        particles.emit(dn.x, dn.y + 0.05, dn.z + 0.1, 5, { color: [0xc8743a, 0xe08a4f], speed: 1.4, up: 3.2, size: 0.045, life: 0.9, g: 9 });   // a few pennies come up after her
        if (o.who !== 2 && !NO_PUG) say('Woof.', SPOT.george.x - 0.1, ROOM_Y + SPOT.george.y + 1.3, SPOT.george.z, 0);
        // round 8: and nobody on the couch sleeps through it
        fam.jolt = 0; fam.joltX = stand.x; fam.said = false; fam.crook = Math.max(-0.26, fam.crook - 0.04);
        if (!o.acted) for (let i = 0; i < 2; i++) if (i !== o.who) { const t = hop[i]; if (t) { t.wait = 0; t.y = Math.max(0, t.y); t.vy = t.v0 = 6.4; t.flip = i === 1 && !NOFLIP; } }
      } else {
        h.play(h.actions?.cheer ? 'cheer' : 'idle', 0.1);   // the grown-ups' models have no cheer clip (h as any).landed?.();
        fam.jig = 1; audio.milestone(); vibrate(40);
        particles.emit(stand.x, stand.y + 0.2, stand.z, 30, { color: [0xffe14a, 0xffffff, 0x9fffe0, 0xff8a5a], speed: 3.5, up: 2.5, size: 0.06, life: 1.1, spread: 1.5 });
      }
    }
    const lt = o.t - POP;
    if ((o.spit && (o.who === 3 || o.who === 4)) || dadSits) {
      // plonk: the last bit of the drop into the seat, then the cushion gives and gives back
      const seatY = o.who === 4 ? ROOM_Y + SEAT_Y + DAD_SIT - hipH[4] : ROOM_Y + SEAT_Y + MOM_SIT - hipH[3], sz = o.who === 4 ? SPOT.dad.z : SPOT.mom.z;
      const drop = lt < 0.16 && !o.acted && !dadSits ? 0.34 * (1 - (lt / 0.16) ** 2) : 0;
      // round 20: after his jump out he lands from a real height, so the cushion gives, throws him back up a little and settles
      const give = o.acted || dadSits ? 0.14 * Math.exp(-lt * 5.5) * Math.sin(lt * 12) : 0.07 * Math.sin(Math.min(1, Math.max(0, lt - 0.16) / 0.5) * Math.PI) * Math.exp(-Math.max(0, lt - 0.16) * 3);
      h.root.position.set(own.x, seatY + drop - give, sz);
      if (o.who === 4) CONTACT.room = h.contact('seat', ROOM_Y + SEAT_Y - SEAT_SINK + drop - give);
      h.spin = 0;
    } else if (o.spit) {
      // she sinks into the cushion, comes back up, and sways a moment while the room stops going round
      h.root.position.y = stand.y - 0.1 * Math.exp(-lt * 7) + Math.max(0, Math.sin(lt * 9)) * 0.07 * Math.exp(-lt * 2.5);
      h.spin = Math.sin(lt * 8) * 0.22 * Math.exp(-lt * 2.2);
    } else h.root.position.y = stand.y + Math.max(0, Math.sin(lt * 7)) * 0.12 * Math.exp(-lt * 0.8);   // a little happy bounce on the cushion
  }
  if (o.t >= END && state === 'out') { h.spin = o.spit ? 0 : h.spin; if (goingHome && fell) { state = 'over'; overT = 0; const ms = banterAfter(fell.m, fell.best, fell.last, fell.top, fell.opened); ticketT = window.setTimeout(showTicket, Math.max(900, ms + 600)); } else { state = 'play'; gameOver(); if (goQ) { goQ = false; againGo(); } } }
}

// What Dad says about what came back up (Luke 2026-12-01). When Dad himself went down, Mom has the line.
const DAD_SAYS: Record<string, string> = {
  remote: "My remote! You're my favourite. Don't tell the others.",
  carkeys: "Your mother's car keys. Let's not mention where they were.",
  glasses: 'My glasses. Huh. Everything looks worse.',
  five: "Five bucks. That's mine. Probably.",
  granola: "Don't eat that.",
  candle: 'From somebody\'s birthday. Not sure whose.',
  earbud: "One earbud. The other one's in there laughing at us.",
  hairtie: 'Give that to someone with hair.',
  brick: "I've stepped on one of those. Barefoot.",
  cheese: 'Was that... cheese?',
  sock: "That's not even one of our socks.",
  marble: "Don't leave that on the stairs.",
  die: 'One die. Great. Now we can play half a game.',
  jigsaw: 'The last piece! Of which puzzle?',
  pick: 'A guitar pick. I was in a band, you know.',
  earring: 'Give that to your mother. Quietly.',
  bobbypin: 'Bobby pins. There are always bobby pins.',
  button: "That's off my good shirt. I think.",
  crayon: 'Purple. Of course it was purple.',
};
function homeLine(score: number, isBest: boolean): { who: string; text: string; face: number } {
  if (cameOut()) return me().id === 'dad' ? { who: 'Mom', face: 3, text: 'Where did you come from? Sit down. Your pop is warm.' } : { who: 'Dad', face: 4, text: 'Took you long enough. Is there more down there?' };
  if (me().id === 'dad') return { who: 'Mom', face: 3, text: score > 100 ? "Look at you. Off the couch and everything." : 'Back already? Sit down, you look tired.' };
  const got = [...new Set(runFinds)].reverse().find((id) => DAD_SAYS[id]);
  const text = got ? DAD_SAYS[got]
    : runFinds.length ? 'Put it in the box. Somebody will want that.'
    : isBest && score > 200 ? 'How far down does that thing go?'
    : runBolts > 0 ? `${runBolts} ${runBolts === 1 ? 'button' : 'buttons'}. Save ${runBolts === 1 ? 'it' : 'them'} for a shirt.`
    : 'Nothing? Did you even look under the springs?';
  return { who: 'Dad', face: 4, text };
}

// Your best height, marked on the climb (Luke 2026-12-01): a red thread pinned across from wall to wall, sagging, with a
// paper tag. A thin sagging thread can never be mistaken for a seat. Climb past it and it snaps.
let ribbon: { g: THREE.Group; y: number; snapT: number; halves: THREE.Object3D[] } | null = null;
function ribbonSet(best: number) {
  if (ribbon) { scene.remove(ribbon.g); ribbon = null; }
  if (best < 25) return;
  const y = best / METERS, g = new THREE.Group(), W = 5.2;
  const red = new THREE.MeshStandardMaterial({ color: 0xc8283a, roughness: 0.7, emissive: 0x4a0810, emissiveIntensity: 0.5 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xe0b050, metalness: 0.8, roughness: 0.3, emissive: 0x4a3000, emissiveIntensity: 0.4 });
  const halves: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) { const u = i / 12, x = s * W * u - s * W; pts.push(new THREE.Vector3(x, -0.35 * (1 - u * u), 0)); }
    const h = new THREE.Group(); h.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.03, 5), red));
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), brass); h.add(pin); h.position.x = s * W;
    g.add(h); halves.push(h);
  }
  // the tag: the best height on a scrap of paper, tied on near the right
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d')!;
  x.fillStyle = '#f3e8cf'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#c8283a'; x.lineWidth = 6; x.strokeRect(6, 6, 244, 116);
  x.fillStyle = '#2a1a22'; x.font = "400 64px 'Alfa Slab One', Georgia, serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(best), 128, 62);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: t, fog: false }));
  tag.position.set(2.2 - W, -0.62, 0.02); tag.rotation.z = -0.12; halves[1].add(tag);
  g.position.set(0, y + 0.05, -0.8);
  scene.add(g);
  ribbon = { g, y, snapT: -1, halves };
}
function ribbonStep(dt: number) {
  const r = ribbon; if (!r) return;
  r.g.position.x = 0;
  if (r.snapT < 0) {
    for (const [k, h] of r.halves.entries()) h.rotation.z = Math.sin(time * 1.3 + k) * 0.01;
    if (state === 'play' && B.y > r.y + 0.3) {
      r.snapT = 0; audio.silver(25); vibrate(20);
      particles.emit(0, r.y, -0.5, 16, { color: [0xc8283a, 0xffffff, 0xe0b050], speed: 4, up: 2, size: 0.08, life: 0.6, spread: 2 });
    }
    return;
  }
  // snapped: the two halves swing down off their pins and fade
  r.snapT += dt;
  for (const [k, h] of r.halves.entries()) h.rotation.z = (k ? 1 : -1) * Math.min(1.45, r.snapT * r.snapT * 6);
  if (r.snapT > 2.5) { scene.remove(r.g); ribbon = null; }
}

// ---- round 5: what the full jars change, in the living room and on the family themselves
let rewards: Rewards | null = null;
const origCol = new Map<THREE.BufferAttribute, Float32Array>(), origPos = new Map<THREE.BufferAttribute, Float32Array>();
function keep(m: Map<THREE.BufferAttribute, Float32Array>, a: THREE.BufferAttribute) { if (!m.has(a)) { const o = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) o[i * a.itemSize + c] = a.getComponent(i, c); m.set(a, o); } return m.get(a)!; }
function meshes(h: CastHero, re: RegExp) { const out: THREE.Mesh[] = []; h.root.traverse((o) => { if ((o as THREE.Mesh).isMesh && re.test(o.name)) out.push(o as THREE.Mesh); }); return out; }
/** Dad's new flannel: the red check becomes a green-and-navy one (vertex colours, so no new texture) */
function flannel(dad: CastHero, on: boolean) {
  const c = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };
  for (const m of meshes(dad, /^Dad_(plaid|shirt|rolls)$/)) {
    const a = m.geometry.getAttribute('color') as THREE.BufferAttribute; if (!a) continue;
    const o = keep(origCol, a), n = a.itemSize;
    for (let i = 0; i < a.count; i++) {
      c.setRGB(o[i * n], o[i * n + 1], o[i * n + 2]);
      if (on) { c.getHSL(hsl); if (hsl.s > 0.2) c.setHSL((hsl.h + 0.42) % 1, hsl.s * 0.8, hsl.l * 0.85); }
      a.setXYZ(i, c.r, c.g, c.b);
    }
    a.needsUpdate = true;
  }
}
/** Mom's hair, pinned up: the long part is gathered up into a bun at the back */
function hairUp(mom: CastHero, on: boolean) {
  for (const m of meshes(mom, /^Mom_hair$/)) {
    const a = m.geometry.getAttribute('position') as THREE.BufferAttribute, o = keep(origPos, a);
    let y0 = 1e9, y1 = -1e9; for (let i = 0; i < a.count; i++) { y0 = Math.min(y0, o[i * 3 + 1]); y1 = Math.max(y1, o[i * 3 + 1]); }
    const cut = y1 - (y1 - y0) * HAIR_CUT;
    let cx = 0, cz = 0, k = 0; for (let i = 0; i < a.count; i++) if (o[i * 3 + 1] > cut) { cx += o[i * 3]; cz += o[i * 3 + 2]; k++; } cx /= k || 1; cz /= k || 1;
    for (let i = 0; i < a.count; i++) {
      let x = o[i * 3], y = o[i * 3 + 1], z = o[i * 3 + 2];
      if (on && y < cut) { const t = cut - y; y = cut - t * 0.12; x = cx + (x - cx) * 0.78; z = cz + (z - cz) * 0.78; }
      a.setXYZ(i, x, y, z);
    }
    a.needsUpdate = true; m.geometry.computeBoundingSphere();
  }
  addOn(mom, 'bun', on, () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), hairMat(mom, 'Mom_hair')); b.scale.set(1, 0.85, 0.8); b.position.set(0, BUN.y, BUN.z); g.add(b);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.09, 5), new THREE.MeshStandardMaterial({ color: 0x2a2028, metalness: 0.8, roughness: 0.3 })); pin.position.set(0.02, BUN.y + 0.01, BUN.z - 0.02); pin.rotation.z = 1.1; g.add(pin); return g; });
}
let HAIR_CUT = 0.5; const BUN = { y: 0.11, z: -0.1 };
/** a plain material in the average colour of a model part (the models are vertex-coloured, so their own material would draw a new mesh black) */
function hairMat(h: CastHero, name: string) {
  const c = new THREE.Color(0x5a3a26);
  h.root.traverse((o) => { if (o.name !== name) return; const a = (o as THREE.Mesh).geometry.getAttribute('color'); if (!a) return; let r = 0, g = 0, b = 0; for (let i = 0; i < a.count; i++) { r += a.getX(i); g += a.getY(i); b += a.getZ(i); } c.setRGB(r / a.count, g / a.count, b / a.count); });
  return new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
}
/** something fixed to the head bone, so it follows every move (like Mila's old sunglasses) */
function addOn(h: CastHero, name: string, on: boolean, make: () => THREE.Object3D) {
  const head = h.nodes?.Head; if (!head) return;
  let o = head.getObjectByName(name);
  if (!o && on) { o = make(); o.name = name; o.traverse((c) => { if ((c as THREE.Mesh).isMesh) c.frustumCulled = false; c.layers.mask = head.layers.mask; }); head.add(o); }
  if (o) o.visible = on;
}
const PONY = { x: 0.085, y: 0.12, z: -0.03 };
function ponytail(lulu: CastHero, on: boolean) {
  addOn(lulu, 'pony', on, () => {
    const g = new THREE.Group(), hm = hairMat(lulu, 'Mila_hair');
    // a high side ponytail, on her left, so it shows from the front and flicks about when she flips
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.011, 8, 16), new THREE.MeshStandardMaterial({ color: 0x2f8f86, roughness: 0.8 })); tie.position.set(PONY.x, PONY.y, PONY.z); tie.rotation.set(0.2, 0, 0.9); g.add(tie);
    for (const [x, y, r] of [[0.03, 0.0, 0.04], [0.058, -0.06, 0.037], [0.07, -0.12, 0.03], [0.068, -0.17, 0.021]]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), hm); b.scale.set(0.9, 1.4, 0.9); b.position.set(PONY.x + x, PONY.y + y, PONY.z); b.rotation.z = 0.25; g.add(b);
    }
    return g;
  });
}
const READERS = { y: 0.05, z: 0.128, r: 0.029, x: 0.036 };
function readers(dad: CastHero, on: boolean) {
  addOn(dad, 'readers', on, () => {
    const g = new THREE.Group(), fr = new THREE.MeshStandardMaterial({ color: 0x24160c, roughness: 0.35 });
    for (const sx of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(READERS.r, 0.0065, 6, 20), fr); rim.scale.y = 0.8; rim.position.set(sx * READERS.x, READERS.y, READERS.z); g.add(rim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(READERS.r, 18), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false })); lens.scale.y = 0.8; lens.position.set(sx * READERS.x, READERS.y, READERS.z + 0.001); g.add(lens);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.005, 0.1), fr); arm.position.set(sx * (READERS.x + READERS.r), READERS.y + 0.005, READERS.z - 0.05); g.add(arm);
    }
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.004, 0.004), fr); br.position.set(0, READERS.y + 0.008, READERS.z); g.add(br);
    return g;
  });
}
// ---- round 14: Dad's ridiculous outfits have their own bits. Placed in the studio's own coordinates (metres, Dad stands
// at the origin facing +z) and carried onto the bone they ride on, so they sit where his body is, whatever the pose.
function onBone(h: CastHero, bone: string, name: string, on: boolean, make: () => THREE.Object3D, at: [number, number, number]) {
  const b = h.nodes?.[bone]; if (!b) return;
  let o = b.getObjectByName(name);
  if (!o && on) {
    o = make(); o.name = name;
    // the studio point in the bone's own space: the inverse of the bone's bind matrix, from the skinned mesh
    let sk: THREE.Skeleton | null = null; h.root.traverse((m) => { if (!sk && (m as THREE.SkinnedMesh).isSkinnedMesh) sk = (m as THREE.SkinnedMesh).skeleton; });
    const bi = sk ? (sk as THREE.Skeleton).bones.indexOf(b as THREE.Bone) : -1;
    const v = new THREE.Vector3(...at); if (sk && bi >= 0) v.applyMatrix4((sk as THREE.Skeleton).boneInverses[bi]);
    o.position.copy(v);
    o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.frustumCulled = false; c.castShadow = true; } c.layers.mask = b.layers.mask; });
    b.add(o);
  }
  if (o) o.visible = on;
}
const kitM = (c: number, r = 0.6, metal = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: metal });
function numberTex(txt: string, fg: string, edge: string) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d')!;
  g.font = '900 170px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 18; g.strokeStyle = edge; g.strokeText(txt, 128, 136); g.fillStyle = fg; g.fillText(txt, 128, 136);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function dadKit(dad: CastHero, fit: string) {
  DAD_BARE = fit === 'dad-beach'; DAD_FB = fit === 'dad-football';
  const fb = fit === 'dad-football', beach = fit === 'dad-beach', wed = fit === 'dad-wedding', ski = fit === 'dad-ski';
  // the trucker hat comes off for the helmet; the shirt buttons are hidden on the jersey
  for (const k of ['Dad_cap', 'Dad_capfront', 'Dad_cappeak', 'Dad_cappatch']) { const o = dad.nodes[k] ?? dad.root.getObjectByName(k); if (o) o.visible = !fb; }
  { const o = dad.nodes['Dad_buttons'] ?? dad.root.getObjectByName('Dad_buttons'); if (o) o.visible = !fb && !ski; }
  { const o = dad.root.getObjectByName('Dad_cuffs'); if (o) o.visible = !beach && !fb; }
  { const o = dad.root.getObjectByName('Dad_cappatch'); if (o) o.visible = !fb && !wed && !ski; }
  // round 16: work boots come off at the beach (the socks are painted as bare feet)
  if (dad.root.getObjectByName('Dad_soles')) for (const k of ['Dad_shoes', 'Dad_soles', 'Dad_bootcollar', 'Dad_laces']) { const o = dad.root.getObjectByName(k); if (o) o.visible = !beach; }   // only the round 16 boots (the classic Dad's 'shoes' are his socks)
  // FOOTBALL: an old gold helmet with a maroon stripe and a grey face mask, big shoulder pads, number 74 front and back
  onBone(dad, 'Head', 'k-helmet', fb, () => {
    const g = new THREE.Group(), gold = kitM(0xd9a62e, 0.28, 0.35), mar = kitM(0x7a1f2b, 0.5), grey = kitM(0x9aa0a8, 0.35, 0.6);
    // round 17 (Luke: "is dads football helmet supposed to be backwards?"): it was a plain dome pulled down over his eyes.
    // Now the crown stops at his brow and the sides and back come down round an open face, with the cage across it
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.152, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.4), gold); shell.scale.set(1, 1.02, 1.1); g.add(shell);
    const sides = new THREE.Mesh(new THREE.SphereGeometry(0.152, 28, 10, Math.PI * 0.79, Math.PI * 1.42, Math.PI * 0.4, Math.PI * 0.28), gold); sides.scale.set(1, 1.02, 1.1); (sides.material as THREE.Material).side = THREE.DoubleSide; g.add(sides);
    const stripe = new THREE.Mesh(new THREE.SphereGeometry(0.1535, 8, 20, -0.12, 0.24, 0, Math.PI * 0.6), mar); stripe.scale.set(1, 1.02, 1.1); stripe.rotation.y = 0; g.add(stripe);
    // the face opening: the shell is cut away in front of the face by a dark visor-shaped ring
    for (const [y, r] of [[-0.06, 0.13], [-0.1, 0.122]] as const) { const bar = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0065, 6, 24, Math.PI * 0.62), grey); bar.rotation.set(Math.PI / 2, 0, Math.PI * 0.19 + Math.PI); bar.position.set(0, y, 0.03); bar.scale.set(1, 1.25, 1); g.add(bar); }
    const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 6), grey); mid.position.set(0, -0.08, 0.183); g.add(mid);
    for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 16), mar); ear.rotation.z = Math.PI / 2; ear.position.set(sx * 0.15, -0.02, 0.0); g.add(ear); }
    return g;
  }, [0, 1.545, 0.005]);
  onBone(dad, 'Chest', 'k-pads', fb, () => {
    const g = new THREE.Group(), mar = kitM(0x7a1f2b, 0.75), num = numberTex('74', '#f4efe2', '#d9a62e');
    for (const sx of [-1, 1]) { const pad = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mar); pad.scale.set(0.95, 0.55, 1.2); pad.position.set(sx * 0.14, -0.035, 0); pad.rotation.z = -sx * 0.32; g.add(pad); }
    for (const z of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshStandardMaterial({ map: num, transparent: true, roughness: 0.8, depthWrite: false })); p.position.set(0, -0.1, z * 0.152); if (z < 0) p.rotation.y = Math.PI; g.add(p); }
    return g;
  }, [0, 1.33, -0.01]);
  // BEACH: big white shades
  onBone(dad, 'Head', 'k-shades', beach, () => {
    const g = new THREE.Group(), fr = kitM(0xf4f1ea, 0.3), lens = new THREE.MeshStandardMaterial({ color: 0x1b2a33, roughness: 0.08, metalness: 0.5 });
    for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.036, 20), lens); l.scale.y = 0.78; l.position.set(sx * 0.042, 0, 0.004); g.add(l);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.007, 6, 22), fr); rim.scale.y = 0.78; rim.position.set(sx * 0.042, 0, 0.003); g.add(rim);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.007, 0.11), fr); arm.position.set(sx * 0.08, 0.005, -0.05); g.add(arm); }
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.006, 0.006), fr); br.position.set(0, 0.008, 0.003); g.add(br);
    return g;
  }, [0, 1.52, 0.126]);
  // BEACH: a red speedo with a white side stripe (the jeans become bare legs)
  onBone(dad, 'Hips', 'k-speedo', beach, () => {
    const g = new THREE.Group(), red = kitM(0xd8432f, 0.45), wh = kitM(0xf4f1ea, 0.5);
    const sp = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.3), red); sp.scale.set(0.162, 0.13, 0.124); g.add(sp);
    const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 32), wh); band.rotation.x = Math.PI / 2; band.scale.set(0.163, 0.125, 0.1); band.position.y = -0.006; g.add(band);
    return g;
  }, [0, 0.965, 0.004]);
  // WEDDING 1975: a ruffled shirt front, a huge velvet bow tie, a carnation
  onBone(dad, 'Chest', 'k-wed', wed, () => {
    const g = new THREE.Group(), white = kitM(0xfbf8f0, 0.7), vel = kitM(0x7a2440, 0.55);
    for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.034 - i * 0.002, 14, 8), white); r.scale.set(1.25, 0.42, 0.5); r.position.set(0, -i * 0.034, -i * 0.006); g.add(r); }
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.075, 4), vel); w.rotation.z = sx * Math.PI / 2; w.scale.set(1, 1, 0.45); w.position.set(sx * 0.04, 0.035, 0.012); g.add(w); }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), vel); knot.position.set(0, 0.035, 0.02); g.add(knot);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), kitM(0xd8344a, 0.6)); fl.position.set(0.105, -0.03, -0.012); fl.scale.set(1, 1, 0.6); g.add(fl);
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), kitM(0x3f7a3a, 0.6)); lf.scale.set(1.4, 0.5, 0.5); lf.position.set(0.09, -0.05, -0.016); g.add(lf);
    return g;
  }, [0, 1.335, 0.115]);
  // SKI TRIP '86: goggles pushed up on the hat
  onBone(dad, 'Head', 'k-goggles', ski, () => {
    const g = new THREE.Group(), band = kitM(0x2b2b33, 0.6), lens = new THREE.MeshStandardMaterial({ color: 0xff9a3c, roughness: 0.05, metalness: 0.7, emissive: 0x552200 });
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.011, 6, 40), band); strap.rotation.x = Math.PI / 2 - 0.2; strap.scale.set(1, 1.05, 1); g.add(strap);
    const lz = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.08, 4, 12), lens); lz.rotation.z = Math.PI / 2; lz.scale.set(1, 1, 0.5); lz.position.set(0, 0.012, 0.135); lz.rotation.x = -0.35; g.add(lz);
    return g;
  }, [0, 1.6, -0.005]);
}
const NECK = { y: -0.115, z: 0.0, r: 0.068 };
function pearls(mom: CastHero, on: boolean) {
  addOn(mom, 'pearls', on, () => {
    const g = new THREE.Group(), pm = new THREE.MeshPhysicalMaterial({ color: 0xfbf3ea, roughness: 0.2, clearcoat: 1, sheen: 1, sheenColor: new THREE.Color(0xffd8e8) });
    // a string of pearls, the good ones, round the base of her neck
    for (let i = 0; i <= 12; i++) { const a = (i / 12 - 0.5) * 2.3, p = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 6), pm); p.position.set(Math.sin(a) * NECK.r, NECK.y - Math.cos(a) * 0.03, NECK.z + Math.cos(a) * NECK.r * 0.8); g.add(p); }
    return g;
  });
}
function applyRewards() {
  if (!SOLO || !room || kids.length < 5) return;
  const full = meta.jarsFull();
  rewards?.set(full);
  for (const w of [0, 1, 3, 4] as spot.Who[]) dress(w, full);   // round 11: what each of them has on is picked in the Spotlight
}
// ================================================================ round 11: what everybody has on (spot.ts FITS and EXTRAS)
const PAINTABLE = /_(shirt|sleeves|shorts|shoes|shoetrim|dress|belt|plaid|cap|capfront|cappeak|sockband|socks|placket|pockets|flaps|collar|cuffs|rolls)$/;
// round 14: Dad's shirt has a collar, placket and pockets, his jeans have cuffs: they wear what the shirt and jeans wear
const PART_AS: Record<string, string> = { placket: 'shirt', pockets: 'shirt', flaps: 'shirt', collar: 'shirt', cuffs: 'shorts', rolls: 'shirt' };   // round 16: rolled sleeve ends
/** one model part in new colours. A plain colour keeps the part's own shading (folds, seams, the check's dark lines);
 *  stripes run round the body; a hue turns the part's own colours round the wheel (Dad's check stays a check) */
function paint(m: THREE.Mesh, p: spot.Paint | { hue: number; sat?: number; light?: number }) {
  const a = m.geometry.getAttribute('color') as THREE.BufferAttribute; if (!a) return;
  const o = keep(origCol, a), n = a.itemSize, c = new THREE.Color(), t = new THREE.Color(), t2 = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };
  const lum = (i: number) => o[i * n] * 0.3 + o[i * n + 1] * 0.59 + o[i * n + 2] * 0.11;
  let mean = 0; for (let i = 0; i < a.count; i++) mean += lum(i); mean = Math.max(1e-4, mean / a.count);
  let y0 = 0, y1 = 1;
  if (typeof p === 'object' && 'stripes' in p) {
    const pos = m.geometry.getAttribute('position'); y0 = 1e9; y1 = -1e9; for (let i = 0; i < pos.count; i++) { y0 = Math.min(y0, pos.getY(i)); y1 = Math.max(y1, pos.getY(i)); }
    t.setHex(p.stripes[0]); t2.setHex(p.stripes[1]);
  } else if (typeof p === 'number') t.setHex(p);
  const pos = m.geometry.getAttribute('position');
  if (typeof p === 'object' && ('solid' in p || 'print' in p || 'band' in p)) {
    // round 14: flat colour, a loud print, or two colours split at a height
    y0 = 1e9; y1 = -1e9; for (let i = 0; i < pos.count; i++) { y0 = Math.min(y0, pos.getY(i)); y1 = Math.max(y1, pos.getY(i)); }
    const cs = 'solid' in p ? [p.solid] : 'print' in p ? p.print : p.band, cc = cs.map((h) => new THREE.Color(h));
    const hash = (x: number, y: number, z: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < a.count; i++) {
      let k = 0;
      if ('print' in p) {
        // big hibiscus-sized blooms: a cell grid on the body, a flower in some cells, its centre the second colour
        const S2 = 0.055, x = pos.getX(i) / S2, y = pos.getY(i) / S2, z = pos.getZ(i) / S2, ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
        const hv = hash(ix, iy, iz), fx = x - ix - 0.5, fy = y - iy - 0.5, fz = z - iz - 0.5, d = Math.hypot(fx, fy, fz);
        const petals = 0.36 + 0.08 * Math.cos(Math.atan2(fy, fx) * 5);
        k = hv < 0.62 && d < petals ? (d < 0.12 ? 1 : 2) : 0;
        if (k === 2 && hv < 0.3) k = 1;
      } else if ('band' in p) k = (pos.getY(i) - y0) / Math.max(1e-4, y1 - y0) >= p.at ? 0 : 1;
      c.copy(cc[k] ?? cc[0]);
      if ('band' in p && k === 1) { /* skin: no cloth shading */ } else c.multiplyScalar(THREE.MathUtils.clamp(0.94 + (lum(i) / mean - 1) * ('solid' in p ? 0.05 : 0.15), 0.85, 1.06));   // round 16: a plain colour hides the check
      a.setXYZ(i, c.r, c.g, c.b);
    }
    a.needsUpdate = true; return;
  }
  for (let i = 0; i < a.count; i++) {
    c.setRGB(o[i * n], o[i * n + 1], o[i * n + 2]);
    if (typeof p === 'number') c.copy(t).multiplyScalar(THREE.MathUtils.clamp(lum(i) / mean, 0.62, 1.3));
    else if ('stripes' in p) { const band = Math.floor((pos.getY(i) - y0) / Math.max(1e-4, y1 - y0) * p.n) % 2; c.copy(band ? t2 : t).multiplyScalar(THREE.MathUtils.clamp(lum(i) / mean, 0.85, 1.12)); }
    else { c.getHSL(hsl); if (hsl.s > 0.2) c.setHSL((hsl.h + p.hue) % 1, hsl.s * (p.sat ?? 1), hsl.l * (p.light ?? 1)); }
    a.setXYZ(i, c.r, c.g, c.b);
  }
  a.needsUpdate = true;
}
/** dress one of the family: the outfit's colours on, everything else back to how the model came, and the extras */
function dress(w: spot.Who, full = meta.jarsFull()) {
  const h = kids[w] as CastHero; if (!h) return;
  const pre = spot.PREFIX[w], on = spot.wearing(w, full);
  try {
    h.root.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh || !o.name.startsWith(pre + '_') || !PAINTABLE.test(o.name)) return;
      const a = m.geometry.getAttribute('color') as THREE.BufferAttribute; if (!a) return;
      const orig = keep(origCol, a), n = a.itemSize; for (let i = 0; i < a.count; i++) a.setXYZ(i, orig[i * n], orig[i * n + 1], orig[i * n + 2]); a.needsUpdate = true;
      const part = o.name.slice(pre.length + 1), p = on.fit.parts[part] ?? on.fit.parts[PART_AS[part]]; if (p !== undefined) paint(m, p);
    });
    const x = on.extras;
    if (w === 0) { glasses(h, 'specs', x.has('specs'), SPECS, 0x3b2a20); pencil(h, x.has('pencil')); }
    if (w === 1) { ponytail(h, x.has('pony')); for (const k of ['Mila_shades', 'Mila_lenses']) { const o = h.nodes[k]; if (o) o.visible = x.has('shades'); } }
    if (w === 3) { hairUp(h, x.has('bun')); pearls(h, x.has('pearls')); }
    if (w === 4) { readers(h, x.has('readers') && on.fit.id !== 'dad-beach'); dadKit(h, on.fit.id); }
  } catch (e) { console.warn('dress', e); }
}
const SPECS = { y: 0.045, z: 0.118, r: 0.027, x: 0.033 };
/** round glasses for Iris (she reads a lot) */
function glasses(h: CastHero, name: string, on: boolean, P: typeof SPECS, col: number) {
  addOn(h, name, on, () => {
    const g = new THREE.Group(), fr = new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.3 });
    for (const sx of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(P.r, 0.0055, 6, 22), fr); rim.position.set(sx * P.x, P.y, P.z); g.add(rim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(P.r, 18), new THREE.MeshStandardMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false })); lens.position.set(sx * P.x, P.y, P.z + 0.001); g.add(lens);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.1), fr); arm.position.set(sx * (P.x + P.r), P.y + 0.004, P.z - 0.05); g.add(arm);
    }
    const br = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.004, 5, 10, Math.PI), fr); br.position.set(0, P.y + 0.002, P.z); g.add(br);
    return g;
  });
}
const PENCIL = { x: 0.1, y: 0.07, z: -0.005 };
/** a yellow pencil tucked behind her ear, for drawing on the inside of the couch */
function pencil(h: CastHero, on: boolean) {
  addOn(h, 'pencil', on, () => {
    const g = new THREE.Group(); g.position.set(PENCIL.x, PENCIL.y, PENCIL.z); g.rotation.set(0.15, 0, 1.25);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.13, 6), new THREE.MeshStandardMaterial({ color: 0xf0b62e, roughness: 0.55 })); g.add(body);
    const wood = new THREE.Mesh(new THREE.ConeGeometry(0.0075, 0.022, 6), new THREE.MeshStandardMaterial({ color: 0xe8c99a, roughness: 0.8 })); wood.position.y = 0.076; g.add(wood);
    const lead = new THREE.Mesh(new THREE.ConeGeometry(0.0026, 0.008, 6), new THREE.MeshStandardMaterial({ color: 0x2a2a2a })); lead.position.y = 0.0855; g.add(lead);
    const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 8), new THREE.MeshStandardMaterial({ color: 0xc0c4c8, metalness: 0.8, roughness: 0.3 })); ferrule.position.y = -0.071; g.add(ferrule);
    const rub = new THREE.Mesh(new THREE.CylinderGeometry(0.0078, 0.0078, 0.012, 8), new THREE.MeshStandardMaterial({ color: 0xe48a8a, roughness: 0.9 })); rub.position.y = -0.083; g.add(rub);
    return g;
  });
}
void flannel;
// ================================================================ round 11: the Spotlight (Luke 2026-12-02)
// "another screen to change your characters outfits and stuff when you get upgrades. Make it like a spotlight room...
// a workshop where you can do upgrades but the workshop is the living room." Whoever is picked steps off the couch onto
// the rug, the room goes dark, one light comes on. The rest of the family watches from the couch. Two drawers below:
// LOOKS (clothes and extras) and the WORKSHOP (the penny upgrades), and Dad's TV tray beside the rug is the workbench:
// what you have bought sits on it and gets bigger with every level.
const SP = { on: false, k: 0, who: 0 as spot.Who, turn: 0, vel: 0, drag: -1, dragX: 0, dragT: 0, tab: 'looks' as 'looks' | 'shop', t: 0,
  g: null as THREE.Group | null, beam: null as THREE.Mesh | null, disc: null as THREE.Mesh | null, tray: null as THREE.Group | null,
  items: {} as Record<string, THREE.Group>, pulse: {} as Record<string, number>, lamp: { p: new THREE.Vector3(), c: new THREE.Color(), d: 7 },
  hopT: 9, changed: new Set<number>(), saidT: 0, busy: false, env: 1 };
const SPC = { p: new THREE.Vector3(), l: new THREE.Vector3(), fresh: true };
const STAGE_P = new THREE.Vector3(0, ROOM_Y, 1.55), TRAY_P = new THREE.Vector3(0.62, ROOM_Y, 2.05);
const spotEl = document.getElementById('spot');
function stageBuild() {
  if (SP.g || !room) return;
  const g = new THREE.Group(); g.visible = false; scene.add(g); SP.g = g;
  const cv = (w: number, h: number, f: (c: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  // the beam: a cone of light from somewhere above, brightest at the top, fading out on the way down
  const beamT = cv(4, 128, (c) => { const s = c.createLinearGradient(0, 0, 0, 128); s.addColorStop(0, 'rgba(255,236,200,0.9)'); s.addColorStop(0.7, 'rgba(255,230,190,0.28)'); s.addColorStop(1, 'rgba(255,230,190,0.05)'); c.fillStyle = s; c.fillRect(0, 0, 4, 128); });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.82, 4.2, 40, 1, true), new THREE.MeshBasicMaterial({ map: beamT, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  beam.position.set(STAGE_P.x, STAGE_P.y + 2.1, STAGE_P.z); g.add(beam); SP.beam = beam;
  const discT = cv(128, 128, (c) => { const r = c.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(255,240,210,1)'); r.addColorStop(0.62, 'rgba(255,226,180,.75)'); r.addColorStop(0.86, 'rgba(255,214,160,.22)'); r.addColorStop(1, 'rgba(255,210,150,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.85, 40), new THREE.MeshBasicMaterial({ map: discT, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  disc.rotation.x = -Math.PI / 2; disc.position.set(STAGE_P.x, STAGE_P.y + 0.016, STAGE_P.z); g.add(disc); SP.disc = disc;
  // Dad's TV tray, which is the workbench now: a wooden top on crossed legs, a wrench and a screwdriver always on it
  const tray = new THREE.Group(); tray.position.copy(TRAY_P); tray.rotation.y = -0.2; g.add(tray); SP.tray = tray;
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a5232, roughness: 0.55 }), dark = new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: 0.6 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9ced3, metalness: 0.85, roughness: 0.32 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.025, 0.42), wood); top.position.y = 0.56; tray.add(top);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.035, 0.012), dark); lip.position.set(0, 0.575, 0.21); tray.add(lip);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.62, 6), dark); leg.position.set(sx * 0.22, 0.27, 0); leg.rotation.x = sz * 0.36; tray.add(leg); }
  const wr = new THREE.Group(); wr.position.set(-0.22, 0.58, 0.11); wr.rotation.y = 0.5;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.008, 0.022), steel); wr.add(shaft);
  const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.008, 6, 14, Math.PI * 1.4), steel); jaw.rotation.set(Math.PI / 2, 0, 0.9); jaw.position.x = 0.09; wr.add(jaw); tray.add(wr);
  const sd = new THREE.Group(); sd.position.set(0.2, 0.585, 0.13); sd.rotation.y = -0.3;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.07, 10), new THREE.MeshStandardMaterial({ color: 0xc8352f, roughness: 0.4 })); grip.rotation.z = Math.PI / 2; sd.add(grip);
  const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 6), steel); bit.rotation.z = Math.PI / 2; bit.position.x = 0.075; sd.add(bit); tray.add(sd);
  // the upgrades themselves, made of what a living room has lying about
  const item = (id: string, x: number, z: number) => { const o = new THREE.Group(); o.position.set(x, 0.572, z); tray.add(o); SP.items[id] = o; return o; };
  tray.scale.setScalar(1.25);
  { // Springier Cushions: a big coil spring off an old couch, copper
    const o = item('spring', -0.17, -0.07);
    const pts: THREE.Vector3[] = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2 * 5; pts.push(new THREE.Vector3(Math.cos(a) * 0.045, i / 120 * 0.16, Math.sin(a) * 0.045)); }
    const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.0055, 6), new THREE.MeshStandardMaterial({ color: 0xc87f45, metalness: 0.8, roughness: 0.3 })); coil.name = 'coil'; o.add(coil);
  }
  { // Stronger Magnet: a red horseshoe with silver ends
    const o = item('magnet', 0.03, -0.09); const r = new THREE.MeshStandardMaterial({ color: 0xc8352f, roughness: 0.35 });
    const u = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.019, 10, 24, Math.PI), r); u.rotation.z = Math.PI; u.position.y = 0.075; o.add(u);
    for (const sx of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.05, 0.038), r); leg.position.set(sx * 0.055, 0.05, 0); o.add(leg); const tip = new THREE.Mesh(new THREE.BoxGeometry(0.039, 0.022, 0.039), steel); tip.position.set(sx * 0.055, 0.014, 0); o.add(tip); }
    o.rotation.y = 0.4;
  }
  { // Caught You!: a stack of little pillows, one per level
    const o = item('catch', 0.2, -0.06); const cols = [0xe9dcc0, 0x7a2e2a, 0x33524c];
    for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 10), new THREE.MeshStandardMaterial({ color: cols[i], roughness: 0.9 })); p.scale.set(1, 0.33, 0.78); p.position.y = 0.024 + i * 0.045; p.rotation.y = i * 0.5; p.name = 'p' + i; o.add(p); }
  }
  { // The Elevator: a brass call button on a little plate, propped up
    const o = item('lift', 0.0, 0.1); const brass = new THREE.MeshStandardMaterial({ color: 0xc9a14a, metalness: 0.85, roughness: 0.28 });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.012), brass); plate.position.y = 0.06; plate.rotation.x = -0.35; o.add(plate);
    for (const [y, rz] of [[0.09, 0], [0.035, Math.PI]] as const) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.022, 3), new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffc66b, emissiveIntensity: 0.7 })); b.rotation.set(-0.35 + Math.PI / 2, 0, 0); b.rotateZ(rz); b.position.set(0, y, 0.009 + (0.09 - y) * 0.35); b.rotation.x = -0.35; b.rotation.z = rz; o.add(b); }
  }
  g.traverse((o) => { o.layers.set(0); (o as THREE.Mesh).frustumCulled = false; });
  stageItems();
}
/** the tray shows what has been bought: the spring gets taller, the magnet bigger, a pillow for each catch */
function stageItems() {
  const lv = (id: meta.UpId) => meta.upLevel(id);
  const it = SP.items; if (!it.spring) return;
  const s = lv('spring'); it.spring.visible = s > 0; it.spring.scale.set(0.8 + s * 0.1, 0.6 + s * 0.22, 0.8 + s * 0.1);
  const m = lv('magnet'); it.magnet.visible = m > 0; it.magnet.scale.setScalar(0.7 + m * 0.12);
  const c = SOLO ? 0 : lv('catch'); it.catch.visible = c > 0; it.catch.children.forEach((p, i) => { p.visible = i < c; });
  it.lift.visible = lv('lift') > 0;
  for (const o of Object.values(it)) o.userData.base = o.scale.clone();
}
function canSpot() { return SOLO && !!room && state === 'title' && inRoom && kids.length >= 5 && !jump && !outro; }
/** into the Spotlight: a blink of dark, and there they are on the rug */
function openSpot(tab: 'looks' | 'shop' = 'looks') {
  if (!canSpot() || SP.on || SP.busy || !spotEl) return;
  stageBuild(); audio.unlock();
  tab = 'looks';   // one shop: the shirts   // round 15: upgrades live in the penny jar sheet, the Catwalk is clothes only
  SP.busy = true; SP.tab = 'looks'; fadeEl?.classList.add('on'); audio.click(); banterStop();
  setTimeout(() => {
    SP.busy = false; if (state !== 'title') { fadeEl?.classList.remove('on'); return; }
    closeSheet();
    SP.on = true; SP.k = 1; SP.who = (heroSel === 2 ? 0 : heroSel) as spot.Who; SP.turn = 0.3; SP.vel = 0; SP.t = 0; SP.hopT = 0.2;
    SP.env = (scene as any).environmentIntensity ?? 1;
    if (room) { SP.lamp.p.copy(room.lamp.position); SP.lamp.c.copy(room.lamp.color); SP.lamp.d = room.lamp.distance; }
    if (SP.g) SP.g.visible = true;
    stageStar(SP.who);
    show(spotEl, true); show(ui.menu, false); show(ui.title, false); show($('wallet'), false);
    document.body.classList.add('spoton');
    spotPaint(); audio.clunk();
    setTimeout(() => fadeEl?.classList.remove('on'), 60);
  }, 210);
}
function closeSpot() {
  if (!SP.on || SP.busy) return;
  SP.busy = true; fadeEl?.classList.add('on'); audio.click();
  setTimeout(() => {
    SP.busy = false; SP.on = false; SP.k = 0;
    if (SP.g) SP.g.visible = false;
    if (room) { room.lamp.position.copy(SP.lamp.p); room.lamp.color.copy(SP.lamp.c); room.lamp.distance = SP.lamp.d; }
    if (spotEl) show(spotEl, false);
    document.body.classList.remove('spoton');
    (scene as any).environmentIntensity = SP.env;
    enterRoom();
    // the snapshots along the bottom wear what was picked
    if (SP.changed.size) { const env = scene.environment; for (const i of SP.changed) { const f = snapFaces(renderer, [kids[i] as CastHero], env)[0]; if (f) faces[i] = f; } SP.changed.clear(); enterRoom(); }
    if (state === 'title') { show(ui.menu, true); show(ui.title, true); show($('wallet'), !BDAY); }
    buildPicker(); setHome();
    setTimeout(() => fadeEl?.classList.remove('on'), 60);
  }, 210);
}
/** whoever is in the light: off the couch, standing, eyes open */
function stageStar(w: spot.Who) {
  enterRoom();   // everybody back where they belong first (the last star goes back to the couch)
  const h = kids[w] as CastHero;
  h.seat = ''; h.sip = 0; h.eyeShut = null; h.lookAt = 0; h.napping = false; h.soft = false; h.crouchOv = null; h.airVy = null; h.spin = 0; h.twirl = 0; h.tuck = 0;
  // the seated bend stays in any bone the standing clip does not move (legs, arms): back to the model's own pose first
  h.root.traverse((o) => { const sk = (o as THREE.SkinnedMesh).skeleton; if ((o as THREE.SkinnedMesh).isSkinnedMesh && sk && !(sk as any).__posed) { sk.pose(); (sk as any).__posed = 1; } });
  h.root.traverse((o) => { const sk = (o as THREE.SkinnedMesh).skeleton; if (sk) delete (sk as any).__posed; });
  h.play('idle', 0); h.root.scale.setScalar(1);
  SP.hopT = 0;
}
const STAR_H = [1.66, 1.42, 0.5, 1.92, 1.96];
/** the camera in the Spotlight: the star in the top half of the screen (the drawer is the bottom half); on the
 *  Workshop drawer it leans over to the tray */
function stageCam(pos: THREE.Vector3, look: THREE.Vector3) {
  const th = Math.tan(THREE.MathUtils.degToRad(FOV / 2)), asp = camera.aspect, H = STAR_H[SP.who] ?? 1.5;
  // round 15: on a landscape screen the drawer stands at the right edge, so the star gets the full height, moved left
  const side = window.innerWidth > window.innerHeight * 1.1, dW = side && spotEl ? $('spDrawer').offsetWidth + 16 : 0;
  const drawer = side ? 0.02 : spotEl ? Math.min(0.62, ($('spDrawer').offsetHeight + 8) / Math.max(1, window.innerHeight)) : 0.46;
  const free = 1 - drawer - 0.13;                                   // share of the screen left above the drawer, under the top bar and the name
  const shop = SP.tab === 'shop' ? 1 : 0;
  // what has to fit: the star (and on the Workshop drawer the tray beside them)
  const wantH = (shop ? (asp > 1 ? H * 1.1 : 1.15) : H * 1.24) / free, wantW = shop ? 1.5 : 1.25;
  const d = Math.max(wantH / (2 * th), wantW / (2 * th * asp));
  const span = 2 * d * th, cx = shop ? TRAY_P.x - 0.28 : STAGE_P.x;
  const mid = shop ? (asp > 1 ? H * 0.5 : 0.7) : H * 0.52;
  // the middle of what we want sits in the middle of the free space: (0.1 + free/2) from the top
  const yLook = mid - (0.5 - (0.13 + free / 2)) * span;
  const z0 = shop ? TRAY_P.z : STAGE_P.z;
  const sx = side ? (dW / 2 / Math.max(1, window.innerWidth)) * span * asp : 0;   // the star sits in the middle of what the drawer leaves
  pos.set(cx + sx, ROOM_Y + yLook + (shop ? 0.6 : 0.35), z0 + d); look.set(cx + sx, ROOM_Y + yLook, z0);
}
const LINES: Record<number, string[]> = {
  0: ['Very nice, Iris.', 'Smart.', 'Oh, I like that.'], 1: ['Ta-da!', 'Lulu. Stop spinning.', 'Look at you!'],
  3: ['Hello, gorgeous.', 'Well, look at Mom.', 'Wow.'], 4: ['Dad. Seriously?', 'Hold still, Dad.', 'Is that... new?'],
};
const BUY_LINES = ['Now we are talking.', 'Dad helped. Barely.', 'Hand me that wrench.', 'That should do it.'];
function stageStep(dt: number) {
  if (!SP.on || !room) return;
  SP.t += dt;
  const h = kids[SP.who] as CastHero;
  // the room goes dark and one light is on the rug. The lamp at Mom's end becomes the spotlight (no new light, so
  // nothing has to be rebuilt); the TV is still on behind everybody
  hemi.intensity = 0.12; sun.intensity = 0.18; rim.intensity = 0.3; (scene as any).environmentIntensity = 0.3;
  room.lamp.position.set(STAGE_P.x + 0.25, STAGE_P.y + 2.7, STAGE_P.z + 1.1); room.lamp.color.set(0xfff0da); room.lamp.distance = 6; room.lamp.intensity = 7.5;
  room.tv.intensity *= 0.35;
  // the beam breathes a little, and dust turns in it
  if (SP.beam) (SP.beam.material as THREE.MeshBasicMaterial).opacity = 0.3 + Math.sin(SP.t * 1.3) * 0.02;
  if (Math.random() < dt * 9) particles.emit(STAGE_P.x + (Math.random() - 0.5) * 0.9, STAGE_P.y + 0.4 + Math.random() * 2.2, STAGE_P.z + (Math.random() - 0.5) * 0.6, 1, { color: [0xfff1d6, 0xffe2b0], speed: 0.05, up: 0.04, size: 0.012, life: 3, g: -0.01 });
  // the star: standing on the rug, turning slowly to show what they have on; drag to spin them round
  if (SP.drag < 0) {
    SP.vel *= Math.exp(-dt * 2.2);
    if (Math.abs(SP.vel) < 0.6) { const rest = 0.28 * Math.sin(SP.t * 0.45); let dA = rest - SP.turn; dA = Math.atan2(Math.sin(dA), Math.cos(dA)); SP.vel += dA * dt * 9; SP.vel *= Math.exp(-dt * 3); }
    SP.turn += SP.vel * dt;
  }
  // a happy hop when something new goes on, or comes off the tray
  SP.hopT += dt; const hy = SP.hopT < 0.42 ? Math.sin(Math.PI * SP.hopT / 0.42) * 0.16 : 0;
  if (SP.who >= 3) h.root.position.set(STAGE_P.x, STAGE_P.y + hy, STAGE_P.z); else h.root.position.set(STAGE_P.x, STAGE_P.y + hy, STAGE_P.z);
  h.root.rotation.set(0, SP.turn, 0);
  h.seat = ''; h.eyeShut = null; h.lookAt = 0; h.napping = false; h.crouchOv = null; h.airVy = null; h.spin = 0; h.twirl = 0;
  if (SP.who === 4) h.sip = 0;
  // everybody else watches from the couch
  fam.pickT = Math.max(fam.pickT, 0.45); fam.pickX = STAGE_P.x;
  SP.saidT -= dt;
  stagePulse(dt);
}
function stageSay(lines: string[]) {
  if (SP.saidT > 0) return; SP.saidT = 3.2;
  const others = ([3, 4, 0, 1] as const).filter((w) => w !== SP.who), w = others[Math.floor(Math.random() * others.length)];
  const at = w === 4 ? SPOT.dad : w === 3 ? SPOT.mom : SPOT.kids[w];
  say(lines[Math.floor(Math.random() * lines.length)], at.x, ROOM_Y + SEAT_Y + (w >= 3 ? 1.35 : 1.5), at.z, 70);
}
// ---- the drawer: who, LOOKS and WORKSHOP
function shirtSvg(f: spot.Fit) {
  const [a, b] = f.chip.map(spot.hex), p = f.parts.shirt ?? f.parts.dress ?? f.parts.plaid;
  const striped = typeof p === 'object' && p !== null && 'stripes' in p;
  const fill = striped ? `url(#st-${f.id})` : a;
  return `<svg viewBox="0 0 40 40" aria-hidden="true">${striped ? `<defs><pattern id="st-${f.id}" width="40" height="6" patternUnits="userSpaceOnUse"><rect width="40" height="6" fill="${a}"/><rect y="3" width="40" height="3" fill="${b}"/></pattern></defs>` : ''}`
    + `<circle cx="20" cy="20" r="19" fill="${striped ? '#e9dcc0' : b}"/>`
    + `<path d="M14 8l-7 4 3 6 4-2v15h12V16l4 2 3-6-7-4c-1 2-3 3-6 3s-5-1-6-3z" fill="${fill}" stroke="rgba(0,0,0,.35)" stroke-width="1.1" stroke-linejoin="round"/></svg>`;
}
const TICK = '<em class="on" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></em>';
const LOCK = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.5v11h-13V10zm2.2 0h5.6V7a2.8 2.8 0 0 0-5.6 0z"/></svg>';
const UP_ICON: Record<meta.UpId, string> = {
  spring: '<svg viewBox="0 0 40 40"><path d="M10 33h20M12 29c0-3 16-1 16-4s-16-1-16-4 16-1 16-4-16-1-16-4 16-1 16-4M10 8h20" fill="none" stroke="#a8602e" stroke-width="3" stroke-linecap="round"/></svg>',
  magnet: '<svg viewBox="0 0 40 40"><path d="M9 8v12a11 11 0 0 0 22 0V8h-7v12a4 4 0 0 1-8 0V8z" fill="#c8352f"/><path d="M9 8h7v6H9zM24 8h7v6h-7z" fill="#c9ced3"/></svg>',
  catch: '<svg viewBox="0 0 40 40"><path d="M6 27c0-4 6-6 14-6s14 2 14 6-6 5-14 5-14-1-14-5z" fill="#33524c"/><path d="M8 19c0-4 5-6 12-6s12 2 12 6-5 5-12 5-12-1-12-5z" fill="#7a2e2a"/><path d="M10 12c0-3 4-5 10-5s10 2 10 5-4 4-10 4-10-1-10-4z" fill="#e9dcc0"/></svg>',
  lift: '<svg viewBox="0 0 40 40"><rect x="11" y="5" width="18" height="30" rx="3" fill="#c9a14a"/><path d="M20 10l5 6H15zM20 30l-5-6h10z" fill="#fff1c8"/></svg>',
};
function spotPaint() {
  if (!spotEl) return;
  const full = meta.jarsFull(), w = SP.who, f = FAMILY[w], on = spot.wearing(w, full), n = meta.boxCounts();
  $('spPen').textContent = String(meta.pennies());
  $('spName').innerHTML = `<b>${f.name}</b><small>${on.fit.name}</small>`;
  if (SP.tray) SP.tray.visible = false;   // round 15: the TV tray stood in front of Mom and across the star
  spotEl.dataset.tab = SP.tab;
  requestAnimationFrame(() => { const side = window.innerWidth > window.innerHeight * 1.1, dh = side ? 0 : $('spDrawer').offsetHeight + 8; spotEl.style.setProperty('--drawer', dh + 'px'); $('spStage').style.bottom = dh + 'px'; });
  spotEl.querySelectorAll<HTMLElement>('.sp-tabs button').forEach((b) => b.classList.toggle('sel', b.dataset.t === SP.tab));
  const dot = spotEl.querySelector('.sp-tabs .dot') as HTMLElement | null;
  if (dot) show(dot, meta.UPGRADES.some((u) => { const p = meta.upPrice(u.id); return p > 0 && p <= meta.pennies(); }));
  // the people you can put in the light
  const ppl = $('spWho'); ppl.innerHTML = ''; if (SOLO) { ppl.style.display = 'none'; const tb = spotEl.querySelector('.sp-tabs') as HTMLElement | null; if (tb) tb.style.display = 'none'; }
  for (const i of [0, 1, 3, 4] as spot.Who[]) {
    if (!canPlay(i)) continue;
    const b = document.createElement('button'); b.className = 'sp-p' + (i === w ? ' sel' : ''); b.setAttribute('aria-label', FAMILY[i].name);
    b.innerHTML = `<i style="background-image:url(${faces[i] ?? ''})"></i><b>${FAMILY[i].name}</b>`; b.onclick = () => spotWho(i); ppl.appendChild(b);
  }
  const body = $('spBody'); body.innerHTML = '';
  if (SP.tab === 'looks') {
    const row = document.createElement('div'); row.className = 'sp-fits'; body.appendChild(row);
    for (const fit of spot.FITS.filter((x) => x.who === w)) {
      const has = spot.owns(fit, full), b = document.createElement('button');
      b.className = 'sp-fit' + (fit.id === on.fit.id ? ' sel' : '') + (has ? '' : ' locked') + (!has && fit.price && fit.price > meta.pennies() ? ' dear' : '');
      b.setAttribute('aria-label', fit.name + (has ? '' : fit.price ? `, ${fit.price} buttons` : ', from a full jar'));
      let tag = fit.id === on.fit.id ? TICK : '';
      if (!has && fit.price) tag = `<em class="pr"><span class="nut"></span>${fit.price}</em>`;
      else if (!has && fit.jar) { const jar = meta.JARS.find((j) => j.id === fit.jar)!, fl = meta.jarFill(jar, n), pic = book.pic(Object.keys(jar.need)[0]); tag = `<em class="jr">${pic ? `<img src="${pic}" alt="">` : ''}${fl.got}/${fl.all}</em>`; }
      b.innerHTML = `<span class="pic">${shirtSvg(fit)}</span><b>${fit.name}</b>` + tag;
      b.onclick = () => tapFit(fit, b); row.appendChild(b);
    }
    const ex = spot.EXTRAS.filter((x) => x.who === w);
    if (ex.length) {
      const r2 = document.createElement('div'); r2.className = 'sp-ex'; body.appendChild(r2);
      for (const e of ex) {
        const has = spot.owns(e, full), wear = on.extras.has(e.id), b = document.createElement('button');
        b.className = 'sp-x' + (wear ? ' sel' : '') + (has ? '' : ' locked') + (!has && e.price && e.price > meta.pennies() ? ' dear' : '');
        b.setAttribute('aria-label', e.name + (has ? (wear ? ', on' : ', off') : ''));
        let tag = wear ? TICK : '';
        if (!has && e.price) tag = `<em class="pr"><span class="nut"></span>${e.price}</em>`;
        else if (!has && e.jar) { const jar = meta.JARS.find((j) => j.id === e.jar)!, fl = meta.jarFill(jar, n), pic = book.pic(Object.keys(jar.need)[0]); tag = `<em class="jr">${pic ? `<img src="${pic}" alt="">` : ''}${fl.got}/${fl.all}</em>`; }
        b.innerHTML = `<span class="pic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${e.icon}"/></svg></span><b>${e.name}</b>${tag}`;
        b.onclick = () => tapExtra(e, b); r2.appendChild(b);
      }
    }
    if (w === 4 && !SOLO) {
      // round 17: Dad's tap move, all free to try. Round 18: the two ninja moves come first; the uppercut is the default
      const r3 = document.createElement('div'); r3.className = 'sp-ex sp-moves'; body.appendChild(r3);
      for (const mv of DAD_MOVES.filter((d) => isMove(d.id))) {
        const b = document.createElement('button'), on2 = mv.id === dadMove; b.className = 'sp-x' + (on2 ? ' sel' : '');
        b.setAttribute('aria-label', `${mv.name}. ${mv.what}.` + (on2 ? ' Picked.' : ''));
        b.innerHTML = `<span class="pic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${mv.icon}"/></svg></span><b>${mv.name}</b>${on2 ? TICK : ''}`;
        b.onclick = () => { setDadMove(mv.id); audio.click(); SP.hopT = 0; const h = kids[4] as CastHero; if (mv.id !== 'flop') h.move(mv.id, 0.9, 1); if (mv.id === 'upper') audio.upper(); else if (mv.id === 'horse') audio.horse(); else if (mv.id === 'rocket') audio.fizz(); else if (mv.id === 'hat') audio.hatSpin(); else if (mv.id === 'hike') audio.hike(); else audio.oof(); stageSay([mv.what + '.']); spotPaint(); };
        r3.appendChild(b);
      }
    }
  } else {
    const grid = document.createElement('div'); grid.className = 'sp-shop'; body.appendChild(grid);
    for (const u of meta.UPGRADES) {
      const lv = meta.upLevel(u.id), price = meta.upPrice(u.id), b = document.createElement('button');
      b.className = 'sp-up' + (!price ? ' max' : price > meta.pennies() ? ' dear' : '');
      const pips = u.prices.length > 1 ? `<span class="pips">${u.prices.map((_, k) => `<i class="${k < lv ? 'on' : ''}"></i>`).join('')}</span>` : '';
      b.setAttribute('aria-label', `${u.name}. ${u.what}.` + (price ? ` ${price} buttons.` : ' Done.'));
      b.innerHTML = `<span class="ic">${UP_ICON[u.id]}</span><span class="tx"><b>${u.name}</b>${pips}</span><span class="go">` + (price ? `<em class="pr"><span class="nut"></span>${price}</em>` : `<em class="ok">${u.prices.length > 1 ? 'MAX' : 'OWNED'}</em>`) + '</span>';
      b.onclick = () => tapUp(u, b); grid.appendChild(b);
    }
    const note = document.createElement('p'); note.className = 'sp-what'; note.id = 'spWhat'; note.textContent = 'Tap one to build it.'; body.appendChild(note);
  }
}
function nope(b: HTMLElement) { audio.blip(200); vibrate(15); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
function spotWho(i: spot.Who) {
  if (i === SP.who) return;
  audio.click(); SP.who = i; stageStar(i); SP.turn = -0.6; SP.vel = 3.2;
  pickFam(i, false); spotPaint();
}
function wearFx() {
  SP.hopT = 0; SP.vel = 9.5;   // a spin to show it off
  particles.emit(STAGE_P.x, STAGE_P.y + (STAR_H[SP.who] ?? 1.4) * 0.6, STAGE_P.z + 0.2, 22, { color: [0xfff1d6, 0xffd27a, 0xffffff], speed: 1.8, up: 1.2, size: 0.03, life: 0.7, spread: 1.2 });
  audio.swish(); vibrate(15);
}
function tapFit(fit: spot.Fit, b: HTMLElement) {
  const full = meta.jarsFull();
  if (!spot.owns(fit, full)) {
    if (!fit.price) { nope(b); return; }
    if (!spot.buy(fit)) { nope(b); return; }
    audio.buy();
  }
  if (spot.wearing(SP.who, full).fit.id === fit.id) { SP.vel = 9.5; SP.hopT = 0; audio.swish(); return; }
  spot.setFit(SP.who, fit.id); dress(SP.who, full); SP.changed.add(SP.who);
  wearFx(); spotPaint(); stageSay(LINES[SP.who] ?? ['Nice.']);
}
function tapExtra(e: spot.Extra, b: HTMLElement) {
  const full = meta.jarsFull();
  if (!spot.owns(e, full)) {
    if (!e.price || !spot.buy(e)) { nope(b); return; }
    audio.buy(); spot.setExtra(SP.who, e.id, true);
  } else spot.setExtra(SP.who, e.id, !spot.wearing(SP.who, full).extras.has(e.id));
  dress(SP.who, full); SP.changed.add(SP.who);
  SP.hopT = 0; audio.pop(); spotPaint();
}
function tapUp(u: meta.Upgrade, b: HTMLElement) {
  const what = document.getElementById('spWhat'); if (what) what.textContent = u.what + '.';
  const price = meta.upPrice(u.id);
  if (!price) { audio.blip(660); return; }
  if (!meta.upBuy(u.id)) { nope(b); return; }
  audio.buy(); setTimeout(() => audio.clunk(), 260); vibrate(25);
  stageItems();
  const o = SP.items[u.id]; if (o) { SP.pulse[u.id] = 0; const w = o.getWorldPosition(new THREE.Vector3()); particles.emit(w.x, w.y + 0.08, w.z, 26, { color: [0xffd27a, 0xffffff, 0xe08a4f], speed: 2.2, up: 1.4, size: 0.022, life: 0.6, spread: 0.6 }); }
  SP.hopT = 0; spotPaint(); if (what) { const w2 = document.getElementById('spWhat'); if (w2) w2.textContent = u.what + '.'; }
  stageSay(BUY_LINES);
}
/** the bought thing on the tray swells and settles */
function stagePulse(dt: number) {
  for (const [id, o] of Object.entries(SP.items)) {
    const base = o.userData.base as THREE.Vector3 | undefined; if (!base) continue;
    let k = 1; const t0 = SP.pulse[id];
    if (t0 !== undefined) { const t = t0 + dt; SP.pulse[id] = t; k = 1 + Math.sin(Math.min(1, t / 0.45) * Math.PI) * 0.5; if (t > 0.45) delete SP.pulse[id]; }
    o.scale.copy(base).multiplyScalar(k);
  }
}
if (spotEl) {
  $('spBack').onclick = () => closeSpot();
  // round 15: no tabs any more (the upgrades are in the penny jar sheet)
  // drag on the stage to spin them round
  const zone = $('spStage');
  zone.addEventListener('pointerdown', (e) => { SP.drag = e.pointerId; SP.dragX = e.clientX; SP.dragT = performance.now(); SP.vel = 0; zone.setPointerCapture?.(e.pointerId); });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId !== SP.drag) return; const dx = e.clientX - SP.dragX, now = performance.now(); SP.turn += dx * 0.014; SP.vel = dx * 0.014 / Math.max(0.008, (now - SP.dragT) / 1000); SP.dragX = e.clientX; SP.dragT = now; });
  const up = (e: PointerEvent) => { if (e.pointerId !== SP.drag) return; SP.drag = -1; if (performance.now() - SP.dragT > 90) SP.vel = 0; };
  zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up);
}
const spotBtn = document.getElementById('spotBtn');
if (spotBtn && SOLO) { spotBtn.onclick = () => openSpot('looks'); }


// ================================================================ round 9: the one-more-go pull (pull.ts)
// What a climb remembers about itself. Nothing in here ever ends a climb: these are the moments worth playing for.
const R9 = { roll: 0, rollMax: 0, saves: 0, same: 0, lastSeat: null as Platform | null, wraps: 0, heads: 0, coinless: true, skintDone: false, strand: 0,
  bestAt: 0, passed: false, secrets: [] as pull.Secret[], sights: [] as number[], walkies: false, rollRecord: false, famDone: false };
function r9Reset() {
  R9.roll = 0; R9.rollMax = 0; R9.saves = 0; R9.same = 0; R9.lastSeat = null; R9.wraps = 0; R9.heads = 0; R9.coinless = true; R9.skintDone = false; R9.strand = 0;
  R9.bestAt = save.best >= 30 && run.startM < save.best ? save.best : 0; R9.passed = false; R9.secrets = []; R9.sights = []; R9.rollRecord = false; R9.famDone = false;
  rollChip(); bestChip(0);
}
/** one of the thirteen secrets, the first time it happens: a card, a few pennies, a line on the ticket */
function secret(id: string) {
  if (!SOLO) return;
  const sec = pull.secretFind(id); if (!sec) return;
  R9.secrets.push(sec); meta.penniesAdd(pull.SECRET_PAY);
  toast(sec.name, `Secret ${pull.secretsFound().size} of ${pull.SECRETS.length}`, 3200);
  audio.magic(); vibrate(40); flash(); setNote();
}
// ---- THE RUN OF FRESH SEATS. Every landing on a seat you have not sat on yet this climb adds one, and the cushions play
// the next note up. Land on the same seat twice, or get bitten, and it is gone. Every fifth pays, a little more each time.
const ROLL_OFF = SOLO;
const rollEl = document.getElementById('rollChip');
function rollChip(lost = false) {
  if (!rollEl) return;
  if (lost) { rollEl.classList.remove('bump'); rollEl.classList.add('lost'); return; }
  const on = R9.roll >= 3; show(rollEl, on);
  if (on) { rollEl.classList.remove('lost'); rollEl.textContent = String(R9.roll); rollEl.classList.toggle('hot', R9.roll >= 10); bumpEl(rollEl);
    // round 10: nobody was told what the button counts. The first few climbs it says so, once, in three words
    if (!R10.rollTold && R9.roll === 3) { R10.rollTold = true; if (pull.rollTell()) { rollEl.classList.add('tell'); setTimeout(() => rollEl.classList.remove('tell'), 4200); } } }
}
function rollBreak() {
  if (R9.roll >= 3) { rollChip(true); audio.rollLost(); }
  R9.roll = 0;
}
function seatLanded(p: Platform) {
  const seat = p as Platform & { sat?: number };
  const fresh = !seat.sat; seat.sat = (seat.sat ?? 0) + 1;
  R9.same = p === R9.lastSeat ? R9.same + 1 : 1; R9.lastSeat = p; R9.wraps = 0; R9.heads = 0;
  if (R9.same >= 13) secret('comfy');
  // NEVER STRANDED: a rusty spring that snapped, a kernel that popped, a leap that was missed. If the second bounce in a
  // row has nothing above it within a plain bounce, the couch puffs up a way on.
  if (p.type !== 'spring' && p.type !== 'bunny' && p.type !== 'spoon' && p.type !== 'popcorn' && p.look !== 'footrest' && nextUp(p.y) > 3.3) { if (++R9.strand >= 2) { R9.strand = 0; if (wayOn(p.y, p.x)) { audio.flump(); ev('wayon'); } } } else R9.strand = 0;
  // Luke 2026-12-03: "Let's lose the sound for seats in a row. Let's not bother counting them. It's too much." Nothing is
  // counted, played, paid or shown for a run of fresh seats any more (the longest-run save is left as it is).
  if (ROLL_OFF) return;
  if (!fresh) { rollBreak(); return; }
  R9.roll++; R9.rollMax = Math.max(R9.rollMax, R9.roll);
  if (R9.roll >= 2) audio.note(pull.rollPitch(R9.roll - 2));
  if (R9.roll >= 5) trailT = Math.max(trailT, 0.5);
  const pay = pull.rollPay(R9.roll);
  if (pay) {
    collect(pay, true); pop('+' + pay * mult(), 'perfect', toScreen(B.x, B.y + 2.2));
    for (let i = 0; i < 4; i++) setTimeout(() => { if (state === 'play') coinFly(B.x + (Math.random() - 0.5), B.y + 1, false); }, i * 60);
    particles.emit(B.x, B.y + 0.3, 0.2, 14, { color: [0xffd27a, 0xffffff, 0xe08a4f], speed: 4, up: 2, size: 0.09, life: 0.5, spread: 1.4 });
    audio.silver(25); vibrate(20);
  }
  if (R9.roll === 13) secret('roll');
  rollChip();
}
// ---- A FINGERTIP SAVE. Coming down just past the edge of a seat is not a miss: she gets her fingers to it, scrambles on,
// and bounces as usual. (Luke's lesson from the hand: a fall should be your own doing.)
const EDGE = 0.34;
function edgeSave(p: Platform, side: number) {
  B.x = p.x + side * (p.w / 2 + 0.1); B.vx *= 0.3;
  land(p);
  R9.saves++; hitStop = Math.max(hitStop, 0.05); shake = Math.max(shake, 0.18); vibrate(18);
  (bob as any).flailOut?.(side, 0.5); audio.hup();
  particles.emit(B.x + side * 0.2, p.y + PLAT_H / 2, 0.3, 8, { color: [0xffffff, 0xf3e9d6], speed: 2.2, up: 1.6, size: 0.07, life: 0.4, spread: 0.6 });
  ev('save');
  if (R9.saves >= 3) secret('fingers');
}
// ---- SOMEWHERE TO COME DOWN. Whatever was carrying you lets go: if there is no solid seat you could steer onto, one
// puffs up underneath. Used by a lost thing going home, the warm breath, the hand and the Caught You! pillow.
function safeSeat(vy: number) {
  if (!SOLO) return;
  const apex = B.y + (vy * vy) / (2 * G), lo = Math.max(B.y - 5, camY - halfH + 1.6), hi = apex - 0.5;
  for (const p of level.platforms) {
    if (p.broken || p.gone || p.fade !== undefined || p.type === 'crumble' || p.type === 'popcorn') continue;
    const top = p.y + PLAT_H / 2;
    if (top > lo && top < hi && Math.abs(p.x - B.x) < p.w / 2 + 2.4) return;
  }
  const x = THREE.MathUtils.clamp(B.x, -playHalfW + 1.1, playHalfW - 1.1);
  let y = Math.max(B.y - 1.3, lo + 0.2);
  for (let i = 0; i < 4 && level.platforms.some((q) => !q.broken && Math.abs(q.x - x) < q.w / 2 + 1.2 && Math.abs(q.y - y) < 0.9); i++) y -= 0.9;
  puff(x, y);
  particles.emit(x, y, 0, 12, { color: [0xf3e9d6, 0xffffff, 0xd9c3a0], speed: 2.5, up: 0.5, size: 0.11, life: 0.5, grow: 0.8, spread: 1.6 });
  ev('safeseat');
  // and a way on from it: if she was let go in the middle of a long empty stretch (the kind only a spring crosses),
  // a few more puff up above, a plain bounce apart, until the couch's own seats are in reach again
  wayOn(y, x);
}
/** a seat that puffs up out of the stuffing when the couch owes her one */
function puff(px: number, py: number) { const p = level.add('normal', px, py, 1.9); p.group.scale.setScalar(0.001); (p as any).born = 0; (p as any).spare = true; return p; }
/** how far above `y` the next thing to land on (or climb) is */
function nextUp(y: number) {
  let next = Infinity;
  for (const q of level.platforms) if (!q.broken && q.y > y + 0.4 && q.y < next) next = q.y;
  for (const c of level.combs) if (c.y + c.h > y + 1.5 && c.y - 0.4 < next) next = Math.max(y + 0.5, c.y - 0.4);
  return next - y;
}
/** from a seat at height y: if the next seat is more than a plain bounce away, seats puff up, a bounce apart, until it is not */
function wayOn(y: number, x: number) {
  let from = y, sx = x, made = 0;
  for (let i = 0; i < 6 && nextUp(from) > 3.1; i++) {
    sx = THREE.MathUtils.clamp(sx + (sx > 0 ? -1 : 1) * 1.7, -playHalfW + 1.1, playHalfW - 1.1); from += 2.6;
    puff(sx, from); made++;
    particles.emit(sx, from, 0, 10, { color: [0xf3e9d6, 0xffffff, 0xd9c3a0], speed: 2.5, up: 0.5, size: 0.11, life: 0.5, grow: 0.8, spread: 1.6 });
  }
  return made;
}
// ---- YOUR BEST, COMING UP. From 40 m under it a small tag under the height counts down; past it the tag turns gold
// and counts how far past.
const bestEl = document.getElementById('bestTag');
let bestKey = '';
function bestChip(m: number) {
  if (!bestEl) return;
  const b = R9.bestAt, d = b - m;
  const key = !b || state !== 'play' && state !== 'dive' ? '' : R9.passed ? 'p' + (m - b) : d > 0 && d <= 40 ? 'c' + d : '';
  if (key === bestKey) return; bestKey = key;
  show(bestEl, !!key); bestEl.classList.toggle('gold', R9.passed);
  if (key) bestEl.innerHTML = R9.passed ? `<i>best</i> +${m - b}` : `<i>best in</i> ${d}`;
}
function newBest() {
  R9.passed = true;
  hitStop = Math.max(hitStop, 0.08); flash(); shake = Math.max(shake, 0.3); vibrate(60); launchFx(0.6);
  audio.milestone(); setTimeout(() => audio.magic(), 180);
  keepClear(popText(ui.pops, 'NEW BEST', VW() / 2, window.innerHeight * 0.36, 'zone best'));   // straight up, never queued behind a floor card
  particles.emit(B.x, B.y + 0.8, 0.3, 34, { color: [0xc8283a, 0xffffff, 0xe0b050, 0xffe9a8], speed: 6, up: 3, size: 0.1, life: 0.9, spread: 2 });
  ui.height.classList.add('gold');
}
// ---- A SIGHT. The first time a floor's landmark goes by, it is ticked off for good (the Floors sheet lists them).
function sightsStep() {
  for (const l of LM.on as (typeof LM.on[number] & { seen?: boolean })[]) {
    if (l.seen || state !== 'play' || camY < l.y0 - 2) continue;
    l.seen = true;
    if (!pull.sightSee(l.i)) continue;
    if (SOLO) continue;   // round 21 (Luke: "remove sights like you saw the zipper. i dont need to be told that"): still remembered, never announced
    R9.sights.push(l.i); meta.penniesAdd(pull.SIGHT_PAY);
    const v = toScreen(l.x0 * 0.55, l.y0 + 2.2, -6);
    const el = document.createElement('div'); el.className = 'pop sight';
    el.innerHTML = `<i>sight ${pull.sightsSeen().size}/${pull.SIGHTS.length}</i>${pull.SIGHTS[l.i][0]}`;
    el.style.left = THREE.MathUtils.clamp(v.x, 165, VW() - 110) + 'px'; el.style.top = THREE.MathUtils.clamp(v.y, 300, window.innerHeight - 200) + 'px';
    ui.pops.appendChild(el); keepClear(el); setTimeout(() => el.remove(), 2600);
    audio.blip(988);
  }
}
// ---- THE NOTE ON THE WALL: thirteen things nobody tells you. And three of them are right here in the living room.
const noteEl = document.getElementById('noteBtn');
function setNote() { if (noteEl) noteEl.innerHTML = `<b>${pull.secretsFound().size}</b><i>/${pull.SECRETS.length}</i><u>?</u>`; }
const poke = { dad: 0, george: 0, geoUp: 0, fix: -1, last: 0, mom: 0 };
function titlePoke(cx: number, cy: number) {
  if (!SOLO || !room || state !== 'title' || !inRoom || sheetUp || SP.on) return;
  const v = new THREE.Vector3(), at = (o: THREE.Object3D | undefined, dy = 0) => { if (!o) return null; o.getWorldPosition(v); return toScreen(v.x, v.y + dy, v.z); };
  const near = (p: { x: number; y: number } | null, r: number) => !!p && Math.hypot(p.x - cx, p.y - cy) < r;
  const R = Math.max(34, Math.min(60, window.innerHeight * 0.05));
  const dad = kids[4] as CastHero, george = kids[2] as CastHero;
  if (near(at((dad as any).nodes?.Head ?? dad.root, (dad as any).nodes?.Head ? 0.05 : 1.1), R)) {
    poke.dad++; fam.jig = Math.max(fam.jig, 1.2); audio.flump(); vibrate(10);
    const lines = ['Hm.', 'Mm?', "I'm watching that.", 'Not now.', 'Is it supper?'];
    say(lines[Math.min(poke.dad - 1, 2 + ((poke.dad - 3) % 3 + 3) % 3)] ?? lines[0], SPOT.dad.x - 0.45, ROOM_Y + SEAT_Y + 1.85, SPOT.dad.z, 0);
    if (poke.dad >= 3) secret('dad');
    return;
  }
  const mom = kids[3] as CastHero;
  if (near(at((mom as any).nodes?.Head ?? mom.root, (mom as any).nodes?.Head ? 0.05 : 1.0), R)) {
    poke.mom++; fam.momUp = 2.4; fam.jig = Math.max(fam.jig, 0.5); audio.click(); vibrate(10);
    const lines = ['Yes, love?', 'Mm-hm.', 'Go on, then.', 'I am resting my eyes.'];
    { const q = toScreen(SPOT.mom.x, ROOM_Y + SEAT_Y + 1.62, SPOT.mom.z); q.x = Math.min(q.x - 20, VW() - 152); pop(lines[(poke.mom - 1) % lines.length], 'say', q); }   // left of the calendar, which sits in front of every bubble
    return;
  }
  if (heroSel !== 2 && !NO_PUG && near(at(george.root, 0.16), R)) {
    poke.george++; vibrate(10);
    if (poke.george % 3 === 0) { poke.geoUp = 2.6; audio.woof(); say('Woof.', SPOT.george.x - 0.2, ROOM_Y + SPOT.george.y + 0.75, SPOT.george.z, 0); R9.walkies = true; secret('george'); }
    else { audio.snore(); pop('z', 'zzz', toScreen(SPOT.george.x - 0.1, ROOM_Y + SPOT.george.y + 0.5, SPOT.george.z)); }
    return;
  }
  const f = room.frames[0];
  if (f && near(at(f, -0.35), R * 1.25)) {
    const was = Math.abs(fam.crook) > 0.02;
    poke.fix = 0; fam.crook = 0; audio.clink(); vibrate(10);
    if (was) secret('picture');
  }
}
function pokeStep(dt: number) {
  if (poke.geoUp > 0) poke.geoUp -= dt;
  if (poke.fix >= 0 && room && fam.jolt < 0) {
    poke.fix += dt; const f = room.frames[0], t = poke.fix;
    if (f) f.rotation.z = f.userData.rz + Math.sin(t * 9) * 0.09 * Math.exp(-t * 3);
    if (t > 2) { poke.fix = -1; if (f) f.rotation.z = f.userData.rz; }
  }
}

// ================================================================ round 10
// ---- A CLOSE ONE. She was nearly off the bottom of the screen and found a seat. The best moment in any climb: it gets
// a held breath, a thump, and she says so. Counted on the ticket.
const CLOSE_BAND = 1.6;   // a seat this near the bottom edge, and lower than the one she last stood on: she fell and caught it
const R10 = { lastTop: -99, close: 0, closeT: -9, lastM: 0, lastDone: true, rollTold: false };
function closeCall(p: Platform) {
  if (time - R10.closeT < 5) return;
  R10.closeT = time; R10.close++;
  hitStop = Math.max(hitStop, 0.09); shake = Math.max(shake, 0.28); vibrate(35); audio.hup(); audio.note(1.5);
  particles.emit(B.x, p.y + PLAT_H / 2, 0.3, 14, { color: [0xffffff, 0xf3e9d6, 0xffd27a], speed: 3, up: 2.2, size: 0.08, life: 0.5, spread: 1.2 });
  say(['Phew!', 'Close!', 'Whoa.', 'Got it!'][(R10.close - 1) % 4], B.x, B.y + 2.1, 0);
  ev('close');
}
// ---- WHERE YOU FELL LAST TIME. A chalk line across the wall with a little tag. Get past it and it rubs out.
let lastMark: { g: THREE.Group; y: number; t: number; mats: THREE.Material[] } | null = null;
function lastSet() {
  if (lastMark) { scene.remove(lastMark.g); lastMark = null; }
  const m = pull.lastFall(); R10.lastM = 0; R10.lastDone = true;
  if (m < 40 || m <= run.startM + 20 || Math.abs(m - save.best) < 25 || m > END_M - 60 || dailyRun) return;
  const y = m / METERS, g = new THREE.Group();
  const chalk = new THREE.MeshBasicMaterial({ color: 0xe9e2d2, transparent: true, opacity: 0.62 });
  for (let i = 0; i < 13; i++) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.42 + (i * 7 % 3) * 0.05, 0.07), chalk); d.position.set(-4.5 + i * 0.75, Math.sin(i * 1.7) * 0.025, 0); d.rotation.z = Math.sin(i * 2.3) * 0.05; g.add(d); }
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d')!;
  x.fillStyle = '#f3e8cf'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#6b5a4a'; x.font = "400 26px 'Special Elite', 'Courier New', monospace"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('LAST TIME', 128, 28);
  x.fillStyle = '#2a1a22'; x.font = "400 40px 'Alfa Slab One', Georgia, serif"; x.fillText(m + ' m', 128, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const tagM = new THREE.MeshBasicMaterial({ map: t, fog: false, transparent: true });
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.56), tagM); tag.position.set(-2.2, -0.36, 0.02); tag.rotation.z = 0.07; g.add(tag);
  g.position.set(0, y + 0.05, -0.85); scene.add(g);
  lastMark = { g, y, t: -1, mats: [chalk, tagM] }; R10.lastM = m; R10.lastDone = false;
}
function lastStep(dt: number) {
  const L = lastMark; if (!L) return;
  if (L.t < 0) {
    if (state === 'play' && B.y > L.y + 0.3) {
      L.t = 0; R10.lastDone = true; audio.note(2); vibrate(15); collect(2, true); pop('+' + 2 * mult(), 'perfect', toScreen(B.x, B.y + 2.2));
      particles.emit(0, L.y, -0.5, 22, { color: [0xe9e2d2, 0xffffff, 0xcfc6b4], speed: 2.5, up: 1.5, size: 0.07, life: 0.7, spread: 4.5 });
    }
    return;
  }
  L.t += dt; const o = Math.max(0, 1 - L.t / 0.6);
  (L.mats[0] as THREE.MeshBasicMaterial).opacity = 0.62 * o; (L.mats[1] as THREE.MeshBasicMaterial).opacity = o;
  if (L.t > 0.6) { scene.remove(L.g); lastMark = null; }
}

// ================================================================ round 6
// ---- the hand: somebody up there is feeling around for the remote (hand.ts)
const hand = SOLO ? makeHand() : null;
if (hand) void (async () => { try { const { MOMHAND_GLB } = await import('./cast_glb'); const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js'); hand.setSculpt((await new GLTFLoader().loadAsync(MOMHAND_GLB)).scene); } catch (e) { console.warn('mom hand', e); } })();
const H = { st: 'off' as 'off' | 'down' | 'grope' | 'haul' | 'up', t: 0, x: 0, hx: 0, y: 0, y0: 0, hover: 0, curl: 0, nextM: 130, who: 'dad' as 'dad' | 'mom', n: 0, to: null as Platform | null, hold: 0, came: false, pk: 0, dir: 1 };
const HAUL_TIME = 2.3;   // round 19: long enough for her line and his answer (was 1.55)
const HAND_SAYS = { dad: ['Hm. Sticky.', 'Not my keys.', 'Is that a raisin?', 'Nope.'], mom: ["Oh. It's you.", 'Not my earring.', 'There you are.'] };
function handReset(startM: number) { H.st = 'off'; H.n = 0; H.to = null; H.pk = 0; H.nextM = startM + 240 + Math.random() * 80; if (hand) hand.g.visible = false; pinchOff(); }
// ---- round 19 (Luke: "The hand should only come in once per run max. I found a raisin should be the line and maybe pinch
// him flailing by the underpants as he's lifted. He should say something funny at that point."). The hand no longer makes
// a fist round him: finger and thumb take hold of the back of his underpants, the waistband comes up out of his jeans, and
// up he goes hanging from it, side-on, arms and legs going. Whoever the hand belongs to says the line; he answers.
// (H.came is set when it first reaches down and only cleared when a new climb starts, so a dream restart does not bring it back.)
// Luke 2026-12-04: "add the I think I found a raisin from mom ... the same way we do dad's comments in the game, with a pic of
// the character face down at the bottom": the hand's owner speaks in the same still caption, with her face, and he answers after.
const RAISIN = 'I think I found a raisin.';
const PINCH_LINES: Record<string, string[]> = {
  dad: ['I can taste the elastic.', 'Hi, honey.', 'Those are my good pair.', 'Put me back with the other raisins.', 'This is how I go.', 'Not a raisin. Check again.'],
  mom: ['Unhand me, dear.', 'This is a good cardigan.', 'I am not a raisin, darling.'],
  iris: ['I am not a raisin.', 'Wrong. Try again.', 'Put me down. Gently.'],
  lulu: ["I'M A RAISIN!", 'HIGHER!', 'Do it again!'],
};
function pinchLine() {
  // the lines go round in order from one climb to the next (the hand comes once a climb, so a per-climb list would only ever say the first)
  const ls = PINCH_LINES[meId()] ?? PINCH_LINES.dad; let n = 0;
  try { n = Number(localStorage.getItem('pinchsaid.v1')) || 0; localStorage.setItem('pinchsaid.v1', String(n + 1)); } catch { /* storage blocked */ }
  return ls[n % ls.length];
}
// his underpants, as far as anybody sees them: a white cone of cotton from his waist up to the pinch, striped waistband at the top
const undies = (() => {
  if (!SOLO) return null;
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const x = cv.getContext('2d')!;
  x.fillStyle = '#fbfaf5'; x.fillRect(0, 0, 64, 256);
  x.fillStyle = '#e4e2dc'; for (let i = 0; i < 64; i += 8) x.fillRect(i, 40, 2, 216);                      // ribbed cotton
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 40); x.fillStyle = '#2f62c8'; x.fillRect(0, 8, 64, 7); x.fillStyle = '#d8342c'; x.fillRect(0, 22, 64, 7);   // the waistband
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping;
  const geo = new THREE.CylinderGeometry(0.2, 1, 1, 14, 6, true); geo.translate(0, 0.5, 0);   // base at the origin, the pinch at y = 1
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x55534e, emissiveIntensity: 0.5 }));
  m.visible = false; m.frustumCulled = false; return m;
})();
const PV = { a: new THREE.Vector3(), b: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) };
function pinchOff() { if (undies) undies.visible = false; for (const k of kids) (k as any).dangle = 0; }
/** hold the hero by finger and thumb: k 0..1 is how far the pinch has closed. Puts the hand where the pinch meets the cloth. */
function pinchHold(dt: number) {
  if (!hand) return;
  const hb = bob as CastHero, isDad = meId() === 'dad';
  H.pk = Math.min(1, H.pk + dt * 9);
  hb.dangle = 1; hb.dangleTip = isDad ? 1.0 : 0.15; hb.dangleDir = H.dir;
  hb.root.updateWorldMatrix(true, true);
  // where the cloth leaves him: the back of his waistband (the girls and Mom: the back of the collar)
  const node = hb.nodes[isDad ? 'Hips' : 'Chest']; if (!node) return;
  PV.a.set(0, isDad ? 0.03 : 0.16, isDad ? -0.17 : -0.1); node.localToWorld(PV.a);
  // the waistband stretches as he bounces on the end of it
  const len = isDad ? 1.25 + Math.sin(time * 9) * 0.1 + Math.max(0, 0.35 - H.t) * 1.2 : 0.12;
  const tx = PV.a.x - hb.dangleDir * 0.1, ty = PV.a.y + len;
  hand.g.rotation.z = 0.3; hand.g.position.set(H.hx, H.y, 0.2); hand.pinch(H.pk, time); hand.g.updateWorldMatrix(true, true);
  hand.pinchAt(PV.b);
  H.hx += tx - PV.b.x; H.y += ty - PV.b.y; hand.g.position.set(H.hx, H.y, 0.2); PV.b.set(tx, ty, PV.b.z);
  if (undies) {
    undies.visible = isDad;
    if (isDad) {
      const d = PV.b.clone().sub(PV.a), L = d.length();
      undies.position.copy(PV.a); undies.quaternion.setFromUnitVectors(PV.up, d.normalize());
      undies.scale.set(0.17, L, 0.15);
    }
  }
}
// ================================================================ round 11: the family talks (banter.ts)
// After a climb the family has something to say about it, a few lines in turn; now and then on the start screen too.
// The ticket waits for them (a tap skips straight to it).
const BT = { q: [] as number[], until: 0, idleT: 2.5, eyesT: 7, els: [] as HTMLElement[], lines: [] as { i: number; text: string; ms: number }[], k: 0, ok: (() => false) as () => boolean };
const WHO_I: Record<string, number> = { iris: 0, lulu: 1, geo: 2, mom: 3, dad: 4 };
function banterStop() { for (const t of BT.q) clearTimeout(t); BT.q = []; BT.until = 0; for (const e of BT.els) e.remove(); BT.els = []; BT.lines = []; BT.k = 0; }
/** the next line of the scene goes up, and books the one after */
function banterLine() {
  const L = BT.lines[BT.k]; if (!L || !BT.ok()) return;
  talk(L.i, L.text, L.ms); BT.k++;
  if (BT.k < BT.lines.length) BT.q = [window.setTimeout(banterLine, L.ms - 250)];
}
/** round 21 (Luke: "if i tap during dialogue boxes it should skip directly to the next dialog box"). Returns how long the
 *  rest of the scene now takes in ms, or -1 when that was the last line. */
function banterSkip() {
  if (BT.k >= BT.lines.length) return -1;
  for (const t of BT.q) clearTimeout(t); BT.q = []; for (const e of BT.els) e.remove(); BT.els = [];
  let left = 300; for (let k = BT.k; k < BT.lines.length; k++) left += BT.lines[k].ms - 250;
  banterLine(); BT.until = performance.now() + left;
  return left;
}
function talk(i: number, text: string, ms: number) {
  if (!room) return;
  const h = kids[i] as CastHero | undefined, head = h?.nodes?.Head, v = new THREE.Vector3();
  if (head) head.getWorldPosition(v); else v.set(SPOT.george.x, ROOM_Y + SPOT.george.y, SPOT.george.z);
  const el = roomSay(text, v.x, v.z, ms, ['iris', 'lulu', 'geo', 'mom', 'dad'][i]);
  BT.els.push(el);
  setTimeout(() => { BT.els = BT.els.filter((e) => e !== el); }, ms);
  // ship plan B (Luke 2026-12-06 v1 answers): "family text only, no voice sounds"
  // whoever is talking gets looked at
  fam.pickT = Math.max(fam.pickT, ms / 1000 * 0.8); fam.pickX = v.x;
}
/** say a scene, line after line. Returns how long it takes, in ms */
function playScene(sc: banter.Scene, c: banter.Ctx, meI: number, ok: () => boolean, bookId = sc.id) {
  banterStop();
  // round 14: every scene heard goes in the quotes book (the NEW tag shows on the ticket's book button)
  if (banter.heardAdd(bookId)) R14.newQuotes++;
  let t = 0;
  for (const [w, raw] of sc.lines) {
    const text = raw.replace('{m}', c.m.toLocaleString()).replace('{find}', c.find).replace('{floor}', c.floor ?? '').replace('{last}', (c.last ?? 0).toLocaleString());
    const i = w === 'me' ? meI : WHO_I[w];
    const ms = THREE.MathUtils.clamp(1500 + text.length * 50, 1900, 3600);
    BT.lines.push({ i, text, ms });
    t += ms - 250;
  }
  BT.k = 0; BT.ok = ok; BT.q = [window.setTimeout(banterLine, 0)];
  BT.until = performance.now() + t + 300;
  if (sc.eyes) momEyes(t / 1000 + 0.6);
  return t;
}
function banterCtx(m: number, best: boolean): banter.Ctx {
  const me = (['iris', 'lulu', 'iris', 'mom', 'dad'] as const)[Math.max(0, kids.indexOf(bob as Buddy))] ?? 'iris';
  const f = runFinds[runFinds.length - 1];
  return { me, m, best, find: f ? (FIND_NAMES[f] ?? '') : '', remote: boxLoad().includes('remote'), daily: !!dailyRun };
}
/** after a climb that ended on the couch: a scene, and the ticket waits for it */
const R14 = { newQuotes: 0 };
let lastWasNew = false, pendingHeight: banter.Height | null = null;
function banterAfter(m: number, best: boolean, last = 0, prevBest = 0, opened: number[] = []) {
  if (!SOLO || !room) return 0;
  const c = banterCtx(m, best);
  c.last = last; c.top = prevBest; c.floor = FLOORS[floorAt(m)].name; c.lastFloor = last > 0 ? FLOORS[floorAt(last)].name : '';
  // round 14: the most special thing first. Somebody new joins in; a new height has its own new lines; the family remembers
  // your last climb; otherwise the usual
  // Luke 2026-12-02 after round 14: "the comments were funnier before". The new lines were winning almost every climb
  // (a new height nearly every early run), so the old lines lead again: a new line at most every other climb, callbacks rarer.
  const op = opened.map((k) => banter.OPENED[FAMILY[k]?.id]).filter(Boolean)[0];
  const hs = banter.heightScene(prevBest, m);
  if (hs) pendingHeight = hs;
  const newOk = !lastWasNew;
  const cb = newOk && last > 0 && Math.random() < 0.15 ? banter.pick(banter.CALLBACK, c) : null;
  const hNow = newOk ? pendingHeight : null;
  // Luke 2026-12-03: "the first line dad says when he gets back should be the 'I've seen things' line". The first time
  // Dad comes back from a climb, that scene plays before anything else (once heard, it is in quotes.v1 and joins the rest)
  const seen = c.me === 'dad' && !banter.heardLoad().has('d-lint') ? banter.AFTER.find((x) => x.id === 'd-lint') ?? null : null;
  const sc = seen ?? op ?? hNow ?? cb ?? banter.pick(banter.AFTER, c); if (!sc) return 0;
  if (sc === hNow) pendingHeight = null;
  lastWasNew = sc === op || sc === hNow || sc === cb;
  return playScene(sc, c, Math.max(0, kids.indexOf(bob as Buddy)), () => (state === 'over' || state === 'out') && !ui.over.classList.contains('shown'));
}
/** ship plan B: Mom shuts her eyes for a while (a scene with eyes: true, or now and then between scenes) */
let momEyesT = 0;
function momEyes(sec: number) { const m = kids[3] as CastHero | undefined; if (!m || !(m as any).eyes) return; m.eyeShut = 0.1; momEyesT = sec; }
/** the start screen: when nobody has touched anything for a while, they talk among themselves */
function banterIdle(dt: number) {
  if (momEyesT > 0) { momEyesT -= dt; if (momEyesT <= 0) { const m = kids[3] as CastHero | undefined; if (m) m.eyeShut = null; } }
  if (!SOLO || state !== 'title' || !inRoom || SP.on || sheetUp || jump || outro) { BT.idleT = Math.max(BT.idleT, 4); return; }
  if (performance.now() < BT.until) return;
  // between scenes Mom sometimes just closes her eyes for a few seconds
  BT.eyesT -= dt; if (BT.eyesT <= 0) { BT.eyesT = 14 + Math.random() * 14; if (momEyesT <= 0 && BT.idleT > 2.5) momEyes(2.6 + Math.random() * 1.6); }
  BT.idleT -= dt; if (BT.idleT > 0) return;
  // ship plan B (Luke 2026-12-06 v1 answers): "talk on load then every 10-12 s" (was every 20 to 32 s)
  BT.idleT = 5 + Math.random();   // Luke 2026-12-07: "the banter is so good ... halve the interval" (was 10-12 s)
  const c = banterCtx(save.best, false), sc = banter.pick(banter.IDLE, c);
  if (sc) playScene(sc, c, 0, () => state === 'title' && inRoom && !SP.on && !sheetUp && !jump, 'idle-' + sc.id);
}
// round 17 (Luke: "sometimes in the living room the dialogue box goes out of view. It also covers faces sometimes. it should
// always spawn above the head at the same height"): every bubble in the living room sits on ONE line above everybody's
// heads, its bottom edge at the same height every time, with a tail down to whoever is talking. It is kept whole on the
// screen, and there is only ever one (the last one leaves as the next arrives), so nothing is pushed down over a face.
const ROW_H = Number(params.get('rowh')) || 1.9;
let rowEl: HTMLElement | null = null;
let rowHead: THREE.Object3D | null = null, rowAt = { x: 0, z: 0 }, rowUp = 0.3;
const rowV = new THREE.Vector3();
function roomSay(text: string, x: number, z: number, ms = 2100, cls = '', at?: THREE.Object3D | null, up?: number) {
  rowEl?.remove();
  // round 18 (Luke: "dad's comments are too high in the living room scene. They should be just above his head"; then "position
  // the dialogue boxes as a child of the character so if the character jumps the dialogue box moves with it"): the bubble belongs
  // to whoever is nearest to where it was asked for, and rowPlace() keeps it over that head every frame
  rowHead = null; rowAt = { x, z };
  rowUp = up ?? (at ? 0.34 : 0.3);
  if (at) rowHead = at; else if (at === null && up !== undefined) rowHead = null; else if (!params.get('rowh')) { let bd = 0.45; for (const k of kids as CastHero[]) { const hd = k.nodes?.Head; if (!hd || !k.root.visible) continue; const w = hd.getWorldPosition(rowV); if (Math.abs(w.y - ROOM_Y) > 4) continue; const d = Math.abs(w.x - x); if (d < bd) { bd = d; rowHead = hd; } } }
  const el = popText(ui.pops, text, 0, 0, 'say talk row ' + cls); rowEl = el;
  el.style.setProperty('--d', (ms / 1000).toFixed(2) + 's');
  rowPlace();
  // the Dad Asks card lives just above his head too: it steps aside while somebody is talking
  if (askEl) askEl.style.visibility = 'hidden';
  setTimeout(() => { el.remove(); if (rowEl === el) { rowEl = null; rowHead = null; if (askEl) askEl.style.visibility = ''; } }, ms);
  return el;
}
function rowPlace() {
  const el = rowEl; if (!el) return;
  let p: { x: number; y: number };
  if (rowHead) { const w = rowHead.getWorldPosition(rowV); p = toScreen(w.x, w.y + rowUp, w.z); } else p = toScreen(rowAt.x, ROOM_Y + SEAT_Y + (rowUp > 0.4 ? rowUp : ROW_H), rowAt.z);
  let w = el.offsetWidth, h = el.offsetHeight, lim = w / 2 + 10; const cx = w < VW() - 20 ? THREE.MathUtils.clamp(p.x, lim, VW() - lim) : VW() / 2;
  let bx = cx; const ty = Math.max(h + 34, p.y);
  // the wall calendar draws in front of bubbles: a bubble that would run under it slides left instead (its tail stays on the speaker)
  if (calEl && !calEl.classList.contains('hidden')) { const c = calEl.getBoundingClientRect(), o = ui.pops.getBoundingClientRect(), k = o.width / (ui.pops.offsetWidth || o.width) || 1, r = { left: (c.left - o.left) / k, right: (c.right - o.left) / k, top: (c.top - o.top) / k, bottom: (c.bottom - o.top) / k }; if (c.width && ty > r.top - 6 && ty - h < r.bottom + 6 && bx + w / 2 > r.left - 8 && bx - w / 2 < r.right) { if (r.left - 8 - w / 2 < lim && r.left > 200) { el.style.maxWidth = (r.left - 18).toFixed(0) + 'px'; w = el.offsetWidth; h = el.offsetHeight; lim = w / 2 + 10; } bx = Math.max(lim, r.left - 8 - w / 2); } }
  el.style.left = bx.toFixed(1) + 'px'; el.style.top = ty.toFixed(1) + 'px';
  el.style.setProperty('--tail', THREE.MathUtils.clamp(p.x - bx, -(w / 2 - 20), w / 2 - 20).toFixed(0) + 'px');
}
function say(text: string, x: number, y: number, z = 0, top = 215) {
  if (SOLO && inRoom && room) { roomSay(text, x, z); return; }
  // round 7: a bubble never sits under the floor card at the top
  if (top > 0 && ui.toast.classList.contains('show')) top = Math.max(top, ui.toast.getBoundingClientRect().bottom + 34);
  const p = toScreen(x, y, z); p.x = THREE.MathUtils.clamp(p.x, 125, VW() - 125); p.y = Math.max(top, p.y);
  pop(text, 'say', p);
}
function handStep(dt: number) {
  if (!hand) return;
  const m = maxY * METERS;
  if (H.st === 'off') {
    if (SOLO && !params.has('climbhand')) return;   // Luke's v1 answers 2026-12-06: "Mom's hand only after the boss win"
    if (H.came || dead > 0 || m < H.nextM || B.rush > 0 || hold || B.hurt > 0 || m > END_M - 200 || state !== 'play') return;
    H.st = 'down'; H.t = 0; H.came = true; H.who = meId() === 'dad' ? 'mom' : 'dad'; hand.setWho(H.who);
    H.x = THREE.MathUtils.clamp(B.x + (Math.random() * 2 - 1) * 1.5, -(playHalfW - 1.6), playHalfW - 1.6); H.hx = H.x;
    H.hover = camY + 1.2; H.y0 = camY + halfH + 5.5; H.y = H.y0; H.curl = 0;
    hand.g.visible = true; audio.whoosh(); audio.blip(H.who === 'dad' ? 196 : 392);
    return;
  }
  H.t += dt;
  if (H.st === 'down') { const u = Math.min(1, H.t / 1.2), e = 1 - Math.pow(1 - u, 3); H.y = H.y0 + (H.hover - H.y0) * e; if (u >= 1) { H.st = 'grope'; H.t = 0; } }
  if (H.st === 'down' || H.st === 'grope') {
    // feeling about: side to side, a little up and down, fingers going
    // it keeps to the upper half of the picture, coming up after her lazily, so it is never passed by accident
    if (H.st === 'grope') { H.hover = Math.max(H.hover, camY + 0.5); H.y += (H.hover - H.y) * Math.min(1, dt * 2.2); }
    H.hx = H.x + Math.sin(time * 1.15) * 0.9; const hy = H.y + Math.sin(time * 2.3) * 0.18;
    hand.g.position.set(H.hx, hy, -0.34); hand.g.rotation.z = Math.sin(time * 1.15 + 0.6) * 0.1;
    const cy = B.y + 0.7;
    if (B.rush <= 0 && !hold && B.hurt <= 0 && dead <= 0 && Math.abs(B.x - H.hx) < 1.3 && cy > hy - 2.9 && cy < hy + 0.9) {
      // got you
      H.st = 'haul'; H.t = 0; H.n++; H.to = null; H.hold = 0;
      B.rush = HAUL_TIME; gum = false; pound = false; shove = 0; (bob as any).tuck = 0; kickT = 0; goal('ride');
      hitStop = 0.09; shake = Math.max(shake, 0.3); vibrate(40); audio.flump(); audio.clunk(); launchFx(0.8);
      heroSay(RAISIN, 1.9, 0, H.who === 'mom' ? 3 : 4); heroSay(pinchLine(), 3, 1.9); audio.twang(0.8); H.pk = 0; H.y = hy; H.dir = B.x > 0 ? -1 : 1; ev('pinch');
      particles.emit(B.x, cy, 0.4, 14, { color: [0xffffff, 0xffe0a0, 0xf3d9d2], speed: 3.5, size: 0.09, life: 0.5 });
    } else if (H.st === 'grope' && H.t > 6.5) { H.st = 'up'; H.t = 0; }
  } else if (H.st === 'haul') {
    // up she goes in his fist, a long way, while he works out what he has got
    pinchHold(dt);
    // Luke 2026-12-02: the hand let go in the middle of nowhere and you fell. Now it never lets go over nothing: near the
    // end of the haul it picks a plain, solid seat just above, carries her across to it, and only opens over that seat.
    if (!H.to && B.rush <= 0.5) {
      let best: Platform | null = null, bd = 1e9;
      for (const p of level.platforms) {
        if (!p.alive || p.broken || p.gone || p.fade !== undefined || (p.type !== 'normal' && p.type !== 'moving')) continue;
        const dy = p.y - (B.y + RUSH_SPEED * Math.max(0, B.rush));
        if (dy < 0.6 || dy > 9) continue;
        const d = dy + Math.abs(p.x - B.x) * 0.6; if (d < bd) { bd = d; best = p; }
      }
      H.to = best;
    }
    if (H.to) {
      const p = H.to;
      if (!p.alive || p.broken || p.gone) H.to = null;
      else {
        B.x += (p.x - B.x) * Math.min(1, dt * 7); B.vx = 0;
        if (B.y < p.y + 0.9 && H.hold < 2.5) { B.rush = Math.max(B.rush, 0.05); H.hold += dt; }   // not there yet: keep hold
      }
    }
    if (B.rush <= 0) {
      if (H.to) { B.x = H.to.x; B.vx = 0; }
      // "...that's not the remote." Fingers open, out she pops, and whatever was in his sleeve comes with her
      H.st = 'up'; H.t = 0; B.vy = H.to ? 3.5 : 14; airMove = 1; H.to = null; ev('handdrop');
      // the waistband goes back where it came from
      pinchOff(); pop('SNAP!', 'boing', toScreen(B.x, B.y + 2.3)); audio.twang(0.2);
      audio.pop(); audio.jingle(); vibrate(20);
      for (let i = 0; i < (SOLO ? 2 : 9); i++) level.tryBolt(THREE.MathUtils.clamp(B.x + (Math.random() * 2 - 1) * 2.6, -playHalfW + 0.4, playHalfW - 0.4), B.y + 2.2 + Math.random() * 6, i === 0 && (!SOLO || Math.random() < 0.3) ? 25 : SOLO ? 1 : undefined);
      particles.emit(B.x, B.y + 0.8, 0.4, 18, { color: [0xe08a4f, 0xffd2a8, 0xffffff], speed: 4, up: 2, size: 0.08, life: 0.6 });
    }
  } else if (H.st === 'up') {
    H.curl = Math.max(0, H.curl - dt * 7); H.pk = Math.max(0, H.pk - dt * 8);
    H.y += (5 + H.t * 34) * dt; hand.g.position.set(H.hx, H.y, -0.34);
    if (H.y > camY + halfH + 9) { H.st = 'off'; hand.g.visible = false; H.nextM = m + 900 + Math.random() * 400; }
  }
  if (H.st !== 'haul') { if (H.pk > 0) hand.pinch(H.pk, time); else hand.pose(H.curl, time); }
}

// ---- round 7: GEORGE FELL IN. Somewhere past the springs there is a bark from above and the family's pug comes down
// after you, paddling. He is not a player (Luke): he tags along for a while, hoovers up every penny he passes,
// barges any creature that gets near him, then gets the zoomies and is gone up the couch, leaving change behind.
const GEO = { st: 'off' as 'off' | 'in' | 'with' | 'zoom', t: 0, x: 0, y: 0, face: 1, nextM: 200, drop: 0, got: 0 };
const GEO_TIME = 14, GEO_SCALE = 2.3;
function geoOff() { if (GEO.st !== 'off' && kids[2] && kids[2] !== bob) kids[2].root.visible = false; GEO.st = 'off'; }
// round 17 (Luke: "no more George coming into the game"): he stays on the arm of the couch. GEO_VISITS turns it back on.
const GEO_VISITS = false;
const NO_PUG = SOLO && !params.has('pug');
function geoReset(startM: number) { geoOff(); if (!GEO_VISITS) { GEO.nextM = Infinity; return; } GEO.nextM = startM + 180 + Math.random() * 80; if (R9.walkies && state !== 'title') { R9.walkies = false; GEO.nextM = startM + 30; } }
function geoStep(dt: number) {
  const g = kids[2] as CastHero; if (!SOLO || !g || g === bob) return;
  const m = maxY * METERS;
  if (GEO.st === 'off') {
    if (state !== 'play' || m < GEO.nextM || B.rush > 0 || hold || H.st !== 'off' || B.hurt > 0 || m > END_M - 300) return;
    GEO.st = 'in'; GEO.t = 0; GEO.got = 0; GEO.face = B.x > 0 ? -1 : 1;
    GEO.x = THREE.MathUtils.clamp(B.x - GEO.face * 1.5, -(playHalfW - 0.7), playHalfW - 0.7); GEO.y = camY + halfH + 2.2;
    g.root.visible = true; g.root.scale.setScalar(GEO_SCALE); g.root.rotation.set(0, 0, 0); g.napping = false; g.seat = ''; g.spin = 0; g.eyeShut = null;
    audio.woof(); vibrate(20);
    say('Woof!', GEO.x, camY + halfH - 2.6);
    return;
  }
  GEO.t += dt;
  const face = Math.abs(B.vx) > 0.5 ? Math.sign(B.vx) : GEO.face; GEO.face = face;
  let vy = -3;
  if (GEO.st === 'zoom') {
    // zoomies: round and round and straight up, shedding the pennies he was carrying
    const v = 5 + GEO.t * 30; GEO.y += v * dt; vy = v; g.spin = GEO.t * 14;
    GEO.x += Math.sin(GEO.t * 12) * 3 * dt;
    GEO.drop -= dt;
    if (GEO.drop <= 0 && GEO.got > 0) { GEO.drop = 0.07; GEO.got--; level.tryBolt(THREE.MathUtils.clamp(GEO.x + (Math.random() - 0.5) * 2.4, -playHalfW + 0.4, playHalfW - 0.4), GEO.y + 1 + Math.random() * 2); }
    if (Math.random() < 0.5) particles.emit(GEO.x, GEO.y, 0.3, 1, { color: [0xffffff, 0xf3d9d2, 0xffc66b], speed: 2, up: -2, size: 0.1, life: 0.4, grow: 1 });
    if (GEO.y > camY + halfH + 5) { geoOff(); GEO.nextM = m + 700 + Math.random() * 400; return; }
  } else {
    const tx = THREE.MathUtils.clamp(B.x - face * 1.5, -(playHalfW - 0.5), playHalfW - 0.5), ty = B.y + 0.3 + Math.sin(time * 2.6) * 0.14;
    const k = GEO.st === 'in' ? 2.6 : 5;
    const py = GEO.y;
    GEO.x += (tx - GEO.x) * Math.min(1, dt * 4); GEO.y += (ty - GEO.y) * Math.min(1, dt * k);
    vy = (GEO.y - py) / Math.max(dt, 1e-4);
    if (GEO.st === 'in' && GEO.t > 1.3) { GEO.st = 'with'; GEO.t = 0; }
    // every penny he passes
    for (const bt of level.bolts) if (bt.alive && Math.abs(bt.x - GEO.x) < 0.95 && Math.abs(bt.y - GEO.y - 0.35) < 0.95) { bt.alive = false; pickCoin(bt); GEO.got = Math.min(8, GEO.got + 0.5); }
    // and anything with teeth that comes near him
    if (GEO.st === 'with') for (const hz of level.hazards) if (hz.alive && Math.abs(hz.x - GEO.x) < 1.0 && Math.abs(hazY(hz) - GEO.y - 0.3) < 1.0) { kickHit(hz); audio.woof(); }
    if (GEO.st === 'with' && (GEO.t > GEO_TIME || B.rush > 0)) { GEO.st = 'zoom'; GEO.t = 0; GEO.drop = 0.2; GEO.got = Math.max(5, Math.floor(GEO.got)); audio.woof(); audio.whoosh(); }
    g.spin = 0;
  }
  g.root.position.set(GEO.x, GEO.y, -0.35);
  g.idle = false; g.airVy = THREE.MathUtils.clamp(vy, -9, 12); g.play(vy > 1 ? 'jump' : 'fall', 0.2);
  g.twirl += (face * 0.9 - g.twirl) * Math.min(1, dt * 5); g.lean = THREE.MathUtils.clamp(B.vx / STEER_MAX, -1, 1) * 0.5;
  g.update(dt);
}

// ---- channel 13: the fifth click of the old remote in one climb, and for a few seconds the couch is on television
const tv = { t: 0 };
const TV_TIME = 9;
function tv13() {
  tv.t = TV_TIME; document.documentElement.classList.add('tv13'); secret('thirteen');
  flash(); audio.homeHum(); vibrate(50); shake = Math.max(shake, 0.3);
}
function tvOff() { if (tv.t > 0 || document.documentElement.classList.contains('tv13')) { tv.t = 0; document.documentElement.classList.remove('tv13'); } }
function tvStep(dt: number) {
  if (tv.t <= 0) return;
  tv.t -= dt;
  if (tv.t <= 0) { tvOff(); flash(); chan = 2; audio.channel(2); }
}

// ---- the goal chip: this floor's goal as a picture and a count, under the pause button
const goalEl = document.getElementById('goalChip');
let goalKey = '';
const SVG = (d: string, extra = '') => `<svg viewBox="0 0 24 24" ${extra}>${d}</svg>`;
function goalPic(kind: GoalKind) {
  const img = (id: string) => { const p = book.pic(id); return p ? `<img src="${p}" alt="">` : ''; };
  switch (kind) {
    case 'coin': return '<span class="nut"></span>';
    case 'silver': return coinPic(25);
    case 'kick': return SVG('<polygon points="12.900,2.100 14,8 20,6.800 16.500,11.800 21.500,15.200 15.600,16.300 16.800,22.300 11.800,18.800 8.400,23.800 7.300,17.900 1.300,19.100 4.800,14.100 -.2,10.700 5.700,9.600 4.500,3.600 9.500,7.100" fill="#c8352f"/>');
    case 'spring': return SVG('<path d="M5 21h14M6 17l12-3L6 11l12-3L6 5h12" fill="none" stroke="#3a2206" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>');
    case 'sock': return img('sockworm') || img('sock');
    case 'remote': return img('remote');
    case 'channel': return img('oldremote') || img('remote');
    case 'ride': return SVG('<path d="M12 2 19 9 12 18 5 9z" fill="#f0483e"/><path d="M12 2 19 9H12z" fill="#ffd23f"/><path d="M12 18c-1 2 1 2 0 4" fill="none" stroke="#3a2206" stroke-width="1.4"/>');
    case 'bunny': return img('bunny');
    case 'dark': return SVG('<path d="M15 3a9 9 0 1 0 6 15A9 9 0 0 1 15 3z" fill="#3a2206"/>');
    case 'out': return SVG('<path d="M12 21V5m-6 6 6-6 6 6" fill="none" stroke="#3a2206" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>');
    default: return '<b class="q">?</b>';
  }
}
function bumpEl(el: HTMLElement | null) { if (!el) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
function goalChip() {
  if (GOALS_OFF) { if (goalEl) show(goalEl, false); return; }
  if (!SOLO || !goalEl) return;
  const i = floorAt(Math.max(0, B.y * METERS)), f = FLOORS[i], n = Math.min(f.need, Math.floor(goals[i])), done = n >= f.need;
  const key = i + ':' + n; if (key === goalKey) return;
  const same = goalKey.startsWith(i + ':'); goalKey = key;
  goalEl.classList.toggle('done', done); show(goalEl, true);
  goalEl.innerHTML = `<span class="gi">${goalPic(f.kind) || '<b class="q">?</b>'}</span><b>${done ? '✓' : f.need > 1 ? n + '<i>/' + f.need + '</i>' : ''}</b>`;
  if (same) bumpEl(goalEl);
}

// ---- pennies fly to the counter, and the counter gives a little jump when they land
const chipEl = document.querySelector<HTMLElement>('#hud .chip');
let flying = 0;
function coinFly(x: number, y: number, silver: boolean) {
  if (!SOLO || !chipEl || flying >= 7) return;
  const r = chipEl.getBoundingClientRect(), base = ui.pops.getBoundingClientRect(), p = toScreen(x, y);
  if (!r.width) return;
  const el = document.createElement('i'); el.className = 'flyc' + (silver ? ' s' : ''); el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
  ui.pops.appendChild(el); flying++;
  requestAnimationFrame(() => { el.style.transform = `translate(${(r.left - base.left + 16 - p.x).toFixed(0)}px, ${(r.top - base.top + 16 - p.y).toFixed(0)}px) scale(.7)`; });
  setTimeout(() => { el.remove(); flying--; bumpEl(chipEl); }, 360);
}

// ---- today's couch: a tear-off calendar on the living room wall
const calEl = document.getElementById('calBtn');
let calTop = -999;
function setCal() {
  if (!calEl || !SOLO) return;
  const d = new Date(), day = loadDaily(), t = dayKey(), streak = streakNow();
  const best = day.bestDay === t ? day.best : 0;
  calEl.innerHTML = `<u>${['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][d.getMonth()]}</u><b>${d.getDate()}</b><i>${best ? best + ' m' : "today's couch"}</i>` + (streak > 1 ? `<em>${streak}</em>` : '');
  calEl.classList.toggle('played', day.last === t);
}
if (calEl) calEl.onclick = () => play(heroSel, true);
if (noteEl) noteEl.onclick = () => openSheet('secrets');

// ---- round 5: the twists each 500 m stage adds (meta.ts knobs), and the pillow that catches a fall
let stageShown = 0, stormSaid = false;
const wind = { next: 4, on: 0, dir: 1, env: 0, lead: 0, show: 0 };
const WIND_LEAD = 0.5;
const LINT_THROUGH = 13;   // rising faster than this, lint is burst, not bumped into (a plain bounce starts at 15.5 and is under 13 after 0.08 s)
const WIND_POW = [0, 2.3, 3.3, 4.3], GUST = 2.4;
const streaks = new THREE.Group(); scene.add(streaks);
const streakM = new THREE.MeshBasicMaterial({ color: 0xffc895, transparent: true, opacity: 0, depthWrite: false, fog: false });
for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9 + Math.random() * 1.1, 0.03), streakM); m.position.set((Math.random() * 2 - 1) * 5, Math.random() * 12 - 6, 0.6 + Math.random()); streaks.add(m); }
streaks.visible = false;
interface Lint { x: number; y: number; t: number; m: THREE.Group; alive: boolean }
const lints: Lint[] = [];
let lintNext = 2;
const lintCore = (() => { const g = new THREE.IcosahedronGeometry(0.3, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.8 + Math.random() * 0.4; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g; })();
const lintM = new THREE.MeshStandardMaterial({ color: 0x8c867e, roughness: 1, flatShading: true }), lintHair = new THREE.MeshStandardMaterial({ color: 0xb9b2a6, roughness: 1 });
const hairG = new THREE.CylinderGeometry(0.012, 0.006, 0.3, 4);
function makeLint() {
  const g = new THREE.Group(); g.add(new THREE.Mesh(lintCore, lintM));
  for (let i = 0; i < 10; i++) { const h = new THREE.Mesh(hairG, lintHair); const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI; h.position.set(Math.sin(b) * Math.cos(a) * 0.3, Math.cos(b) * 0.3, Math.sin(b) * Math.sin(a) * 0.3); h.lookAt(h.position.clone().multiplyScalar(3)); h.rotateX(Math.PI / 2); g.add(h); }
  return g;
}
// ---- the storm before the first boss (Luke 2026-12-05: "751 - 1000 wind and rain and thunder. the lightening can kill you if it strikes you")
// rain slants with the wind, thunder rolls, and every few seconds a strike is called on where he is: a bright strip crackles for
// a second (STORM_WARN) and then the bolt comes down it. Still in the strip then: zapped, and that is the climb
const STORM_WARN = 1.15, STORM_HALF = 0.62;
const STORM = { k: 0, next: 3.5, warn: 0, x: 0, bolt: 0, far: 5, rainT: 0, flash: 0, popSaid: 0 };
// (the storm's banner, lines and colours are each level's own: LK().storm in src/levelkit.ts)
const rainG = new THREE.Group(); scene.add(rainG); rainG.visible = false;
const rainM = new THREE.MeshBasicMaterial({ color: 0xf0c45a, transparent: true, opacity: 0, depthWrite: false, fog: false });
for (let i = 0; i < 70; i++) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.028, 0.5 + Math.random() * 0.4), rainM); d.position.set((Math.random() * 2 - 1) * 6, Math.random() * 16 - 8, 0.4 + Math.random() * 1.2); rainG.add(d); }
// a level whose storm rises (level 2's bubbly) gets fizz: little round bubbles of three sizes, not streaks
const BUBBLE_GEO = [0.05, 0.08, 0.12].map((r) => new THREE.RingGeometry(r * 0.62, r, 14));
function rainShape(bubbles: boolean) { rainG.children.forEach((d, i) => { const m = d as THREE.Mesh; m.userData.line ??= m.geometry; m.geometry = bubbles ? BUBBLE_GEO[i % 3] : m.userData.line; }); }
const warnM = new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
const warnStrip = new THREE.Mesh(new THREE.PlaneGeometry(STORM_HALF * 2, 60), warnM); warnStrip.visible = false; scene.add(warnStrip);
const boltCore = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, fog: false });
const boltGlow = new THREE.MeshBasicMaterial({ color: 0xffe873, transparent: true, opacity: 0.45, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
const boltG = new THREE.Group(); boltG.visible = false; scene.add(boltG);
const segG = new THREE.PlaneGeometry(1, 1);
function boltDraw(x: number) {
  boltG.clear(); let px = x + (Math.random() * 2 - 1) * 0.5, py = camY + halfH + 1; const bot = camY - halfH - 1;
  while (py > bot) {
    const cork = LK().storm?.strike === 'cork', ny = py - (0.7 + Math.random() * 0.9), nx = ny < bot + 2 || cork ? x : x + (Math.random() * 2 - 1) * 0.42, len = Math.hypot(nx - px, ny - py), a = Math.atan2(nx - px, py - ny);
    for (const [mat, w, z] of [[boltGlow, 0.5, 1.5], [boltCore, 0.13, 1.6]] as [THREE.Material, number, number][]) { const s2 = new THREE.Mesh(segG, mat); s2.scale.set(w, len + 0.1, 1); s2.position.set((px + nx) / 2, (py + ny) / 2, z); s2.rotation.z = a; boltG.add(s2); }
    px = nx; py = ny;
  }
  boltG.visible = true;
}
let stormEl: HTMLElement | null = null, flashEl: HTMLElement | null = null, boltSign: HTMLElement | null = null;
function stormDom() {
  if (stormEl) return;
  stormEl = document.createElement('div'); stormEl.style.cssText = 'position:fixed;inset:0;z-index:3;pointer-events:none;opacity:0;background:linear-gradient(#1c1008cc,#2a1a0caa 60%,#1c100888)';
  // where the bolt will come down: a yellow sign at the top of the strip, pointing down (ship plan C: "lightning warns and shows where it hits")
  boltSign = document.createElement('div'); boltSign.id = 'boltSign'; boltSign.innerHTML = '<svg viewBox="0 0 24 24"><path d="M13.5 1 4 13.5h6.5L8.5 23 20 9.5h-6.5z"/></svg><i></i>'; document.body.appendChild(boltSign);
  flashEl = document.createElement('div'); flashEl.style.cssText = 'position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;background:#f4f8ff';
  document.body.appendChild(stormEl); document.body.appendChild(flashEl);
}
/** dress the storm as this level's (level 1: furnace, pop and lightning; level 2: the bubbly, fizz and corks) */
const BOLT_SVG = '<svg viewBox="0 0 24 24"><path d="M13.5 1 4 13.5h6.5L8.5 23 20 9.5h-6.5z"/></svg><i></i>';
const CORK_SVG = '<svg viewBox="0 0 24 24"><path d="M7 2h10l-1.4 14H8.4z" style="fill:#d9a066"/><path d="M6 15h12v4.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5z" style="fill:#f3e2b8"/></svg><i></i>';
let stormKitOn = '';
function stormLook(sk: NonNullable<ReturnType<typeof LK>['storm']>) {
  stormDom(); rainM.color.set(sk.rain); boltCore.color.set(sk.core); boltGlow.color.set(sk.glow); rainShape(sk.rise);
  if (stormEl) stormEl.style.background = sk.dim;
  if (boltSign && stormKitOn !== sk.strike) { stormKitOn = sk.strike; boltSign.innerHTML = sk.strike === 'cork' ? CORK_SVG : BOLT_SVG; }
  HIT_WORD.lightning = sk.hitWord;
}
function stormOff() { STORM.k = 0; STORM.next = 3.5; STORM.warn = 0; STORM.bolt = 0; STORM.far = 5; STORM.flash = 0; STORM.popSaid = 0; boltSign?.classList.remove('on'); rainG.visible = false; rainM.opacity = 0; warnStrip.visible = false; boltG.visible = false; if (stormEl) stormEl.style.opacity = '0'; if (flashEl) flashEl.style.opacity = '0'; }
function zapped(x: number) {
  killedBy({ kind: 'lightning', x: x + (B.x >= x ? -0.01 : 0.01) } as unknown as Hazard);
  audio.sfx('stormZap'); B.vy = 3; shake = 0.8; vibrate(200);
  particles.emit(B.x, B.y + 0.8, 0.2, 30, { color: [0xfff2a0, 0xffffff, 0x9fd0ff], speed: 7, size: 0.1, life: 0.5 });
}
function stormStep(dt: number, on: boolean) {
  STORM.k = THREE.MathUtils.clamp(STORM.k + (on ? dt / 2.5 : -dt / 1.5), 0, 1);
  if (STORM.k <= 0 && !on) { if (rainG.visible || boltG.visible) stormOff(); return; }
  stormDom(); const k = STORM.k;
  // rain: down fast, slanted by the gust that is blowing
  rainG.visible = true; rainM.opacity = (LK().storm?.rise ? 0.8 : 0.5) * k; const slant = wind.dir * wind.env * 0.5;
  for (const d of rainG.children) {
    const up = LK().storm?.rise; d.position.y += (up ? 9 : -24) * dt; d.position.x += slant * 24 * dt + (up ? Math.sin(time * 6 + d.id) * 0.02 : 0); d.rotation.z = up ? 0 : slant;   // bubbles float up, pop falls
    if (d.position.y < camY - halfH - 1) { d.position.y = camY + halfH + 1 + Math.random() * 2; d.position.x = (Math.random() * 2 - 1) * 6; }
    if (up && d.position.y > camY + halfH + 1) { d.position.y = camY - halfH - 1 - Math.random() * 2; d.position.x = (Math.random() * 2 - 1) * 6; }
    if (d.position.y > camY + halfH + 4) d.position.y = camY + (Math.random() * 2 - 1) * halfH;
    if (d.position.x > 6) d.position.x -= 12; if (d.position.x < -6) d.position.x += 12;
  }
  STORM.rainT -= dt; if (STORM.rainT <= 0) { STORM.rainT = 1.0; audio.sfx('stormRain', k); }
  // thunder a long way off: a soft flash and a roll, just weather
  STORM.far -= dt; if (STORM.far <= 0 && on) { STORM.far = 6 + Math.random() * 5; STORM.flash = Math.max(STORM.flash, 0.3); audio.sfx('stormFar'); }
  // the strike that is meant for him
  if (STORM.bolt > 0) { STORM.bolt -= dt; boltG.visible = STORM.bolt > 0.2 || (STORM.bolt > 0 && STORM.bolt < 0.14); boltCore.opacity = Math.min(1, STORM.bolt * 6); boltGlow.opacity = 0.45 * Math.min(1, STORM.bolt * 6); }
  if (STORM.warn > 0) {
    STORM.warn -= dt; const u = 1 - STORM.warn / STORM_WARN;
    warnStrip.visible = true; warnStrip.position.set(STORM.x, camY, 0.3); warnM.opacity = (0.4 + 0.6 * u) * (0.65 + 0.35 * Math.sin(time * (18 + u * 30)));
    if (boltSign) { const q = toScreen(STORM.x, camY); boltSign.style.left = q.x + 'px'; boltSign.classList.add('on'); }
    if (STORM.warn <= 0) {
      warnStrip.visible = false; boltSign?.classList.remove('on'); boltDraw(STORM.x); STORM.bolt = 0.34; STORM.flash = 1; audio.sfx('stormThunder'); shake = Math.max(shake, 0.4); vibrate(60);
      let dx = B.x - STORM.x; if (wrapW) dx -= Math.round(dx / (wrapW * 2)) * wrapW * 2;
      if (Math.abs(dx) < STORM_HALF && state === 'play' && dead <= 0 && B.rush <= 0 && !hold) zapped(STORM.x);
    }
  } else if (on && k >= 1) {
    STORM.next -= dt;
    if (STORM.next <= 0 && dead <= 0) { STORM.next = 4.2 + Math.random() * 3; STORM.warn = STORM_WARN; STORM.x = THREE.MathUtils.clamp(B.x + (Math.random() * 2 - 1) * 0.35, -playHalfW + 0.5, playHalfW - 0.5); audio.sfx('stormWarn'); }
  }
  STORM.flash = Math.max(0, STORM.flash - dt * 3.2);
  stormEl!.style.opacity = String(0.5 * k); flashEl!.style.opacity = String(STORM.flash * 0.3);
}
let flick = { next: 8, on: 0 };
const dimEl = document.getElementById('dim');
function twistReset() {
  wind.next = 3; wind.on = 0; wind.env = 0; wind.lead = 0; wind.show = 0; streaks.visible = false; streakM.opacity = 0;
  for (const l of lints) scene.remove(l.m); lints.length = 0; lintNext = 2;
  flick = { next: 6, on: 0 }; if (dimEl) dimEl.style.opacity = '0';
  level.hzSpeed = 1; stormOff();
}
function twistStep(dt: number, m: number) {
  const k = meta.knobs(m);
  level.hzSpeed = k.hzSpeed;
  // ship plan C: the storm is the house getting in. The furnace kicks on (the wind), Dad's pop comes through the cushions (the rain)
  const SK = LK().storm, stormOn = k.storm && !!SK;   // a level with no storm in its kit gets none
  if (!SK && k.storm) k.wind = 0;
  if (stormOn && !stormSaid) { stormSaid = true; STORM.popSaid = 5.5; stormLook(SK!); pop(SK!.banner, 'zone twist', { x: VW() / 2, y: window.innerHeight * 0.38 });
    if (meId() === 'dad') heroSay(SK!.startLines[Math.floor(Math.random() * SK!.startLines.length)], 3); }
  if (STORM.popSaid > 0 && state === 'play') { STORM.popSaid -= dt; if (STORM.popSaid <= 0 && stormOn && meId() === 'dad' && HS.t <= 0) heroSay(SK!.laterLines[Math.floor(Math.random() * SK!.laterLines.length)], 3); }
  stormStep(dt, stormOn);
  // a new stage: one short banner naming what it adds
  const st = meta.stageAt(m);
  if (st > stageShown) { stageShown = st; const S = meta.STAGES[st]; if (S.twist) pop('NEW: ' + S.twist.toUpperCase(), 'zone twist', { x: VW() / 2, y: window.innerHeight * 0.38 }); }
  // drafts: a gust every few seconds, shown by streaks of fluff blowing across
  if (k.wind > 0) {
    // round 9: a draft is seen and heard for half a second before it pushes (WIND_LEAD), so it is never a shove out of nowhere
    if (wind.on <= 0) { wind.next -= dt; if (wind.next <= 0) { wind.on = GUST; wind.lead = WIND_LEAD; wind.dir = Math.random() < 0.5 ? -1 : 1; audio.gust(); } }
    if (wind.on > 0 && wind.lead > 0) { wind.lead -= dt; wind.env = 0; wind.show = Math.min(1, 1 - wind.lead / WIND_LEAD) * 0.7; }
    else if (wind.on > 0) {
      wind.on -= dt; const u = 1 - wind.on / GUST; wind.env = Math.min(1, Math.sin(Math.PI * u) * 1.5); wind.show = Math.max(wind.env, u < 0.5 ? 0.7 : 0);
      if (!hold && B.rush <= 0) B.x += wind.dir * WIND_POW[k.wind] * wind.env * dt;
      if (wind.on <= 0) { wind.env = 0; wind.show = 0; wind.next = 3.2 + Math.random() * 3.4 - k.wind * 0.5; }
    }
  } else { wind.env = 0; wind.show = 0; }
  streaks.visible = wind.show > 0.02; streakM.opacity = wind.show * 0.5;
  if (streaks.visible) for (const s2 of streaks.children) {
    s2.position.x += wind.dir * (13 + (s2.id % 5)) * dt;
    if (s2.position.x > 5.5) s2.position.x -= 11; if (s2.position.x < -5.5) s2.position.x += 11;
    if (s2.position.y < camY - halfH - 1 || s2.position.y > camY + halfH + 1) s2.position.y = camY + (Math.random() * 2 - 1) * halfH;
  }
  // lint rain: clumps of fluff drifting down. Kick them, or dodge them: one knocks you down a little
  if (k.lint > 0) { lintNext -= dt * k.lint; if (lintNext <= 0) { lintNext = 2.8 + Math.random() * 1.6; const g = makeLint(); const l = { x: (Math.random() * 2 - 1) * (playHalfW - 0.4), y: camY + halfH + 1.2, t: Math.random() * 6, m: g, alive: true }; g.position.set(l.x, l.y, 0.1); scene.add(g); lints.push(l); } }
  for (const l of lints) {
    if (!l.alive) continue;
    l.t += dt; l.y -= 2.4 * dt; l.x += Math.sin(l.t * 1.7) * 0.5 * dt;
    l.m.position.set(l.x, l.y, 0.1); l.m.rotation.set(l.t * 0.7, l.t * 1.1, Math.sin(l.t) * 0.4);
    const d = Math.hypot(l.x - B.x, l.y - (B.y + 0.7));
    if (kickT > 0 && d < kickR) { l.alive = false; if (!SOLO) { collect(2, true); pop('+2', 'perfect', toScreen(l.x, l.y + 0.6)); } particles.emit(l.x, l.y, 0, 16, { color: [0xb9b2a6, 0x8c867e, 0xffffff], speed: 4, size: 0.1, life: 0.6 }); continue; }
    // round 10: going up fast (off a spring, a fork, a spoon) she goes straight through it. It used to knock her down
    // out of a launch with nothing underneath, which nobody could dodge: half of a good player's falls above 2,000 m
    if (d < 0.75 && B.vy > LINT_THROUGH && !hold) {
      ev('lintburst'); l.alive = false; if (!SOLO) collect(1, true); audio.flump(); vibrate(12);
      particles.emit(l.x, l.y, 0, 20, { color: [0xb9b2a6, 0x8c867e, 0xffffff], speed: 4.5, up: 1, size: 0.11, life: 0.6, grow: 0.6, spread: 1.2 });
      continue;
    }
    if (d < 0.62 && B.hurt <= 0 && dead <= 0 && B.rush <= 0 && !hold) {
      ev('lint'); rollBreak(); l.alive = false; B.vy = Math.min(B.vy, -2.5); shove = Math.sign(B.x - l.x || 1) * 2.2; B.hurt = 0.6; airMove = 0;
      audio.flump(); vibrate(40); shake = Math.max(shake, 0.25);
      particles.emit(l.x, l.y, 0, 22, { color: [0xb9b2a6, 0x8c867e, 0xe8e2d6], speed: 3, size: 0.12, life: 0.8, grow: 1 });
    }
  }
  for (let i = lints.length - 1; i >= 0; i--) if (!lints[i].alive || lints[i].y < camY - halfH - 2) { scene.remove(lints[i].m); lints.splice(i, 1); }
  // the lights go out now and then: only a little circle around you stays lit
  if (k.flicker) {
    if (flick.on > 0) flick.on -= dt; else { flick.next -= dt; if (flick.next <= 0) { flick.on = 1.6; flick.next = 7 + Math.random() * 5; audio.blip(110); } }
  } else flick.on = 0;
  if (dimEl) {
    // round 10: on The Way Out the light from above is stronger than the dark: lights-out fades as the light grows
    const o = (flick.on > 0 ? (flick.on > 1.45 || (flick.on < 0.25 && Math.floor(flick.on * 30) % 2) ? 0.5 : 1) : 0) * (1 - 0.85 * LM.k);
    dimEl.style.opacity = String(o);
    if (o) { const v = new THREE.Vector3(B.x, B.y + 0.7, 0).project(camera); dimEl.style.setProperty('--dx', ((v.x * 0.5 + 0.5) * window.innerWidth).toFixed(0) + 'px'); dimEl.style.setProperty('--dy', ((-v.y * 0.5 + 0.5) * window.innerHeight).toFixed(0) + 'px'); }
  }
}
const pillow = (() => {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshStandardMaterial({ color: 0xf3e9d6, roughness: 0.9 })); body.scale.set(1.25, 0.32, 0.6); g.add(body);
  const pipe = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 30), new THREE.MeshStandardMaterial({ color: 0xc8352f, roughness: 0.7 })); pipe.rotation.x = Math.PI / 2; pipe.scale.set(1.22, 0.58, 1); g.add(pipe);
  g.visible = false; scene.add(g); return { g, t: 9 };
})();
/** Caught You! (an upgrade, and the birthday cake): a pillow appears under a fall, once per catch, and bounces you back up */
function catchFall() {
  ev('caught'); run.catches--;
  B.y = camY - halfH - 0.8; B.vy = SPRING * 1.08; B.hurt = 0; hold = null; pound = false; shove = 0; (bob as any).tuck = 0; refill();
  pillow.g.position.set(B.x, B.y - 0.25, 0); pillow.t = 0; pillow.g.visible = true;
  bob.play('flip', 0.05); bob.kick(12); audio.spring(); audio.flump(); vibrate(50); shake = 0.35; launchFx(1.2); safeSeat(B.vy); rollBreak();
  particles.emit(B.x, B.y, 0, 24, { color: [0xffffff, 0xf3e9d6, 0xffd6e0], speed: 4, up: 2, size: 0.1, life: 0.9, grow: 0.5, spread: 1.4 });
  pop('CAUGHT YOU!', 'zone', { x: VW() / 2, y: window.innerHeight * 0.5 });
}
function pillowStep(dt: number) {
  if (!pillow.g.visible) return;
  pillow.t += dt; const u = pillow.t;
  pillow.g.scale.setScalar(u < 0.15 ? u / 0.15 : Math.max(0.001, 1 - (u - 0.6) / 0.4));
  pillow.g.scale.y *= 1 - Math.max(0, 0.35 - u) * 1.5;
  if (u > 1) pillow.g.visible = false;
}

let runEarned = 0, runAskPay = 0, runJars: meta.Jar[] = [];
// round 6: TODAY'S COUCH. One couch a day, the same for everybody. The first climb of the day pays a few pennies, more for every day in a row.
let runDaily: null | { best: number; isBest: boolean; streak: number; pay: number } = null;
function dailyPay(streak: number) {
  const day = meta.today(); let paid = '';
  try { paid = localStorage.getItem('daily6.v1') || ''; } catch { /* storage blocked */ }
  if (paid === day) return 0;
  const pay = 20 + 10 * Math.min(7, Math.max(1, streak));
  try { localStorage.setItem('daily6.v1', day); } catch { /* storage blocked */ }
  meta.penniesAdd(pay); return pay;
}
function gameOver() {
  state = 'over'; dead = 0; goBig(true);
  if (SOLO) { PK.puffTimer(ui.hud, chipEl, 0, 1); PK.toastOff(); PK.bannerOff(); puffReset(); }
  if (teachEl) show(teachEl, false); { fcWant = false; const fc = document.getElementById('firstCard'); if (fc) show(fc, false); lvCard.want = false; lvCard.t = 0; lvCard.el?.classList.remove('on'); }
  overT = 0; hold = null; endRide(); for (const k of kids) (k as any).hang = 0;
  show(ui.hint, false);
  if (teamEl) show(teamEl, false); if (comboEl) show(comboEl, false); if (curseEl) show(curseEl, false); if (kickEl) show(kickEl, false);
  pound = false; (bob as any).tuck = 0;
  if (SOLO) { twistReset(); pillow.g.visible = false; tvOff(); handReset(0); geoOff(); }
  if (!outro) {
    audio.gameOver(); vibrate(120);
    if (SOLO) {
      // round 6: you hear the fall, and a moment later the soft thump at the bottom sends a puff of dust back up
      audio.fall(); const fx = B.x, fy = camY - halfH;
      setTimeout(() => { if (state !== 'over') return; audio.flump(); shake = Math.max(shake, 0.3); particles.emit(fx, fy + 0.2, 0.3, 26, { color: [0xd9c3a0, 0xf2e6cf, 0xb99f7c, 0xffffff], speed: 2.2, up: 4.5, size: 0.12, life: 1.0, grow: 0.8, spread: 1.6 }); }, 520);
    }
  }   // coming up out of the couch is not a game over
  audio.setIntensity(0);
  const score = Math.floor(maxY * METERS);
  const isBest = score > save.best, bestBefore = save.best, lastBefore = SOLO ? pull.lastFall() : 0;
  if (SOLO && isBest && score >= 100 && bestBefore >= 30) fam.bestSay = score;
  // the house may have spent pennies since this page loaded: re-read the wallet first
  if (SOLO) {
    goalsStore(goals);
    runEarned = runBolts;
    runAskPay = 0;   // Dad's ask is gone (Luke 2026-12-05)
    runDaily = null; if (dailyRun) { const f = finishDaily(score), streak = streakNow(), pay = dailyPay(streak); runDaily = { best: f.best, isBest: f.isBest, streak, pay }; }
    runJars = meta.jarsNew(); meta.jarsSeen(runJars.map((j) => j.id));
    // round 9
    R9.rollRecord = R9.rollMax >= 5 && pull.rollStore(R9.rollMax);
    pull.warmEnd(score, run.startM === 0 && !dailyRun);
    if (!dailyRun && !cameOut()) pull.lastStore(score);
    if (score % 100 === 13 && !cameOut()) secret('unlucky');
    if (score >= 100 && pull.famClimbed(meta.today(), meId()) >= 4) secret('family');
    if (runDaily && runDaily.streak >= 3) secret('regular');
    rollChip(); if (rollEl) show(rollEl, false); bestChip(0);
    if (runJars.length) applyRewards();
  }
  const fresh = loadSave();
  save.bolts = fresh.bolts;
  save.best = Math.max(save.best, fresh.best, score);
  if (!BDAY) save.bolts += runBolts;   // Couch World is an arcade game now: coins are score, not money for the house
  store(save);
  const prevBest = isBest ? Math.max(fresh.best, bestBefore) : save.best;
  showRecap(score, isBest && score > 0, prevBest);
  // a note for the house, so the girls can talk about the run when they get home
  if (!SOLO) try {
    localStorage.setItem('couch.lastRun.v1', JSON.stringify({
      at: Date.now(), hero: isMila() ? 'mila' : 'keira', metres: score, best: save.best, newBest: isBest && score > 0, zone: zoneOf(score).name,
      firstTimeInZone: isBest && zoneOf(score).m > 0 && prevBest < zoneOf(score).m, pennies: runBolts, finds: runFinds, newPages: runNew,
      bestCombo: bestCombo > 0 ? bestCombo + 1 : 0, cursed: runCurses, bitten: runBites, daily: !!dailyRun,
    }));
  } catch { /* storage blocked */ }
  // round 11: after a fall the family has their say first; the ticket comes when they are done (or at a tap)
  const opened14 = SOLO ? canList().map((c, k) => (c && !openAtStart[k] ? k : -1)).filter((k) => k >= 0) : [];
  if (SOLO && !outro) fell = { m: score, best: isBest && score > 0, last: dailyRun ? 0 : lastBefore, top: bestBefore, opened: opened14 };
  const talkMs = SOLO && outro?.spit ? banterAfter(score, isBest && score > 0, dailyRun ? 0 : lastBefore, bestBefore, opened14) : 0;
  ticketT = window.setTimeout(showTicket, outro?.spit ? Math.max(350, talkMs + 150) : 900);
}
let ticketT = 0;
// round 23: what the family needs to know about the fall, kept for when HOME is pressed; goingHome = the tumble home is playing
let fell: null | { m: number; best: boolean; last: number; top: number; opened: number[] } = null, goingHome = false;
function goHome() {
  if (!(SOLO && room && state === 'over' && !outro && fell)) { toTitle(); return; }
  goingHome = true; goBig(false); show(ui.over, false); ui.over.classList.remove('shown'); startSpit();
}
function showTicket() { clearTimeout(ticketT); if (goingHome) { if (state === 'over') { goingHome = false; fell = null; banterStop(); toTitle(); } return; } if (state === 'over' && ui.over.classList.contains('hidden')) { show(ui.over, true); show(ui.hud, false); show($('wallet'), !BDAY); setWallet(); if (SOLO) fitRecap(); } }

// ---------------------------------------------------------------- skins screen
function openSkins() {
  audio.unlock(); audio.click();
  state = 'skins';
  previewSkin = save.skin;
  bob.spin = 0; bob.twirl = 0; bob.lean = 0; bob.idle = true; bob.play('idle', 0.2);
  B.x = 0; B.z = 0; B.vx = 0; B.vy = 0; bob.root.position.set(0, 0, 0);
  startCloud.visible = false;
  show(ui.title, false); show(ui.menu, false); show(ui.over, false); show(ui.skins, true); show($('wallet'), true);
  camBlendTarget = 0;
  buildSkinGrid();
}
function closeSkins() {
  audio.click();
  bob.setPalette(save.skin);
  toTitle();
}
function buildSkinGrid() {
  ui.skinGrid.innerHTML = '';
  for (const s of SKINS) {
    const p = ALL_PALETTES[s.id];
    const b = document.createElement('button');
    b.className = 'swatch' + (s.id === previewSkin ? ' sel' : '') + (save.owned.includes(s.id) ? '' : ' locked') + (s.id === save.skin ? ' equipped' : '');
    b.style.setProperty('--a', p.shell[0]);
    b.style.setProperty('--b', (p.pod ?? p.shell)[0]);
    b.style.setProperty('--g', p.glow[0]);
    b.style.setProperty('--j', p.joint[0]);
    b.onclick = () => { previewSkin = s.id; bob.setPalette(s.id); audio.click(); buildSkinGrid(); };
    ui.skinGrid.appendChild(b);
  }
  const s = SKINS.find((k) => k.id === previewSkin)!;
  const owned = save.owned.includes(s.id);
  ui.skinName.textContent = s.name;
  if (owned) {
    ui.skinAction.textContent = s.id === save.skin ? 'EQUIPPED' : 'EQUIP';
    ui.skinAction.disabled = s.id === save.skin;
    show(ui.skinBuy, false);
  } else {
    const can = save.bolts >= s.price;
    ui.skinAction.innerHTML = `UNLOCK <span class="nut"></span> ${s.price}`;
    ui.skinAction.disabled = !can;
    show(ui.skinBuy, !!s.usd && !BDAY);   // one fair price up front: nothing is sold inside the game
    ui.skinBuy.textContent = `BUY ${s.usd ?? ''}`;
  }
}
ui.skinAction.onclick = () => {
  const s = SKINS.find((k) => k.id === previewSkin)!;
  if (!save.owned.includes(s.id)) {
    if (save.bolts < s.price) return;
    save.bolts -= s.price;
    save.owned.push(s.id);
    audio.buy();
    bob.play('cheer', 0.1);
    flash();
  } else audio.click();
  save.skin = s.id;
  store(save);
  setWallet();
  buildSkinGrid();
};
ui.skinBuy.onclick = () => { audio.click(); };

// ---------------------------------------------------------------- input
const keys: Record<string, boolean> = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (state === 'honey' || state === 'flap' || state === 'plunge' || state === 'phone') return;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault(); if (BOSS && e.repeat) return;   // a held key is one jump, not a jump and a kick
    if (state === 'intro') { introPlayer?.next(); return; }
    if (state === 'title') play(); else if (state === 'over' && overT > 1) play(); else boost();
  }
  if (state === 'intro') { if (e.code === 'Escape' || e.code === 'Enter') introPlayer?.skip(); return; }
  if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  if (e.code === 'Digit1') tag(0); else if (e.code === 'Digit2') tag(1); else if (e.code === 'Digit3') tag(2);
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

interface Ptr { id: number; x0: number; t0: number; bx0: number; moved: number }
const ptrs = new Map<number, Ptr>();
window.addEventListener('pointerdown', (e) => {
  if ((e.target as HTMLElement).closest('button, .panel')) return;
  audio.unlock();
  if (state === 'jumpin') { actTap(); return; }
  if (SOLO && !goingHome && ((state === 'out' && outro?.spit) || (state === 'over' && overT > 0.25))) { goPress(); return; }   // Luke 2026-12-13: a tap anywhere is GO, straight back in
  if (state === 'out' && outro?.spit && outro.lit) { if (ACT.kind === 'out') exitSkip(); else outro.t = Math.max(outro.t, SPIT_END); return; }   // a tap skips the tumble
  if (state === 'over' && SOLO && ui.over.classList.contains('hidden')) { const left = banterSkip(); if (left < 0) { banterStop(); showTicket(); } else { clearTimeout(ticketT); ticketT = window.setTimeout(showTicket, left + 150); } return; }   // round 21: a tap is the next line (the ticket after the last one)
  if (state === 'title') { titlePoke(e.clientX, e.clientY); return; }
  if (state !== 'play' && state !== 'dive') return;
  if (tilt.active || ptrs.size > 0) boost(); // tilt mode: every tap boosts. second finger always boosts
  ptrs.set(e.pointerId, { id: e.pointerId, x0: e.clientX, t0: performance.now(), bx0: e.clientX, moved: 0 });
});
window.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId);
  if (!p) return;
  p.moved = Math.max(p.moved, Math.abs(e.clientX - p.x0));
  // with tilt steering, a tap that slides a little is still just a tap, not a steer
  if (tilt.active && p.moved < 24) { p.bx0 = e.clientX; return; }
  // drag moves Bob directly: a swipe across ~70% of the screen crosses the play area
  const unitsPerPx = (playHalfW * 2) / (VW() * 0.7);
  B.dragDX += (e.clientX - p.bx0) * unitsPerPx;
  p.bx0 = e.clientX;
});
const endPtr = (e: PointerEvent) => {
  const p = ptrs.get(e.pointerId);
  if (!p) return;
  ptrs.delete(e.pointerId);
  if (!tilt.active && performance.now() - p.t0 < 230 && p.moved < 14) boost(); // quick tap = boost
};
window.addEventListener('pointerup', endPtr);
window.addEventListener('pointercancel', (e) => ptrs.delete(e.pointerId));

/** round 12: the four tilt feels on the pause card, while Luke tries them (only where tilt is working, or with ?tiltrow) */
function tiltRowPaint() {
  const row = document.getElementById('tiltRow'); if (!row) return;
  show(row, params.has('tiltrow'));   // round 18: off the pause card (Luke: "lose the tilt graphic"); Both stays the feel. ?tiltrow brings it back for testing
  const box = row.querySelector('div')!; box.innerHTML = '';
  for (const id of ['steady', 'both', 'snappy', 'keys'] as TiltFeel[]) {
    const b = document.createElement('button'); b.textContent = TILT_FEELS[id].name; b.className = id === tiltFeel ? 'on' : '';
    b.onclick = () => { tiltFeelSet(id); audio.click(); tiltRowPaint(); };
    box.appendChild(b);
  }
}
// ---- round 21: the pause card holds two try-out boxes. JUMP FEEL: the ten feels, one tap and it is the feel (keep going and
// it is live). SOUNDS: the sound board, every sound with all its options; a tap plays it through the game's own sound engine
// and makes it the one the game uses.
let pauseOpen = '';
function pauseBox(which: string) {
  pauseOpen = pauseOpen === which ? '' : which;
  const fb = document.getElementById('feelBox'), sb = document.getElementById('sfxBox'); if (!fb || !sb) return;
  show(fb, pauseOpen === 'feel'); show(sb, pauseOpen === 'sfx');
  document.getElementById('pFeel')?.classList.toggle('on', pauseOpen === 'feel'); document.getElementById('pSfx')?.classList.toggle('on', pauseOpen === 'sfx');
  if (pauseOpen === 'feel') {
    fb.innerHTML = '';
    for (const f of FEELS) { const b = document.createElement('button'); b.textContent = f.name; b.className = f === FEEL ? 'on' : ''; b.onclick = () => { feelSet(f); audio.click(); for (const o of Array.from(fb.children)) o.classList.toggle('on', o === b); }; fb.appendChild(b); }
  }
  if (pauseOpen === 'sfx' && !sb.childElementCount) {
    for (const g of SFX) {
      const h = document.createElement('h4'); h.textContent = g.name; const row = document.createElement('div');
      g.opts.forEach(([name], k) => { const b = document.createElement('button'); b.textContent = name; b.className = audio.pickOf(g.id) === k ? 'on' : '';
        b.onclick = () => { audio.unlock(); audio.setPick(g.id, k); audio.sfx(g.id, 1, 1, k); for (const o of Array.from(row.children)) o.classList.toggle('on', o === b); }; row.appendChild(b); });
      sb.append(h, row);
    }
  }
}
function togglePause(force?: boolean) {
  if (state !== 'play' && state !== 'dive' && !paused) return;
  paused = force ?? !paused;
  show(ui.pause, paused);
  if (paused) { tiltRowPaint(); pauseBox(''); }
  if (paused) { audio.stopMusic(); audio.stopBoss(); } else { audio.startMusic(1); tiltRecenter(); if (BOSS && BOSS.phase === 'fight') audio.startBoss(); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) togglePause(true); });
// Ship round 8, the game as an app (src/app.ts, the same file as the house's). Going to the background pauses a run
// even where the page is not told it is hidden, and the Android back button steps back one thing at a time:
// out of the story, the Book or the look shop, into a pause, off the score card, and from the start screen home.
onSleep(() => { togglePause(true); audio.sleep(); });
function backOnce(): boolean {
  const up = (id: string) => { const el = document.getElementById(id); return !!el && !el.classList.contains('hidden'); };
  if (state === 'loading') return true;
  if (state === 'intro') { introPlayer?.skip(); return true; }
  if (up('book')) { $('bookBack').click(); return true; }
  if (up('sheet')) { $('sheetBack').click(); return true; }
  if (SP.on) { closeSpot(); return true; }
  if (state === 'jumpin') return true;
  if (state === 'skins') { closeSkins(); return true; }
  if (paused) return true;
  if (state === 'play' || state === 'dive' || state === 'launch') { togglePause(true); return true; }
  if (state === 'over') { toTitle(); return true; }
  if (state === 'title' && (FROM_HOUSE || APP)) { location.href = HOUSE_URL; return true; }
  return false;
}
onBack(backOnce);
(window as any).__r8 = { APP, backOnce };

let cartDir = 1, leanV = 0;
let heroSel = 0;
try { const h = localStorage.getItem(K('ung_hero')); heroSel = SOLO ? (FAMILY.findIndex((f) => f.id === h) >= 0 ? FAMILY.findIndex((f) => f.id === h) : 4) : h === 'mila' ? 1 : 0; /* round 14: Dad first */ } catch { /* storage blocked */ }
// who can be played (standalone): George from The Springs, Mom from The Coin Seam, Dad when his remote is in the box
function canList() { const u = unlocked(save.best); return FAMILY.map((f) => u[f.id]); }
function canPlay(i: number) { return !SOLO || !!canList()[i]; }
let openAtStart: boolean[] = [];
let justOpened: number[] = [];   // who became playable on the last climb: their snapshot gets a NEW flag
const titleZ = [0, 0];
const HOP_G = 15, hop = [{ y: 0, vy: 0, wait: 0.25, contact: 0.25, vIn: 3.6, next: 3.8, depth: 0.7, n: 0, flip: false, v0: 4 }, { y: 0, vy: 0, wait: 0.4, contact: 0.4, vIn: 4, next: 4.6, depth: 0.8, n: 0, flip: false, v0: 5 }];
function pickHero(i: number, greet = true) {
  if (SOLO) return pickFam(i, greet);
  heroSel = i;
  try { localStorage.setItem(K('ung_hero'), i ? 'mila' : 'keira'); } catch { /* storage blocked */ }
  document.getElementById('pickKeira')?.classList.toggle('sel', i === 0);
  document.getElementById('pickMila')?.classList.toggle('sel', i === 1);
  if (greet && state === 'title' && kids[i]) {
    audio.click();
    hop[i].next += 1.2;   // she answers with a bigger bounce
  }
}
const famLine = document.getElementById('famLine');
function pickFam(i: number, greet = true) {
  const f = FAMILY[i]; if (!f) return;
  const ok = canPlay(i);
  if (famLine) famLine.innerHTML = ok ? `<b>${i === 4 ? dadMoveName() : f.move}.</b> ${f.feel}.` : `<b>${f.name}:</b> ${f.need} <i>(${i === 3 && oldPlayer(save.best) ? MOM_M : JOIN_M[f.id]} m)</i>`;
  if (!ok) { if (greet) { audio.blip(220); const el = document.querySelector<HTMLElement>(`.fam[data-i="${i}"]`); if (el) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); } } return; }
  heroSel = i;
  try { localStorage.setItem(K('ung_hero'), f.id); } catch { /* storage blocked */ }
  document.querySelectorAll<HTMLElement>('.fam').forEach((el) => el.classList.toggle('sel', Number(el.dataset.i) === i));
  justOpened = justOpened.filter((x) => x !== i); document.querySelector(`.fam[data-i="${i}"]`)?.classList.remove('new');
  if (greet && state === 'title') { audio.click(); if (i < 2) hop[i].next += 1.2; else (kids[i] as CastHero).kick(-5);
    fam.pickT = 1.7; fam.pickX = i < 2 ? SPOT.kids[i].x : i === 2 ? SPOT.george.x : i === 3 ? SPOT.mom.x : SPOT.dad.x; }
}
/** the five snapshots along the bottom of the start screen */
function buildPicker() {
  const who = document.getElementById('who'); if (!who) return;
  who.className = 'fams'; who.innerHTML = ''; if (famLine) show(famLine, true);
  const can = canList();
  // ship plan B (Luke 2026-12-06 v1 answers: "Home: PLAY, Levels, gear, button count"): with Dad the only player there is
  // nobody to pick, so no snapshots, no Shop and no move line; just the Levels photo above the PLAY ticket
  const clean = SOLO && DAD_ONLY && !params.has('all');
  if (famLine) show(famLine, !clean);
  FAMILY.forEach((f, i) => {
    if (clean) return;
    if (DAD_ONLY && !can[i]) return;   // Dad only for now: no locked snapshots to wonder about
    if (f.id === 'george') return;   // Luke 2026-12-01: George is not a player any more, he is the family's pug on the couch
    const b = document.createElement('button'); b.className = 'fam' + (can[i] ? '' : ' locked') + (i === heroSel ? ' sel' : '') + (justOpened.includes(i) ? ' new' : ''); b.dataset.i = String(i);
    b.style.setProperty('--r', [-4, 3, 0, 4, -3][i] + 'deg');
    b.setAttribute('aria-label', can[i] ? 'Play as ' + f.name : f.name + ', not yet');
    b.innerHTML = `<i style="background-image:url(${faces[i] ?? ''})"></i><b>${f.name}</b>` + (can[i] ? '' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.5v11h-13V10zm2.2 0h5.600V7a2.800 2.800 0 0 0-5.600 0z"/></svg>');
    b.onclick = () => { pickFam(i); setHome(); };
    who.appendChild(b);
  });
  // round 11: the fifth snapshot is the Spotlight (outfits and the workshop)
  if (SOLO && !clean) { const sb = document.createElement('button'); sb.className = 'fam spotfam'; sb.style.setProperty('--r', '4deg'); sb.setAttribute('aria-label', 'The Shop: plaid shirts');
    sb.innerHTML = '<i></i><b>Shop</b><span id="spotDot" class="dot hidden"></span>'; sb.onclick = () => openSpot('looks'); who.appendChild(sb); }
  if (SOLO) {
    // the Levels photo and its page (levelsui.ts). A tap on a level picks it and Dad jumps straight in
    if (!levelsUi) levelsUi = makeLevelsUi({ oldBoss: () => meta.bossDone(), minisDone: () => 0,
      pick: (d) => { LV = d; levelPickStore(d.n); setHome(); audio.click(); play(BDAY ? heroSel : undefined, BDAY ? false : undefined); },
      opened: () => { audio.click(); sheetUp = 'levels'; }, closed: () => { if (sheetUp === 'levels') sheetUp = ''; } });
    who.appendChild(levelsUi.button); levelsUi.setNow(LV.n);
    if (!params.has('nohoney')) who.appendChild(honeyNote(() => honeyStart())); }
  if (!canPlay(heroSel)) heroSel = SOLO ? 4 : 0;
  pickFam(heroSel, false);
}
// where a height sits along the climb: each named stretch gets an equal share of the bar
function climbPos(m: number) {
  let i = 0; while (i < ZONES.length - 1 && m >= ZONES[i + 1].m) i++;
  const f = i < ZONES.length - 1 ? (m - ZONES[i].m) / (ZONES[i + 1].m - ZONES[i].m) : Math.min(1, (m - ZONES[i].m) / 500) * 0.45;
  return Math.min(1, (i + f) / (ZONES.length - 0.55));
}
function nextZone(m: number) { return ZONES.find((z) => z.m > m); }
function zoneOf(m: number) { let i = 0; while (i < ZONES.length - 1 && m >= ZONES[i + 1].m) i++; return ZONES[i]; }
/** draws the climb bar: named stops, how far the best run got, and (after a run) this run's marker */
function drawLadder(el: HTMLElement, best: number, run?: number) {
  el.innerHTML = '<i class="track"></i><i class="fill best"></i><i class="fill run"></i>';
  (el.querySelector('.best') as HTMLElement).style.width = (climbPos(best) * 100).toFixed(1) + '%';
  ZONES.forEach((z, i) => {
    if (!i) return;
    const d = document.createElement('i'); d.className = 'stop' + (best >= z.m ? ' got' : ''); d.style.left = (climbPos(z.m) * 100).toFixed(1) + '%';
    d.textContent = best >= z.m ? '' : '?'; el.appendChild(d);
  });
  const me = document.createElement('i'); me.className = 'me';
  me.style.backgroundImage = SOLO ? `url(${faces[heroIdxSafe()] ?? ''})` : getComputedStyle(document.querySelector(heroIdxSafe() ? '.hero.mila .face' : '.hero.keira .face')!).backgroundImage;
  el.appendChild(me);
  const to = run ?? best, fill = el.querySelector('.run') as HTMLElement;
  if (run === undefined) { me.style.transition = 'none'; fill.style.transition = 'none'; }
  const go = () => { me.style.left = (climbPos(to) * 100).toFixed(1) + '%'; fill.style.width = (climbPos(to) * 100).toFixed(1) + '%'; };
  if (run === undefined) go(); else setTimeout(go, 900);
}
function heroIdxSafe() { return state === 'title' ? heroSel : Math.max(0, kids.indexOf(bob as Buddy)); }
// ---- round 5 on the start screen: whose jar, the nearest jar, the elevator, Dad's ask
const WHO_FACE: Record<string, number> = { iris: 0, lulu: 1, george: 2, mom: 3, dad: 4 };
function jarPic(j: meta.Jar) { return j.who === 'all' ? book.pic(Object.keys(j.need)[0]) ?? '' : faces[WHO_FACE[j.who]] ?? ''; }
function nearJar() {
  const n = meta.boxCounts(); let best: { jar: meta.Jar; left: string; k: number } | null = null;
  for (const j of meta.JARS) {
    const f = meta.jarFill(j, n); if (f.full || !f.got) continue;
    const k = f.all - f.got; if (best && best.k <= k) continue;
    const miss = Object.entries(j.need).filter(([id, c]) => (n[id] || 0) < c).map(([id, c]) => { const m = c - (n[id] || 0); return `${m} ${(FIND_NAMES[id] ?? id).replace(/^(The |A |One |Half a |Lost )/, '').toLowerCase()}${m > 1 && !/s$/.test(id) ? 's' : ''}`; });
    best = { jar: j, left: miss.join(' and '), k };
  }
  return best;
}
let liftSel = -1;
/** where a climb may start: the bottom, and nothing else until the first boss is beaten. After that its cushion, and (with the elevator) the stops above it */
function startStops() { return [0]; }   // the levels: every climb is a level from its bottom
function liftNow() { if (!SOLO) return 0; const st = startStops(); return st.includes(liftSel) ? liftSel : st[st.length - 1]; }
function setLiftUi() {
  const b = document.getElementById('liftBtn'); if (!b) return;
  const on = SOLO && startStops().length > 1; show(b, on); if (!on) return;
  const m = liftNow(); liftSel = m;
  b.innerHTML = `<svg viewBox="0 0 24 24"><path d="M5 3h14v18H5zm2 2v14h10V5zm5 2 3.5 4h-7zm0 10-3.5-4h7z"/></svg>Start at <b>${m ? m.toLocaleString() + ' m' : 'the bottom'}</b><i>tap to change</i>`;
}
const askEl = document.getElementById('askCard');
function setAsk() {
  if (!askEl || !SOLO) return;
  const a = meta.askNow(), pic = book.pic(a.id);
  askEl.classList.toggle('done', a.done);
  askEl.innerHTML = `<b>DAD ASKS<span class="ct">${a.done ? '✓' : `${a.got}/${a.need}`}</span></b><span class="it">${pic ? `<img src="${pic}" alt="">` : ''}<span>${a.done ? 'Thanks, kiddo.' : `Bring me ${a.word}?`}</span></span>`;
}
function askStep() {
  if (!askEl) return;
  const on = SOLO && state === 'title' && inRoom && !sheetUp && !SP.on && !!kids[4];
  // Luke 2026-12-05: "scrapbook, dads ask and todays coach all gone"
  show(askEl, false); if (calEl) show(calEl, false); if (noteEl) show(noteEl, false); if (on || !on) return;
  const head = (kids[4] as CastHero).nodes?.Head; if (!head) return;
  const w = head.getWorldPosition(new THREE.Vector3()), p = toScreen(w.x + 0.05, w.y + 0.32, w.z);
  askEl.style.left = '8px'; askEl.style.top = (p.y - 6) + 'px'; if (calEl && Math.abs(calTop - (p.y - 14)) > 10) { calTop = p.y - 14; calEl.style.top = calTop.toFixed(0) + 'px'; if (noteEl) noteEl.style.top = (calTop - 132).toFixed(0) + 'px'; }   // hung on the wall: it does not jiggle with Dad
  askEl.style.setProperty('--tail', Math.min(120, Math.max(14, p.x - 18)) + 'px');
}
setPlaying(() => (heroIdxSafe() === 1 ? 'mila' : 'keira'));
let levelsUi: LevelsUi | null = null;
function setHome() {
  const best = save.best, nz = nextZone(best), lad = document.getElementById('homeLadder');
  if (!lad) return;
  drawLadder(lad, best);
  $('climbBest').textContent = best > 0 ? `Best ${best} m` : '';
  $('climbNext').innerHTML = best <= 0 ? `First stop: <b>${ZONES[1].name}</b>, ${ZONES[1].m} m up`
    : nz ? `${nz.m - best} m to <b>${nz.name}</b>` : SOLO && best < END_M ? `${END_M - best} m to <b>the way out</b>` : `Past <b>${zoneOf(best).name}</b>, nobody knows`;
  if (SOLO) {
    $('climbBest').textContent = ''; $('climbNext').innerHTML = `<b>Level ${LV.n}</b> &middot; ${LV.name}`; levelsUi?.setNow(LV.n);
    const set = (id: string, t: string) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    set('floorsN', (GOALS_OFF ? (save.best > 0 ? floorAt(save.best) + 1 : 0) : goalsDone(goals)) + '/' + FLOORS.length); set('quotesN', String(banter.heardLoad().size)); set('boxN', meta.jarsFull().size + '/' + meta.JARS.length); set('shopN', String(meta.pennies()));
    { const any = spot.clothesToBuy(); show($('shopDot'), meta.UPGRADES.some((u) => { const p = meta.upPrice(u.id); return p > 0 && p <= meta.pennies(); })); const sd = document.getElementById('spotDot'); if (sd) show(sd, any); }
    setLiftUi(); setAsk(); setCal(); setNote();
  }
  const bar = document.getElementById('bookBar'); if (bar) bar.style.width = (book.found / BOOK_TOTAL * 100).toFixed(0) + '%';
  let seen = 0; try { seen = Number(localStorage.getItem(K('ung_book_seen')) || 0); } catch { /* storage blocked */ }
  const nb = document.getElementById('bookNew'); if (nb) { const n = book.found - seen; show(nb, n > 0); nb.textContent = String(n); }
}
$('play').onclick = () => play(BDAY ? heroSel : undefined, BDAY ? false : undefined);
if (BDAY) {
  if (!SOLO) $('pickKeira').onclick = () => { pickHero(0); setHome(); };
  if (!SOLO) $('pickMila').onclick = () => { pickHero(1); setHome(); };
  $('dailyBtn').onclick = () => play(heroSel, true);
  const bookEl = $('book');
  $('bookBtn').onclick = () => { audio.unlock(); audio.click(); book.build($('bookGrid'), $('bookCount')); show(bookEl, true); show(ui.menu, false); try { localStorage.setItem(K('ung_book_seen'), String(book.found)); } catch { /* storage blocked */ } setHome(); };
  $('bookBack').onclick = () => { audio.click(); show(bookEl, false); show(ui.menu, true); };
}
// ---- the standalone's three sheets: the floors, the Lost and Found box, and Settings (one panel, three faces)
const sheetEl = document.getElementById('sheet');
let sheetUp = '';
type ScrapKind = 'box' | 'floors' | 'quotes' | 'secrets';
let scrapLast: ScrapKind = 'box';
const SCRAP: { k: ScrapKind; name: string; icon: string }[] = [
  { k: 'box', name: 'Jars', icon: '<path d="M8 3.5h8M7.5 6h9l.5 2.5c1.3.9 2 2.2 2 3.7V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6.8c0-1.5.7-2.8 2-3.7z"/><path d="M5 13h14"/>' },
  { k: 'floors', name: 'Floors', icon: '<path d="M7 2.5v19M17 2.5v19M7 6.5h10M7 11.5h10M7 16.5h10"/>' },
  { k: 'quotes', name: 'Quotes', icon: '<path d="M4 5.5h16v10H11l-4.5 4v-4H4z"/>' },
  { k: 'secrets', name: 'Secrets', icon: '<path d="M9.2 9a3 3 0 1 1 4.3 2.7c-.9.4-1.5 1.2-1.5 2.2v.6"/><path d="M12 18.4v.1"/>' },
];
function scrapTabs(kind: string) {
  const el = document.getElementById('sheetTabs'); if (!el) return;
  const on = SCRAP.some((t) => t.k === kind); show(el, on); if (!on) return;
  scrapLast = kind as ScrapKind;
  const cnt: Record<ScrapKind, string> = { box: `${meta.jarsFull().size}/${meta.JARS.length}`, floors: `${save.best > 0 ? floorAt(save.best) + 1 : 0}/${FLOORS.length}`, quotes: String(banter.heardLoad().size), secrets: `${pull.secretsFound().size}/${pull.SECRETS.length}` };
  el.innerHTML = '';
  for (const t of SCRAP) {
    const b = document.createElement('button'); b.className = 'stab' + (t.k === kind ? ' sel' : ''); b.setAttribute('aria-label', t.name);
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${t.icon}</svg><b>${t.name}</b><small>${cnt[t.k]}</small>`;
    b.onclick = () => { if (t.k !== sheetUp) openSheet(t.k); };
    el.appendChild(b);
  }
}
function closeSheet() { if (!sheetEl || !sheetUp) return; sheetUp = ''; show(sheetEl, true); show(sheetEl, false); if (state === 'title') show(ui.menu, true); }
function openSheet(kind: 'floors' | 'box' | 'settings' | 'grown' | 'shop' | 'secrets' | 'quotes') {
  if (!sheetEl) return;
  audio.unlock(); audio.click();
  sheetUp = kind; sheetEl.dataset.kind = kind;
  const body = $('sheetBody'), title = $('sheetTitle'), count = $('sheetCount'); body.innerHTML = ''; body.scrollTop = 0;
  scrapTabs(kind);
  if (kind === 'floors') {
    title.textContent = 'Scrapbook'; count.textContent = `${GOALS_OFF ? `${save.best > 0 ? floorAt(save.best) + 1 : 0} of ${FLOORS.length} floors` : `${goalsDone(goals)} of ${FLOORS.length} goals`}`;
    const top = floorAt(save.best);
    // round 15: the floors nobody has reached fold into one row, so the list opens on where you are, not on 13 rows of "? ? ?"
    const hidden = FLOORS.length - 1 - (top + 1);
    if (hidden > 0) { const d = document.createElement('div'); d.className = 'frow dark more'; d.innerHTML = `<span class="no">?</span><span class="tx"><b>${hidden} more floors</b><small>All the way up to the way out, ${END_M.toLocaleString()} m.</small></span>`; body.appendChild(d); }
    for (let i = Math.min(FLOORS.length - 1, top + 1); i >= 0; i--) {
      const f = FLOORS[i], seen = i <= top + 1, done = GOALS_OFF ? false : goals[i] >= f.need, d = document.createElement('div');
      d.className = 'frow' + (done ? ' done' : '') + (i > top ? ' ahead' : '') + (seen ? '' : ' dark') + (i === top && save.best > 0 ? ' here' : '');
      const pct = Math.round(Math.min(1, goals[i] / f.need) * 100);
      d.innerHTML = `<span class="no">${i + 1}</span><span class="tx"><b>${seen ? f.name : '? ? ?'}</b><small>${seen ? (GOALS_OFF ? `${i > top ? 'Starts at' : 'From'} ${f.m.toLocaleString()} m.` : (i > top ? `Starts at ${f.m} m. ` : '') + f.goal) : 'Nobody has been up this far.'}</small>`
        + (!GOALS_OFF && seen && !done && f.need > 1 && i <= top ? `<i class="bar"><u style="width:${pct}%"></u></i>` : '')
        + `</span>` + (done ? '<em>DONE</em>' : GOALS_OFF ? (i === top && save.best > 0 ? `<em class="here">${save.best.toLocaleString()} m</em>` : i < top ? '<em>BEEN</em>' : '') : seen && i <= top && f.need > 1 ? `<em class="n">${Math.floor(goals[i])}/${f.need}</em>` : '');
      body.appendChild(d);
    }
  } else if (kind === 'quotes') {
    // round 14: the quotes book. Every line the family has said, and a blank for each one still to hear
    const all = banter.allEntries(), heard = banter.heardLoad(), got = all.filter((e) => heard.has(e.id)).length;
    const NAME: Record<string, string> = { dad: 'DAD', mom: 'MOM', iris: 'IRIS', lulu: 'LULU', geo: 'GEORGE', me: '' };
    const meName = (e: banter.Entry) => (e.id.startsWith('i-') ? 'IRIS' : e.id.startsWith('l-') ? 'LULU' : e.id.startsWith('m-') ? 'MOM' : e.id.startsWith('d-') ? 'DAD' : 'YOU');
    title.textContent = 'Scrapbook'; count.textContent = `${got} of ${all.length}`;
    const lede = document.createElement('p'); lede.className = 'lede'; lede.textContent = 'Everything the family has said. Climb higher to hear more.'; body.appendChild(lede);
    const order = [...all.filter((e) => heard.has(e.id)), ...all.filter((e) => !heard.has(e.id))];
    order.forEach((e, k) => {
      const has = heard.has(e.id), d = document.createElement('div'); d.className = 'qrow' + (has ? '' : ' unk');
      const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
      d.innerHTML = `<span class="no">${k + 1}</span><span class="tx">` + (has
        ? e.lines.map(([w, t]) => `<p><b>${w === 'me' ? meName(e) : NAME[w]}</b>${esc(t.replace('{m}', '...').replace('{find}', 'something').replace('{floor}', 'That floor').replace('{last}', '...'))}</p>`).join('')
        : `<p>? ? ?</p><small>${e.hint}</small>`) + '</span>';
      body.appendChild(d);
    });
  } else if (kind === 'secrets') {
    const got = pull.secretsFound();
    title.textContent = 'Scrapbook'; count.textContent = `${got.size} of ${pull.SECRETS.length}`;
    const lede = document.createElement('p'); lede.className = 'lede'; lede.textContent = `${pull.SECRETS.length} things the couch does that nobody tells you.`; body.appendChild(lede);
    pull.SECRETS.forEach((sec, k) => {
      const has = got.has(sec.id), d = document.createElement('div'); d.className = 'secrow' + (has ? '' : ' unk');
      d.innerHTML = `<span class="no">${has ? k + 1 : '?'}</span><span class="tx"><b>${has ? sec.name : sec.hint}</b>${has ? `<small>${sec.what}</small>` : ''}</span>` + (has ? '<em>FOUND</em>' : '');
      body.appendChild(d);
    });
  } else if (kind === 'shop') {
    title.textContent = 'Upgrades'; count.textContent = '';
    const head = document.createElement('div'); head.className = 'shophead'; body.appendChild(head);
    const paint = () => {
      head.innerHTML = `<span class="nut"></span>${meta.pennies()}`;
      body.querySelectorAll('.shoprow').forEach((r) => r.remove());
      for (const u of meta.UPGRADES) {
        const lv = meta.upLevel(u.id), price = meta.upPrice(u.id), d = document.createElement('div'); d.className = 'shoprow';
        const pips = u.prices.length > 1 ? `<span class="pips">${u.prices.map((_, k) => `<i class="${k < lv ? 'on' : ''}"></i>`).join('')}</span>` : '';
        const sub = u.id === 'lift' && lv ? (bossCp > 0 ? 'Pick where to start, just above JUMP IN' : 'Beat the first boss to open the stops') : u.what;
        d.innerHTML = `<span class="ic">${UP_ICON[u.id]}</span><span class="tx"><b>${u.name}</b><small>${sub}</small>${pips}</span>`;
        const b = document.createElement('button');
        if (!price) { b.className = 'max'; b.textContent = u.prices.length > 1 ? 'MAX' : 'OWNED'; }
        else { b.className = price <= meta.pennies() ? '' : 'no'; b.innerHTML = `<span class="nut"></span>${price}`; b.setAttribute('aria-label', `Buy ${u.name} for ${price} buttons`); }
        b.onclick = () => {
          if (!price) return;
          if (!meta.upBuy(u.id)) { audio.blip(200); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; }
          audio.buy(); vibrate(20); paint(); body.querySelectorAll<HTMLElement>('.shoprow button')[meta.UPGRADES.indexOf(u)]?.classList.add('bought'); setHome();
        };
        d.appendChild(b); body.appendChild(d);
      }
    };
    paint();
  } else if (kind === 'box') {
    const box = boxLoad(), n: Record<string, number> = {}; for (const id of box) n[id] = (n[id] || 0) + 1;
    const full = meta.jarsFull(n);
    title.textContent = 'Scrapbook'; count.textContent = `${full.size} of ${meta.JARS.length} full`;
    // every find belongs in somebody's jar; a full jar changes something in the living room
    const order = [...meta.JARS].sort((a, b) => Number(full.has(a.id)) - Number(full.has(b.id)));
    for (const j of order) {
      const f = meta.jarFill(j, n), d = document.createElement('div'); d.className = 'jarrow' + (f.full ? ' full' : '');
      const need = Object.entries(j.need).map(([id, k]) => { const got = Math.min(k, n[id] || 0), pic = got ? book.pic(id) : ''; return `<span class="${got >= k ? 'ok' : ''}">${pic ? `<img src="${pic}" alt="">` : '<i class="unk">?</i>'}${got}/${k}</span>`; }).join('');
      d.innerHTML = `<i class="mug" style="background-image:url(${jarPic(j)})"></i><span class="tx"><b>${j.name}</b><small>${f.full ? j.perk : 'Then: ' + j.perk}</small><span class="need">${need}</span></span>` + (f.full ? '<em>FULL</em>' : '');
      body.appendChild(d);
    }
    const h = document.createElement('div'); h.className = 'subh'; h.textContent = `Everything found · ${Object.keys(n).length} of ${FINDS.length} kinds`; body.appendChild(h);
    const grid = document.createElement('div'); grid.className = 'boxgrid';
    for (const f of [...FINDS].sort((a, b) => a.minM - b.minM)) {
      const got = n[f.id] || 0, pic = book.pic(f.id), d = document.createElement('div');
      d.className = 'page' + (got ? '' : ' locked') + (SPECIAL.includes(f.id) ? ' rare' : '');
      const jar = meta.JARS.find((j) => j.id === meta.JAR_OF[f.id]);
      d.innerHTML = `${pic ? `<img src="${pic}" alt="">` : '<div class="noimg"></div>'}<b>${got ? f.name : '???'}</b><p>${got ? f.text : 'Still down there somewhere.'}</p><small>${got ? (got > 1 ? 'Found ' + got : 'Found') : f.minM > 0 ? 'Above ' + f.minM + ' m' : 'Anywhere'}${jar ? ' · for ' + jar.name : ''}</small>`;
      grid.appendChild(d);
    }
    body.appendChild(grid);
    const bk = document.createElement('button'); bk.className = 'srow'; bk.innerHTML = `<b>Book of Weird Things</b><small>${book.found} of ${BOOK_TOTAL} pages: everything met down the couch</small>`;
    bk.onclick = () => { closeSheet(); $('bookBtn').click(); }; body.appendChild(bk);
  } else if (kind === 'settings') {
    title.textContent = 'Settings'; count.textContent = '';
    const st = settingsLoad();
    const sw = (label: string, key: 'sound' | 'music' | 'buzz') => {
      const b = document.createElement('button'); b.className = 'srow sw' + (st[key] ? ' on' : ''); b.innerHTML = `<b>${label}</b><i><u></u></i>`;
      b.onclick = () => { st[key] = !st[key]; settingsStore(st); applySettings(); b.classList.toggle('on', st[key]); audio.click(); };
      body.appendChild(b);
    };
    sw('Sounds', 'sound'); sw('Music', 'music'); sw('Buzz (phones that shake)', 'buzz');
    const link = (label: string, sub: string, fn: () => void) => { const b = document.createElement('button'); b.className = 'srow'; b.innerHTML = `<b>${label}</b><small>${sub}</small>`; b.onclick = fn; body.appendChild(b); };
    link('Watch the story again', 'How the couch came to the house', () => { closeSheet(); startStory(); });
    link('For grown-ups', 'What this game does and does not do', () => openSheet('grown'));
    // a fresh start for a new player on the same device (family testers pass the phone round). Asks twice, nothing else wipes saves
    link('Start over', 'Wipe levels, buttons and best heights on this device', () => {
      if (!confirm('Start Couch World over from level 1? Your levels, buttons and best heights on this device will be wiped.')) return;
      try { for (const k of Object.keys(localStorage)) if (k.startsWith('cw.') || k === 'levels.v1' || k.startsWith('boostbob.') || k.startsWith('keiramila.')) localStorage.removeItem(k); } catch { /* storage blocked */ }
      location.reload();
    });
  } else {
    title.textContent = 'For grown-ups'; count.textContent = '';
    const d = document.createElement('div'); d.className = 'grown';
    d.innerHTML = `<p><b>No ads.</b> Not one, anywhere.</p><p><b>Nothing to buy with real money.</b> Buttons are found down the couch, and they are never for sale.</p><p><b>Nothing collected.</b> No account, no tracking. Scores and finds stay on this device.</p><p><b>Plays offline.</b> Once it is on the device it needs no internet.</p><p class="fine">Couch World. Tilt or drag to steer, tap to kick. A family made this for their own kids first.</p>`;
    body.appendChild(d);
  }
  show(sheetEl, true); show(ui.menu, false);
}
function applySettings() {
  if (!SOLO) return;
  const st = settingsLoad(), a = audio as any;
  audio.sfxOff = !st.sound; audio.musicOff = !st.music; audio.muted = false;
  try { if (a.sfxBus) a.sfxBus.gain.value = st.sound ? 1 : 0; if (a.musicBus) a.musicBus.gain.value = st.music ? 0.32 : 0; if (a.master) audio.setMuted(false); } catch { /* not started yet */ }
}
if (SOLO) {
  document.documentElement.classList.add('solo');
  applySettings();
  // round 15: the jars, floors, quotes and secrets are four tabs of one Scrapbook (one button instead of four labels and a note)
  { const g = document.getElementById('gearBtn'); if (g) { show(g, true); g.onclick = () => openSheet('settings'); } }
  { const sb = document.getElementById('scrapBtn'); if (sb) { show(sb, false); sb.onclick = () => openSheet(scrapLast); } }
  document.getElementById('bookBtn')?.style.setProperty('display', 'none');
  // ship plan (v1 has no Shop): the button count only says what the buttons are for
  { const b = document.getElementById('shopBtn'); if (b) { show(b, true); b.setAttribute('aria-label', 'Your buttons'); b.onclick = () => { audio.click(); const [big, small, cls] = PK.buttonLine(meta.pennies()); PK.toast(document.body, b, big, small, cls); }; } }   // round 11: the pennies open the Workshop in the Spotlight   // round 5: the Book is a row in the Jars sheet
  const lb = document.getElementById('liftBtn'); if (lb) lb.onclick = () => { const st = startStops(); liftSel = st[(st.indexOf(liftNow()) + 1) % st.length]; audio.click(); setLiftUi(); };
  const back = document.getElementById('sheetBack'); if (back) back.onclick = () => { audio.click(); if (sheetUp === 'grown') openSheet('settings'); else closeSheet(); };
  ui.soundBtn.style.display = 'none';
}
function setDailyLabel() {
  const el = document.getElementById('dailyStreak');
  if (el) { const n = streakNow(); el.textContent = n > 0 ? `${n} day streak` : 'A new tower every day'; }
  const bc = document.getElementById('bookBtnN');
  if (bc) bc.textContent = `${book.found}`;
  const bt = document.getElementById('bookBtnT');
  if (bt) bt.textContent = String(BOOK_TOTAL);
  if (SOLO) buildPicker(); else pickHero(heroSel, false);
  setHome();
}
function againGo() { goBig(false); clearTimeout(ticketT); banterStop(); if (nextLevelGo) { LV = nextLevelGo; levelPickStore(LV.n); nextLevelGo = null; setHome(); } play(); }
$('again').onclick = againGo;
// THE BIG GREEN GO (Luke 2026-12-13, after his nephews played): the moment Dad falls a huge green GO is there, and a tap
// anywhere does the same. The family's lines still play for whoever waits, but they never stand between you and the couch.
var goQ = false;   // var: toTitle can run before this line does
function goBig(on: boolean) {
  if (!SOLO) return;
  let b = document.getElementById('goBig');
  if (!b) {
    const st = document.createElement('style'); st.textContent = `#goBig { all:unset; box-sizing:border-box; position:fixed; left:50%; bottom:calc(22px + env(safe-area-inset-bottom)); width:min(80vw,340px); height:clamp(84px,12vh,108px); transform:translateX(-50%) scale(.4); display:flex; align-items:center; justify-content:center; cursor:pointer; z-index:60;
  background:linear-gradient(#8ff05a,#3cb82e 55%,#2a9622); border:5px solid #14122a; border-radius:26px; box-shadow:0 8px 0 #14122a, 0 14px 28px rgba(0,0,0,.45), inset 0 4px 0 rgba(255,255,255,.55), inset 0 -6px 0 rgba(0,0,0,.18);
  font:400 clamp(54px,15vw,72px)/1 'Alfa Slab One','Londrina Solid',Georgia,serif; color:#fff; -webkit-text-stroke:5px #14122a; paint-order:stroke; text-shadow:0 4px 0 #14122a; letter-spacing:.04em;
  opacity:0; pointer-events:none; transition:opacity .15s, transform .25s cubic-bezier(.2,1.6,.4,1); -webkit-tap-highlight-color:transparent; touch-action:manipulation; }
#goBig.on { opacity:1; transform:translateX(-50%) scale(1); pointer-events:auto; animation:goBigBob .9s ease-in-out .3s infinite alternate; }
#goBig:active { transform:translateX(-50%) translateY(5px) scale(.97); box-shadow:0 3px 0 #14122a; animation:none; }
@keyframes goBigBob { from { transform:translateX(-50%) scale(1); } to { transform:translateX(-50%) scale(1.06); } }
html.gobig #again, html.gobig #recap .rc-btns .gobtn { display:none !important; }
html.gobig #over .rc-btns { margin-bottom:calc(124px + env(safe-area-inset-bottom)); }`;
    document.head.appendChild(st);
    b = document.createElement('button'); b.id = 'goBig'; b.textContent = 'GO'; b.setAttribute('aria-label', 'Go');
    b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); goPress(); });
    document.body.appendChild(b);
  }
  b.classList.toggle('on', on); document.documentElement.classList.toggle('gobig', on);
}
function goPress() {
  audio.unlock(); vibrate(20);
  if (state === 'out' && outro?.spit && !goingHome) { goQ = true; if (ACT.kind === 'out') exitSkip(); outro.t = Math.max(outro.t, SPIT_END); return; }   // the tumble is skipped, the fall is counted, then straight back in
  if (state === 'over' && !goingHome) againGo();
}
{ const sb = document.getElementById('shareBtn'); if (sb) sb.onclick = () => { void shareRun(); }; }
$('home').onclick = () => { audio.click(); goHome(); };
$('overSkins').onclick = () => openSkins();
$('skinsBtn').onclick = () => openSkins();
$('skinsBack').onclick = () => closeSkins();
$('pauseBtn').onclick = () => togglePause(true);
$('resume').onclick = () => togglePause(false);
{ const pf = document.getElementById('pFeel'), ps = document.getElementById('pSfx'); if (pf) pf.onclick = () => { audio.click(); pauseBox('feel'); }; if (ps) ps.onclick = () => { audio.click(); pauseBox('sfx'); }; }
$('quit').onclick = () => { togglePause(false); paused = false; show(ui.pause, false); toTitle(); };
ui.soundBtn.onclick = () => {
  audio.unlock();
  save.muted = !save.muted; store(save);
  audio.setMuted(save.muted);
  ui.soundBtn.classList.toggle('off', save.muted);
  if (!save.muted) audio.startMusic(state === 'title' || state === 'intro' ? 0 : 1);
};
ui.soundBtn.classList.toggle('off', save.muted);
// Sound can only start from a real touch, and on iPhones only some touch events count
// (the end of a tap, not the start). So every tap, click and key press wakes the audio
// and makes sure the music is going, however the game was opened.
const wakeAudio = () => {
  if (state === 'loading') return;
  audio.unlock();
  if (!paused && (FROM_HOUSE || SOLO || !save.muted)) audio.startMusic(state === 'play' || state === 'dive' || state === 'launch' ? 1 : 0);
};
for (const ev of ['touchend', 'pointerup', 'mousedown', 'click', 'keydown']) window.addEventListener(ev, wakeAudio, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) audio.sleep(); });

// ---------------------------------------------------------------- wrap, hazards, power-ups
function wrapFx() {
  if (SOLO) return;   // Luke 2026-12-04: "lose the sfx and the sparkle or explosion thing that happens when you slide out of the screen and come in the other way"
  audio.whoosh();
  particles.emit(B.x, B.y + 0.6, 0, 10, { color: [0xff3d8b, 0x2fd4ff, 0xffffff], speed: 3, size: 0.1, life: 0.4 });
}

const hazY = (h: Hazard) => (h.kind === 'snapper' ? h.y + 0.55 * (h.big ?? 1) : h.y) + (h.kind === 'snapper' ? 0 : h.lift ?? 0);
const miniEnv: import('./minis').MiniEnv = {
  scene, god: params.has('god'),
  dad: () => ({ x: B.x, y: B.y, vx: B.vx, vy: B.vy }),
  kick: () => (kickT > 0 ? { x: B.x + (kickFoot?.x ?? 0), y: B.y + (kickFoot?.y ?? 0.7), r: Math.max(kickR, 0.6) } : null),
  dead: () => dead > 0 || state !== 'play', camY: () => camY, halfH: () => halfH, halfW: () => playHalfW,
  seats: () => level.platforms as any,
  clearAround: (y0, y1) => { for (const h of level.hazards) if (h.alive && h.y > y0 && h.y < y1) { h.alive = false; h.y = -1e6; h.m.visible = false; } },
  stompBounce: () => { B.vy = BOUNCE + 4; refill(); setTeamUi(); bob.kick(9); bob.play('jump', 0.05); },
  kickBack: (dir) => { B.vx = dir * 4; if (B.vy < 6) B.vy = 6; },
  kill: (id, x, y) => B.rush > 0 ? undefined : killedBy({ kind: 'life', life: id, x, y, vx: 0, m: new THREE.Group(), alive: true, t: 0, range: [0, 0] } as Hazard),
  pop: (text, cls, x, y) => pop(text, cls, toScreen(x, y)),
  banner: (text, sub) => PK.banner(text, sub),
  say: (text, secs, delay) => heroSay(text, secs ?? 3, delay ?? 0),
  sfx: (k) => { if (k === 'arrive') audio.sfx('arrive'); else if (k === 'throw' || k === 'lid') audio.swish(); else if (k === 'windup') audio.tone('square', 140, 260, 0.22, 0.12); else if (k === 'hit') audio.sfx('kickHit'); else if (k === 'stomp') audio.stomp(); else if (k === 'ko') { audio.thwack(); setTimeout(() => audio.milestone(), 180); } else if (k === 'bonk') audio.thwack(); else if (k === 'smash') audio.crumble(); else if (k === 'spit') { audio.tone('sine', 300, 900, 0.07, 0.3); audio.tone('square', 900, 200, 0.09, 0.08, 0.06); } else if (k === 'punch') { for (let i = 0; i < 3; i++) audio.tone('triangle', 220, 90, 0.08, 0.3, i * 0.17); audio.swish(); } else if (k === 'squirt') { audio.swish(); audio.tone('sine', 700, 1300, 0.12, 0.12); } },
  shake: (k) => { shake = Math.max(shake, k); }, hitStop: (s) => { hitStop = Math.max(hitStop, s); }, vibrate,
  emit: (x, y, z, n, o) => particles.emit(x, y, z, n, o),
  reward: (n, x, y) => { if (state === 'play') buttonGot(n, x, y); },
};
function hitHazard(h: Hazard, stomp?: boolean) {
  // stomp it from above for a bounce and a reward; touch it any other way and you get knocked down.
  // A Snapper with its jaws open can't be stomped: it bites whatever lands on it.
  const iced = (h.frozen ?? 0) > 0;
  const biting = !SOLO && h.kind === 'snapper' && h.open && !iced;   // round 19: one rule for every creature in Couch World, the Snap Cushion too
  if (iced && !(B.vy < 0 && B.y > hazY(h) + 0.05) && B.rush <= 0 && !pound) {
    // brushing a frozen creature shatters it, no bounce
    h.alive = false;
    pop('SHATTER! +5', 'perfect', toScreen(h.x, hazY(h) + 0.6));
    collect(5, true); addCombo(toScreen(h.x, hazY(h) + 1.4), 'SMASH');
    audio.crumble(); vibrate(20);
    particles.emit(h.x, hazY(h), 0, 22, { color: [0xbfefff, 0xffffff, 0x7fd6ff], speed: 6, size: 0.1, life: 0.6 });
    return;
  }
  // the inchworm sock lives on the seat, so coming down on it at all is a stomp
  if (B.rush > 0 || pound || (stomp ?? (!biting && B.vy < 0 && B.y > hazY(h) + (SOLO ? STOMP_LOW : 0.05))) || (h.kind === 'sock' && (B.vy < 0 || justLanded) && B.y > h.y - 0.2)) {
    h.alive = false;
    if (h.kind === 'sock') goal('sock');
    if (pound) { goal('kick'); pop('FLATTENED! +5', 'boing'); collect(5, true); addCombo(toScreen(h.x, hazY(h) + 1.4), 'SMASH'); particles.emit(h.x, h.y, 0, 20, { color: [0xff2d55, 0x3a0b63, 0xffe14a], speed: 6, size: 0.12, life: 0.6 }); shake = 0.3; return; }
    B.vy = BOUNCE + 3; refill(); setTeamUi();
    if (++R9.heads >= 3) secret('heads');
    bob.kick(9); bob.play(SOLO ? 'jump' : 'flip', 0.05);   // v1 answers: "flips on springs only"
    if (SOLO) audio.stomp(); else audio.spring(); vibrate(40); hitStop = SOLO ? 0.1 : 0.05;
    shake = SOLO ? 0.38 : 0.25;
    if (SOLO && h.life) {   // Luke 2026-12-07 "some pizazz": a puff of dust out both sides, little stars, a big word
      const fy = h.y - 0.35;
      for (const s of [-1, 1]) particles.emit(h.x + s * 0.3, fy, 0.3, 10, { color: [0xfff4df, 0xe9dcc4, 0xffffff], speed: 3.2, up: 0.6, size: 0.14, life: 0.5, grow: 1.2, vx: s * 4, g: -1 });
      particles.emit(h.x, h.y + 0.3, 0.35, 12, { color: [0xffe14a, 0xffffff, 0xff9d2e], speed: 6, size: 0.1, life: 0.45 });
    }
    const worth = h.rare === 'golden' ? 25 : h.rare === 'ghost' ? 15 : SOLO ? run.kickPay + (h.kind === 'sock' ? run.sockPay : 0) : 5;
    if (SOLO && h.life) pop(['SQUASHED!', 'FLATTENED!', 'SQUISH!', 'PANCAKED!'][Math.floor(Math.random() * 4)], 'boing', toScreen(h.x, h.y + 1.1)); else pop(h.rare === 'golden' ? 'GOLDEN PEEPER! +25' : h.rare === 'ghost' ? 'GHOST MOTH! +15' : h.kind === 'peeper' ? 'POKED! +5' : h.kind === 'moth' ? 'SHOO! +5' : h.kind === 'snapper' ? 'ZIPPED! +5' : h.kind === 'lantern' ? 'BONK! +5'
      : h.kind === 'sock' ? 'SQUISH! +5' : h.kind === 'ball' ? 'BONK! +5' : h.kind === 'teeth' ? 'CLACK! +5' : 'STOMP! +5', 'boing');
    if (h.kind === 'teeth') audio.clack();
    collect(worth, true);
    if (BDAY) book.stomp(h);
    if (BDAY) addCombo(toScreen(h.x, hazY(h) + 1.4), 'STOMP');
    if (!h.life) particles.emit(h.x, h.y, 0, 20, { color: [0xff2d55, 0x3a0b63, 0xffe14a], speed: 6, size: 0.12, life: 0.6 });
    return;
  }
  if (B.hurt > 0 && !SOLO) return;
  if (SOLO) { killedBy(h); return; }
  ev('hurt:' + h.kind); rollBreak();
  if (biting) h.t += SNAP_OPEN - (h.t % SNAP_CYCLE);   // the trap snaps shut on you
  B.hurt = 1.2; if (SOLO) audio.yelp(meId());
  lastHurt = { kind: h.kind, rare: h.rare ?? '', t: time };
  runBites.push(h.rare ?? (h.kind === 'snapper' ? 'snapCushion' : h.kind === 'peeper' ? 'dustBunny' : h.kind === 'lantern' ? 'lintAngler' : h.kind));
  B.vy = -6; B.boostReady = false; perfectStreak = 0; pound = false; hold = null; (bob as any).tuck = 0; airMove = 0;
  if (BDAY) { pugCharge = 0; setTeamUi(); if (combo > 0) pop('COMBO LOST', 'zzz', toScreen(B.x, B.y + 2.4)); combo = 0; comboT = 0; }
  audio.crumble(); audio.gameOver();
  shake = 0.5; vibrate(100); hitStop = 0.09;
  pop(h.kind === 'snapper' ? 'CHOMP!' : h.kind === 'lantern' ? 'GULP!' : h.kind === 'moth' ? 'MOTHED!' : h.kind === 'peeper' ? 'STARED DOWN!' : h.kind === 'brick' ? 'BONK!' : h.kind === 'crayon' ? 'SCRIBBLED!' : h.kind === 'crumb' ? 'CRUNCH!' : h.kind === 'sock' ? 'SOCKED!' : h.kind === 'ball' ? 'BOWLED OVER!' : h.kind === 'teeth' ? 'NIBBLED!' : 'ZAP!', 'boing');
  particles.emit(B.x, B.y + 0.6, 0, 16, { color: [0xffe14a, 0xffffff], speed: 6, size: 0.1, life: 0.5 });
}

/** round 19: a creature touched him and it was not a stomp or a move. That is the end of this climb: a jolt, a yelp, and he
 *  drops out of the bottom of the picture (the rest stop's one dream restart still counts). */
const STOMP_LOW = -0.3;   // coming down with his feet anywhere in the top two thirds of a creature is a stomp (generous on purpose)
const HIT_WORD: Record<string, string> = { fondue: 'FONDUED!', lightning: 'ZAPPED!', snapper: 'CHOMP!', moth: 'MOTHED!', peeper: 'DUSTED!', brick: 'BONK!', crayon: 'SCRIBBLED!', crumb: 'CRUNCH!', sock: 'SOCKED!', ball: 'BOWLED OVER!' };
// Luke 2026-12-07: "same when the player dies .. not sure what to do when the player [dies] by just coming into contact with an
// enemy". Three ways to go, to film and pick from (?death=a|b|c); none is the default until he picks.
//   a STIFF AS A BOARD: he freezes mid air, goes rigid and tips over like a plank, stars round his head, then drops.
//   b LET THE AIR OUT: he hangs there and sags like a pool toy with a slow leak, eyes shut, "Five more minutes.", then drifts down.
//   c BONKED: a white flash, his cap pops off, he spins like a top, then falls flat.
// Luke 2026-12-07 picked A (stiff as a board): the default. ?death=b|c tries the others, ?death=old the old spin off the screen.
const DEATH = ((q) => (q === 'old' ? null : q === 'b' || q === 'c' ? q : SOLO ? 'a' : null))(params.get('death')) as 'a' | 'b' | 'c' | null;
const DX = { t: 0, dir: 1, stars: null as THREE.Group | null };
function deathStars() {
  if (DX.stars) return DX.stars;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; g.translate(32, 32); g.fillStyle = '#ffe14a'; g.strokeStyle = '#5a3b00'; g.lineWidth = 4; g.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 28, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const grp = new THREE.Group();
  for (let i = 0; i < 3; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); sp.scale.setScalar(0.5); sp.renderOrder = 90; grp.add(sp); }
  grp.visible = false; scene.add(grp); return (DX.stars = grp);
}
function deathStep(dt: number) {
  const t = (DX.t += dt), hb = bob as any, st = deathStars();
  const orbit = (y: number) => { st.visible = true; st.children.forEach((c, i) => { const a = t * 6 + i * Math.PI * 2 / 3; c.position.set(B.x + Math.cos(a) * 0.45, y + Math.sin(a) * 0.12, 0.6 + Math.sin(a) * 0.1); }); };
  if (DEATH === 'a') {
    const hang = 0.75;
    if (t < hang) { B.vy = 0; B.vx = 0; const u = Math.min(1, t / 0.28); hb.flailRoll = 0; hb.dadRoll = DX.dir * 1.45 * (u * u * (3 - 2 * u)) + (u >= 1 ? Math.sin(t * 30) * 0.03 * (1 - (t - 0.28) / 0.47) : 0); bob.spin = 0; orbit(B.y + 1.3 - u * 0.5); hb.eyeShut = 0.1; }
    else { B.vy -= G * 1.2 * dt; hb.dadRoll = DX.dir * 1.45; orbit(B.y + 0.8); }
  } else if (DEATH === 'b') {
    const hang = 1.0, u = Math.min(1, t / hang), e = u * u * (3 - 2 * u);
    hb.eyeShut = 0.12; bob.spin = 0;
    hb.squashOv = -0.45 * e + 0.05 * Math.sin(t * 22) * (1 - u);
    if (t < hang) { B.vy = 0.6 * (1 - u); B.vx = 0; hb.dadRoll = Math.sin(t * 9) * 0.06; }
    else { B.vy = -3.2; B.x += Math.sin(t * 3.2) * dt * 1.6; hb.dadRoll = Math.sin(t * 3.2) * 0.35; }
  } else if (DEATH === 'c') {
    if (t < 0.12) { B.vy = 0; B.vx = 0; }
    else if (t < 0.9) { B.vy = Math.max(B.vy - G * 0.6 * dt, -2); hb.twirl += dt * (26 - t * 20); orbit(B.y + 1.6); }
    else { B.vy -= G * 1.4 * dt; hb.twirl += dt * 6; bob.spin += dt * 4 * DX.dir; orbit(B.y + 1.2); }
  }
}
function killedBy(h: Hazard) {
  if (dead > 0) return;
  dead = 0.0001; ev('hurt:' + (h.life ?? h.kind)); ev('dead'); rollBreak();
  lastHurt = { kind: h.life ?? h.kind, rare: h.rare ?? '', t: time };
  runBites.push(h.rare ?? h.life ?? (h.kind === 'snapper' ? 'snapCushion' : h.kind === 'peeper' ? 'dustBunny' : h.kind));
  B.vy = 6.5; B.vx = Math.sign(B.x - h.x || 1) * 2.2; B.boostReady = false; perfectStreak = 0; pound = false; hold = null; gum = false; stuck = 0; airMove = 0; kickT = 0; shove = 0;
  const hb = bob as any; hb.tuck = 0; hb.steady = 0; hb.flailOut?.(Math.sign(B.vx) || 1, 2.2, 0.6); B.spinV = 0; bob.spin = 0;
  R18.dashT = 0; R18.upT = 0; puffT = 0; hatOff();
  if (combo > 0) pop('COMBO LOST', 'zzz', toScreen(B.x, B.y + 2.4)); combo = 0; comboT = 0; setTeamUi();
  if (kickEl) show(kickEl, false);
  if (DEATH) audio.sfx('deathSigh'); else audio.caught(); shake = 0.55; vibrate(120); hitStop = 0.14;
  pop((h.life ? LIFE_WORD[h.life] : h.armed ? 'POKED!' : HIT_WORD[h.kind]) ?? 'OOF!', 'boing', toScreen(B.x, B.y + 2.2));
  if (DEATH) {
    DX.t = 0; DX.dir = Math.sign(B.x - h.x) || 1; hitStop = 0.2;
    if (DEATH === 'a') { heroSay('...Fine.', 2.2, 0.5); }
    if (DEATH === 'b') { heroSay('Five more minutes.', 2.6, 0.3); audio.sfx('sock', 1, 1, 1); }
    if (DEATH === 'c') { flash(); B.vy = 7; hatOff(); heroSay('Ow. My everything.', 2.4, 0.6); particles.emit(B.x, B.y + 1.4, 0.4, 20, { color: [0xffffff, 0xffe14a], speed: 7, size: 0.12, life: 0.5 }); }
  }
  particles.emit(B.x, B.y + 0.7, 0.2, 22, { color: [0xffe14a, 0xffffff, 0xff5a4a], speed: 6.5, size: 0.11, life: 0.5 });
}
/** round 21 (Luke: "sometimes when i hit the side of a hassle nothing happens"): the hassle's own shape, slice by slice
 *  (life.ts lifeBoxes), against Dad's body. 0 = clear, 1 = it got him, 2 = he came down on top of it (a stomp).
 *  The stomp is still the generous one: wider than his body, and anywhere in the top two thirds. */
const DAD_HALF = 0.27, DAD_TOP = 1.3, STOMP_WIDE = 0.4;
function lifeTouch(h: Hazard): 0 | 1 | 2 {
  if (DBG_GOD) return 0;
  const falling = B.vy < 0, bs = lifeBoxes(h), n = h.shape!.length; let touch = false;
  for (let i = 0; i < bs.length; i++) {
    const [x0, y0, x1, y1] = bs[i];
    if (B.y + DAD_TOP < y0 || B.y + 0.06 > y1) continue;
    const dx = B.x < x0 ? x0 - B.x : B.x > x1 ? B.x - x1 : 0;
    if (falling && dx < STOMP_WIDE && B.y > (i < n ? hazY(h) + STOMP_LOW : (y0 + y1) / 2 - 0.2)) return 2;
    if (dx < DAD_HALF) touch = true;
  }
  return touch ? 1 : 0;
}
// ?boxes: draw every hassle's collider (and Dad's) as green outlines, for checking them against the picture
const DBG_BOX = params.has('boxes'), DBG_GOD = params.has('god') /* ?god: nothing can touch him (test pictures) */; let boxLines: THREE.LineSegments | null = null;
function boxDraw() {
  if (!boxLines) { boxLines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x35ff6a, depthTest: false })); boxLines.renderOrder = 999; boxLines.frustumCulled = false; boxLines.layers.set(1); scene.add(boxLines); }
  const v: number[] = [], add = (x0: number, y0: number, x1: number, y1: number) => v.push(x0, y0, 1, x1, y0, 1, x1, y0, 1, x1, y1, 1, x1, y1, 1, x0, y1, 1, x0, y1, 1, x0, y0, 1);
  for (const h of level.hazards) if (h.alive && h.shape) for (const b of lifeBoxes(h)) add(b[0], b[1], b[2], b[3]);
  add(B.x - DAD_HALF, B.y + 0.06, B.x + DAD_HALF, B.y + DAD_TOP);
  boxLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
}
function hazardsAndPowers(dt: number) {
  if (tilt.calib > 0) tilt.calib -= dt;
  if (B.hurt > 0) B.hurt -= dt;
  if (B.magnet > 0) B.magnet -= dt;
  if (stuck > 0) stuck -= dt;
  if (B.rush > 0) {
    B.rush -= dt;
    B.vy = puffJump ? puffJumpStep(dt) : RUSH_SPEED;
    if (BDAY) {
      // carried by a lost thing going home: a warm glow trailing behind, no flames
      if (Math.random() < 0.6) particles.emit(B.x + (Math.random() - 0.5) * 0.5, B.y + 0.4, 0, 1, { color: [0xffe0a0, 0xffffff, 0xffc66b], speed: 0.8, up: -3, size: 0.09, life: 0.6, grow: 0.3 });
    } else {
      bob.thrust = 1.3;
      if (Math.random() < 0.7) particles.emit(B.x, B.y - 0.1, 0, 2, { color: [0xff7a1a, 0xffd23f, 0xffffff], speed: 1.5, up: -6, size: 0.16, life: 0.4, grow: 0.6 });
    }
    if (B.rush <= 0) { if (puffJump) { puffJump = null; (bob as any).crouchOv = null; } B.vy = 10; refill(); setTeamUi(); endRide(); ev('rushend'); safeSeat(10); }
  }
  for (const h of level.hazards) {
    if (!h.alive) continue;
    if (SOLO && !garbSaid && h.life === 'garbage' && meId() === 'dad' && Math.abs(h.y - camY) < halfH - 1.2 && HS.t <= 0) { garbSaid = true; heroSay('Who forgot to take the garbage out?', 2.4); const [w, t] = GARB_BACK[garbN++ % GARB_BACK.length]; heroSay(t, 2.4, 2.6, w); }
    if (SOLO && h.life === 'phone' && !(h as any).workSaid && meId() === 'dad' && Math.abs(h.y - camY) < halfH - 1.2 && HS.t <= 0 && time - workAt > WORK_GAP) { (h as any).workSaid = true; workAt = time; heroSay(WORK_LINES[workN++ % WORK_LINES.length], 2.8); }
    if (BDAY && !h.seen && Math.abs(h.y - camY) < halfH - 0.5) { h.seen = true; book.see(bookId(h)); }
    if (h.kind === 'lantern' && h.lure && h.parts) {
      // the lanternfish's lure: harmless, and good for a few pennies
      const lx = h.m.position.x + h.parts.fish.scale.x * 0.72, ly = h.m.position.y + 0.34;
      if (Math.abs(lx - B.x) < 0.55 && Math.abs(ly - (B.y + 0.7)) < 0.7) {
        h.lure = false; collect(1, true); audio.magic();
        pop('LURED! +1', 'perfect', toScreen(lx, ly + 0.6));
        particles.emit(lx, ly, 0, 14, { color: [0xfff2a8, 0xffd27a, 0xffffff], speed: 3, size: 0.08, life: 0.5 });
      }
    }
    const dx = Math.abs(h.x - B.x), dy = Math.abs(hazY(h) - (B.y + 0.7));
    if (kickT > 0 && kickFoot) {
      { const fx = B.x + kickFoot.x, fy = B.y + kickFoot.y;   // the foot is out for the last part of the move
        const near = h.shape ? lifeBoxes(h).some((b) => Math.hypot(Math.max(b[0] - fx, 0, fx - b[2]), Math.max(b[1] - fy, 0, fy - b[3])) < kickR) : Math.hypot(h.x - fx, hazY(h) + 0.3 - fy) < kickR + 0.35;
        if (near) { kickHit(h); continue; } }
    } else if (kickT > 0 && Math.hypot(dx, dy) < kickR) { kickHit(h); continue; }
    if (h.kind === 'lolly') {
      // the fuzzy lollipop never hurts. Tread on it and it sticks to her shoe: slow feet, and a feeble next bounce.
      const up = B.y - (h.y - 0.5);
      if (dx < 0.45 && up > -0.15 && up < 0.95 && B.rush <= 0 && B.hurt <= 0) {
        h.alive = false;   // it comes away on her shoe and drops off
        stuck = 1.5; if (B.vy > 0 && !hold) B.vy *= 0.6; else gum = true;
        audio.squelch(); vibrate(30);
        pop('STICKY!', 'zzz', toScreen(h.x, h.y + 0.8));
        particles.emit(h.x, h.y - 0.3, 0, 10, { color: [0xe8344a, 0xffd0d8, 0xb8b0c4], speed: 2.5, size: 0.09, life: 0.5 });
      }
      continue;
    }
    if (SOLO && h.shape) {
      // round 21: on a kite or a paper plane (or in the hand) nothing can touch him, and he flattens nothing either
      if (dead > 0 || B.rush > 0) continue;
      const hit = lifeTouch(h); if (hit) { hitHazard(h, hit === 2); continue; }
    } else if (SOLO) {
      if (dead > 0 || B.rush > 0) continue;   // Luke 2026-12-09: riding a kite or plane he was still dying to level 2's flat hassles
      // a stomp counts from a little wider than the creature; a touch has to be a real touch
      const falling = B.vy < 0 && B.y > hazY(h) + STOMP_LOW, ahead = h.armed && Math.sign(B.x - h.x) === (Math.sign(h.vx) || 1);
      const k = h.kind === 'brick' ? 1.5 : h.big ?? 1, gx = (k - 1) * 0.3, gy = (k - 1) * 0.25;   // a bigger creature reaches further
      if (falling ? dx < 0.72 + gx && dy < 0.95 + gy : dx < (ahead ? 0.95 : h.kind === 'sock' ? 0.4 : 0.5) + gx && dy < 0.75 + gy) { hitHazard(h); continue; }
    } else if (dx < (h.kind === 'lantern' ? 0.5 : 0.6) && dy < 0.85) { hitHazard(h); continue; }
    // close call: skimmed past a live creature without touching it
    if (BDAY && !h.near && dead <= 0 && B.hurt <= 0 && !((h.frozen ?? 0) > 0) && dx < 1.5 && dy < 1.25) {
      h.near = true;
      addCombo(toScreen(h.x, hazY(h) + 1.1), 'CLOSE CALL');
    }
  }
  if (swapCD > 0) swapCD -= dt;
  if (kickT > 0) kickT -= dt;
  if (kickCD > 0) kickCD = Math.max(0, kickCD - dt);
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
  for (const p of level.powers) {
    if (dead > 0 || !p.alive || Math.abs(p.x - B.x) > 0.7 || Math.abs(p.y - (B.y + 0.7)) > 0.9) continue;
    p.alive = false;
    collectPower(p);
  }
}

function collectPower(p: Power) {
  if (p.kind === 'puff') { pocketPuff(p); return; }   // kept for later at the bottom of the screen (Luke 2026-12-07)
  flash(); vibrate(40);
  if (p.kind === 'magnet') { audio.buy(); B.magnet = SOLO ? run.magnetT : MAGNET_TIME; pop('BUTTON MAGNET!', 'perfect'); }
  else if (p.kind === 'home') {
    // a lost thing on its way home. Somebody upstairs has gone looking for it, so up it goes, and she goes with it.
    B.rush = HOME_TIME; hold = null; gum = false; pound = false; (bob as any).tuck = 0; goal('ride');
    startRide(p.home ?? 'kite'); meet('home');
    pop('HOLD ON!', 'super', { x: VW() / 2, y: window.innerHeight * 0.3 });
    audio.homeHum(); shake = 0.2;
  }
  else { audio.buy(); B.rush = RUSH_TIME; pop(BDAY ? 'WHOOSH!' : 'ROCKET RUSH!', 'super', { x: VW() / 2, y: window.innerHeight * 0.3 }); audio.dive(); shake = 0.3; }
}

// ---- round 17: what the hero says out loud mid-climb (the tape labels are for the game's own words, CHEESE BALL!, OOF!;
// what Dad mutters is his). Round 18 (Luke: "the little comments as dad is jumping are hard to look at when he's bouncing
// around"): the line no longer rides over his head. It sits still, low on the screen like a caption, with the speaker's
// face beside it, and stays a little longer. Nothing about it moves once it is up.
const HS = { el: null as HTMLElement | null, t: 0, said: {} as Record<string, number> };
function heroSay(text: string, secs = 3, delay = 0, who = -1) {
  if (delay > 0) { setTimeout(() => { if (state === 'play' && !pit && !rst) heroSay(text, secs, 0, who); }, delay * 1000); return; }
  if (!HS.el) { HS.el = document.createElement('div'); HS.el.className = 'hsay'; HS.el.innerHTML = '<img alt=""><span></span>'; document.body.appendChild(HS.el); }
  const wi = who >= 0 ? who : heroIdx(), mug = faces[wi] ?? '', img = HS.el.firstElementChild as HTMLImageElement; if (mug) img.src = mug; img.style.display = mug ? '' : 'none';
  HS.el.lastElementChild!.textContent = text; HS.el.classList.remove('on'); void HS.el.offsetWidth; HS.el.classList.add('on'); HS.t = secs;
  audio.blip(wi === 4 ? 180 : wi === 3 ? 330 : wi === 0 ? 520 : 620);
}
/** one of a short list: each line in order the first time round, then now and then (so a line never wears out) */
function heroSayOnce(key: string, lines: string[], delay = 0, later = 0.3) {
  const n = HS.said[key] ?? 0;
  if (n >= lines.length && Math.random() > later) return;
  HS.said[key] = n + 1; heroSay(n < lines.length ? lines[n] : lines[Math.floor(Math.random() * lines.length)], 3, delay);
}
/** round 20 (Luke: "one that maybe only gets one bounce and explodes into a puff of fluff (maybe he says something like that
 *  when he bounces, a puff of fluff!)"): the patched cushion is gone in a cloud of stuffing */
function fluffPoof(p: Platform) {
  for (const pc of p.pieces ?? []) pc.m.visible = false;
  const bp = LK().breakPoof ?? kit(1).breakPoof!, cush = PLAT_STYLE === 'a' && !LK().seats;   // what flies off is the level's own (fluff, cracker crumbs...)
  particles.emit(p.x, p.y + 0.1, 0.2, 34, { color: bp.colors, speed: 3.2, up: 1.4, size: cush ? 0.26 : 0.16, life: 0.9, spread: p.w * 0.5, grow: cush ? 0.5 : 0.1 });
  if (cush) particles.emit(p.x, p.y, 0.2, 10, { color: [0xb5713a, 0x8a5a30], speed: 2.4, up: 1.2, size: 0.09, life: 0.7, spread: p.w * 0.4 });
  heroSayOnce('fluff' + LV.n, bp.lines, 0.15, 0.12);
}
// Luke 2026-12-06: "in the beginning of the jump session he should have some funny observations about where he is. it's not
// every day you just open a portal into the back of your couch." Two a climb, early on, going round the list (saved, so a
// new climb starts where the last one left off). Luke kept these nine of twelve drafts.
// (the lines themselves are each level's own: LK().openLines in src/levelkit.ts)
const OPEN = { t: 0, n: 0 };
// ship plan (Luke 2026-12-06 v1 answers: "intro card + Dad line (level 1 intro too)"): the first climb of a level each time the
// game is opened, a card names the level and its boss, and Dad's first line is that level's own
// (each level's card line and Dad's first lines are in its kit: src/levelkit.ts)
const lvCard = { want: false, seen: new Set<number>(), t: 0, el: null as HTMLElement | null, said: false };
function lvCardStep(dt: number) {
  if (lvCard.t > 0) { lvCard.t -= dt; if (lvCard.t <= 0) lvCard.el?.classList.remove('on'); }
  if (!lvCard.want || state !== 'play' || pit || rst || inRoom) return;
  lvCard.want = false; lvCard.seen.add(LV.n); lvCard.said = false;
  if (!lvCard.el) { lvCard.el = document.createElement('div'); lvCard.el.id = 'lvCard'; document.body.appendChild(lvCard.el); }
  lvCard.el.innerHTML = `<i>LEVEL ${LV.n}</i><b>${LV.name}</b>${LK().story ? `<em>${LK().story}</em>` : ''}<small>Boss at the top: <u>${LV.bossName}</u></small>`;
  void lvCard.el.offsetWidth; lvCard.el.classList.add('on'); lvCard.t = LK().story ? 4 : 3; audio.click();
  const L = LK().startLines; if (L.length && meId() === 'dad') { lvCard.said = true; OPEN.n = Math.max(OPEN.n, 1); OPEN.t = 0; heroSay(L[Math.floor(Math.random() * L.length)], 3.4, 1.2); }
}
function openStep(dt: number) {
  OPEN.t += dt; if (OPEN.n >= 2 || HS.t > 0) return;
  if (OPEN.t < (OPEN.n === 0 ? 2.5 : 11)) return;
  const key = LV.n <= 1 ? 'cw.open.v1' : 'cw.open.v1.l' + LV.n, L = LK().openLines;   // each level goes round its own list
  let k = 0; try { k = Number(localStorage.getItem(key)) || 0; localStorage.setItem(key, String(k + 1)); } catch { /* storage blocked */ }
  OPEN.n++; heroSay(L[k % L.length], 3.6);
}
function heroSayStep(dt: number) {
  if (!HS.el || HS.t <= 0) return;
  HS.t -= dt; if (HS.t <= 0 || state !== 'play') { HS.t = 0; HS.el.classList.remove('on'); }
}

// ---- round 17: CHEESE PUFFS (Luke: "cheese puffs appear in game periodically and they give you an energy boost. maybe dad
// isnt so wobbly anymore he bounces harder and with purpose"). Grab one out of the air: crunch, and for PUFF_TIME seconds
// every bounce goes higher, he steers sharper, and Dad stops flailing and goes up straight as a post, trailing orange dust.
const PUFF_TIME = 9, PUFF_BOUNCE = 1.2;
let puffT = 0;
const PUFF_LINES: Record<string, string[]> = {
  dad: ["Cheese puff. Don't tell your mother.", 'Orange fingers. Worth it.', 'Found it in the couch. Still crunchy.', 'Dinner.', "I don't know how old that was."],
  mom: ['Just the one.', "Oh, that's dreadful. Lovely.", 'Nobody saw that.'],
  iris: ['Protein.', 'Ten second rule.', 'Statistically still food.'],
  lulu: ['CHEESE!', 'My fingers are orange!', 'Mmmmore.'],
};
// ---- Luke 2026-12-07: "what does a cheese puff even do? it's not obvious ... make them rarer so they only appear once per run
// somewhere between 0-500. maybe the cheese puff collects at the center lower screen pulsing, something to indicate press me. if
// you press the cheese puff dad kind of crouches and a big dramatic jump with particle effects of cheese puff explosion and he
// jumps like 100 meters or more". One puff a climb (world.ts). Grab it: it flies down to a pulsing button at the bottom of the
// screen and waits. Tap it: Dad stops in the air and crouches (and eats it), then BOOM, a burst of cheese puffs and he shoots up
// PUFF_RISE m, flattening anything in the way, and is set down by a seat at the top (safeSeat).
const PUFF_CROUCH = 0.42, PUFF_V = 27, PUFF_RISE = 120;   // seconds of crouch, rise speed (units/s), metres
let puffHeld = false, puffJump: null | { t: number; boomed: boolean } = null;
const puffBtn = (() => {
  const b = document.createElement('button'); b.id = 'puffBtn'; b.className = 'hidden'; b.setAttribute('aria-label', 'Cheese puff jump');
  b.innerHTML = '<i></i><b>TAP</b>'; document.body.appendChild(b);
  b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); usePuff(); });
  return b;
})();
function puffBtnShow(on: boolean) { show(puffBtn, on && SOLO); }
function pocketPuff(p: Power) {
  if (puffHeld) return;
  puffHeld = true; vibrate(30); audio.sfx('puffGet');
  const s = toScreen(p.x, p.y); PK.ring(ui.pops, s.x, s.y, 'puff'); PK.sparks(ui.pops, s.x, s.y, 10, 'puff', 90);
  particles.emit(p.x, p.y, 0, 14, { color: [0xff6a00, 0xff8c1a, 0xffc060], speed: 3.2, size: 0.07, life: 0.5 });
  puffBtnShow(true); puffBtn.classList.add('wait'); puffBtn.classList.remove('land');
  PK.flyTo(ui.pops, s, puffBtn, () => { puffBtn.classList.remove('wait'); if (state !== 'play' || !puffHeld) return; void puffBtn.offsetWidth; puffBtn.classList.add('land'); audio.sfx('puffGet', 0.5, 1.5); }, 'pk-fly puffball');
  if (meId() === 'dad') heroSayOnce('puffgot', ['Saving that for later.', 'For emergencies.', 'Mine.'], 0.3, 0.2);
}
function usePuff() {
  if (!puffHeld || state !== 'play' || paused || dead > 0 || hold || B.rush > 0 || BOSS) return;
  puffHeld = false; puffBtnShow(false); puffJump = { t: 0, boomed: false };
  B.rush = PUFF_CROUCH + (PUFF_RISE / METERS) / PUFF_V; B.vx *= 0.3; kickT = 0; pound = false; shove = 0; (bob as any).tuck = 0;
  audio.crunch(); vibrate(25);
  heroSayOnce('puff', PUFF_LINES[meId()] ?? PUFF_LINES.dad, 0);
}
/** the rise speed this frame of a puff jump: still for the crouch, then the boom and up he goes */
function puffJumpStep(dt: number) {
  const j = puffJump!; j.t += dt;
  if (j.t < PUFF_CROUCH) {
    (bob as any).crouchOv = Math.min(1, j.t / (PUFF_CROUCH * 0.6)); bob.thrust = 0;
    if (Math.random() < dt * 30) particles.emit(B.x + (Math.random() - 0.5) * 0.7, B.y + 0.6, 0.2, 1, { color: [0xff8c1a, 0xffc060], speed: 0.6, up: 0.5, size: 0.05, life: 0.35 });
    return 0.2;
  }
  if (!j.boomed) {
    j.boomed = true; (bob as any).crouchOv = null; bob.kick(-10);
    audio.sfx('puffJump'); vibrate(80); shake = Math.max(shake, 0.55); hitStop = Math.max(hitStop, 0.06);
    const s = toScreen(B.x, B.y + 0.4); PK.ring(ui.pops, s.x, s.y, 'puff'); PK.sparks(ui.pops, s.x, s.y, 18, 'puff', 170); PK.banner('CHEESE PUFF!', '', 'puff');
    particles.emit(B.x, B.y + 0.3, 0.2, 40, { color: [0xff6a00, 0xff8c1a, 0xffb040, 0xffd890], speed: 7, up: 1, size: 0.13, life: 0.9, grow: 0.3, spread: 1.4, g: -6 });
    particles.emit(B.x, B.y - 0.2, 0.2, 24, { color: [0xfff1d8, 0xffd8a0], speed: 3, up: -2, size: 0.18, life: 0.8, grow: 1.2 });
  }
  bob.thrust = 1.3;
  if (Math.random() < 0.8) particles.emit(B.x + (Math.random() - 0.5) * 0.3, B.y - 0.1, 0, 2, { color: [0xff7a1a, 0xffb040, 0xffd890], speed: 1.2, up: -7, size: 0.12, life: 0.5, grow: 0.5 });
  return PUFF_V;
}
function puffReset() { puffHeld = false; puffJump = null; puffBtnShow(false); if (bob) (bob as any).crouchOv = null; }
function eatPuff(p: Power) {
  puffT = PUFF_TIME; vibrate(45); audio.crunch(); audio.sfx('puffUp'); meet('freshpuff');
  // Luke 2026-12-07: a power-up is a big show. A beat of stillness, an orange burst, CHEESE PUFF! stamped across the screen,
  // a warm glow round the edge and a little orange clock by the counter for as long as it lasts
  { const s = toScreen(p.x, p.y); hitStop = Math.max(hitStop, 0.09); shake = Math.max(shake, 0.18);
    PK.ring(ui.pops, s.x, s.y, 'puff'); PK.sparks(ui.pops, s.x, s.y, 12, 'puff', 120); PK.banner('CHEESE PUFF!', '', 'puff'); }
  heroSayOnce('puff', PUFF_LINES[meId()] ?? PUFF_LINES.dad, 0.4);
  particles.emit(p.x, p.y, 0, 18, { color: [0xff6a00, 0xff8c1a, 0xffc060], speed: 3.2, size: 0.07, life: 0.6 });
  // round 21 (Luke: "sometimes i get a bounce off the cheeseball"): it used to kick him upward when he ate it on the way down.
  // Gone: he eats it and carries on exactly as he was going.
  launchFx(0.7);
}
/** called as a bounce leaves a seat: a cheesy one goes higher and leaves a puff of orange dust */
function cheesyBounce(top: number) {
  if (puffT <= 0) return;
  B.vy *= PUFF_BOUNCE; launchFx(0.6);
  particles.emit(B.x, top + 0.1, 0.2, 14, { color: [0xff8c1a, 0xffc060, 0xffe0a0], speed: 2.6, up: 2, size: 0.09, life: 0.6, spread: 1.1 });
}

// ---- round 17: DAD'S MOVES (Luke: "dads sneeze isnt funny and doesnt really work. we need a new move for him" -> "i'd like
// to see all of the dad moves. if theyre all good then we pick one for default and the others are bought in the store").
// All four are built and all four are free to try in the Shop for now:
//   POP ROCKET  he shakes his can of pop and rides the fizz up (once a jump). Then he burps.
//   BELLY FLOP  down he comes, flat, and the seat throws him back up a third higher. Flattens what he lands near.
//   HAT TOSS    his trucker hat goes out like a frisbee and comes back: it knocks creatures off and brings pennies home.
//   PANTS HIKE  thumbs in the belt loops, jeans up to his ribs, and a hop off nothing at all (twice a jump).
// Round 18 (Luke: "Dads move is no good. He needs a ninja move. Upper cut or a flying horse kick"): both are built, and
// the uppercut is what he does unless another is picked in the Shop (save dadmove.v2; v1 held the round 17 pick and is
// left exactly as it was). The four round 17 moves are still in the Shop until Luke says whether they stay.
//   UPPERCUT           a rising punch, fist straight up, one turn on the spot. Lifts him (once a jump) and clears what is
//                      over and around him.
//   FLYING HORSE KICK  laid out flat, heel first, straight across the screen. Clears everything in his way, hangs level
//                      while he flies (once a jump), and ends in a small hop.
type DadMove = 'kick' | 'upper' | 'horse' | 'rocket' | 'flop' | 'hat' | 'hike';
const DAD_MOVES: { id: DadMove; name: string; what: string; icon: string }[] = [
  { id: 'kick', name: 'Little Kick', what: 'Knee up, then a kick', icon: 'M9 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4M9 8v6M9 14l5 1 5-1M19 14v-2M9 14l-1 7M6 10l3-1 3 2' },
  { id: 'upper', name: 'Uppercut', what: 'A rising punch. Lifts him up', icon: 'M9 22v-7l-2-2V8a2 2 0 0 1 2-2h5a3 3 0 0 1 3 3v4l-2 2v7M10 6V3M13 6V2M16 7V4M3 4l2 2M3 10h2M21 10h-1' },
  { id: 'horse', name: 'Horse Kick', what: 'Flies across, heel first', icon: 'M2 9h3M1 13h4M3 17h2M8 13h9l4-2v5h-4M10 13l-1-4 3-2M12 13l-2 5 3 2M8 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3' },
  { id: 'rocket', name: 'Pop Rocket', what: 'Rides the fizz up', icon: 'M9 3h6l1 3v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V6zM7 22l2-2M12 23v-2M17 22l-2-2' },
  { id: 'flop', name: 'Belly Flop', what: 'Slams down, bounces higher', icon: 'M2 9h3l3 2h8l3-2h3M8 11l-2 4M16 11l2 4M4 20h16M12 15v3' },
  { id: 'hat', name: 'Hat Toss', what: 'Knocks things off, grabs buttons', icon: 'M3 15c0-6 3-9 8-9s7 3 7 8M2 15h20c0 2-2 3-4 3H6c-2 0-4-1-4-3z' },
  { id: 'hike', name: 'Pants Hike', what: 'A hop off nothing, twice', icon: 'M7 3h10v7l-1 11h-3l-1-8-1 8H8L7 10zM7 6h10M12 1v2M9 1l1 2M15 1l-1 2' },
];
const DAD_HIT: Record<DadMove, string> = { kick: 'BOOT!', upper: 'KAPOW!', horse: 'HI-YA!', rocket: 'FIZZ!', flop: 'SQUASH!', hat: 'HAT TRICK!', hike: 'HUP!' };
// Luke 2026-12-03: "Drop all four". Only the two ninja moves can be picked; a saved pick of an old one falls back to the
// uppercut. The old moves' code is left in place, unreachable, in case one is ever wanted back.
// round 25 (Luke: "The main weapon dad has should just be a little kick"): the little kick is his main move. The pick is kept
// in dadmove.v3 so everyone starts on it (dadmove.v2 held the uppercut and horse kick picks; it is left alone, never renamed)
const NINJA: DadMove[] = ['kick', 'upper', 'horse'];
const isMove = (v: unknown): v is DadMove => NINJA.includes(v as DadMove);
let dadMove: DadMove = (() => { const q = params.get('move'); if (isMove(q)) return q; if (!SOLO) try { const v = localStorage.getItem('dadmove.v3'); if (isMove(v)) return v; } catch { /* storage blocked */ } return 'kick'; })();   // Couch World: the moves left with the shop, he kicks
function setDadMove(m: DadMove) { dadMove = m; try { localStorage.setItem('dadmove.v3', m); } catch { /* storage blocked */ } }
const dadMoveName = () => DAD_MOVES.find((d) => d.id === dadMove)!.name;
const ROCKET_LINES = ['Excuse me.', 'That was the pop.', 'Better out than in.', 'Pardon.', "Don't tell your mother."];
// round 26 (Luke: "when he sees the garbage he can say who forgot to take the garbage out and the kids yell something back
// from outside the couch"). Once a climb, the first time a garbage can comes onto the screen. The kids take turns.
const GARB_BACK: [number, string][] = [[0, 'What garbage?'], [1, 'What garbage?']];   // Luke's pick of six (2026-12-04): "maybe what garbage". The two kids take turns saying it.
// round 27 (Luke: "when he kicks can he say something kind silly like hi ya! or karate chop!"): about one kick in three, never the same twice running
// round 35 (Luke: "he should always say something when he kicks. you can add a few more funny kick lines")
const KICK_SAY = ['Hi-ya!', 'Karate chop!', 'Hoo-wah!', 'Take that!', 'Black belt!', 'Ka-pow!', 'Judo chop!', 'Wa-taaa!', 'Dad kick!', 'Not today!', 'Off my couch!', 'Go to your room!', 'Because I said so!', 'Out you go!', 'I pay the bills here!', 'Still got it!', 'Ow, my hip!', 'Shoo!'];
let kickSayN = -1, kickSaid = false;
let garbSaid = false, garbN = 0;
// Luke 2026-12-07: when the work phone shows up Dad says something about work (his picks, "7 is hilarious"). One per phone, a new
// line each time round the list, never two in a row too close (WORK_GAP seconds)
const WORK_LINES = ["They want me in Saturday. I'm in a couch on Saturday.", "Is it urgent? It's never urgent. It's Gary.",
  'No service down here. ...Three bars. Unbelievable.', 'They found me in a couch. I have to respect that.'];
const WORK_GAP = 15; let workN = Math.floor(Math.random() * WORK_LINES.length), workAt = -99;
const FLOP_LINES = ['I meant to do that.', 'Nailed it.', 'My everything.', "That's going to bruise.", 'Ten out of ten.'];
const HAT_LINES = ['Good hat.', 'Still got it.', "That's my good hat.", 'Fetch.'];
const UPPER_LINES = ['Saw that on TV.', 'Yellow belt. Nineteen eighty-six.', 'I pulled something.', "Don't tell your mother I can do that.", 'My shoulder.'];
const HORSE_LINES = ['Hi-ya. Ow.', 'I took one karate class.', "That's my good hip.", 'Felt that in my hamstring.', 'Still got it. Lost it.'];
const R18 = { dashT: 0, dashDir: 1, hop: false, upT: 0 };
const HIKE_LINES = ['There we go.', 'Too far.', 'Higher.', "That's better. No it isn't."];
const R17 = { rocketT: 0, burpT: -1, hat: null as null | { m: THREE.Group; t: number; dir: number; x0: number; y0: number; x: number; y: number; hit: Set<object> }, hatMesh: null as THREE.Group | null, caps: [] as THREE.Object3D[], can: null as THREE.Object3D | null, groanT: 3, hikes: 0 };
// ---- round 24 (Luke: "The football outfit should come with a football toss as a weapon. You can use them to shoot at hassles").
// With the old football gear on, a tap is a throw instead of his usual move. The ball goes for the nearest hassle above him
// (straight up if there is none) and knocks down the first one it meets, the same as a kick.
let fbDue: null | { t: number; dir: number } = null;   // the throw is wound up; the ball leaves his hand when t runs out
const FB: { m: THREE.Group; x: number; y: number; vx: number; vy: number; t: number }[] = [];
function fbMesh() {
  const g = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshStandardMaterial({ color: 0x8a4a24, roughness: 0.6 })); ball.scale.set(0.62, 1, 0.62); g.add(ball);
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lace = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.15, 0.02), white); lace.position.z = 0.105; g.add(lace);
  for (let i = -1; i <= 1; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.02, 0.02), white); st.position.set(0, i * 0.05, 0.108); g.add(st); }
  for (const s of [-1, 1]) { const band = new THREE.Mesh(new THREE.TorusGeometry(0.083, 0.012, 6, 16), white); band.rotation.x = Math.PI / 2; band.position.y = s * 0.105; g.add(band); }
  return g;
}
function fbClear() { fbDue = null; for (const f of FB) scene.remove(f.m); FB.length = 0; }
function fbToss() {
  if (kickCD > 0) return;
  kickCD = 0.45; setKickUi(); show(ui.hint, false);
  // Luke 2026-12-04: "he should only be able to throw it horizontally depending on the way he's going"
  const dir = Math.abs(B.vx) > 0.4 ? Math.sign(B.vx) : cartDir; cartDir = dir;
  bob.spin = 0; B.spinV = 0;
  (bob as CastHero).move('toss', 0.42, dir); fbDue = { t: 0.13, dir }; vibrate(10);
}
function fbThrow(dir: number) {
  const x = B.x + dir * 0.45, y = B.y + 1.15, m = fbMesh();
  m.scale.setScalar(1.6); m.position.set(x, y, 0.3); scene.add(m);
  FB.push({ m, x, y, vx: dir * 15, vy: 0, t: 0 });
  audio.swish();
}
function fbStep(dt: number) {
  if (fbDue && (fbDue.t -= dt) <= 0) { const d = fbDue.dir; fbDue = null; if (state === 'play' && dead <= 0) fbThrow(d); }
  for (let i = FB.length - 1; i >= 0; i--) {
    const f = FB[i]; f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt;
    f.m.position.set(f.x, f.y, 0.3); f.m.rotation.z = Math.atan2(f.vy, f.vx) - Math.PI / 2; f.m.rotation.y = f.t * 22;
    let gone = f.t > 1.1 || Math.abs(f.x) > wrapW + 0.3;
    if (!gone) for (const h of level.hazards) {
      if (!h.alive || h.kind === 'lolly') continue;
      const hit = h.shape ? lifeBoxes(h).some((b) => f.x > b[0] - 0.2 && f.x < b[2] + 0.2 && f.y > b[1] - 0.2 && f.y < b[3] + 0.2) : Math.hypot(h.x - f.x, hazY(h) + 0.4 - f.y) < 0.75;
      if (hit) { kickHits = 0; kickHit(h); h.fly = Math.sign(f.vx || cartDir || 1) * 9; gone = true; break; }
    }
    if (gone) { scene.remove(f.m); FB.splice(i, 1); }
  }
}
function dadTap() {
  if (state !== 'play' || paused || B.rush > 0 || hold || dead > 0) return;
  if (SOLO && DAD_FB) { fbToss(); return; }
  const who = me(), hb = bob as CastHero;
  const dir = Math.abs(B.vx) > 0.4 ? Math.sign(B.vx) : cartDir; cartDir = dir;
  const prelude = (reach: number, time: number) => { kickFoot = null; kickCD = Math.max(KICK_CD, time + 0.1); kickT = time; kickHits = 0; kickR = reach + (reach > 0 && run.jars.has('flannel') ? 0.7 : 0); bob.spin = 0; B.spinV = 0; spellT = 0.2; spellRing.position.set(B.x, B.y + 0.9, 0.1); show(ui.hint, false); setKickUi(); };
  if (dadMove === 'kick') {
    if (kickCD > 0) return;
    prelude(0, 0.3); pound = false; hb.tuck = 0; kickR = 0.56; kickFoot = { x: dir * 0.62, y: 0.55 }; spellRing.position.set(B.x + kickFoot.x, B.y + kickFoot.y, 0.1);
    hb.move('kick', 0.34, dir); audio.sfx('kick'); vibrate(10);
    // the shout is a big word by his head (Luke could not see it as a small bubble at the bottom): always on the first kick of a climb, then about one in three
    { kickSaid = true; let n = Math.floor(Math.random() * KICK_SAY.length); if (n === kickSayN) n = (n + 1) % KICK_SAY.length; kickSayN = n; pop(KICK_SAY[n], 'say', toScreen(B.x, B.y + 2.1)); audio.blip(260); }
  } else if (dadMove === 'upper') {
    if (kickCD > 0) return;
    prelude(who.reach + 0.25, 0.4); pound = false; hb.tuck = 0; spellRing.position.set(B.x, B.y + 1.5, 0.1);
    hb.move('upper', 0.5, dir); audio.upper(); vibrate(18); R18.upT = 0.3;
    if (airMove > 0) { airMove = 0; B.vy = Math.max(B.vy, 0) * 0.3 + 13; bob.kick(-7); launchFx(0.8); pop('HI-YA!', 'boost'); }
    particles.emit(B.x, B.y + 1.2, 0.25, 12, { color: [0xffffff, 0xffe14a, 0xff8a5a], speed: 3, up: 6, size: 0.08, life: 0.35, spread: 0.7 });
  } else if (dadMove === 'horse') {
    if (kickCD > 0) return;
    prelude(who.reach, 0.36); pound = false; hb.tuck = 0;
    hb.move('horse', 0.46, dir); audio.horse(); vibrate(18);
    R18.dashDir = dir; R18.dashT = airMove > 0 ? 0.3 : 0.14; R18.hop = airMove > 0;
    if (airMove > 0) { airMove = 0; pop('HI-YA!', 'boost'); }
  } else if (dadMove === 'rocket') {
    if (kickCD > 0) return;
    prelude(who.reach, 0.5); pound = false; hb.tuck = 0;
    if (airMove > 0) {
      airMove = 0; B.vy = Math.max(B.vy, 0) * 0.3 + 14; R17.rocketT = 0.55; R17.burpT = 0.95;
      hb.move('rocket', 0.75); bob.kick(-7); audio.fizz(); vibrate(25); launchFx(0.9); shake = Math.max(shake, 0.15);
      pop('FSSSHHH!', 'boost');
    } else { hb.move('rocket', 0.3); audio.pfft(); particles.emit(B.x, B.y + 0.6, 0.3, 5, { color: [0xffffff, 0xffe9d0], speed: 1.2, up: -1.5, size: 0.06, life: 0.3 }); }
  } else if (dadMove === 'flop') {
    if (pound || kickCD > 0) return;
    prelude(0, 0); kickT = 0; kickCD = 0.25;
    pound = true; B.vy = Math.min(B.vy, 0) - 19; B.float = 0; hb.flopDir = dir;
    audio.whoosh(); audio.yelp('dad'); vibrate(20); pop('TIMBER!', 'boost');
  } else if (dadMove === 'hat') {
    if (R17.hat) return;
    prelude(0, 0); kickT = 0; kickCD = 0.2;
    hatThrow(dir); hb.move('hat', 0.45, dir); audio.hatSpin(); vibrate(15);
  } else {
    if (kickCD > 0) return;
    prelude(who.reach * 0.75, 0.3); pound = false; hb.tuck = 0;
    hb.move('hike', 0.5); audio.hike(); vibrate(18);
    if (airMove > 0 || R17.hikes < 2) {
      airMove = 0; R17.hikes++; B.vy = Math.max(B.vy, 0) * 0.25 + (R17.hikes === 1 ? 10.5 : 8.5); bob.kick(-8); launchFx(0.5);
      pop(R17.hikes === 1 ? 'HUP!' : 'HIGHER!', 'boost');
      particles.emit(B.x, B.y + 0.2, 0.2, 10, { color: [0x6f8fc0, 0xffffff, 0xd9c3a0], speed: 2.2, up: -2, size: 0.07, life: 0.4, spread: 1.2 });
      if (R17.hikes === 2) heroSayOnce('hike', HIKE_LINES, 0.25);
    }
  }
}
function capMesh() {
  // his trucker hat, on its own: a dome, a white foam front, a peak
  const g = new THREE.Group(), cols = { cap: 0x2c4a7c, front: 0xf4f0e4, peak: 0x2c4a7c };
  const d = kids[4]?.root.getObjectByName('Dad_cap') as THREE.Mesh | undefined, f = kids[4]?.root.getObjectByName('Dad_capfront') as THREE.Mesh | undefined, pk = kids[4]?.root.getObjectByName('Dad_cappeak') as THREE.Mesh | undefined;
  const colOf = (_m: THREE.Mesh | undefined, fb: number) => fb;   // the model's own cap is coloured by its texture (its material is white), so the flying one is painted to match
  const mk = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mk(colOf(d, cols.cap))); dome.scale.y = 0.85; g.add(dome);
  const front = new THREE.Mesh(new THREE.SphereGeometry(0.204, 14, 8, -Math.PI * 0.32 + Math.PI / 2, Math.PI * 0.64, 0.12, Math.PI / 2 - 0.12), mk(colOf(f, cols.front))); front.scale.y = 0.87; g.add(front);
  const peak = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.022, 18, 1, false, -Math.PI / 2, Math.PI), mk(colOf(pk, cols.peak))); peak.position.set(0, 0.012, 0.16); peak.scale.z = 1.15; g.add(peak);
  g.scale.setScalar(1.7);   // bigger than life, so it reads from the game camera
  return g;
}
function hatThrow(dir: number) {
  if (!R17.hatMesh) { R17.hatMesh = capMesh(); scene.add(R17.hatMesh); R17.caps = ['Dad_cap', 'Dad_capfront', 'Dad_cappatch', 'Dad_cappeak'].map((n) => kids[4].root.getObjectByName(n)).filter((o): o is THREE.Object3D => !!o); }
  for (const c of R17.caps) { c.userData.r17vis = c.visible; c.visible = false; }
  R17.hatMesh.visible = true;
  R17.hat = { m: R17.hatMesh, t: 0, dir, x0: B.x, y0: B.y + 1.7, x: B.x, y: B.y + 1.7, hit: new Set() };
}
function hatStep(dt: number) {
  const hh = R17.hat; if (!hh) return;
  const DUR = 0.95, OUT = 4.6;
  hh.t += dt; const u = Math.min(1, hh.t / DUR);
  // out fast in a flat curve, hangs at the far end, and comes home to wherever his head is now
  const o = Math.sin(Math.PI * Math.min(1, u * 1.08)), back = u * u * (3 - 2 * u), hx = B.x, hy = B.y + 1.7;
  hh.x = THREE.MathUtils.lerp(hh.x0, hx, back) + hh.dir * OUT * o; hh.y = THREE.MathUtils.lerp(hh.y0, hy, back) + Math.sin(Math.PI * 2 * u) * 0.55;
  hh.m.position.set(hh.x, hh.y, 0.25); hh.m.rotation.set(0.25, hh.t * 26, 0.12);
  particles.emit(hh.x, hh.y, 0.1, 2, { color: [0xffffff, 0xffe9a8, 0xcfd8ea], speed: 0.5, size: 0.09, life: 0.3 });
  for (const h of level.hazards) if (h.alive && h.kind !== 'lolly' && !hh.hit.has(h) && Math.hypot(h.x - hh.x, hazY(h) - hh.y) < 0.95) { hh.hit.add(h); kickHits = hh.hit.size - 1; kickHit(h); }
  for (const b of level.bolts) if (b.alive && Math.hypot(b.x - hh.x, b.y - hh.y) < 0.75) { b.alive = false; pickCoin(b); }
  for (const p of level.powers) if (p.alive && p.kind !== 'home' && Math.hypot(p.x - hh.x, p.y - hh.y) < 0.75) { p.alive = false; collectPower(p); }
  if (u >= 1) {
    hh.m.visible = false; for (const c of R17.caps) c.visible = c.userData.r17vis ?? true;
    const n = hh.hit.size; R17.hat = null; audio.hatBack(); bob.kick(3);
    if (n > 0) heroSayOnce('hat', HAT_LINES, 0.1);
  }
}
function hatOff() { if (R17.hat) { R17.hat.m.visible = false; for (const c of R17.caps) c.visible = c.userData.r17vis ?? true; R17.hat = null; } }
/** every frame of a climb: the cheese puff wearing off, the moves in flight, the brick zombie's groan */
function r17Step(dt: number) {
  const hb = bob as CastHero, dad = meId() === 'dad';
  if (puffT > 0) {
    puffT -= dt;
    if (Math.random() < dt * 22) particles.emit(B.x + (Math.random() - 0.5) * 0.5, B.y + 0.5 + Math.random() * 0.8, -0.1, 1, { color: [0xff8c1a, 0xffc060], speed: 0.4, up: -1.2, size: 0.07, life: 0.45 });
    if (puffT <= 0 && SOLO) audio.sfx('puffEnd');
    if (puffT <= 0 && dad) heroSayOnce('puffend', ["That's worn off.", 'Need another one.', 'And... tired again.'], 0, 0.25);
  }
  hb.steady = puffT > 0 ? 1 : 0;
  if (!dad) return;
  if (justLanded) R17.hikes = 0;
  // round 18: the flying horse kick carries him straight across, level, and lets him go with a small hop
  if (R18.dashT > 0) {
    R18.dashT -= dt; B.x += R18.dashDir * 13 * dt; B.vx = R18.dashDir * me().steer * 0.6;
    if (R18.hop) B.vy = Math.max(B.vy, 1.2);
    particles.emit(B.x - R18.dashDir * 0.7, B.y + 0.6 + Math.random() * 0.7, 0, 2, { color: [0xffffff, 0xffe9a8], speed: 0.6, size: 0.06, life: 0.25 });
    if (R18.dashT <= 0 && R18.hop) { B.vy = Math.max(B.vy, 7.5); bob.kick(-4); }
  }
  if (R18.upT > 0) { R18.upT -= dt; particles.emit(B.x + (Math.random() - 0.5) * 0.3, B.y + 1.9, 0, 1, { color: [0xffffff, 0xffe14a], speed: 0.5, up: 2, size: 0.07, life: 0.25 }); }
  hb.flop = pound && dadMove === 'flop' ? 1 : 0;
  if (pound && dadMove === 'flop') {
    // he drifts over the nearest seat under him, so a flop is a sure thing when there is a seat to hit
    let best: Platform | null = null, bd = 1e9;
    for (const p of level.platforms) { if (p.broken || p.gone || p.y > B.y - 0.3 || p.y < B.y - 9) continue; const d = Math.abs(p.x - B.x) + (B.y - p.y) * 0.25; if (Math.abs(p.x - B.x) < p.w / 2 + 2.4 && d < bd) { bd = d; best = p; } }
    if (best) B.x += THREE.MathUtils.clamp(best.x - B.x, -1, 1) * Math.min(1, dt * 7) * Math.min(1, Math.abs(best.x - B.x));
    if (Math.random() < 0.5) particles.emit(B.x + (Math.random() - 0.5) * 0.9, B.y + 1.2, 0, 1, { color: [0xffffff], speed: 0.3, up: 3, size: 0.05, life: 0.25 });
  }
  if (R17.rocketT > 0) {
    R17.rocketT -= dt;
    particles.emit(B.x + (Math.random() - 0.5) * 0.15, B.y + 0.55, 0.35, 3, { color: [0xffffff, 0xfff2dc, 0xffc98a], speed: 1.6, up: -7, size: 0.09, life: 0.4, grow: 0.8, spread: 0.5 });
  }
  if (R17.can && !CANP.parent) R17.can.scale.setScalar(1.45 * (hb.moveK === 'rocket' ? 1.5 : 1));
  if (R17.burpT > 0) { R17.burpT -= dt; if (R17.burpT <= 0) { audio.burp(); hb.sneeze = 0.6; pop('BUUURP', 'zzz', toScreen(B.x + 0.5, B.y + 2.0)); particles.emit(B.x, B.y + 1.5, 0.4, 5, { color: [0xdff0c8, 0xffffff], speed: 0.8, up: 0.8, size: 0.07, life: 0.5, grow: 0.8 }); heroSayOnce('burp', ROCKET_LINES, 0.5); } }
  hatStep(dt);
  // a brick zombie close by moans (never more than once every few seconds)
  R17.groanT -= dt;
  // round 19 (Luke: "we need them to keep making their sfx when they are in the scene"): every hassle on screen makes
  // its own noise on its own beat, quieter the further off it is
  // round 29 (Luke: "i dont hear anything alerting me to a hassle. it should start slightly before you can even see the hassle
  // at hassle - X meters"): each one is heard from HEAR_M metres above the top of the screen (the Studio can set it per hassle),
  // at once when it comes into earshot, and louder the nearer Dad gets. It was on-screen only, and down to a fifth of full at a distance.
  if (!dead) for (const h of level.hazards) if (h.alive && h.life) {
    const lead = (TUNE.sounds[h.life]?.lead ?? HEAR_M) / METERS, top = camY + halfH;
    if (h.y > top + lead || h.y < camY - halfH - 0.5) continue;
    // ship plan: the first time it is heard, a heads-up, and its own noise at full strength
    if (!(h as any).heard) { (h as any).heard = true; audio.sfx('arrive'); audio.life(h.life, 1); h.sfxT = 0.6 + (LIFE_EVERY[h.life] ?? 2) * 0.7; continue; }
    h.sfxT = (h.sfxT ?? 0) - dt;
    if (h.sfxT <= 0) {
      const near = 1 - Math.min(1, Math.max(0, Math.hypot(h.x - B.x, (h.y - B.y) * 0.8) - 1.5) / ((halfH * 1.5 + lead) * 0.8));
      audio.life(h.life, 0.3 + near); h.sfxT = (LIFE_EVERY[h.life] ?? 2) * (h.y > top ? 0.7 : 1);   // a little more often while it is still out of sight
    }
  }
}
function r17Reset() { R18.dashT = 0; R18.upT = 0; puffT = 0; R17.rocketT = 0; R17.burpT = -1; R17.hikes = 0; R17.groanT = 3; hatOff(); HS.said = {}; HS.t = 0; HS.el?.classList.remove('on'); const hb = bob as CastHero; if (hb) { hb.steady = 0; hb.flop = 0; } }

// ---- round 17: ONE RESTART FROM THE REST STOP. He falls, the screen blinks dark, and there he is back on the seat he
// napped on, fast asleep. He wakes up: it was a dream. The seat is spent; the next fall is a fall.
function cpFall() {
  rst = { t: 0, done: false }; fadeEl?.classList.add('on'); vibrate(60); hold = null; endRide(); shove = 0; pound = false; hatOff();
  if (kickEl) show(kickEl, false);
}
function rstStep(dt: number) {
  const r = rst!; r.t += dt;
  if (!r.done && r.t >= 0.34) {
    r.done = true; const c = cp!; cp = null; cpChip();
    const p = level.restartAt(c.x, c.y, c.w), top = p.y + PLAT_H / 2;
    particles.clear(); stopRide(); tvOff(); handReset(Math.floor(maxY * METERS)); geoOff();
    B.x = c.x; B.y = top; B.vx = 0; B.vy = BOUNCE * me().bounce * run.bounce; B.hurt = 0; dead = 0; B.rush = 0; B.magnet = 0; B.float = 0; stuck = 0; gum = false; puffT = 0; R17.rocketT = 0; R17.burpT = -1;
    camY = camTargetY = top + 2.6; R10.lastTop = top; R10.close = 0;
    level.fill(camY + 30);
    bob.spin = 0; B.spinV = 0; (bob as any).tuck = 0; bob.root.position.set(B.x, B.y, B.z);
    pitStart(top, p, true);
    pitZoom = 1;   // already close on him when the dark lifts
    setTimeout(() => fadeEl?.classList.remove('on'), 60);
    rst = null;
  }
}

// The comb (a ladder) and Grandpa's car keys (not yet).
function lostThings() {
  if (!hold && dead <= 0 && B.rush <= 0 && B.hurt <= 0 && B.vy < 12) for (const c of level.combs) {
    if (Math.abs(B.x - c.x) < 0.62 && B.y > c.y - 0.5 && B.y < c.y + c.h - 0.6) { hold = { kind: 'comb', t: 0, c, n: -99 }; gum = false; shove = 0; pound = false; meet(c.zip ? 'zipper' : 'comb'); bob.play('jump', 0.08); break; }
  }
  for (const k of level.keys) {
    if (!k.alive) continue;
    const kx = k.x + 14 * Math.sin(Math.sin(k.t * 1.25) * 0.065), ky = k.y - 0.4;
    if (Math.abs(kx - B.x) < 0.75 && Math.abs(ky - (B.y + 0.7)) < 0.95) {
      // they jingle, drop a little change and slip away
      k.alive = false; meet('carkeys');
      audio.jingle(); audio.silver(10); collect(SOLO ? 3 : 10, true); vibrate(20);
      pop('NOT YET', 'find', toScreen(kx, ky + 1.1));
      particles.emit(kx, ky, 0, 14, { color: [0xdde3ec, 0xf0c060, 0xffffff], speed: 3.5, size: 0.08, life: 0.6 });
    }
  }
}

// ---------------------------------------------------------------- autopilot (for testing/screenshots)
const AP_SKILL = params.has('skill') ? Math.max(0, Math.min(1, Number(params.get('skill')))) : 1;
const AP: { goal: Platform | null; t: number; seen: number; err: number } = { goal: null, t: 0, seen: 0, err: 0 };
function autopilotStep() {
  if (state !== 'play') return;
  // aim for the highest seat this bounce can still come down on (a plain bounce, nothing else)
  const apex = B.y + (B.vy > 0 ? (B.vy * B.vy) / (2 * G) : 0);
  let goal: Platform | null = null;
  for (const p of level.platforms) if (!p.broken && !p.gone && p.y < apex - 0.3 && (!goal || p.y > goal.y)) goal = p;
  // round 10: ?skill=0..1 makes the bot play like a person (it picks its seat late, aims off centre and sometimes
  // settles for a lower seat), so the difficulty can be measured for a child, an average player and a good one
  if (AP_SKILL < 1) {
    const lag = (1 - AP_SKILL) * 0.45;
    if (AP.goal && !AP.goal.broken && !AP.goal.gone && AP.goal.y < apex - 0.3 && time - AP.t < lag + 0.25 && AP.goal.y > B.y - 6) goal = AP.goal;
    else if (goal !== AP.goal) {
      if (time - AP.seen < lag && AP.goal) goal = AP.goal.broken || AP.goal.gone ? goal : AP.goal;
      else { AP.goal = goal; AP.t = AP.seen = time; const u = Math.random() + Math.random() + Math.random() - 1.5; AP.err = u * 1.6 * (1 - AP_SKILL); }
    } else AP.seen = time;
  }
  if (goal) {
    const tt = (B.vy + Math.sqrt(Math.max(0, B.vy * B.vy + 2 * G * (B.y - goal.y)))) / G;   // time until she is back down at its height
    B.steer = THREE.MathUtils.clamp((goal.x + (AP_SKILL < 1 ? AP.err : 0) + (goal.type === 'moving' ? goal.vx * tt * 0.6 * AP_SKILL : 0) - B.x) * 3, -1, 1);
  }
  // a comb is a ladder: when its top is higher than any seat she can reach, go and grab it
  for (const c of level.combs) if (c.y - 0.3 < apex && c.y + c.h > B.y + 1 && (!goal || c.y + c.h > goal.y + 0.5)) B.steer = THREE.MathUtils.clamp((c.x - B.x) * 3, -1, 1);
  if ((AP_SKILL >= 1 || Math.random() < AP_SKILL * 0.5) && level.hazards.some((h) => h.alive && Math.hypot(h.x - B.x, hazY(h) - B.y - 0.7) < KICK_R * 0.8)) kick();
}

// ---------------------------------------------------------------- simulation
function step(dt: number) {
  if (state === 'intro') { introStage?.update(dt, introPlayer!); introPlayer?.update(dt); return; }
  time += dt;
  if (rst) { if (state === 'play') { rstStep(dt); return; } rst = null; fadeEl?.classList.remove('on'); }
  if (pit) { if (state === 'play') { pitStep(dt); return; } pit = null; }   // round 14: the climb holds still while he gets his breath back
  if (BOSS) { if (state === 'play') { bossStep(dt); return; } bossOff(); }
  if (WNAP) { if (state === 'play') { napStep(dt); return; } WNAP = null; pinchOff(); if (hand) hand.g.visible = false; }   // Luke's v1: after the boss, Dad naps and Mom hauls him out   // the boss fight: no bounce, he runs and jumps on the one long cushion
  if (state === 'jumpin') jumpStep(dt);
  if (outro) outroStep(dt);
  if (state === 'title' || state === 'skins' || state === 'jumpin' || roomish()) {
    bob.idle = true;
    B.y = SOLO ? 0 : Math.sin(time * 1.6) * 0.04;
    startCloud.position.y = -0.62 + B.y;
    startCloud.rotation.y = BDAY ? 0 : Math.sin(time * 0.4) * 0.15;
    if (!SOLO) bob.twirl = state === 'skins' ? bob.twirl + dt * 0.9 : Math.sin(time * 0.7) * 0.35;
    if (SOLO) roomStep(dt);
    if (BDAY) {
      const busy = jump ? jump.who : outro ? outro.who : -1;   // whoever is on their way into the couch is not bouncing any more
      if (busy !== 0) kids[0].twirl = 0.3 + Math.sin(time * 0.5) * 0.1;   // Keira turns toward her sister
      if (busy !== 1) kids[1].twirl = -0.2 + Math.sin(time * 0.8) * 0.1;
      (kids[1] as Kid).splits = false;  // Mila just hangs out on the couch now
      for (let i = 0; i < 2; i++) titleZ[i] += ((i === heroSel ? 0.22 : -0.12) - titleZ[i]) * Math.min(1, dt * 6);   // whoever is picked steps forward
      // they're bouncing on the couch, like they were told not to. Keira keeps exact time;
      // Mila goes higher, never quite on the beat, and throws in a flip when she's the one picked.
      for (let i = 0; i < 2; i++) {
        if (i === busy || (SP.on && i === SP.who)) continue;
        // round 14: in the Catwalk the girls sit down to watch (bouncing, they stood right behind Dad's head)
        if (SOLO && (SP.on || ACT.kind)) { const k = kids[i] as CastHero; k.seat = 'kid'; k.soft = false; k.airVy = null; k.crouchOv = null; k.spin = 0; if (k.pose !== 'idle') k.play('idle', 0.2); k.root.position.set(SPOT.kids[i].x + 0.08, ROOM_Y + SEAT_Y + 0.07 - hipH[i], SPOT.kids[i].z + 0.12);   /* round 18: a little further from Dad's elbow */ (k as any).sat14 = true; continue; }
        if ((kids[i] as any).sat14) { (kids[i] as any).sat14 = false; (kids[i] as CastHero).seat = ''; }
        const t = hop[i], k = kids[i] as any, sel = i === heroSel;
        k.soft = true;
        if (k.pose !== 'jump') k.play('jump', 0.3);
        if (t.wait > 0) {
          // on the cushion: she sinks in, knees giving, and the cushion pushes her back out.
          // Her speed runs smoothly from coming down to going up, so nothing snaps.
          t.wait -= dt;
          const ph = 1 - Math.max(0, t.wait) / t.contact, sn = Math.sin(Math.PI * ph);
          t.y = -0.05 * sn * t.depth;
          k.crouchOv = sn * t.depth * 0.7;
          k.airVy = (-t.vIn + (t.next + t.vIn) * ph) * 1.6;
          if (t.wait <= 0) { t.y = 0; t.vy = t.v0 = t.next; t.n++; t.flip = i === 1 && sel && t.n % 4 === 0 && !NOFLIP; }
        } else {
          t.vy -= HOP_G * dt; t.y += t.vy * dt;
          if (t.flip) { const T = 2 * t.v0 / HOP_G, u = THREE.MathUtils.clamp((t.v0 - t.vy) / HOP_G / T, 0, 1), e2 = u * u * (3 - 2 * u); k.spin = -e2 * Math.PI * 2; }
          k.crouchOv = 0;
          k.airVy = t.vy * 1.6;
          if (t.y <= 0 && t.vy < 0) {
            t.vIn = -t.vy; t.y = 0; t.vy = 0; t.flip = false; k.spin = 0;
            // Keira keeps steady time; Mila goes higher and never does the same bounce twice
            t.next = i ? (sel ? 5.6 : 4.3) + Math.random() * 0.7 + (sel && (t.n + 1) % 4 === 0 ? 0.9 : 0) : (sel ? 4.5 : 3.6) + Math.random() * 0.15;
            if (SOLO) t.next *= 0.88;   // the living room has a ceiling, and the name of the game is up there
            t.contact = i ? 0.2 + Math.random() * 0.05 : 0.25;
            t.depth = THREE.MathUtils.clamp(t.vIn / 5, 0.6, 1.25);
            t.wait = t.contact;
            if (SOLO) fam.jig = Math.max(fam.jig, t.depth * 0.8);
            if (state === 'title') particles.emit(TITLE_X[i], B.y + TITLE_Y[i] + 0.02, TITLE_Z[i] + 0.2, SOLO ? 3 : 4, { color: SOLO ? [0xe8c8a0, 0xf3e2c8] : [0xf3d9d2, 0xffffff], speed: 0.9, size: SOLO ? 0.022 : 0.05, life: 0.4 });
          }
        }
      }
      pug.twirl = 0.1; (pug as Pug).napping = true;   // George, if adopted, naps in front of the girls
      if (companion === 'george' && state === 'title' && Math.floor(time / 1.6) !== Math.floor((time - dt) / 1.6)) pop('z', 'zzz', toScreen(PUG_TITLE.x + 0.15, B.y + 0.55, PUG_TITLE.z));
      // glowing spores drifting up out of the cloud
      if (!SOLO && Math.random() < 0.08) particles.emit((Math.random() - 0.5) * 5, -0.5, (Math.random() - 0.5) * 2, 1, { color: [0x5fffe0, 0xffc66b, 0xb48cff], speed: 0.3, up: 0.4, size: 0.045, life: 5, g: -0.12 });
    }
  }

  if (state === 'launch') {
    launchT += dt;
    bob.idle = false;
    if (SOLO && firstInside) {
      // round 20: THE FIRST TIME HE IS EVER IN THERE (Luke: "a little scene kind of like what just happened where am I then he
      // starts jumping"). He drops in out of the dark and lands sat on the big sofa at the bottom. Where am I. It's quiet.
      // Oh, that's nice. Then a phone rings somewhere up above. Nope. And he is off.
      const T = 0.75, u = Math.min(1, launchT / T), h = bob as CastHero;
      h.settle(); h.play('idle', 0.1); h.seat = 'kid'; h.eyeShut = 1.3; h.twirl = 0.38; h.spin = 0; h.root.position.y = run.base - (hipH[4] ?? 0.8) * bob.root.scale.y + 0.04 + 7 * (1 - u) * (1 - u * 0.4); h.root.position.z = B.z + PIT_Z;   // he comes down sat, the way he will land
      if (u >= 1) { firstInside = false; state = 'play'; B.y = run.base; B.vy = run.launch; h.root.position.y = run.base; shake = 0.25; vibrate(40); pitStart(run.base, undefined, false, true);
        // the same switch-on the normal launch does (it was missing: no height bar, and the camera never took up the climb, so the game only got going after a fall)
        show(ui.hud, true); show($('wallet'), false); camBlendTarget = 1; }
    } else
    if (launchT < 0.35) { bob.play('crouch', 0.1); bob.thrust = BDAY ? 0 : (launchT / 0.35) * 0.5; bob.twirl *= 0.85; }
    else {
      state = 'play';
      B.vy = SOLO ? run.launch : 19;
      bob.kick(-8);
      if (BDAY) {
        // a big bounce off the sofa springs
        bob.play('jump', 0.05); audio.spring(); shake = 0.2; launchFx(0.7);
        particles.emit(B.x, 0, 0, 16, { color: [0xf3d9d2, 0xffffff, 0xe8c8a0], speed: 3.5, up: 1, size: 0.12, life: 0.5, grow: 1, spread: 1.6 });
      } else {
        bob.thrust = 1.3; bob.play('boost', 0.05); B.boostTrail = 0.6;
        audio.boost(); flash(); shake = 0.3;
        particles.emit(0, 0, 0, 30, { color: [0xffffff, 0xffe8f6, 0xdff6ff], speed: 6, up: 0, size: 0.3, life: 0.8, grow: 2 });
      }
      show(ui.hud, true); show($('wallet'), false);
      if (teamEl && !SOLO) { show(teamEl, true); setTeamUi(); }
      camBlendTarget = 1;
    }
  }

  if (SOLO) lvCardStep(dt);
  fcStep();
  if ((state === 'play' || state === 'over') && !roomish()) {
    // steering
    if (state === 'play') {
      if (autopilot && !APX.off) autopilotStep();
      const kd = (keys['ArrowRight'] || keys['KeyD'] ? 1 : 0) - (keys['ArrowLeft'] || keys['KeyA'] ? 1 : 0);
      let want = 0, gripK = 1;
      if (kd) want = kd;
      else if (tilt.active) [want, gripK] = tiltWant(dt);
      else if (autopilot && !APX.off) want = B.steer;
      if (dead > 0) { want = 0; B.dragDX = 0; }
      if (H.st === 'haul') { want = 0; B.dragDX = 0; B.vx = 0; }   // round 21 (Luke: "when the hand grabs dad he shouldnt be able to move the hand around by tilting")
      if (curse.kind === 'mirror') { want = -want; B.dragDX = -B.dragDX; }
      if (stuck > 0) { want *= 0.4; B.dragDX *= 0.4; }   // gum on her shoe
      if (B.dragDX !== 0) {
        B.x += B.dragDX * (SOLO ? Math.min(1.15, me().steer / STEER_MAX) : 1);
        B.vx = THREE.MathUtils.clamp(B.dragDX / dt, -STEER_MAX, STEER_MAX) * 0.5 + B.vx * 0.5;
        B.dragDX = 0;
      } else {
        const mb = SOLO ? me() : null;
        if (bandT > 0) { bandT -= dt; want = 0; gripK = 0.12 / Math.max(0.2, mb ? mb.grip / 10 : 1); }   // just pinged off the side: the band has him for a moment
        B.vx += (want * (mb ? mb.steer : STEER_MAX) - B.vx) * Math.min(1, dt * (mb ? mb.grip : 10) * gripK);
        B.x += B.vx * dt;
      }
      if (shove !== 0 && !hold) { B.x += shove * dt; shove *= Math.exp(-LAUNCH.fade * dt); if (Math.abs(shove) < 0.05) shove = 0; }
      // wrap-around: out one side, in the other
      // round 23 (Luke: "the sides of the phone being like an elastic band you cant see. they bounce you off instead of letting you pass through")
      if (BAND_ON && SOLO && Math.abs(B.x) > wrapW - BAND_IN) {
        const s = Math.sign(B.x); B.x = s * (wrapW - BAND_IN);
        if (dead <= 0 && B.vx * s >= 0) { B.vx = -s * Math.min(8, Math.max(5, Math.abs(B.vx) * 0.8)); shove = 0; bandT = 0.22; audio.thwung(0.75); vibrate(12); (bob as any).flailOut?.(-s, 0.35, 0.6);
          particles.emit(B.x + s * 0.25, B.y + 0.7, 0.3, 7, { color: [0xffffff, 0xf3e9d6], speed: 2.4, size: 0.07, life: 0.35, spread: 0.5 });
          if (++R9.wraps >= 2) secret('round'); }
      }
      else if (B.x > wrapW) { B.x -= wrapW * 2; wrapFx(); if (++R9.wraps >= 2) secret('round'); }
      else if (B.x < -wrapW) { B.x += wrapW * 2; wrapFx(); if (++R9.wraps >= 2) secret('round'); }
    }
    const prevY = B.y;
    justLanded = false;
    const vt = SOLO && B.float <= 0 && dead <= 0 && B.rush <= 0 ? FEEL.tempo : 1;   // round 21: the feel's tempo (same heights, quicker or slower in time)
    if (hold) holdStep(dt);
    else {
      if (B.float > 0) {
        B.float -= dt;
        B.vy = Math.max(B.vy - G * 0.25 * dt, -1.5);
        if (B.float <= 0) { bubble.visible = false; audio.pop(); particles.emit(B.x, B.y + 0.7, 0, 18, { color: [0xff7fc8, 0xffc2e4, 0xffffff], speed: 5, size: 0.1, life: 0.5 }); }
      } else if (dead > 0) { dead += dt; if (DEATH) deathStep(dt); else { B.vy -= G * 1.5 * dt; bob.spin += dt * 7 * (Math.sign(B.vx) || 1); } }
      else { const g = G * (curse.kind === 'floaty' ? 0.55 : 1) * (SOLO && B.vy < 0 && !pound ? me().fall : 1); B.vy -= reachG(g) * dt * vt; }
      B.y += B.vy * dt * vt;
    }

    if (state === 'play' && arena && dead <= 0) {
      if (!arena.done) {
        if (!arena.over && B.y > arena.y + 0.3) { arena.over = true; if (B.rush > 0) B.rush = 0.001; if (H.st !== 'off') handReset(arena.m); }
        if (arena.over && B.vy <= 0 && B.y <= arena.y && B.rush <= 0) { bossBegin(); return; }
      } else if (B.vy < 0 && prevY >= arena.y - 0.02 && B.y <= arena.y) { B.y = arena.y; B.vy = BOUNCE * me().bounce * run.bounce; bob.kick(9); audio.sfx('bounce'); refill(); landT = 0; landTop = arena.y; }
    }
    if (state === 'play') {
      if (B.vy < 0 && B.rush <= 0 && dead <= 0) {
        for (const p of level.platforms) {
          if (p.broken || p.gone) continue;
          const top = p.y + PLAT_H / 2;
          if (prevY >= top - 0.02 && B.y <= top && Math.abs(B.x - p.x) < p.w / 2 + 0.28 + (SOLO && pound ? 0.45 : 0)) { land(p); break; }   // round 17: a belly flop is wide
        }
        // round 9: just past the edge is a fingertip save, not a miss
        if (SOLO && !justLanded && !hold && state === 'play') for (const p of level.platforms) {
          if (p.broken || p.gone) continue;
          const top = p.y + PLAT_H / 2, dx = B.x - p.x;
          if (prevY >= top - 0.02 && B.y <= top && Math.abs(dx) < p.w / 2 + 0.28 + EDGE) { edgeSave(p, Math.sign(dx) || 1); break; }
        }
        // the start cloud is a trampoline until you leave it behind
        if (startCloud.visible && prevY >= run.base - 0.02 && B.y <= run.base && Math.abs(B.x) < 1.6) {
          B.y = run.base; B.vy = BOUNCE + 2; bob.kick(9); audio.boing(0.8); refill(); setTeamUi();
        }
      }
      hazardsAndPowers(dt); if (FB.length || fbDue) fbStep(dt);
      if (SOLO) minis.step(dt, miniEnv);
      if (BDAY) lostThings();
      if (SOLO) { handStep(dt); tvStep(dt); geoStep(dt); r17Step(dt); }
      if (trailT > 0) { trailT -= dt; if (B.vy > 12 && Math.random() < 0.5) particles.emit(B.x + (Math.random() - 0.5) * 0.4, B.y + 0.35, -0.1, 1, { color: SOLO ? me().color : [0xffffff], speed: 0.5, up: -2, size: 0.09, life: 0.32 }); }
      // pennies, dimes and quarters (the magnet pulls them in)
      for (const b of level.bolts) {
        if (!b.alive) continue;
        if (B.magnet > 0) {
          const dx = B.x - b.x, dy = B.y + 0.7 - b.y, d = Math.hypot(dx, dy);
          if (d < (SOLO ? run.magnetR : 5)) { b.vx = 0; b.x += (dx / d) * dt * 14; b.y += (dy / d) * dt * 14; }
        }
        if (dead <= 0 && Math.abs(b.x - B.x) < 0.6 && Math.abs(b.y - (B.y + 0.6)) < 0.8) {
          b.alive = false; pickCoin(b);
        }
      }
      // couch finds
      for (const f of level.finds) {
        if (dead > 0 || !f.alive || Math.abs(f.x - B.x) > 0.7 || Math.abs(f.y - (B.y + 0.7)) > 0.9) continue;
        f.alive = false;
        runFinds.push(f.def.id); sendToHouse(f.def.id); book.see(f.def.id); if (f.def.id === 'key') keySync();
        if (SOLO && f.def.id === 'remote') { goal('remote', 1, REMOTE_M); keySync(); }
        if (SOLO) { goal('find', 1, f.y * METERS); if (meta.askCount(f.def.id)) { askDone = true; setTimeout(() => toast('Dad will be pleased.', "Dad's ask: done!", 2600), 1600); } }
        if (SPECIAL.includes(f.def.id)) { level.have.add(f.def.id); tapeMarks(); }
        audio.magic(); vibrate(25);
        pop('FOUND: ' + f.def.name.toUpperCase(), 'find', toScreen(f.x, f.y + 1));
        particles.emit(f.x, f.y, 0, 18, { color: [0xffe0a0, 0xffffff, 0xc8b4ff], speed: 4, size: 0.09, life: 0.6 });
      }
      maxY = Math.max(maxY, B.y);
      const m = Math.floor(maxY * METERS);
      if (SOLO && run.startM <= FLOORS[9].m && m >= FLOORS[9].m && goals[9] < FLOORS[9].need && m - FLOORS[9].m > goals[9]) goalSet(9, Math.min(m, FLOORS[10].m) - FLOORS[9].m);
      if (SOLO && m >= END_M && !outro && state === 'play') { goal('out', 1, END_M - 1); startOutro(); }
      if (SOLO && levelDoneT > 0 && state === 'play' && !outro && (levelDoneT -= dt) <= 0) { levelDoneT = 0; levelWon = LV; startOutro(); }
      if (SOLO && state === 'play') twistStep(dt, m);
      if (SOLO) floodStep(dt, m);
      if (SOLO && m >= restNext && m < END_M - 150) { restNext += REST_EVERY; pitDue = true; pitFloor = zoneAt(m).index; }
      if (SOLO) {
        if (R9.bestAt && !R9.passed && m > R9.bestAt) newBest();
        bestChip(m);
        if (!R9.skintDone && m >= run.startM + 100) { R9.skintDone = true; if (R9.coinless) secret('skint'); }
        sightsStep();
      }
      if (m >= nextMilestone) { bumpEl(ui.height); audio.milestone(); pop(`${nextMilestone} m!`, 'milestone', { x: VW() / 2, y: window.innerHeight * 0.25 }); nextMilestone += 100; }
      if (B.y < camY - halfH - 1.2) { if (SOLO && cp) { audio.scream(meId()); cpFall(); } else if (SOLO && run.catches > 0) catchFall(); else if (FALL_HOME) startSpit(); else gameOver(); }   // Luke 2026-12-06: "half the fun or more is going back to the couch and the funny banter": a fall goes back to the living room again, the family talk, then the last-run ticket there (?stayin = round 23's stay-in-the-climb)   // round 23 (Luke: "when you die maybe we should stay in game. it'll say AGAIN, HOME, SHARE"): the fall ends here; HOME is the tumble back to the living room
      // air pose
      bob.idle = false;
      (bob as any).hang = BDAY && B.rush > 0 && H.st !== 'haul' ? 1 : 0;
      if (B.rush > 0) bob.play(BDAY ? 'jump' : 'boost', 0.1); else if (bob.busy('flip')) { /* let the somersault finish */ } else if (B.vy < -3) bob.play('fall', 0.2); else if (B.vy > 1 && bob.pose !== 'boost') bob.play('jump', 0.12);
      // round 21 (Luke: on the desktop "his bounce looks better like he's straight up or leaning forward slightly and on phone he
      // looks like he's leaning back"). Same code and same camera on both; the difference was the steering. A key held is full
      // speed at once, so he leans a good 17 degrees into the way he is going and turns his head that way. A phone leaned 5
      // degrees is only a sixth of that speed, so he stayed bolt upright, chest to the camera. Now on tilt the lean of his body
      // follows the lean of the phone (full by about 6.5 degrees), whatever speed that works out to.
      let lv = B.vx;
      if (SOLO && tilt.active && dead <= 0 && H.st !== 'haul' && tilt.calib <= 0) { const g = tiltS.g, k = Math.min(1, Math.max(0, (Math.abs(g) - 1.5) / 5)) * STEER_MAX; if (Math.abs(lv) < k) lv = Math.sign(g) * k; }
      leanV += (lv - leanV) * Math.min(1, dt * 12);
      bob.lean = THREE.MathUtils.clamp(leanV / STEER_MAX, -1, 1);
      bob.twirl += (leanV * 0.06 - bob.twirl) * Math.min(1, dt * 8);
    } else {
      // game over: tumble away
      overT += dt;
      bob.spin += dt * 5;
      bob.play('fall', 0.2);
    }
    if (B.spinV) { bob.spin += B.spinV * dt; if (bob.spin >= Math.PI * 2) { bob.spin = 0; B.spinV = 0; } }
    camTargetY = Math.max(camTargetY, B.y + 2.6);
    if (arena && !arena.done) camTargetY = Math.min(camTargetY, arena.y + halfH - BOSS_FLOOR);   // the camera stops at the boss's cushion
  }

  if (state === 'dive') {
    diveT += dt;
    const t = Math.min(1, diveT / DIVE_TIME);
    const u = t + 0.75 * Math.sin(2 * Math.PI * t) / (2 * Math.PI); // fast at the ends, slow-mo in the middle
    const e = THREE.MathUtils.clamp(u, 0, 1);
    const ease = e * e * (3 - 2 * e);
    B.x = THREE.MathUtils.lerp(dive.x0, 0, ease);
    B.y = dive.y0 + DIVE_RISE * ease;
    B.z = Math.sin(Math.PI * t) * 7.0;
    B.vx = 0;
    bob.idle = false;
    if (BDAY) bob.play('jump', 0.1); else { bob.play('boost', 0.1); bob.thrust = 1.1; }
    bob.twirl = t * Math.PI * 4;
    bob.spin = Math.sin(Math.PI * t) * -0.25;
    fovKick = Math.sin(Math.PI * t) * 12;
    if (BDAY) {
      // lifted on warm air from far below: dust and old pennies swirl up around her
      if (Math.random() < 0.75) { const a = time * 9, r = 0.7 + Math.random() * 0.5; particles.emit(B.x + Math.cos(a) * r, B.y + Math.random() * 1.4 - 0.4, B.z + Math.sin(a) * r, 1, { color: [0xffd9a0, 0xfff3d0, 0xe08a4f, 0xffffff], speed: 0.8, up: 4, size: 0.085, life: 0.7, grow: 0.3 }); }
    } else if (Math.random() < 0.6) particles.emit(B.x, B.y, B.z, 2, { color: [0xff7a1a, 0xffd23f, 0xff4fa3, 0x2fd4ff], speed: 1.6, up: -3, size: 0.09, life: 0.5, grow: 0.6 });
    for (const b of level.bolts) {
      if (b.alive && b.y < B.y + 2) { b.alive = false; pickCoin(b); }
    }
    maxY = Math.max(maxY, B.y);
    camTargetY = Math.max(camTargetY, B.y + 2.6);
    if (t >= 1) {
      state = 'play'; B.z = 0; B.vy = 11; refill(); setTeamUi(); bob.spin = 0; bob.twirl = 0; fovKick = 0; safeSeat(11);
      bob.kick(-5);
      shake = 0.2;
    }
  }

  // rocket trail
  if (B.boostTrail > 0) {
    B.boostTrail -= dt;
    bob.thrust = Math.max(bob.thrust, 0.8);
    particles.emit(B.x, B.y - 0.1, B.z, 2, { color: isMila() ? [0xff5fb8, 0xffc2e4, 0xffffff] : isKeira() ? [0xb36bff, 0xffd23f, 0x9ff3ff] : [0xff7a1a, 0xffd23f, 0xffffff], speed: 1.2, up: -4, size: isKeira() ? 0.07 : 0.14, life: 0.35, grow: 0.5 });
  }
  if (boltComboT > 0) { boltComboT -= dt; if (boltComboT <= 0) boltCombo = 0; }

  // the start cloud drifts away once the run is underway
  if (state === 'play' && startCloud.visible && camY > run.base + 9) {
    startCloud.position.y -= dt * 3;
    if (startCloud.position.y < camY - halfH - 6) startCloud.visible = false;
  }

  level.target.x = B.x; level.target.y = B.y; level.target.flame = Math.max(0, level.target.flame - dt);
  level.view.x = camera.position.x; level.view.y = camera.position.y; level.view.d = camera.position.z;
  level.update(dt, time);
  // spawn pop-in for the intro platforms
  for (const p of level.platforms) {
    const born = (p as any).born;
    if (born !== undefined) {
      const a = born + dt; (p as any).born = a;
      const t = THREE.MathUtils.clamp(a / 0.35, 0, 1);
      const s = t <= 0 ? 0.001 : 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2); // ease out back
      p.group.scale.setScalar(Math.max(0.001, s));
      if (t >= 1) { delete (p as any).born; p.group.scale.setScalar(1); }
    }
  }
  for (const b of level.bolts) if (b.m.scale.x < 1) b.m.scale.setScalar(Math.min(1, b.m.scale.x + dt * 2.5));

  if (state === 'play' || state === 'dive') {
    level.fill(camY + halfH + 14);
    level.cull(camY - halfH - 3);
    if (arena) bossClear();
  }

  bob.update(dt);
  if (BDAY && (state === 'title' || state === 'skins' || state === 'jumpin' || roomish())) {
    for (const [i, k] of kids.entries()) { if (k !== bob) k.update(dt); if (i < 2 && !(jump && jump.who === i) && !(outro && outro.who === i) && !(SP.on && SP.who === i) && !(k as any).sat14) k.root.position.set(TITLE_X[i], B.y + TITLE_Y[i] + (hop[i]?.y ?? 0), TITLE_Z[i] + (titleZ[i] ?? 0) * (SOLO ? 0.5 : 1)); }
    pug.update(dt); pug.root.position.set(PUG_TITLE.x, B.y + PUG_TITLE.y, PUG_TITLE.z);
  } else {
    // Landing: she stays folded on the cushion for a few hundredths of a second, then
    // springs up to where the simulation already is. Only what is drawn lags; the physics doesn't.
    landT += dt;
    let dy = 0;
    if (state === 'play' && landT < 0.5 && B.y > landTop) {
      const HOLD = 0.055;
      if (landT < HOLD) { dy = landTop - 0.05 * (landT / HOLD) - B.y; landD = -dy; }
      else dy = -landD * Math.exp(-(landT - HOLD) * 15);
    }
    if (pit) { (bob as any).airVy = null; } else {   // round 14: sitting out a pit stop, he stays where he sat
    bob.root.position.set(B.x, B.y + dy, B.z);
    if (SOLO) backlight(B.y + dy);
    (bob as any).airVy = state === 'play' ? (hold?.kind === 'comb' ? 11 : hold ? -2 : landT < 0.055 ? 0 : B.vy) : state === 'dive' && BDAY ? 13 : null; }
  }
  if (BDAY) updateRide(dt);
  if (SOLO) { pillowStep(dt); askStep(); stageStep(dt); }
  if (BDAY) {
    updateCompanions(dt);
    if (bubble.visible) {
      bubble.position.set(B.x, B.y + 0.75, B.z);
      bubble.scale.setScalar(Math.min(1, bubble.scale.x + dt * 5) * (1 + Math.sin(time * 12) * 0.03));
    }
    if (zzzT > 0) {
      zzzT -= dt;
      if (Math.floor(zzzT * 5) !== Math.floor((zzzT + dt) * 5)) pop('z', 'zzz', toScreen(B.x + 0.3 + Math.random() * 0.3, B.y + 0.8));
    }
    if (spellT > 0) {
      spellT -= dt;
      const t = 1 - spellT / 0.2;
      spellRing.position.set(B.x, B.y + 0.7, 0.1);
      spellRing.scale.setScalar(kickR * (0.7 + 0.3 * (1 - (1 - t) * (1 - t))));   // snaps out to exactly the kick's reach
      (spellRing.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.75;
      spellRing.rotation.z += dt * 3;
    } else (spellRing.material as THREE.MeshBasicMaterial).opacity = 0;
  }
  if (BDAY && (state === 'play' || state === 'dive' || state === 'over')) updateGaze(dt);
  if (state === 'play' || state === 'dive') bob.root.visible = !(B.hurt > 0 && Math.floor(time * 20) % 2 === 0);
  particles.update(dt);
}

// ---------------------------------------------------------------- THE BOSS FIGHT (src/boss.ts is the boss; this is Dad)
// Luke 2026-12-05: "every 1000 meters you reach a new Hassle ... one big platform stretching the full distance of the
// screen ... you lose your bounce and youre just running along the screen either left or right with tilt or arrow keys.
// tap is now jump and whatever weapon you have you can use ... if you die start over, if you win a celebration and keep
// going. now you start at that level until you exit the game." One boss so far, at 1000 m. ?boss goes straight to it.
// Claude's reading of the tap: on the ground a tap jumps; in the air a tap is his kick (or the football).
// Luke 2026-12-05: "also do another boss for 2000 meters ... the first boss earns you the kick". Two bosses: the list at 1000 m,
// the big cheese at 2000 m. ?boss is the first, ?boss=2 the second (he has the kick there). ?bossm=40 puts them at 40 m and 80 m.
// Luke 2026-12-05 (the levels): one climb is one level with ONE final boss at the top of it (levels.ts). ?level=2 is level 2 on its own;
// ?boss=2 still means "straight to the second boss", which is now level 2's. Without a link it is the furthest level that is open.
const BOSS_MARKS = params.has('bossm') ? [Math.max(20, Number(params.get('bossm')) || 40)] : [LVL.LEVEL_M];
const LEVEL_LINK = SOLO && (params.has('level') || params.get('boss') === '2');
/** the level picked on the Levels page, kept for next time (only ever one that is open) */
function levelPicked() { const n = Number(meta.levelPick()) || 0, far = LVL.furthest(meta.bossDone()); return n >= 1 && n <= far ? n : far; }
function levelPickStore(n: number) { meta.levelPickSet(n); }
let LV = LVL.levelDef(!SOLO ? 1 : params.has('level') ? Number(params.get('level')) : params.get('boss') === '2' ? 2 : levelPicked());
if (!LV.ready) LV = LVL.levelDef(1);
/** this level's kit: everything that belongs to one level (src/levelkit.ts). Never test LV.n for level things: add them to the kit */
function LK() { return kit(SOLO ? LV.n : 1); }
// ---- the level's flood (level 2: the fondue flood, src/flood.ts). Rises from the bottom, waits just under the screen if Dad is
// well ahead, and ends the climb when it reaches him
const flood = SOLO ? new Flood(scene) : null, FL = { said: false, close: 0, blub: 0, go: false, glow: null as HTMLDivElement | null }; (window as any).__fl = flood; (window as any).__flood = () => flood && { top: flood.top, on: flood.on, by: B.y, camY, halfH, base: run.base, state, dead, hurt: lastHurt, go: FL.go };
function floodReset() {
  const F = LK().flood; FL.said = false; FL.close = 0; FL.blub = 0; FL.go = false;
  flood?.reset(run.base - 9, !!F && !BOSS_LINK && !params.has('noflood'));
}
function floodStep(dt: number, m: number) {
  const F = LK().flood; if (!flood || !flood.on || !F) return;
  flood.g.visible = !inRoom;
  const u = THREE.MathUtils.clamp(m / LVL.LEVEL_M, 0, 1), rate = state === 'play' && dead <= 0 && !outro ? F.slow + (F.fast - F.slow) * u : 0;
  // it waits until he is up and bouncing in the climb proper (not dropping in, not on the start seat)
  if (!FL.go && state === 'play' && dead <= 0 && B.y > run.base + 12 && B.y < run.base + 400) FL.go = true;
  const top = flood.step(dt, FL.go ? rate : 0, FL.go ? camY - halfH + 0.9 : -1e9, arena ? arena.y - 2.6 : 1e9, time);
  // a warm glow up the bottom of the screen the closer it gets, so it is never a surprise
  if (!FL.glow) { FL.glow = document.createElement('div'); FL.glow.id = 'floodGlow'; FL.glow.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:22vh;pointer-events:none;z-index:4;opacity:0;background:linear-gradient(transparent,rgba(255,176,40,.32) 55%,rgba(255,120,20,.62));transition:opacity .25s'; document.body.appendChild(FL.glow); }
  FL.glow.style.opacity = !inRoom && FL.go && state === 'play' ? String(THREE.MathUtils.clamp(0.35 + (top - (camY - halfH)) / 4, 0, 1).toFixed(2)) : '0';
  if (!FL.go) return;
  if (state !== 'play' || inRoom) return;
  if (!FL.said && FL.go) { FL.said = true; pop('THE FONDUE IS RISING!', 'zone twist', { x: VW() / 2, y: window.innerHeight * 0.38 }); audio.blub(1); if (meId() === 'dad') heroSay(F.startLines[Math.floor(Math.random() * F.startLines.length)], 2.8); }
  // close behind him: a line now and then, and the screen edge goes warm
  const gap = B.y - flood.at(B.x, time);
  FL.close -= dt; if (gap < 2.4 && FL.close <= 0 && dead <= 0 && meId() === 'dad' && HS.t <= 0) { FL.close = 7; heroSay(F.closeLines[Math.floor(Math.random() * F.closeLines.length)], 2); }
  FL.blub -= dt; if (FL.blub <= 0 && top > camY - halfH - 1) { FL.blub = 0.55 + Math.random() * 0.6; audio.blub(THREE.MathUtils.clamp(1 - gap / 8, 0.25, 1)); }
  if (Math.random() < dt * 5) particles.emit((Math.random() * 2 - 1) * 4, top + 0.05, 1.2, 1, { color: [0xfff1a6, 0xffd34a], speed: 1.2, up: 2.2, size: 0.12, life: 0.45, g: 4 });   // plops
  if (Math.random() < dt * 3) particles.emit((Math.random() * 2 - 1) * 4, top + 0.3, 1.0, 1, { color: 0xffffff, speed: 0.4, up: 1.4, size: 0.18, life: 1.2, g: -0.6 });   // steam
  if (gap < 0.1 && dead <= 0 && !DBG_GOD) { audio.sizzle(); killedBy({ kind: 'fondue', x: B.x - 0.01, y: B.y } as unknown as Hazard); B.vy = 9; }
}
/** the next thing up this level (a mini boss or the boss), for levels without level 1's floor names */
function levelStop(m: number): { m: number; from: number; name: string } | null {
  const at = [...LVL.MINI_M, LVL.LEVEL_M], names = [...LV.minis, LV.bossName];
  for (let i = 0; i < at.length; i++) if (m < at[i] && names[i]) return { m: at[i], from: i ? at[i - 1] : 0, name: names[i] };
  return null;
}
if (SOLO && params.has('level')) { const miss = missing(LV.n); if (miss.length) console.warn(`Level ${LV.n} still borrows: ${miss.join(', ')}`); }
let levelDoneT = 0;
/** his kick is the prize for the first boss: before that a tap in a climb does nothing */
function kickOwned() { return true; }   // Luke 2026-12-06 (v1 answers): "KICK FROM THE START (tap)". Was: only after the first boss   // ?bossm=60 puts it at 60 m, for trying the walk up to it
const BOSS_LINK = SOLO && params.has('boss');
const BOSS_RUN = 6.2, BOSS_JUMP = 12, BOSS_FLOOR = 2.9;   // run speed, jump speed (about 3.1 high), how far the cushion sits above the bottom of the screen
// Luke 2026-12-05 (later): "the jump feels terrible and floaty ... i wish we just had a physics framework in place that things follow so consistency
// runs through the game with things like falling and jumping". So Dad falls under the SAME gravity here as in the climb (G), up and down, and
// the jump is a short hop (12: about 2.25 high, 0.75 s) because a tap on the ground is now a jump AND a kick in one (see bossTap).
const BOSS_G_UP = G, BOSS_G_DOWN = G;
const STAND_TIP = +(params.get('standtip') ?? 0.04);   // Luke 2026-12-05 ("when he stops he's tilted"): stood still on straight legs he needs next to no forward pitch, whichever way he is turned   // Luke 2026-12-05 asked for a snappier jump and a quicker fall; 46 and 66 was "way worse" and left no time to kick in the air. This is 0.81 s in the air (the first build was 0.9 s at 32 both ways)
let bossCp = params.has('bossm') ? 0 : LVL.beatenList(meta.bossDone()).length ? LVL.LEVEL_M : 0;                        // the last boss beaten since the game was opened: climbs start there (not saved: gone when the game is closed)
const bossBeat = new Set<number>();
let arena: null | { m: number; y: number; g: THREE.Group; seat: boolean; over: boolean; done: boolean } = null;
let BOSS: BossFight | CheeseFight | DonFight | null = null; const bossSeen = new Set<number>();
const BF = { ground: true, hurt: 0, runT: 0, end: '' as '' | 'win' | 'lose', cheer: false, legs: { Hips: [0, 0, 0], UpperLeg_L: [0, 0, 0], UpperLeg_R: [0, 0, 0], LowerLeg_L: [0, 0, 0], LowerLeg_R: [0, 0, 0], Spine: [0.1, 0, 0] } as Record<string, [number, number, number]>, stand: { Hips: [0, 0, 0], UpperLeg_L: [-0.04, 0, 0], UpperLeg_R: [-0.04, 0, 0], LowerLeg_L: [0.06, 0, 0], LowerLeg_R: [0.06, 0, 0], Spine: [0.04, 0, 0] } as Record<string, [number, number, number]> };
function bossOff() {
  if (BOSS) { BOSS.dispose(); BOSS = null; (bob as CastHero).ov = null; (bob as CastHero).tip = 0; }
  if (arena) { scene.remove(arena.g); arena = null; }
  document.body.classList.remove('bossing'); audio.stopBoss();
}
/** a climb is starting: is there a boss up ahead? */
function bossArm() {
  bossOff();
  if (SOLO && ui.hint) ui.hint.textContent = kickOwned() ? 'Drag to steer · Tap to kick' : 'Drag to steer';
  if (!SOLO || dailyRun) return;
  const m = BOSS_MARKS.find((k) => k > run.startM && true);
  if (m === undefined) return;
  const y = m / METERS; arena = { m, y, g: makeArena(y, wrapW), seat: false, over: false, done: false }; scene.add(arena.g);
}
/** nothing but the one long cushion round the boss: the couch's own seats, hassles and pennies are cleared away above it,
 *  and there is always a plain seat just under it to come up from */
function bossClear() {
  const a = arena; if (!a) return;
  if (a.done) {
    if (camY - halfH - 5 > a.y) {   // that one is behind him: the next boss up the couch, if there is one, is armed for this same climb
      scene.remove(a.g); arena = null;
      const m = BOSS_MARKS.find((k) => k > a.m); if (m !== undefined) { const y = m / METERS; arena = { m, y, g: makeArena(y, wrapW), seat: false, over: false, done: false }; scene.add(arena.g); }
    }
    return;
  }
  if (level.topY < a.y - 8) return;
  const lo = a.y - 1.7, hi = a.y + 14;
  const kill = <T extends { y: number }>(list: T[], obj: (o: T) => THREE.Object3D, from = lo) => { for (let i = list.length - 1; i >= 0; i--) { const o = list[i]; if (o.y > from && o.y < hi) { level.scene.remove(obj(o)); list.splice(i, 1); } } };
  kill(level.platforms, (p) => p.group); kill(level.hazards, (h) => h.m, a.y - 6); kill(level.bolts, (b) => b.m); kill(level.powers, (p) => p.m); kill(level.combs, (c) => c.m, a.y - 6); kill(level.keys, (k) => k.m);
  for (let i = level.finds.length - 1; i >= 0; i--) { const o = level.finds[i]; if (o.y > lo && o.y < hi) { if (o.def.id === level.sureId) { o.y = hi + 1.2; o.m.position.y = o.y; } else { level.scene.remove(o.m); level.finds.splice(i, 1); } } }   // the one sure find (his remote) waits just past the boss
  if (!a.seat && level.topY > a.y) {
    a.seat = true;
    if (!level.platforms.some((p) => p.y > a.y - 3.3 && p.y <= lo && (p.type === 'normal' || p.type === 'spring') && p.fade === undefined && !p.drift)) level.add('normal', 0, a.y - 2.3, 2.4);
  }
}
/** he has come down onto the long cushion: the bounce is gone and the boss is on its way */
function bossBegin() {
  const a = arena!, h = bob as CastHero;
  B.y = a.y; B.vy = 0; B.vx = 0; shove = 0; hold = null; pound = false; h.tuck = 0; kickT = 0; kickCD = 0.25; B.rush = 0; B.magnet = 0; B.float = 0; B.hurt = 0; stuck = 0; gum = false; puffT = 0; curse.kind = ''; curse.t = 0;
  stopRide(); tvOff(); handReset(a.m); geoOff(); hatOff(); fbClear(); bubble.visible = false; stormOff();
  pitDue = false; if (restNext <= a.m + 20) restNext = a.m + REST_EVERY;   // no nap straight after a boss
  bob.spin = 0; B.spinV = 0; h.settle?.(); h.play('idle', 0.1); bob.kick(8);
  BF.ground = true; BF.hurt = 0; BF.end = ''; BF.cheer = false; BF.runT = 0;
  audio.flump(); shake = Math.max(shake, 0.35); vibrate(40);
  particles.emit(B.x, a.y + 0.05, 0.3, 16, { color: [0xd9c3a0, 0xf2e6cf, 0xffffff], speed: 2.4, up: 1.2, size: 0.12, life: 0.6, grow: 0.8, spread: 1.2 });
  document.body.classList.add('bossing'); show(ui.hint, false); if (teachEl) show(teachEl, false);
  camTargetY = a.y + halfH - BOSS_FLOOR;
  const bi = LV.n - 1;
  BOSS = new (LV.boss === 'cheese' ? (params.has('oldcheese') ? CheeseFight : DonFight) : BossFight)({   // level 2: Chad Cheddar then Don Camembert (Luke 2026-12-08); ?oldcheese = the old Big Cheese
    kick: kickOwned(),
    scene, audio, pops: ui.pops, emit: (x, y, z, n, o) => particles.emit(x, y, z, n, o), toScreen,
    shake: (k) => { shake = Math.max(shake, k); }, vibrate, hitStop: (t) => { hitStop = Math.max(hitStop, t); },
    floorY: a.y, halfW: () => playHalfW, say: (text, secs = 2, who = -1) => heroSay(text, secs, 0, who),
    mug: faces[heroIdx()] ?? '', name: me().name.toUpperCase(), short: bossSeen.has(bi),
    dadHurt: (dir) => {
      const f = BOSS; if (!f || f.phase !== 'fight' || BF.hurt > 0) return;
      BF.hurt = 1.3; BF.ground = false; B.vx = dir * 6.5; B.vy = 8.5; kickT = 0; h.flailOut?.(dir, 0.4, 0.6);
      particles.emit(B.x, B.y + 0.8, 0.3, 12, { color: [0xffe14a, 0xffffff, 0xe0352f], speed: 5, size: 0.1, life: 0.45 });
      f.dadWasHit(); if ((f.phase as string) === 'lose') { B.vy = 14; B.vx = dir * 3; }
    },
    reward: (n) => { buttonGot(n, B.x, B.y + 1.8); },
    end: (won) => { BF.end = won ? 'win' : 'lose'; },
  });
  bossSeen.add(bi);
}
/** a tap in the boss fight. true = it is his weapon's turn (he is in the air) */
function bossTap(): boolean {
  const f = BOSS!; if (f.tap()) return false;
  if (BF.hurt > 0.9) return false;
  if (BF.ground) {
    BF.ground = false; B.vy = BOSS_JUMP; bob.kick(-7); audio.sfx('dadJump'); vibrate(8);
    particles.emit(B.x, B.y + 0.05, 0.3, 6, { color: [0xd9c3a0, 0xf2e6cf], speed: 1.6, up: 0.6, size: 0.09, life: 0.35, spread: 0.6 });
    return false;   // Luke 2026-12-05: first "it's hard because you have to jump before you can kick" (one tap did both), then "i think i liked it better when he had to jump before the kick": so a tap on the ground is the hop, a tap in the air is the kick
  }
  return true;
}
function bossStep(dt: number) {
  const f = BOSS!, a = arena!, h = bob as CastHero, F = a.y, W = playHalfW - 0.15, lost = f.phase === 'lose' || f.phase === 'done' && BF.end === 'lose';
  if (tilt.calib > 0) tilt.calib -= dt;
  // left and right
  const kd = (keys['ArrowRight'] || keys['KeyD'] ? 1 : 0) - (keys['ArrowLeft'] || keys['KeyA'] ? 1 : 0);
  let want = 0, gripK = 1;
  if (kd) want = kd; else if (tilt.active) [want, gripK] = tiltWant(dt);
  if (lost || BF.hurt > 0.95) { want = 0; B.dragDX = 0; gripK = 0.15; }
  if (B.dragDX !== 0) { B.x += B.dragDX; B.vx = THREE.MathUtils.clamp(B.dragDX / Math.max(dt, 1e-4), -BOSS_RUN, BOSS_RUN) * 0.5 + B.vx * 0.5; B.dragDX = 0; }
  else { B.vx += (want * BOSS_RUN - B.vx) * Math.min(1, dt * (BF.ground ? 16 : 10) * gripK); B.x += B.vx * dt; }
  if (!lost && Math.abs(B.x) > W) { B.x = Math.sign(B.x) * W; B.vx = 0; }
  if (Math.abs(B.vx) > 0.5) cartDir = Math.sign(B.vx);
  // up and down: no bounce here, only the jump
  const prevY = B.y;
  if (f.pullV && !lost) B.x = THREE.MathUtils.clamp(B.x + f.pullV * dt, -W, W);
  if (!BF.ground || lost) { B.vy -= (lost ? G : B.vy > 0 ? BOSS_G_UP : BOSS_G_DOWN) * dt; B.y += B.vy * dt; }
  if (lost) bob.spin += dt * 8 * (Math.sign(B.vx) || 1);
  else if (!BF.ground && B.vy < 0 && f.stomp(B.x, prevY, B.y)) { B.y = Math.max(B.y, F + 0.3); B.vy = 12.5; refill(); bob.kick(9); audio.stomp(); }
  else if (!BF.ground && B.vy <= 0 && B.y <= F) {
    B.y = F; B.vy = 0; BF.ground = true; bob.kick(6); audio.sfx('bounce', 0.5, 0.7);
    particles.emit(B.x, F + 0.05, 0.3, 5, { color: [0xd9c3a0, 0xf2e6cf], speed: 1.4, up: 0.5, size: 0.08, life: 0.3, spread: 0.6 });
  }
  if (BF.hurt > 0) BF.hurt -= dt;
  // his kick, his football, and coming down on its head
  if (kickT > 0) {
    if (kickHits === 0) {
      const fx = kickFoot ? B.x + kickFoot.x : B.x, fy = kickFoot ? B.y + kickFoot.y : B.y + 0.7, r = kickFoot ? kickR + 0.12 : kickR * 0.6;
      const hit = f.strike(fx, fy, r, cartDir);
      if (hit) { kickHits++; audio.sfx('kickHit'); if (hit === 'boss') { B.vy = Math.max(B.vy, 5); B.vx = -cartDir * 3; } }
    }
    kickT -= dt;
  }
  if (kickCD > 0) kickCD = Math.max(0, kickCD - dt);
  if (FB.length || fbDue) { fbStep(dt); for (let i = FB.length - 1; i >= 0; i--) { const b = FB[i]; if (f.strike(b.x, b.y, 0.3, Math.sign(b.vx) || 1)) { audio.sfx('kickHit'); scene.remove(b.m); FB.splice(i, 1); } } }
  f.update(dt, { x: B.x, y: B.y, safe: BF.hurt > 0 });
  // how he looks: stood, running, or in the air
  if (!lost) {
    const moving = BF.ground && Math.abs(B.vx) > 0.25;   // a small tilt of the phone moves him slowly: that is still a run, not a slide stood up straight
    if (f.beaten && !BF.cheer) { BF.cheer = true; h.play('cheer', 0.1); bob.kick(-9); }
    if (BF.ground) {
      if (!(f.beaten && h.busy('cheer'))) h.play('idle', 0.12);
      if (moving) {
        BF.runT += dt * (5 + Math.abs(B.vx) * 1.6); const p = BF.runT, L = BF.legs;
        L.UpperLeg_L[0] = -0.2 - Math.sin(p) * 0.85; L.UpperLeg_R[0] = -0.2 + Math.sin(p) * 0.85;
        L.LowerLeg_L[0] = 0.3 + Math.max(0, Math.cos(p)) * 1.0; L.LowerLeg_R[0] = 0.3 + Math.max(0, -Math.cos(p)) * 1.0;
        // Luke 2026-12-06: arms like a real runner. The pop hand (right) keeps its elbow bent and the can level, with a small
        // pump; the free (left) arm swings against the right leg
        const A = (window as any).__runArm ?? RUN_ARM;
        L.UpperArm_R = [A[0] + Math.sin(p) * A[1], 0, A[2]]; L.LowerArm_R = [A[3], 0, 0]; L.Hand_R = [A[4], 0, 0];
        L.UpperArm_L = [A[5] - Math.sin(p) * A[6], 0, A[7]]; L.LowerArm_L = [A[8] - Math.max(0, -Math.sin(p)) * A[9], 0, 0];
        h.ov = L; h.ovW = 1;
        if (Math.floor(p / Math.PI) !== Math.floor((p - dt * 12) / Math.PI) && Math.random() < 0.5) particles.emit(B.x - cartDir * 0.2, F + 0.04, 0.3, 1, { color: [0xd9c3a0, 0xf2e6cf], speed: 0.6, up: 0.5, size: 0.07, life: 0.3 });
      } else { h.ov = BF.stand; h.ovW = 1; }   // Luke 2026-12-05 ("he looks like he's sitting on the couch"): stood still in a boss fight his legs are straight under him, not the easy slouch
      (bob as any).airVy = null;
    } else { h.ov = null; if (!h.moveK) bob.play(B.vy > 1 ? 'jump' : 'fall', 0.1); (bob as any).airVy = B.vy; }
    bob.idle = false; { const want = BF.ground ? 0 : cartDir * Math.max(0.38, Math.min(0.85, Math.abs(B.vx) / BOSS_RUN)); bob.lean += (want - bob.lean) * Math.min(1, dt * 14); }   // Luke 2026-12-05 ("he's back to jumping leaned back"): in the air he always leans into the way he faces, as much as in a climb, however slowly he is moving   // on the ground he is turned side on, and the climb's sideways lean would tip him over backwards
    const face = moving ? cartDir * (0.75 + 0.45 * Math.min(1, Math.abs(B.vx) / 3)) : BF.ground ? THREE.MathUtils.clamp((f.x - B.x) * 0.4, -0.5, 0.5) : cartDir * 0.35;
    bob.twirl += (face - bob.twirl) * Math.min(1, dt * 12);
    // side on, his easy slouch reads as falling over backwards: he is tipped forward the way he faces, more when he runs
    const picD = !!(bob as any).nodes?.Dad_pic;   // Luke 2026-12-06 ("leaning forward when running and fighting the boss"): the picture Dad stands straight, so he runs and jumps upright too
    h.tip += ((BF.ground ? (moving ? (picD ? STAND_TIP : 0.08 + Math.abs(bob.twirl) * 0.16) : STAND_TIP) : (picD ? STAND_TIP : 0.1)) - h.tip) * Math.min(1, dt * 12); if (Math.abs(h.tip) < 0.004) h.tip = 0;
  } else { h.tip = 0; h.ov = null; bob.play('fall', 0.1); (bob as any).airVy = B.vy; }
  camTargetY = F + halfH - BOSS_FLOOR;
  level.target.x = B.x; level.target.y = B.y; level.view.x = camera.position.x; level.view.y = camera.position.y; level.view.d = camera.position.z;
  level.update(dt, time);
  bob.update(dt);
  bob.root.position.set(B.x, B.y, B.z); backlight(B.y);
  if (BF.ground && !lost && (bob as any).contact) CONTACT.boss = (bob as CastHero).contact('feet', F + FEET_SINK);   // contact rule: his soles sit on the floor whatever his legs are doing
  bob.root.visible = !(BF.hurt > 0 && !lost && Math.floor(time * 20) % 2 === 0);
  particles.update(dt);
  if (BF.end === 'win') bossWon(); else if (BF.end === 'lose' && B.y < camY - halfH - 1.5) bossLost();
}
/** all ten ticked off: the bounce comes back, the couch's seats go on up from here, and climbs start here from now on */
function bossWon() {
  const a = arena!, h = bob as CastHero;
  bossBeat.add(a.m); bossCp = Math.max(bossCp, a.m); if (!params.has('bossm')) { meta.bossSet(LV.n * LVL.LEVEL_M); LVL.setBeaten(LV.n); const nx = LVL.levelDef(LV.n + 1); if (!LEVEL_LINK && nx.n > LV.n && nx.ready) levelPickStore(nx.n); } liftSel = -1; BF.end = ''; a.done = true; levelDoneT = 0.8;   // the level is beaten: up he goes, and out into the living room
  BOSS!.dispose(); BOSS = null; document.body.classList.remove('bossing');
  h.ov = null; h.tip = 0; bob.twirl = 0; bob.root.visible = true;
  if (SOLO && !params.has('oldwin')) { napStart(a.y); handReset(a.m); tiltRecenter(); return; }
  level.fill(a.y + 40);
  const above = level.platforms.filter((p) => p.y > a.y + 13.9).sort((p, q) => p.y - q.y)[0], top = (above?.y ?? a.y + 16) - 1.7;
  for (let y = a.y + 2.9, i = 0; y < top; y += 2.8, i++) { const p = level.add('normal', (i % 2 ? 1 : -1) * Math.min(1.5, playHalfW - 1.4), y, 2.1); p.group.scale.setScalar(0.001); (p as any).born = -0.08 * i; }
  B.y = a.y; B.vy = 21; BF.ground = false; bob.play('jump', 0.05); bob.kick(-9); audio.spring(); launchFx(1); shake = Math.max(shake, 0.3); refill(); vibrate(40);
  particles.emit(B.x, a.y, 0.2, 20, { color: [0xf3d9d2, 0xffffff, 0xe8c8a0], speed: 3.5, up: 1, size: 0.12, life: 0.5, grow: 1, spread: 1.6 });
  handReset(a.m); tiltRecenter(); tilt.calib = 0;
}
// ---- Luke's v1 answers (2026-12-06): "Mom's hand only after the boss win (Dad naps, Mom yells about the list page, yanks him
// by the underpants)". The list is beaten: Dad says so, sits down on the cushion and is asleep in seconds. Mom, from up
// there: the list has a back page. Her hand comes down, finger and thumb on his waistband, and up and out he goes.
// (the fight's own end lines already have Mom on "page three", so up here she only has to find him)
const NAP_SAY = { get mom1() { return LK().win.mom1; }, get mom2() { return LK().win.mom2; }, get dad() { return LK().win.dad; }, get yank() { return LK().win.yank; } };   // each level's own (src/levelkit.ts)
/** Dad sat on the floor cushion, slumped back, legs out, hands on his belly, head lolled (joint limits keep it human) */
const NAP_POSE: Record<string, [number, number, number]> = { UpperLeg_L: [-0.9, 0, 0.15], UpperLeg_R: [-0.9, 0, -0.15], LowerLeg_L: [0.1, 0, 0], LowerLeg_R: [0.1, 0, 0], Foot_L: [0.3, 0, 0], Foot_R: [0.3, 0, 0] };
let WNAP: null | { t: number; F: number; st: 0 | 1 | 2 | 3; said: number; zN: number; lift: number } = null;
/** how far his hips drop from standing to sat on the floor (measured by eye on the picture Dad; tuned with tools/solo18 view nap()) */
const NAP_DROP = 0.72;
// boss run arms: right [upper pitch, pump, out, elbow, wrist], left [upper pitch, swing, out, elbow, extra bend]
const RUN_ARM = [-0.15, 0.15, -0.12, -1.35, 0.35, -0.1, 0.55, 0.1, -0.6, 0.5];
const WIN_NAP = params.has('winnap');
function napStart(F: number) {
  WNAP = { t: 0, F, st: 0, said: 0, zN: 0, lift: 0 };
  B.vx = 0; B.vy = 0; B.y = F; hold = null; kickT = 0; FB.length = 0;
  show(ui.hint, false); if (kickEl) show(kickEl, false);
}
function napStep(dt: number) {
  const n = WNAP!, h = bob as CastHero, F = n.F; n.t += dt; const t = n.t;
  const ss = (x: number) => { x = THREE.MathUtils.clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  B.vx = 0;
  if (n.st === 0) {
    // stood, a breath, then down he goes
    h.ov = BF.stand; h.ovW = 1; h.play('idle', 0.2); h.airVy = null; bob.twirl += (0 - bob.twirl) * Math.min(1, dt * 6);
    n.said = 1;
    if (t > 0.8) { n.st = 1; n.t = 0; if (WIN_NAP) { audio.flump(); bob.kick(4); } }
  } else if (n.st === 1) {
    // sat down on the cushion; out like a light
    // Luke 2026-12-06: "just a small celebration and somebody tell your mother then we're out" -> no nap: her hand comes
    // straight down for him where he stands (?winnap brings the nap back)
    if (!WIN_NAP) {
      h.ov = BF.stand; h.ovW = 1; h.play('idle', 0.2); h.airVy = null; bob.twirl += (0 - bob.twirl) * Math.min(1, dt * 6);
      if (hand) {
        if (!hand.g.visible) { hand.setWho('mom'); hand.g.visible = true; audio.whoosh(); H.dir = 1; H.pk = 0; H.t = 0; H.hx = B.x; H.y = camY + halfH; }
        const d = ss(t / 1.0);
        pinchHold(0); H.pk = 0; hand.pinch(0, time); (h as any).dangle = 0; if (undies) undies.visible = false;
        hand.g.position.y += (1 - d) * 6;
      }
      if (t > 1.0 || !hand) { n.st = 2; n.t = 0; H.t = 0; h.ov = null; h.eyeShut = 1.3; hitStop = 0.09; shake = Math.max(shake, 0.3); vibrate(40); audio.twang(0.8); audio.clunk(); ev('pinch'); heroSay(NAP_SAY.yank, 2.2, 0.3, 4); }   // Luke 2026-12-06: "he should say he can taste the elastic"
    } else {
    const u = ss(t / 0.6);
    h.seat = 'dad'; h.ov = NAP_POSE; h.ovW = 1; h.eyeShut = t < 0.8 ? 0.5 : 0.1; h.lookAt = 0;
    bob.twirl += (0.55 - bob.twirl) * Math.min(1, dt * 5);
    B.y = F - NAP_DROP * u;
    const z = Math.floor((t - 1.0) / 0.8);
    if (t > 1.0 && z >= n.zN) { n.zN = z + 1; pop(z % 3 === 2 ? 'Z' : 'z', 'zzz', toScreen(B.x + 0.35 + (z % 3) * 0.1, F + 0.9 + (z % 3) * 0.12, 0.4)); if (z % 2 === 0) audio.snoreZ(); }
    if (n.said === 1 && t > 2.2) { n.said = 2; heroSay(NAP_SAY.mom1, 2.0, 0, 3); }
    if (n.said === 2 && t > 4.4) { n.said = 3; heroSay(NAP_SAY.mom2, 2.4, 0, 3); }
    if (t > 5.0 && hand) {
      // her hand: down from the top of the screen to the back of his waistband
      if (!hand.g.visible) { hand.setWho('mom'); hand.g.visible = true; audio.whoosh(); H.dir = 1; H.pk = 0; H.t = 0; H.hx = B.x; H.y = camY + halfH; }
      const d = ss((t - 5.0) / 1.3);
      pinchHold(0); H.pk = 0; hand.pinch(0, time); (h as any).dangle = 0; if (undies) undies.visible = false;
      hand.g.position.y += (1 - d) * 6;
      if (t > 6.3) {
        n.st = 2; n.t = 0; H.t = 0;
        h.seat = ''; h.ov = null; h.eyeShut = 1.3; h.napping = false;
        hitStop = 0.09; shake = Math.max(shake, 0.3); vibrate(40); audio.twang(0.8); audio.clunk(); ev('pinch');
        heroSay(NAP_SAY.dad, 2.6, 0.5, 4);
      }
    }
    }
  } else if (n.st === 2) {
    // up and out, hanging by his underpants
    H.t += dt; pinchHold(dt);
    n.lift += dt * (1.5 + t * 6); B.y = F - (WIN_NAP ? NAP_DROP * Math.max(0, 1 - t * 3) : 0) + n.lift;
    if (t > (WIN_NAP ? 2.9 : 2.4)) { n.st = 3; levelWon = LV; WNAP = null; pinchOff(); if (hand) hand.g.visible = false; startOutro(); return; }
  }
  camTargetY = F + halfH - BOSS_FLOOR + Math.max(0, n.lift - 1.5) * 0.6;
  level.target.x = B.x; level.target.y = B.y; level.view.x = camera.position.x; level.view.y = camera.position.y; level.view.d = camera.position.z;
  level.update(dt, time);
  bob.update(dt);
  bob.root.position.set(B.x, B.y, B.z); backlight(B.y);
  particles.update(dt);
}
/** out of health: he is knocked off the cushion and the climb is over, the same as any fall */
function bossLost() { bossOff(); BF.end = ''; bob.root.visible = true; if (FALL_HOME) startSpit(); else gameOver(); }
const FALL_HOME = SOLO && !params.has('stayin');

// ---------------------------------------------------------------- companions
function updateCompanions(dt: number) {
  const onTitle = state === 'title' || state === 'skins';
  const hr = bob.root;
  const face = B.vx >= 0 ? 1 : -1;
  // the owl: perches over the girls on the title, then flies beside you and fetches pennies
  owl.visible = companion === 'owl' && state !== 'loading';
  if (owl.visible) {
    let ox = onTitle ? TITLE_X[0] - 0.55 : hr.position.x - face * 0.8;
    let oy = (onTitle ? B.y + 1.75 : hr.position.y + 1.5) + Math.sin(time * 3) * 0.1;
    let speed = 5;
    if (state === 'play') {
      owlFetch.cd -= dt;
      const t = owlFetch.target;
      if (t && t.alive) {
        ox = t.x; oy = t.y; speed = 9;
        if (Math.hypot(owl.position.x - t.x, owl.position.y - t.y) < 0.35) {
          t.alive = false; pickCoin(t); owlFetch.target = null; owlFetch.cd = 0.5;
        }
      } else if (owlFetch.cd <= 0) {
        owlFetch.target = null;
        let best = 3.2;
        for (const bt of level.bolts) { const d = Math.hypot(bt.x - B.x, bt.y - B.y - 0.7); if (bt.alive && d < best) { best = d; owlFetch.target = bt; } }
        owlFetch.cd = owlFetch.target ? 0 : 0.3;
      }
    } else owlFetch.target = null;
    owl.position.x += (ox - owl.position.x) * Math.min(1, dt * speed);
    owl.position.y += (oy - owl.position.y) * Math.min(1, dt * (speed + 1));
    owl.position.z = 0.2;
    const flap = Math.sin(time * 18) * 0.6;
    owl.getObjectByName('wingL')!.rotation.z = flap; owl.getObjectByName('wingR')!.rotation.z = -flap;
    owl.rotation.y = Math.sin(time * 0.7) * 0.4;
  }
  // George: bobs along beside you and slurps up any change he passes
  if (!onTitle) {
    pug.root.visible = companion === 'george' && (state === 'play' || state === 'dive' || state === 'launch' || state === 'over');
    if (pug.root.visible) {
      const tx = pound ? hr.position.x + 0.35 : hr.position.x - face * 0.85;
      const ty = pound ? hr.position.y + 0.6 : hr.position.y + 0.25 + Math.sin(time * 2.4) * 0.12;
      const k = Math.min(1, dt * (pound ? 20 : 4));
      pug.root.position.x += (tx - pug.root.position.x) * k;
      pug.root.position.y += (ty - pug.root.position.y) * k;
      pug.root.position.z = hr.position.z + 0.3;
      pug.idle = false; pug.lean = THREE.MathUtils.clamp(B.vx / STEER_MAX, -1, 1) * 0.6;
      pug.twirl += (face * 0.5 - pug.twirl) * Math.min(1, dt * 4);
      if (!BDAY) pug.thrust = Math.max(pug.thrust, state === 'play' ? 0.45 : 0);
      pug.play(pound ? 'fall' : B.vy > 1 ? 'jump' : 'fall', 0.2);
      pug.update(dt);
      if (state === 'play') for (const bt of level.bolts) if (bt.alive && Math.abs(bt.x - pug.root.position.x) < 0.5 && Math.abs(bt.y - pug.root.position.y - 0.3) < 0.5) {
        bt.alive = false; pickCoin(bt);
        if (Math.random() < 0.3) pop('SLURP', 'zzz', toScreen(pug.root.position.x, pug.root.position.y + 0.9));
      }
    }
  }
}

// ---------------------------------------------------------------- camera & background
// round 7: every floor has its own look (looks.ts). The far wall is two sheets: this floor's cloth, and the next
// floor's cloth fading in over the last 40 m, so the change is a blend and never a pop.
const wall2 = SOLO && couchWall ? new THREE.Mesh(couchWall.wall.geometry, new THREE.MeshBasicMaterial({ map: wallTex('tuft'), transparent: true, opacity: 0, fog: false, depthWrite: false })) : null;
if (wall2) { wall2.renderOrder = -7; wall2.visible = false; scene.add(wall2); }
const HEMI0 = new THREE.Color(0xe8c8b0), tintC = new THREE.Color();
// round 8: one big odd landmark per floor (landmarks.ts), met once on the way up, and the light coming down the last floor
const LM = { on: [] as { obj: THREE.Object3D; i: number; y0: number; x0: number }[], done: new Set<number>(), dbg: -1, k: 0 };
const shafts = SOLO ? makeShafts() : null; if (shafts) scene.add(shafts.group);
/** how far up its floor a landmark stands, in metres: soon after you arrive, never in the blend at the top */
function lmAt(i: number) { const a = FLOORS[i].m, b = FLOORS[i + 1]?.m ?? a + 500; return a + Math.min((b - a) * 0.45, 70); }
function lmReset() { for (const l of LM.on) { scene.remove(l.obj); dropLandmark(l.obj); } LM.on = []; LM.done.clear(); }
function lmPut(i: number, y: number) {
  const obj = LANDMARKS[i](), side = obj.userData.side ?? (i % 2 ? 1 : -1);
  obj.position.set(side * 3.3, y, -14.5); obj.scale.setScalar(1.1);
  scene.add(obj); LM.on.push({ obj, i, y0: y, x0: obj.position.x });
}
function lmStep(alt: number, i: number) {
  for (const k of [i, i + 1]) {
    if (k >= LANDMARKS.length || LM.done.has(k)) continue;
    const m = lmAt(k); if (alt > m + 12) { LM.done.add(k); continue; }
    if (m / 2 < camY + halfH + 10) { LM.done.add(k); lmPut(k, m / 2); }
  }
  LM.on = LM.on.filter((l) => {
    if (l.obj.position.y < camY - halfH - 14 || inRoom) { scene.remove(l.obj); dropLandmark(l.obj); return false; }
    l.obj.position.y = l.y0 + Math.sin(time * 0.5 + l.i) * 0.12;
    l.obj.userData.tick?.(time);
    return true;
  });
  // The Way Out: the nearer the top, the more light comes down
  const k = THREE.MathUtils.clamp((alt - (END_M - 500)) / 260, 0, 1) * 0.75 + THREE.MathUtils.clamp((alt - (END_M - 240)) / 240, 0, 1) * 0.25;
  LM.k = inRoom ? 0 : LM.dbg >= 0 ? LM.dbg : k * k * (3 - 2 * k);
  shafts?.set(LM.k, camY + halfH, B.x, time);
}
let moteAcc = 0, lookIdx = -1;
// climb background options for Luke to pick from (?bg=a, b or c): one plain fabric the whole climb, nothing drifting behind
// d: the original floor-by-floor walls, just without the clutter; e: the couch's own buttoned back, in the family couch's tan; f: the family's rust corduroy
const BG0 = (({ a: ['plainA', 1], b: ['plainB', 1], c: ['plainC', 1], d: [null, 0], e: ['tuft', 0xb5713a], f: ['plainF', 1] } as Record<string, [Pat | null, number]>)[(params.get('bg') ?? (SOLO ? 'd' : '')).toLowerCase()]) ?? null;   // Luke 2026-12-07 picked D: the old walls, no clutter. ?bg=old brings the clutter back
const PINE_BG: [Pat, number] = ['pine', 1];   // level 2: pine quilting with the party's Christmas lights
function lookStep(dt: number, alt: number, i: number) {
  if (!couchWall || !wall2) return;
  const kw = LK().wall, BG = kw && !params.has('bg') ? (kw === 'pine' ? PINE_BG : [kw, 1] as [Pat, number]) : BG0;
  if (BG && !inRoom) for (const p of (scenery as WeirdScenery).pieces) p.obj.visible = false;
  if (BG && !inRoom && BG[0]) {
    const m = couchWall.mat, tA = wallTex(BG[0]); if (m.map !== tA) { m.map = tA; m.needsUpdate = true; }
    if (BG[1] > 1) m.color.set(BG[1]).multiplyScalar(1.25); else m.color.setScalar(BG[1]); tA.offset.y = (camY * 0.12) / WALL_TILE; wall2.visible = false;
    for (const w2 of sideWalls) (w2.material as THREE.MeshStandardMaterial).color.setScalar(0.9);
    for (const p of (scenery as WeirdScenery).pieces) p.obj.visible = false;
    for (const l of LM.on) l.obj.visible = false; LM.k = 0;
    hemi.color.lerp(HEMI0, Math.min(1, dt * 2));
    return;
  }
  const L = lookAt(i), N = lookAt(i + 1), nextM = FLOORS[i + 1]?.m ?? 1e9;
  const t0 = (alt - (nextM - 40)) / 40, t = t0 > 0 ? Math.min(1, t0 * t0 * (3 - 2 * t0)) : 0;
  const m = couchWall.mat, tA = wallTex(L.pat);
  if (m.map !== tA) { m.map = tA; m.needsUpdate = true; }
  m.color.set(FLOORS[i].wall).multiplyScalar(L.gain);
  tA.offset.y = (camY * 0.12) / WALL_TILE;
  wall2.visible = t > 0.001 && !inRoom;
  if (wall2.visible) {
    const m2 = wall2.material as THREE.MeshBasicMaterial, tB = wallTex(N.pat);
    if (m2.map !== tB) { m2.map = tB; m2.needsUpdate = true; }
    m2.color.set(FLOORS[i + 1].wall).multiplyScalar(N.gain); m2.opacity = t; tB.offset.y = tA.offset.y;
    wall2.position.copy(couchWall.wall.position); wall2.position.z += 0.1;
  }
  for (const w2 of sideWalls) (w2.material as THREE.MeshStandardMaterial).color.copy(m.color).lerp(tintC.set(FLOORS[Math.min(i + 1, FLOORS.length - 1)].wall).multiplyScalar(N.gain), t).multiplyScalar(1.5);
  // the light leans toward the floor's colour (the living room keeps its own light)
  hemi.color.lerp(inRoom ? HEMI0 : tintC.set(L.tint).lerp(HEMI0, 0.35), Math.min(1, dt * 2));
  audio.lift = state === 'play' || state === 'dive' ? Math.min(1, alt / END_M) : 0;
  if (BG) { for (const l of LM.on) l.obj.visible = false; LM.k = 0; return; }   // ?bg=d: the old walls, nothing in front of them
  lmStep(alt, i);
  // what drifts far back, and how much of it
  if (i !== lookIdx) { lookIdx = i; (scenery as WeirdScenery).mix = L.mix; (scenery as WeirdScenery).every = L.every ?? 1; }
  // what hangs in the air: behind the seats, never in front of them
  if (state === 'play' || state === 'dive' || state === 'launch') {
    const o = MOTES[t > 0.5 ? N.mote : L.mote];
    moteAcc += dt * o.rate;
    while (moteAcc >= 1) {
      moteAcc -= 1;
      const dir = o.vx ? (Math.floor(time / 7) % 2 ? 1 : -1) : 0;
      particles.emit(dir ? -dir * (9 + Math.random() * 4) + (Math.random() - 0.5) * 14 : (Math.random() - 0.5) * 20, camY + (Math.random() - 0.5) * halfH * 2.6, -2.5 - Math.random() * 8, 1,
        { color: o.color, speed: o.speed, up: o.up, size: o.size, life: o.life, g: o.g ?? 0, grow: o.grow ?? 0, vx: dir * (o.vx ?? 0) });
    }
  }
}
let zoneIdx = 0;
function updateCamera(dt: number) {
  camY += (camTargetY - camY) * (1 - Math.exp(-dt * 6));
  camBlend += (camBlendTarget - camBlend) * Math.min(1, dt * 2.6);
  const narrow = camera.aspect < 0.8;
  // title pose: close on Bob and his cloud; play pose: pulled back, following the climb
  // the home screen's cards sit low, so the couch and the girls are framed in the upper half
  const tPos = new THREE.Vector3(0, narrow && BDAY ? 1.5 : 1.75, (narrow ? (BDAY ? 5.0 : 6.6) : 5.4) * 55 / FOV * 1.02);
  const tLook = new THREE.Vector3(0, narrow ? (BDAY ? 1.38 : 1.55) : 1.15, 0);
  if (state === 'skins') { tPos.set(0, 1.1, (narrow ? 4.6 : 3.8) * 55 / FOV * 0.92); tLook.set(0, narrow ? 0.35 : 0.65, 0); }
  const pPos = new THREE.Vector3(0, camY + 0.5, CAM_DIST);
  const pLook = new THREE.Vector3(0, camY, 0);
  const e = camBlend * camBlend * (3 - 2 * camBlend);
  camera.position.lerpVectors(tPos, pPos, e);
  const look = new THREE.Vector3().lerpVectors(tLook, pLook, e);
  if (SOLO && inRoom) {
    // the living room, seen from where the TV is: the whole couch fits across a phone, and a wide screen sees the room
    const th = Math.tan(THREE.MathUtils.degToRad(FOV / 2)), d = Math.max((COUCH_HALF + 0.22) / (th * camera.aspect), 8.8), hh = th * d;
    camera.position.set(0, ROOM_Y + 1.5, d); look.set(0, ROOM_Y + 1.0 + hh * 0.1, 0);
    // round 11: the Spotlight, with a slow drift between the Looks and the Workshop framing
    if (SP.on) { const sp = new THREE.Vector3(), sl = new THREE.Vector3(); stageCam(sp, sl); SPC.p.lerp(sp, SPC.fresh ? 1 : Math.min(1, dt * 4)); SPC.l.lerp(sl, SPC.fresh ? 1 : Math.min(1, dt * 4)); SPC.fresh = false; camera.position.copy(SPC.p); look.copy(SPC.l); }
    else SPC.fresh = true;
    // (round 20's first pass pushed the camera in on Dad while he went in. Luke: "lose the zoom in when he dives into the couch. Keep it the same as the rest of the scene.")
  }
  // round 17: the rest stop. No cut: the camera just comes in on him a little, and goes back out when he is off again
  pitZoom += ((pit && pit.out < 0 && state === 'play' ? 1 : 0) - pitZoom) * Math.min(1, dt * (pit ? 3.2 : 4.5));
  if (pitZoom > 0.002 && (state === 'play' || state === 'over') && !inRoom) {
    const z = pitZoom * pitZoom * (3 - 2 * pitZoom), d = CAM_DIST * (pit?.first ? (narrow ? 0.3 : 0.26) : narrow ? 0.5 : 0.46);   // round 20: the first time inside is a closer look
    camera.position.lerp(new THREE.Vector3(pitCam.x * 0.75, pitCam.top + 1.35, d), z); look.lerp(new THREE.Vector3(pitCam.x * 0.75, pitCam.top + 1.05, 0), z);
  } else if (!pit) pitZoom = 0;
  heroSayStep(dt);
  if (SOLO && state === 'play' && !inRoom && !BOSS) openStep(dt);
  if (DBG_BOX) boxDraw();
  if (SOLO && room && inRoom) famLayers(true);
  shake *= Math.exp(-dt * 9);
  const sh = shake * 0.45;   // softer shake: it read as twitchy on phones
  camera.position.x += Math.sin(time * 47) * sh;
  camera.position.y += Math.sin(time * 39 + 1) * sh;
  camera.lookAt(look);
  punch *= Math.exp(-dt * 3.2);
  camera.fov = FOV + fovKick * 0.6 + punch;
  camera.updateProjectionMatrix();

  sky.mesh.position.copy(camera.position);
  stars.position.copy(camera.position);
  const alt = Math.max(0, camY * METERS);
  sky.setAltitude(alt);
  (stars.material as THREE.PointsMaterial).opacity = THREE.MathUtils.clamp((alt - 450) / 400, BDAY ? 0.55 : 0, 1);
  if (scene.fog) (scene.fog as THREE.Fog).color.copy((sky.mesh.material as THREE.ShaderMaterial).uniforms.mid.value);

  scenery.update(dt, camY, alt, time, B.x);
  if (SOLO) { ribbonStep(dt); lastStep(dt); }
  for (const p of portals) { p.position.set(p.userData.side * wrapW, camY, 0); (p.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(time * 6) * 0.2; }
  for (const w2 of sideWalls) {
    w2.position.set(w2.userData.side * (wrapW + 0.42 + w2.userData.w / 2), camY, 0.7);
    if (couchWall) (w2.material as THREE.MeshStandardMaterial).color.copy(couchWall.mat.color).multiplyScalar(1.5);
  }
  if (sideTex) sideTex.offset.y = camY / (sideWalls[0].userData.tile as number);
  if (couchWall) {
    // the buttoned fabric wall slides past slowly: it's far away
    couchWall.wall.position.set(camera.position.x * 0.9, camY, -48);
    couchWall.tex.offset.y = (camY * 0.12) / couchWall.tileH;
    const z = zoneAt(alt);
    couchWall.mat.color.copy(z.color);
    if (SOLO) lookStep(dt, alt, z.index);
    if (z.index !== zoneIdx) {
      // round 17: rest stops come every 500 m now (REST_EVERY), not at each new floor
      // round 6: one card per floor, not two. A floor with its goal still open gets the card with the goal on it; a finished one just its name
      const open = !GOALS_OFF && SOLO && state === 'play' && goals[z.index] < FLOORS[z.index].need;
      if (z.index > zoneIdx && state === 'play' && !open && LK().floorNames) pop(z.name.toUpperCase(), 'zone', { x: VW() / 2, y: window.innerHeight * 0.3 });
      if (open) { const f = FLOORS[z.index]; toast(f.goal + (f.need > 1 ? ` (${Math.floor(goals[z.index])}/${f.need})` : ''), `Floor ${z.index + 1}: ${f.name}`, 3200); }
      zoneIdx = z.index;
    }
  }
  for (const c of bgClouds) {
    if (c.position.y < camY - 30) c.position.y += 70 + Math.random() * 10;
    if (c.position.y > camY + 45) c.position.y -= 70;
    c.position.x += dt * 0.15 * (c.position.z > 0 ? 3 : 1);
    if (c.position.x > 20) c.position.x = -20;
  }
}

// ---- the next thing up (Luke 2026-11-30): one small label on the yellow tape, at the right, naming the next special
// thing above her and where it starts, like "Brass Key 400+". Once she is past it, it shows the one after.
// Silver dimes, quarters, and each one-of-a-kind find the house has not got yet. Bertram's key, once he has asked, stays
// up past 400 m until she has it (it waits on the next free seat).
const nextEl = document.createElement('div'); nextEl.id = 'nextUp';
if (BDAY) ui.hud.prepend(nextEl);
const NEXT_NAME: Record<string, string> = { sock: 'Odd Sock', earring: 'Earring', pick: 'Guitar Pick', die: 'Die', jigsaw: 'Jigsaw', remote: SOLO ? "Dad's Remote" : 'TV Remote', key: 'Brass Key', earbud: 'Earbud', carkeys: 'Car Keys', glasses: 'Glasses', five: '$5 Bill' };
const coinPic = (v: 10 | 25) => `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="${v === 25 ? 10.5 : 8.5}" fill="#d9dde2" stroke="#3a2206" stroke-width="1.6"/><circle cx="12" cy="12" r="${v === 25 ? 7.6 : 6}" fill="none" stroke="#9aa1aa" stroke-width=".8"/><text x="12" y="15.2" text-anchor="middle" font-size="${v === 25 ? 9 : 8}" font-family="Alfa Slab One,serif" fill="#3a2206">${v}</text></svg>`;
let upList: { m: number; name: string; pic: string }[] = [], upShown = '?';
function tapeMarks() {
  if (!BDAY) return;
  upList = SOLO ? [{ m: 40, name: 'Quarter', pic: coinPic(25) }] : [{ m: 16, name: 'Dime', pic: coinPic(10) }, { m: 40, name: 'Quarter', pic: coinPic(25) }];
  for (const f of FINDS) {
    if (!SPECIAL.includes(f.id) || level.have.has(f.id) || (f.id === 'key' && level.keyDone)) continue;
    const p = book.pic(f.id);
    upList.push({ m: f.minM, name: NEXT_NAME[f.id] ?? f.name, pic: p ? `<img src="${p}" alt=""${f.id === 'key' ? ' class="keypic"' : ''}>` : '' });
  }
  upList.sort((a, b) => a.m - b.m);
  upShown = '?';
}
function tapeUpdate() {
  if (!BDAY) return;
  const cur = maxY * METERS, next = upList.find((u) => u.m > cur) ?? (level.wantKey ? upList.find((u) => u.name === (SOLO ? NEXT_NAME.remote : NEXT_NAME.key)) : undefined), key = next ? next.name + next.m : '';
  if (key === upShown) return;
  upShown = key;
  nextEl.style.display = next ? '' : 'none';
  if (next) { nextEl.innerHTML = `${next.pic}<span>${next.m} m</span>`; nextEl.setAttribute('aria-label', `${next.name} from ${next.m} m`); nextEl.classList.remove('flip'); void nextEl.offsetWidth; nextEl.classList.add('flip'); }
}

let tagHint = false;
function updateHud() {
  if (state === 'play' || state === 'dive') {
    ui.height.textContent = String(Math.floor(maxY * METERS));
    tapeUpdate();
    if (!SOLO) ui.hudBolts.textContent = String(runBolts); goalChip();
    if (SOLO) { PK.puffTimer(ui.hud, chipEl, puffT, PUFF_TIME); if (puffHeld) puffBtnShow(!BOSS); }
    const friend = false;
    ui.boostPip.classList.toggle('ready', B.boostReady || B.rush > 0);
    ui.boostPip.classList.toggle('tagme', friend);
    ui.boostPip.classList.toggle('fx', B.rush > 0 || B.magnet > 0);
    if (teamEl && friend !== tagHint) { tagHint = friend; const cur = heroIdx(); teamEl.querySelectorAll<HTMLButtonElement>('button[data-i]').forEach((b) => b.classList.toggle('tagme', friend && Number(b.dataset.i) !== cur && charges[Number(b.dataset.i)] > 0)); }
    if (curseEl) { show(curseEl, curse.t > 0); if (curse.t > 0) curseEl.textContent = 'CURSED: ' + CURSE_NAMES[curse.kind as Curse].replace('!', '') + ' ' + Math.ceil(curse.t); }
    ui.boostPip.textContent = BDAY ? (B.rush > 0 ? 'HOLD ON!' : B.magnet > 0 ? `MAGNET ${Math.ceil(B.magnet)}` : '')
      : B.rush > 0 ? 'ROCKET RUSH!' : B.magnet > 0 ? `MAGNET ${Math.ceil(B.magnet)}` : B.boostReady ? 'ROCKET READY' : 'RECHARGING…';
    if (comboEl) {
      show(comboEl, combo > 0 && !SOLO);
      if (combo > 0) { comboEl.firstElementChild!.textContent = 'x' + mult(); (comboEl.lastElementChild as HTMLElement).style.width = (comboT / COMBO_TIME * 100).toFixed(1) + '%'; }
    }
  }
}

// ---------------------------------------------------------------- the first-visit story
let introStage: ReturnType<typeof makeCouchIntro> | null = null;
let introPlayer: IntroPlayer | null = null;
function startIntro() {
  state = 'intro';
  show(ui.title, false); show(ui.menu, false); show($('wallet'), false);
  const sounds: Record<string, () => void> = {
    drift: () => audio.whoosh(), land: () => audio.boing(0.55), blink: () => audio.blip(990), boing: () => audio.boing(1.5),
    glow: () => audio.magic(), leap: () => audio.swish(), keira: () => audio.blip(520), mila: () => audio.blip(700),
  };
  introStage = makeCouchIntro([kids[0] as CastHero, kids[1] as CastHero], scene.environment, (s) => sounds[s]?.());
  introPlayer = new IntroPlayer(COUCH_INTRO, introStage.host, () => {
    markIntroSeen(COUCH_INTRO.id);
    introStage!.end();
    for (const k of kids) scene.add(k.root);
    const p = introPlayer!; introStage = null; introPlayer = null;
    toTitle();
    p.dispose(0.7);
  });
}

// The standalone's story: how the family came by the couch, and what happened to the remote. Plays the first time,
// one tap skips it, and Settings can play it again.
function startStory() {
  if (!room) return;
  state = 'intro'; jump = null;
  show(ui.title, false); show(ui.menu, false); show($('wallet'), false); closeSheet();
  audio.startMusic(0);
  const sounds: Record<string, () => void> = { hum: () => audio.homeHum(), gone: () => audio.magic(), thump: () => audio.boing(0.6), dad: () => audio.blip(300), mom: () => audio.blip(560), iris: () => audio.blip(520), lulu: () => audio.blip(700) };
  if (!inRoom) enterRoom();
  const view = { camera, fov: FOV, roomY: ROOM_Y, hemi, sun, rim, sky: sky.mesh, draw, dust: (x: number, y: number, z: number, n: number) => particles.emit(x, y, z, n, { color: [0xd9c3a0, 0xf2e6cf, 0xb99f7c], speed: 1.1, up: 0.9, size: 0.022, life: 0.7, spread: 1 }) };
  const st = makeFamilyIntro(room, kids as CastHero[], hipH, view, (x) => sounds[x]?.());
  introStage = { update: (dt: number, pl: IntroPlayer) => { time += dt; st.update(dt, pl); particles.update(dt); }, render: () => st.render(), end: st.end, host: st.host } as any;
  introPlayer = new IntroPlayer(FAMILY_INTRO, st.host, () => {
    markIntroSeen(FAMILY_INTRO.id);
    st.end();
    const p = introPlayer!; introStage = null; introPlayer = null;
    toTitle();
    p.dispose(0.7);
  }, document.documentElement);
}

// ---------------------------------------------------------------- main loop
let last = performance.now();
const STEP = 1 / 120;
const DBG_PEN = params.has('pen');
const PACE = params.has('pace') ? Number(params.get('pace')) : 0.86;
// round 15 (readability: the player is the brightest thing on the screen): a soft warm light behind whoever climbs, so a
// red flannel never melts into a dark red floor. Only in the climb, never in the living room.
let glowS: THREE.Sprite | null = null;
function backlight(y: number) {
  if (!glowS) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,238,205,0.85)'); r.addColorStop(0.45, 'rgba(255,226,180,0.35)'); r.addColorStop(1, 'rgba(255,220,170,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.5 }));
    glowS.renderOrder = -1; scene.add(glowS);
  }
  const on = state === 'play' || state === 'dive' && !inRoom;
  glowS.visible = on; if (!on) return;
  const h = (STAR_H[Math.max(0, kids.indexOf(bob as Buddy))] ?? 1.5) * bob.root.scale.y;
  glowS.position.set(B.x, y + h * 0.5, B.z - 0.3); glowS.scale.setScalar(h * 2.1);
}
function frame(now: number) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (state === 'loading') return;
  if (state === 'honey' && honey) { honey.update(dt); honey.render(); return; }
  if (state === 'flap' && flap) { flap.update(dt); flap.render(); return; }
  if (state === 'phone' && phoneG) { phoneG.autoStep(); phoneG.update(dt); phoneG.render(); return; }
  if (state === 'plunge' && plunge) { plunge.autoStep(); plunge.update(dt); plunge.render(); return; }
  if (paused) dt = 0;
  if (hitStop > 0 && dt > 0) { hitStop -= dt; dt = 0; }   // a beat of stillness on a hit: the picture holds, nothing moves
  // split the frame into equal substeps (about 1/120 s each) so motion is exactly
  // proportional to frame time: no fixed-step aliasing, which shows as judder on phones
  if (dt > 0) {
    // round 11 (Luke: the pace is too fast): the climb itself runs a little slower than the clock, everything in it alike,
    // so every jump keeps its reach but there is time to look and to choose
    const pdt = SOLO && state === 'play' ? dt * PACE : dt;
    const n = Math.min(12, Math.ceil(pdt / STEP));
    for (let i = 0; i < n; i++) step(pdt / n);
  }
  if (state === 'intro' && introStage) { introStage.render(renderer, CW(), window.innerHeight); return; }
  updateCamera(dt);
  updateHud();
  rowPlace();
  if (useBloom) composer.render(); else draw();
}

// Build every shader once before the first jump, so nothing stutters the first time it shows up mid-climb:
// the other girl on a swap (13 shaders at once, over a second on a slow tablet), a lost thing, Harold's eye.
function warm() {
  try {
    renderer.compile(scene, camera);   // walks hidden things too
    if (!BDAY) return;
    const kit = new THREE.Group(), seat = makePlatform('normal', 0, 0, 1.6, 0), r: [number, number] = [-1, 1];
    const add = (o?: THREE.Object3D) => { if (o) kit.add(o); };
    add(seat.group);
    for (const t of ['moving', 'crumble', 'spring', 'star'] as const) add(makePlatform(t, 0, 0, 1.6, 1).group);
    for (const [l, t] of [['kernel', 'popcorn'], ['puff', 'crumble'], ['fork', 'fork'], ['spoon', 'spoon'], ['remote', 'normal'], ['tray', 'normal'], ['card', 'moving'], ['bunny', 'bunny'], ['breath', 'star']] as const) add(makeThing(l, t, 0, 0, 1.6, 0).group);
    for (const h of [makePeeper(0, 0, r), makePeeper(0, 0, r, true), makeMoth(0, 0, r), makeMoth(0, 0, r, true), makeLantern(0, 0, r), makeSnapper(seat), makeSockWorm(seat), makeLolly(seat), makeBall(0, 0, r), makeTeeth(0, 0, r)]) add(h.m);
    for (const v of [1, 10, 25] as const) add(makePenny(0, 0, v).m);
    add(makeComb(0, 0, 4.3, 1).m); add(makeKeys(0, 0).m); add(makePower('magnet', 0, 0, undefined, true).m); add(makePower('home', 0, 0, 'kite').m);
    renderer.compile(kit, camera, scene);
  } catch (e) { console.warn('warm-up skipped', e); }
}

// ---------------------------------------------------------------- boot
(async () => {
  try {
    if (BDAY) {
      // the studio's models; fall back to the code-built stand-ins if they fail to load
      try {
        const glb = await import('./cast_glb');
        const { KEIRA_GLB, MILA_GLB, GEORGE_GLB } = glb;
        const cast = await Promise.all((SOLO ? [KEIRA_GLB, MILA_GLB, GEORGE_GLB, glb.MOM_GLB, glb.DAD_GLB] : [KEIRA_GLB, MILA_GLB, GEORGE_GLB]).map((u) => CastHero.load(u)));
        // one look for Mila here and in the house: no sunglasses. And nobody down the couch has rocket boots.
        for (const c of cast) {
          c.showRockets = false;
          for (const [name, o] of Object.entries(c.nodes)) if (/_(shades|lenses|nozzles|jets|flame_[LR])$/.test(name)) o.visible = false;
        }
        // the player's own two kids, if they made them in the house (ship round 6b). Before they go on the hero layer, so the short cut goes with them
        meetBodies({ keira: cast[0].model!, mila: cast[1].model! });   // wardrobe round: either kid can wear the other's hair
        if (kidsMade()) {
          const crop = async (b: 'keira' | 'mila') => { const m = await import('./crop_glb'); return b === 'keira' ? m.CROP_KEIRA_GLB : m.CROP_MILA_GLB; };
          await Promise.all((['keira', 'mila'] as const).map((g, i) => applyLook(cast[i].model!, g, madeKids()[g], crop)));
        }
        kids = [cast[0], cast[1]]; pug = cast[2];
        if (SOLO) {
          // the whole family plays: Iris, Lulu, George, Mom, Dad. Nobody has rocket boots, so nobody needs their light.
          kids = cast; pug = new Pug(); pug.root.visible = false;
          for (const c of cast) { c.root.remove(c.flameLight); if (c.name === 'Keira') c.update(0);   /* round 18 (Luke: Iris "is floating" on the couch): her longer legs are set on the first update, so measure after it; she sat 8 cm above the cushion */ hipH.push(hipHeight(c)); }
          setupClip();
          room = makeRoom(await loadCouch(glb.COUCH_GLB));
          room.group.position.y = ROOM_Y; scene.add(room.group);
          rewards = makeRewards(); room.indoors.add(rewards.group); applyRewards();   // the jars' new looks first, so the snapshots wear them
          faces = snapFaces(renderer, cast, scene.environment);
          // the room's two lights live in the scene itself and are never hidden (hiding a light rebuilds every shader): they are just turned down
          for (const l of [room.lamp, room.tv]) { const w = l.getWorldPosition(new THREE.Vector3()); scene.add(l); l.position.copy(w); l.layers.enableAll(); }
          const can = makeCan(); can.scale.setScalar(1.45); can.position.set(0.012, -0.095, 0.055); can.rotation.set(1.35, 0, 0.1);   // round 17: a bigger can (Luke: "it looks tiny")
          cast[4].nodes.Hand_R?.add(can); R17.can = can; cast[4].can = can;   // round 18: the can stays upright (cast.ts canLayer)
          // 2026-12-06 2D Dad test (Luke): ?dad=2 front cap with smudges (Luke's pick, the default), ?dad=1 backwards cap, ?dad=3d the live 3D model. Remembered.
          { const q = new URLSearchParams(location.search).get('dad'); try { if (q) localStorage.setItem('cw.dad2d', q); } catch { /* private mode */ }
            let st = q; try { st = st ?? localStorage.getItem('cw.dad2d'); } catch { /* */ } st = q ?? '3d';   // Luke 2026-12-06: the picture Dad (3D, sculpted from his picture, old climb moves) is the default; ?dad=1/2 still show the 2D tests
            if (st === '1' || st === '2') { cast[4].sprite2d(st); CastHero.CAM = camera; if (heroClip[4]) cast[4].sprClip(heroClip[4]); const f = CastHero.sprFace(st); if (f) faces[4] = f; } }
        }
      } catch (e) {
        console.warn('cast models failed, using stand-ins', e);
        kids = [new Kid(KEIRA), new Kid(MILA)]; pug = new Pug();
      }
      for (const k of [...kids, pug]) { onHeroLayer(k.root); scene.add(k.root); }
      onHeroLayer(owl);
      if (SOLO) { for (const o of [bubble, spellRing]) o.position.y = 5; }
      scene.add(owl, bubble, spellRing);
      if (hand) { onHeroLayer(hand.g); hand.g.visible = false; scene.add(hand.g); }
      if (undies) { onHeroLayer(undies); scene.add(undies); }
      for (const k of HOME_KINDS) { const m = homeThing(k); m.visible = false; onHeroLayer(m); scene.add(m); rides[k] = m; }
      bob = kids[0];
    } else { const [{ Bob }, { default: BOB_GLB }] = await Promise.all([import('./bob'), import('./bob_glb')]); bob = await Bob.load(BOB_GLB); }
  } catch (err) {
    ui.loading.textContent = 'Could not load Bob :( ' + String((err as any)?.message ?? err).slice(0, 120);
    console.error(err);
    return;
  }
  if (!BDAY) { onHeroLayer(bob.root); scene.add(bob.root); }
  bob.setPalette(save.skin);
  await fontsReady();
  ui.loading.classList.add('hidden');
  toTitle();
  warm();
  requestAnimationFrame(frame);
  // Coming down through the couch you land on the start screen, with whoever led the way picked.
  // The story of how they got here plays on the way in, every time (Luke, 2026-11-27): one tap on Skip ends it.
  const heroQ = new URLSearchParams(location.search).get('hero');
  if (BDAY && FROM_HOUSE && (heroQ === 'keira' || heroQ === 'mila')) pickHero(heroQ === 'mila' ? 1 : 0, false);
  if (BDAY && !SOLO && kids[0] instanceof CastHero && (params.has('intro') || FROM_HOUSE)) startIntro();
  if (SOLO && room && !BOSS_LINK && !LEVEL_LINK && (params.has('intro') || (!introSeen(FAMILY_INTRO.id) && !params.has('nointro') && !autopilot))) startStory();
  // ?boss (Luke: "create a link straight to the boss for me"): one tap (the phone needs a tap for sound and tilt) and Dad
  // starts a few seats under the boss. Falling or losing and pressing AGAIN comes back to the same place.
  if (BOSS_LINK) {
    const go = document.createElement('button'); go.id = 'bossGo'; go.innerHTML = LV.n === 2 ? '<i>HASSLE No. 2</i><b>CHAD &amp;<br>DON</b><u>TAP TO FIGHT</u>' : '<i>HASSLE No. 1</i><b>THE<br>HONEY-DO<br>LIST</b><u>TAP TO FIGHT</u>';
    go.onclick = () => { go.remove(); tiltAsked = true; enableTilt(); audio.unlock(); play(4, false, true); };
    bossCss(); document.body.appendChild(go);
  }
  // ?level=2 (Luke: "polish each level without having to load the whole game"): one tap and Dad is at the bottom of that level,
  // no living room first. &from=700 starts part way up. Falling and pressing AGAIN comes back to the same level.
  else if (LEVEL_LINK) {
    const go = document.createElement('button'); go.id = 'bossGo'; go.innerHTML = `<i>LEVEL ${LV.n}</i><b>${LV.name.toUpperCase().replace(/ (AND|LITTLE|MORE) /, ' $1<br>')}</b><u>TAP TO PLAY</u>`;
    go.onclick = () => { go.remove(); tiltAsked = true; enableTilt(); audio.unlock(); play(4, false, true); };
    bossCss(); document.body.appendChild(go);
  }
  // ?honey: straight to today's Honey-Do list (one tap, for sound): Dad dives in from the couch
  if (SOLO && params.has('honey') && !BOSS_LINK && !LEVEL_LINK) {
    const go = document.createElement('button'); go.id = 'bossGo'; go.innerHTML = '<i>TODAY’S LIST</i><b>THE<br>HONEY-DO<br>LIST</b><u>TAP TO START</u>';
    go.onclick = () => { go.remove(); honeyStart(); };
    bossCss(); document.body.appendChild(go);
  }
  // ?flap: level 2 as a pop can ride, straight in (one tap first, for sound)
  if (SOLO && params.has('flap') && !BOSS_LINK && !LEVEL_LINK) {
    const go = document.createElement('button'); go.id = 'bossGo'; go.innerHTML = '<i>LEVEL 2 TEST</i><b>POP<br>RIDE</b><u>TAP TO START</u>';
    go.onclick = () => { go.remove(); flapStart(); };
    bossCss(); document.body.appendChild(go);
  }
  (window as any).__flap = { get f() { return flap; }, start: flapStart };
  // ?plunge: level 4 test, the plunger on the window, straight in (one tap first, for sound)
  if (SOLO && params.has('plunge') && !BOSS_LINK && !LEVEL_LINK) {
    const go = document.createElement('button'); go.id = 'bossGo'; go.innerHTML = '<i>LEVEL 4 TEST</i><b>THE BIG<br>PLUNGE</b><u>TAP TO START</u>';
    go.onclick = () => { go.remove(); plungeStart(); };
    bossCss(); document.body.appendChild(go);
  }
  // ?phone: plunger test 2, Dad on the phone screen, straight in
  if (SOLO && params.has('phone') && !BOSS_LINK && !LEVEL_LINK) {
    const go = document.createElement('button'); go.id = 'bossGo'; go.innerHTML = '<i>PLUNGER TEST 2</i><b>SCREEN<br>TIME</b><u>TAP TO START</u>';
    go.onclick = () => { go.remove(); phoneStart(); };
    bossCss(); document.body.appendChild(go);
  }
  (window as any).__phone = { get p() { return phoneG; }, start: phoneStart };
  (window as any).__plunge = { get p() { return plunge; }, start: plungeStart };

  (window as any).__honey = { get h() { return honey; }, start: honeyStart, begin: () => { if (state === 'title') { jump = null; honeyBegin(); } } };
  (window as any).__storm = { STORM, zapped, get stops() { return startStops(); }, get haz() { const h = level.hazards.map((z) => Math.round(z.y * METERS)); const w = window as any; w.__firstHz = w.__firstHz || []; w.__hzSeen = w.__hzSeen || new Set(); for (const z of level.hazards) if (!w.__hzSeen.has(z)) { w.__hzSeen.add(z); w.__firstHz.push(Math.round(z.y * METERS)); } return h; } };
  (window as any).__knife = (o: any = {}) => { const k = new THREE.Group(), kk = makeKnife(); kk.position.y = o.grip ?? 0; k.add(kk); k.scale.setScalar(o.s ?? 1); if (o.hand) { const hd = (kids[4] as any)?.nodes?.[o.hand]; if (!hd) return null; hd.add(k); } else { scene.add(k); } k.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0); k.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0); return k; };
  (window as any).__cheese = (x = 2.2, sc = 1) => { if (!arena) return null; const c = makeCheese(); c.g.position.set(x, arena.y, -0.3); c.g.scale.setScalar(sc); scene.add(c.g); return c; };
  (window as any).__truck = (x = 1.6, open = 0) => { if (!arena) return null; const t = makeTruck(); t.g.position.set(x, arena.y, -0.2); t.hood.rotation.z = -open; t.engine.visible = open > 0; scene.add(t.g); return t; };
  (window as any).__contact = { say: (t: string) => heroSay(t, 30), CONTACT, dad: () => kids[4], room: () => ROOM_Y + SEAT_Y, B, get state() { return state; } };
  // test hooks (pickups): a button or a cheese puff just ahead of Dad, the wallet set to n
  (window as any).__pk = { btn(dx = 0, dy = 2.2) { level.addBolt(B.x + dx, B.y + dy); }, puff(dx = 0, dy = 2.2) { const pw = makePower('puff', B.x + dx, B.y + dy); level.powers.push(pw); level.scene.add(pw.m); return pw; },
    wallet(n: number) { const have = meta.pennies(); if (n > have) meta.buttonsAdd(n - have); else meta.penniesSpend(have - n); wallet = meta.pennies(); ui.hudBolts.textContent = String(wallet); PK.meter(chipEl, wallet); }, get B() { return B; }, get state() { return state; }, use: () => usePuff(), get held() { return puffHeld; } };
  (window as any).__level = { get now() { return LV; }, get won() { return levelWon; }, LVL };
  (window as any).__boss = { get fight() { return BOSS; }, get arena() { return arena; }, BF, get cp() { return bossCp; }, begin() { if (arena && !BOSS) { B.x = 0; arena.over = true; bossBegin(); } }, hit(n = 1) { for (let i = 0; i < n; i++) { if (BOSS) { if (BOSS.phase === 'fight') (BOSS as any).damage(1); } } }, skipChad() { (BOSS as any)?.skipChad?.(); } };
  (window as any).__r19 = { get dead() { return dead; }, killedBy, undies,
    /** test hook: put a creature just above him. kind 'brick' | 'bunny' | 'crumb' */
    spawn(kind: string, armed = false, dy = 3) { const p = level.platforms.filter((q) => q.type === 'normal' && !q.look && !q.broken && q.y > B.y + dy).sort((a, b) => a.y - b.y)[0]; if (!p) return null; for (const o of level.hazards) if (Math.abs(o.y - p.y) < 2.5) { o.alive = false; o.m.visible = false; } const ld = LIFE.find((d) => d.id === kind); const h = ld ? makeLife(ld, ld.mode !== 'float' && ld.mode !== 'hang' ? p : null, p.x, p.y - 1.4, [p.x - 1.2, p.x + 1.2]) : kind === 'brick' ? makeBrickMan(p, armed) : kind === 'bunny' ? makePeeper(p.x, p.y - 1.4, [p.x - 0.6, p.x + 0.6]) : makeCrumb(p.x, p.y - 1.4, [p.x - 0.8, p.x + 0.8], armed); standOut(h); level.hazards.push(h); scene.add(h.m); return h; } };
  (window as any).__r6 = { H, hand, tv13, tv, get hitStop() { return hitStop; } };
  (window as any).__r8 = { H, get B() { return B; }, shareCard, LM, lmPut, lmReset, fam, get camY() { return camY; } };
  (window as any).__r11 = { SP, SPC, openSpot, closeSpot, dress, stageCam, get camera() { return camera; } };
  let couchSolid: clash.Solid | null = null;
  // round 14: the clash check (tools/solo14/clash.cjs). Everybody in the room as they are drawn right now, against the couch.
  const clashNow = (pose: string, DEEP = 0.05) => {
    if (!room) return [];
    if (!couchSolid) { const sy = room.couch.scale.y; if (couchSY) room.couch.scale.y = couchSY; couchSolid = clash.solidOf(room.couch); room.couch.scale.y = sy; }
    const out: any[] = [];
    for (const i of [0, 1, 3, 4]) { const k = kids[i] as CastHero; if (!k?.root.visible || !k.root.parent) continue;
      // the seat cushions are soft: cloth and legs may press up to SOFT into the top of them (arms, back and front are firm)
      const SOFT = 0.09, soft = (p: THREE.Vector3) => (Math.abs(p.x) < ARM_X - 0.14 && p.y > ROOM_Y + SEAT_Y - 0.12 && p.z < SEAT_FRONT - 0.03 && p.z > CRACK.z ? SOFT : 0);
      const r = clash.check(['iris', 'lulu', '', 'mom', 'dad'][i], pose, k.root, couchSolid, DEEP, soft);
      out.push({ ...r, seat: k.seat, hipsOverSeat: +(r.hipsY - (ROOM_Y + SEAT_Y)).toFixed(3), feetOverFloor: +(r.feetY - ROOM_Y).toFixed(3) }); }
    return out;
  };
  (window as any).__r14 = { get bob() { return bob; }, clash: clashNow, get solid() { return couchSolid && { n: couchSolid.n, full: couchSolid.cells.reduce((a: number, b: number) => a + b, 0) }; }, get pit() { return pit; }, arm(f = 1) { pitDue = true; pitFloor = f; }, pitTap, pitEnd, sneeze, kick, openSheet, banterAfter, get B() { return B; }, get state() { return state; } };
  // round 17 test hooks: put a Brick Man on the seat nearest above, a cheese puff in front of the hero
  (window as any).__e20 = { ACT, E, CANP, BUM, BUM_AT, BUM_R, BUM_POCKET, kids, actStart, actStep, dadSitPose, get jump() { return jump; }, get outro() { return outro; }, get first() { return firstInside; }, ROOM_Y, hipH, hold(id: string, from = 'kneel') { const h = kids[4] as any; ACT.kind = 'in'; ACT.steps = [{ to: id, dur: 1 }]; ACT.i = 0; ACT.st = 1; ACT.dur = 1; ACT.over = false; ACT.from = actPose(from); ACT.to = actPose(id); E.lerpPose(ACT.from, ACT.to, 1, ACT.cur); ACT.cur.clip = ACT.to.clip; ACT.freeze = 1; h.play('idle', 0); canPark(); } };
  (window as any).__r17 = { get level() { return level; }, get B() { return B; }, get puffT() { return puffT; }, get cp() { return cp; }, get pit() { return pit; }, get rst() { return rst; }, setMove: setDadMove, dadTap, roomSay, at() { return toScreen(B.x, B.y + 1.0); }, R17, heroSay, rest() { pitDue = true; pitFloor = zoneAt(Math.floor(maxY * METERS)).index; },
    brick(dy = 3) { const p = level.platforms.filter((q) => q.type === 'normal' && !q.look && q.y > B.y + dy - 1.5).sort((a, b) => a.y - b.y)[0]; if (!p) return null; const h = makeBrickMan(p); level.hazards.push(h); level.scene.add(h.m); return { x: p.x, y: p.y }; },
    puff(dx = 1.2, dy = 2.5) { const pw = makePower('puff', B.x + dx, B.y + dy); level.powers.push(pw); level.scene.add(pw.m); return pw; } };
  (window as any).__r20 = { makeLife, LIFE, standOut };
  (window as any).__r21 = { audio, get halfH() { return halfH; }, lifeBoxes, lifeTouch, FEELS, feelSet, pauseBox, togglePause, H, get feel() { return FEEL; }, get level() { return level; }, get B() { return B; }, get scene() { return scene; }, get dead() { return dead; }, get camY() { return camY; } };   // round 20 review pictures
  (window as any).__r9 = { trail, wind, R9, R10, run, fam, poke, secret, newBest, closeCall, sightsStep, pop, toast, get flickObj() { return flick; }, get lastMark() { return lastMark; }, frame0: () => room!.frames[0], get flick() { return flick; }, spots() { const v = new THREE.Vector3(), at = (o: THREE.Object3D, dy = 0) => { o.getWorldPosition(v); return toScreen(v.x, v.y + dy, v.z); }; const d = kids[4] as any; return { dad: at(d.nodes?.Head ?? d.root, d.nodes?.Head ? 0.05 : 1.1), george: at(kids[2].root, 0.16), picture: at(room!.frames[0], -0.35), mom: at((kids[3] as any).nodes?.Head ?? kids[3].root, (kids[3] as any).nodes?.Head ? 0.05 : 1.0) }; }, sim(secs: number) { const t0 = time; let seen = state === 'play', topT = time, top = maxY, stuck = false; while (time - t0 < secs) { step(STEP); step(STEP); updateCamera(STEP * 2); if (maxY > top + 0.5) { top = maxY; topT = time; } if (time - topT > 25) { stuck = true; break; } if (state === 'play') seen = true; else if (seen && state !== 'launch' && state !== 'dive') break; } if (stuck) return { m: Math.floor(maxY * METERS), t: time - t0, state: 'STUCK', wind: 0, last: level.platforms.filter((q) => !q.broken && Math.abs(q.y - B.y) < 9).map((q) => `${q.type}${(q as any).spare ? '*' : ''}${q.look ? ':' + q.look : ''}(${q.x.toFixed(1)},${(q.y - maxY).toFixed(1)},w${q.w.toFixed(1)})`).concat(level.combs.map((c) => `comb(${c.x.toFixed(1)},${(c.y - maxY).toFixed(1)})`), [`B(${B.x.toFixed(1)},${(B.y - maxY).toFixed(1)})`]) }; return { m: Math.floor(maxY * METERS), t: time - t0, state, wind: wind.env, saves: R9.saves, roll: R9.rollMax, last: trail.filter((e) => e.t > time - 5).map((e) => e.tag + '@' + (time - e.t).toFixed(1)) }; } };
  (window as any).__r7 = { GEO, startSpit, get outro() { return outro; } };
  (window as any).__game = { tiltOn: () => { tiltAsked = true; enableTilt(); }, get tilt() { return tilt; }, scenery, book, get daily() { return dailyRun; }, camera, gaze, curse, tag, get combo() { return combo; }, charges, hz: { makePeeper, makeMoth, makeSnapper, makeLantern, makeSockWorm, makeLolly, makeBall, makeTeeth, makeComb, makeKeys, makePower }, scene, get state() { return state; }, get kids() { return kids; }, play, boost, kick, audio, get kickCD() { return kickCD; }, B, openSkins, gameOver, startDive, level, collectPower, land, get catching() { return catching; }, STAGE, renderer, get hold() { return hold; }, get ride() { return ride; }, get camY() { return camY; }, get maxY() { return maxY; }, get runBolts() { return runBolts; }, particles };
})();
