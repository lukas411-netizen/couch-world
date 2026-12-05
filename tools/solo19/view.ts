// Round 19 close-up viewer (npx vite --port 5174): window.foes() draws every creature in a row; window.pinch(who, ts[])
// draws the hand holding the hero by the underpants at each time.
import * as THREE from 'three';
import { CastHero } from '../../src/cast';
import { DAD_GLB, MILA_GLB } from '../../src/cast_glb';
import { makePeeper, makeMoth, makeSnapper, makeLantern, makePlatform, Hazard, standOut } from '../../src/world';
import { makeBrickMan, makeCrumb, makeCrayon, updateLost } from '../../src/lost';
import { makeSockWorm, makeBall, updateStuff } from '../../src/stuff';
import { makeHand } from '../../src/hand';
const W = 1200, H = 520;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); document.body.appendChild(r.domElement);
r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
const sc = new THREE.Scene(); sc.background = new THREE.Color(0x4a3350);
sc.add(new THREE.HemisphereLight(0xfff4e0, 0x403050, 1.6)); const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(2, 4, 5); sc.add(d);
const cam = new THREE.OrthographicCamera(-6, 6, 2.6, -2.6, 0.1, 100); cam.position.set(0, 1, 10); cam.lookAt(0, 1, 0);
(window as any).zoom = (cx: number, cy: number, half: number, ry = 0) => { cam.left = -half * W / H; cam.right = half * W / H; cam.top = half; cam.bottom = -half; cam.updateProjectionMatrix(); cam.position.set(cx + Math.sin(ry) * 10, cy, Math.cos(ry) * 10); cam.lookAt(cx, cy, 0); r.render(sc, cam); };
const mk = async (glb: string, x: number, y = 0) => { const h = await CastHero.load(glb); h.showRockets = false; for (const [n, o] of Object.entries(h.nodes)) if (/_(shades|lenses|nozzles|jets|flame_[LR])$/.test(n)) o.visible = false; h.root.position.set(x, y, 0); sc.add(h.root); return h; };
(window as any).foes = (kinds: string[], t = 0.4, dir = 1) => {
  kinds.forEach((k, i) => {
    const x = (i - (kinds.length - 1) / 2) * ((window as any).gap ?? 1.6), rr: [number, number] = [x - 0.01, x + 0.01];
    const p = makePlatform('normal' as any, x, 0.4, 1.6, i % 6); sc.add(p.m);
    const [kind, arg] = k.split(':');
    const h: Hazard = kind === 'peeper' ? makePeeper(x, 1.5, rr, arg === 'gold') : kind === 'moth' ? makeMoth(x, 1.5, rr) : kind === 'snapper' ? makeSnapper(p) : kind === 'lantern' ? makeLantern(x, 1.5, rr)
      : kind === 'brick' ? (makeBrickMan as any)(p, arg === 'armed') : kind === 'crumb' ? (makeCrumb as any)(x, 1.6, rr, arg === 'armed') : kind === 'crayon' ? makeCrayon(x, 1.6, rr) : kind === 'sock' ? makeSockWorm(p) : makeBall(x, 1.6, rr);
    h.vx = Math.abs(h.vx || 0.3) * dir; h.t = t;
    for (let n = 0; n < 60; n++) { if (!updateLost(h, 1 / 600)) updateStuff(h, 1 / 600); }
    if (kind === 'peeper' || kind === 'moth' || kind === 'lantern' || kind === 'snapper') h.m.position.set(h.x, h.y, 0);
    if ((window as any).big) { standOut(h); h.m.traverse((o) => o.layers.set(0)); }
    sc.add(h.m);
  });
  r.render(sc, cam);
};
(window as any).hand = (who: 'dad' | 'mom', curls: number[]) => {
  curls.forEach((c, i) => { const h = makeHand(); h.setWho(who); h.g.position.set((i - (curls.length - 1) / 2) * 4, 2.5, 0); (h as any).pinch ? (h as any).pinch(c, 0.3) : h.pose(c, 0.3); sc.add(h.g); });
  r.render(sc, cam);
};
(window as any).sc = sc; (window as any).THREE = THREE; (window as any).mk = mk; (window as any).render = () => r.render(sc, cam);
(window as any).DAD_GLB = DAD_GLB; (window as any).MILA_GLB = MILA_GLB; (window as any).makeHand = makeHand;
(window as any).ready = true;
(window as any).hands = (P?: number[]) => {
  if (P) (window as any).__pinch = P;
  for (const [i, [who, ry]] of ([['mom', 0], ['mom', 1.2], ['dad', 0], ['dad', -0.6]] as const).entries()) { const h = makeHand(); h.setWho(who); h.pinch(1, 0.3); h.g.position.set((i - 1.5) * 3.6, 2.5, 0); h.g.rotation.y = ry; sc.add(h.g);
    const v = h.pinchAt(new THREE.Vector3()); const dot = new THREE.Mesh(new THREE.SphereGeometry(0.08), new THREE.MeshBasicMaterial({ color: 0x00ff66, depthTest: false })); dot.position.copy(v); dot.renderOrder = 9; sc.add(dot); }
  r.render(sc, cam);
};
(window as any).dangle = async (ts: number[], who = 'dad', dir = 1) => {
  for (const [i, t] of ts.entries()) {
    const h = await mk(who === 'dad' ? DAD_GLB : MILA_GLB, (i - (ts.length - 1) / 2) * 2.6);
    h.play('jump', 0); h.airVy = 6; h.dangle = 1; h.dangleDir = dir; if (who !== 'dad') h.dangleTip = 0.15; for (let k = 0; k < Math.round(60 + t * 60); k++) h.update(1 / 60);
    h.root.updateWorldMatrix(true, true);
    const v = h.nodes.Hips.localToWorld(new THREE.Vector3(...((window as any).att ?? [0, 0.08, -0.14]))); const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05), new THREE.MeshBasicMaterial({ color: 0x00ff66, depthTest: false })); dot.position.copy(v); dot.renderOrder = 9; sc.add(dot);
  }
  r.render(sc, cam);
};
import { chomper, robot, guy, COL } from '../../src/bricks';
(window as any).bricks = (ry = 0.5, jaw = 0.3) => {
  const list = [chomper(), chomper(COL.purple, COL.orange), robot(), robot(COL.red, COL.grey), guy(), guy(COL.green, COL.black)];
  list.forEach((f, i) => { f.g.position.set((i - 2.5) * 1.12, 0.2, 0); f.g.rotation.y = i % 2 ? -ry : ry; if (f.parts.jaw && i < 2) f.parts.jaw.rotation.x = -jaw; f.parts.armL.rotation.z = -0.5; f.parts.armR.rotation.z = 0.5; f.parts.legL.rotation.x = 0.3; f.parts.legR.rotation.x = -0.3; sc.add(f.g); });
  r.render(sc, cam);
};
import { ghost, vampire, zombie } from '../../src/toys';
(window as any).toys = (dark = false) => {
  if (dark) { sc.background = new THREE.Color(0x120c18); sc.children.filter((o: any) => o.isLight).forEach((l: any) => (l.intensity *= 0.35)); }
  [ghost(), vampire(), zombie(), ghost(), vampire(), zombie()].forEach((t, i) => { t.g.position.set((i - 2.5) * 1.05, 0.05, 0); t.g.rotation.y = i < 3 ? 0 : (i % 2 ? -0.7 : 0.7); sc.add(t.g); });
  r.render(sc, cam);
};
import { honeyDo, buzzPhone, vacuum } from '../../src/life';
(window as any).life = (ry = 0) => {
  [honeyDo(), buzzPhone(), vacuum()].forEach((t, i) => { t.g.position.set((i - 1) * 1.7, i === 2 ? -0.35 : 0.05, 0); t.g.rotation.y = ry; sc.add(t.g); });
  r.render(sc, cam);
};
import { bill, slip, alarm, dogBall, sock, rcCar } from '../../src/life';
(window as any).life2 = (ry = 0, from = 0) => {
  [bill(), slip(), alarm(), dogBall(), sock(), rcCar()].slice(from, from + 3).forEach((t, i) => { t.g.position.set((i - 1) * 1.8, 0.05, 0); t.g.rotation.y = ry; sc.add(t.g); });
  r.render(sc, cam);
};
import { garbage, chirper, checkEngine, dishes } from '../../src/life';
(window as any).life3 = (ry = 0) => {
  [garbage(), chirper(), checkEngine(), dishes()].forEach((t, i) => { t.g.position.set((i - 1.5) * 1.75, 0.05, 0); t.g.rotation.y = ry; sc.add(t.g); });
  r.render(sc, cam);
};
(window as any).lifeAll = () => {
  sc.background = new THREE.Color(0x15101f);
  [honeyDo(), buzzPhone(), vacuum(), bill(), alarm(), sock(), garbage(), chirper(), checkEngine(), dishes()].forEach((t, i) => { t.g.position.set((i % 5 - 2) * 1.75, i < 5 ? 2.1 : 0, 0); if (i === 2) t.g.position.y -= 0.4; sc.add(t.g); });
  r.render(sc, cam);
};
(window as any).lifeTwo = () => { sc.background = new THREE.Color(0x15101f); [honeyDo(), bill()].forEach((t, i) => { t.g.position.set((i - 0.5) * 1.6, 0.05, 0); sc.add(t.g); }); r.render(sc, cam); };
