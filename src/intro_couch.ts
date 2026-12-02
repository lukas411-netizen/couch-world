// Couch World's intro: the first time the girls go down through the cushion.
// They sink through the dark under the couch with the lost things drifting past, land in a heap of
// stuffing, are not sure they should keep going, meet a dust bunny that goes boing, and a warm
// light comes on far above. Then the Couch World start screen takes over.
// The shared part (bubbles, skip, remembering) is src/intro.ts; this file is only the stage and the script.
import * as THREE from 'three';
import type { IntroDef, IntroHost, IntroPlayer } from './intro';
import { makeCouchWall, makeFurniture, bigButton, lostSock, popcorn, lostPencil, toyBrick } from './couch';

export const COUCH_INTRO: IntroDef = {
  id: 'couch',
  speakers: { keira: { name: 'Keira', color: '#7a44dc' }, mila: { name: 'Mila', color: '#e0731a' } },
  beats: [
    { cue: 'start', wait: 2.2 },
    { who: 'mila', say: 'Keira? Are we falling?' },
    { who: 'keira', say: 'Falling is faster. We are sinking.' },
    { who: 'mila', say: 'Oh good. I like sinking.' },
    { cue: 'land', wait: 3.4 },
    { who: 'keira', say: 'We are inside the couch. That is not possible.', cue: 'talk' },
    { who: 'mila', say: 'It smells like popcorn.' },
    { who: 'keira', say: 'It is very dark, Mila. We should go back.' },
    { cue: 'eyes', wait: 2.4 },
    { cue: 'boing', wait: 2.6 },
    { who: 'mila', say: 'Something went boing!' },
    { who: 'keira', say: 'Things do not just go boing.', cue: 'talk' },
    { who: 'mila', say: 'Down here they do. Look!', cue: 'glow' },
    { cue: 'up', wait: 1.6 },
    { who: 'keira', say: 'Okay. But we stay together.', cue: 'talk' },
    { who: 'mila', say: 'Last one up is a soggy cracker!', cue: 'hop' },
    { cue: 'leap', wait: 1.25 },
  ],
};

/** What the stage needs from a character model (the jumper's CastHero fits). */
export interface Actor {
  root: THREE.Object3D; nodes: Record<string, THREE.Object3D>; height: number; twirl: number; spin: number; lean: number;
  soft: boolean; crouchOv: number | null; airVy: number | null;
  play(pose: any, fade?: number): void; update(dt: number): void; kick?(amount: number): void;
}
type Sfx = 'drift' | 'land' | 'blink' | 'boing' | 'glow' | 'leap' | 'keira' | 'mila';

const ss = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const SINK = 1.15;          // how fast they sink, metres a second: slow, like a feather bed
const X = [-0.43, 0.43];    // Keira left, Mila right

function glowTex(inner: string, outer: string) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  r.addColorStop(0, inner); r.addColorStop(1, outer);
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function makeCouchIntro(kids: [Actor, Actor], env: THREE.Texture | null, sfx: (s: Sfx) => void) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07040b);
  scene.fog = new THREE.Fog(0x07040b, 7.5, 17);
  if (env) { scene.environment = env; (scene as any).environmentIntensity = 0.22; }
  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
  cam.layers.enableAll();

  // ---- light: a cool glow from the hole above; later a warm one from Couch World
  const hemi = new THREE.HemisphereLight(0x9a90d8, 0x2a1c38, 0.75);
  const key = new THREE.DirectionalLight(0xdde6ff, 1.9); key.position.set(1.2, 6, 4.5);
  const warm = new THREE.DirectionalLight(0xffc27a, 0); warm.position.set(-2.5, 7, 2.5);
  scene.add(hemi, key, key.target, warm, warm.target);

  // ---- the couch's buttoned lining, far back, sliding up as they go down
  const wall = makeCouchWall();
  wall.wall.scale.setScalar(0.3); wall.wall.position.set(0, 0, -8.5);
  const WALL0 = new THREE.Color(0x3a2c46), WALL1 = new THREE.Color(0x4c3552);
  wall.mat.color.copy(WALL0);
  scene.add(wall.wall);
  const tileH = wall.tileH * 0.3;

  // ---- the hole they came through: the living room's light, getting smaller above them
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.25), new THREE.MeshBasicMaterial({ map: glowTex('rgba(255,226,170,1)', 'rgba(255,190,110,0)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  hole.position.set(0.1, 3.3, -1.2);
  scene.add(hole);

  // ---- lost things drifting past in the dark
  interface Drift { o: THREE.Object3D; x: number; y: number; z: number; s: number; rx: number; rz: number; ph: number }
  const drift: Drift[] = [];
  const coinM = new THREE.MeshStandardMaterial({ color: 0xc88a3a, metalness: 0.85, roughness: 0.35, emissive: 0x5a3208, emissiveIntensity: 0.6 });
  const coin = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.014, 20), coinM); m.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(m); return g; };
  const scaled = (o: THREE.Object3D, s: number) => { o.scale.multiplyScalar(s); return o; };
  const makers: (() => THREE.Object3D)[] = [coin, coin, coin, () => scaled(bigButton(), 0.085), () => scaled(lostSock(), 0.1), () => scaled(popcorn(), 0.075), () => scaled(lostPencil(), 0.075), () => scaled(toyBrick(), 0.085), coin, () => scaled(bigButton(), 0.07), () => scaled(popcorn(), 0.06), coin, () => scaled(lostSock(), 0.085), coin];
  makers.forEach((mk, i) => {
    const o = mk();
    const side = i % 2 ? 1 : -1, z = -0.6 - (i * 0.37) % 3.6;
    const x = side * (1.05 + ((i * 0.61) % 1) * (1.1 + -z * 0.35));
    const d: Drift = { o, x, y: -3.5 + ((i * 2.37) % 9.5), z, s: 0.75 + ((i * 0.43) % 1) * 0.5, rx: 0.3 + (i % 3) * 0.25, rz: 0.2 + (i % 4) * 0.2, ph: i * 1.7 };
    o.position.set(d.x, d.y, d.z); scene.add(o); drift.push(d);
  });
  // dust in the air
  const MOTES = 70, mp = new Float32Array(MOTES * 3);
  for (let i = 0; i < MOTES; i++) { mp[i * 3] = (Math.random() - 0.5) * 6; mp[i * 3 + 1] = -3 + Math.random() * 9; mp[i * 3 + 2] = -4 + Math.random() * 5.5; }
  const moteG = new THREE.BufferGeometry(); moteG.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(moteG, new THREE.PointsMaterial({ map: glowTex('rgba(255,244,225,1)', 'rgba(255,244,225,0)'), color: 0xfff0dc, size: 0.07, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  motes.frustumCulled = false; scene.add(motes);

  // ---- the heap of stuffing they land in
  const mound = new THREE.Group();
  const fluffM = new THREE.MeshStandardMaterial({ color: 0xe4d9c6, roughness: 1, emissive: 0x3a2a1a });
  const fluffG = new THREE.IcosahedronGeometry(1, 2);
  const lumps: [number, number, number, number][] = [[-0.5, -0.42, 0, 0.5], [0.45, -0.4, 0.05, 0.48], [0, -0.5, 0.25, 0.55], [-1.15, -0.62, -0.1, 0.56], [1.15, -0.6, -0.05, 0.58], [-1.8, -0.9, 0.1, 0.62], [1.85, -0.92, 0, 0.64], [0.1, -0.6, -0.5, 0.7], [-0.9, -0.75, 0.45, 0.5], [0.95, -0.78, 0.5, 0.52], [-2.5, -1.25, -0.2, 0.7], [2.55, -1.3, -0.3, 0.72], [0, -1.2, 0.3, 1.1]];
  for (const [x, y, z, r] of lumps) { const m = new THREE.Mesh(fluffG, fluffM); m.position.set(x, y, z); m.scale.set(r, r * 0.82, r); mound.add(m); }
  for (const [x, y, z, r] of [[-1.05, -0.08, 0.3, 0.4], [1.35, -0.04, 0.25, -0.5], [0.05, 0.02, 0.62, 0.2]] as const) { const c = coin(); c.position.set(x, y, z); c.rotation.set(-1.2, 0, r); mound.add(c); }
  mound.position.y = -6; scene.add(mound);

  // ---- puffs of fluff when they land
  const puffM = new THREE.SpriteMaterial({ map: glowTex('rgba(240,232,220,.9)', 'rgba(240,232,220,0)'), transparent: true, depthWrite: false, opacity: 0 });
  const puffs = Array.from({ length: 10 }, () => { const s = new THREE.Sprite(puffM.clone()); s.visible = false; scene.add(s); return { s, vx: 0, vy: 0, t: 9 }; });
  function poof(x: number) { for (const [i, p] of puffs.entries()) { if ((i % 2 === 0) !== (x < 0)) continue; p.t = 0; p.s.visible = true; p.s.position.set(x + (Math.random() - 0.5) * 0.3, 0.05, 0.3); p.vx = (Math.random() - 0.5) * 1.6; p.vy = 0.5 + Math.random() * 0.9; } }

  // ---- the dust bunny: a ball of fluff with two round eyes and long soft ears
  const bunny = new THREE.Group();
  const bodyM = new THREE.MeshStandardMaterial({ color: 0x6f6878, roughness: 1 });
  const bBody = new THREE.Mesh(fluffG, bodyM); bBody.scale.set(0.2, 0.18, 0.18); bunny.add(bBody);
  const ears: THREE.Object3D[] = [];
  for (const s of [-1, 1]) { const e = new THREE.Group(); const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.16, 4, 8), bodyM); m.position.y = 0.11; e.add(m); e.position.set(s * 0.08, 0.13, 0); e.rotation.z = -s * 0.25; bunny.add(e); ears.push(e); }
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false });
  const pupilM = new THREE.MeshBasicMaterial({ color: 0x1a1420, fog: false });
  const eyes: THREE.Object3D[] = [];
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.add(new THREE.Mesh(new THREE.CircleGeometry(0.05, 18), eyeM)); const p = new THREE.Mesh(new THREE.CircleGeometry(0.024, 12), pupilM); p.position.set(-0.008, 0, 0.002); e.add(p); e.position.set(s * 0.07, 0.03, 0.175); bunny.add(e); eyes.push(e); }
  const BUNNY0 = new THREE.Vector3(0.9, 0.1, 0.5);
  bunny.position.copy(BUNNY0); bunny.visible = false; scene.add(bunny);
  bodyM.color.multiplyScalar(0.25);   // only its eyes show at first

  // ---- Couch World, far above: seats to bounce on, waiting in the dark until the light comes on
  const seats = new THREE.Group();
  const s1 = makeFurniture('normal', 0, 0, 1.5, 0).group; s1.position.set(-0.62, 3.0, -2.4);
  const s2 = makeFurniture('normal', 0, 0, 1.15, 5).group; s2.position.set(0.95, 3.75, -3.6);
  const s3 = makeFurniture('normal', 0, 0, 1.2, 2).group; s3.position.set(-0.5, 5.3, -4.6);
  seats.add(s1, s2, s3); seats.visible = false; scene.add(seats);
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 9), new THREE.MeshBasicMaterial({ map: glowTex('rgba(255,206,140,.75)', 'rgba(255,190,120,0)'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  shaft.position.set(-0.3, 5.2, -5); scene.add(shaft);

  // ---- the actors
  for (const k of kids) { scene.add(k.root); k.root.visible = true; k.spin = 0; k.lean = 0; }
  const A = kids.map((k, i) => ({ k, fw: 1, y: 0, vy: 0, tw: 0, twTo: 0, crouch: 0, air: true, hopT: 9, bob: i * 1.9 }));

  // Sinking: nothing to push against, so everything floats. Arms drift up and out, knees hang loose,
  // each girl swaying on her own slow time. Keira holds herself tidy; Mila lets it all go.
  const q = new THREE.Quaternion(), eu = new THREE.Euler();
  function bend(k: Actor, name: string, x: number, y: number, z: number, w: number) { const b = k.nodes[name]; if (b) b.quaternion.slerp(q.setFromEuler(eu.set(x, y, z)), w); }
  function floatPose(k: Actor, i: number, t: number, w: number) {
    if (w < 0.01) return;
    const loose = i ? 1 : 0.6, a = Math.sin(t * 0.9 + i * 2.1), b = Math.sin(t * 0.7 + 1 + i), c = Math.sin(t * 1.3 + i * 0.7);
    for (const [sd, sn] of [['L', 1], ['R', -1]] as const) {
      const off = sn > 0 ? a : b;
      const arm = (i ? 2.15 : 1.85) + off * 0.16 * loose, el = 0.55 + (sn > 0 ? b : a) * 0.18 * loose;
      bend(k, 'UpperArm_' + sd, 0.25 + c * 0.08, 0, sn * arm, w);
      bend(k, 'LowerArm_' + sd, -el * 0.5, 0, sn * el * 0.9, w);
      bend(k, 'Hand_' + sd, 0, 0, sn * 0.25, w);
      const th = (sn > 0 ? 0.38 : 0.12) * (i ? 1.25 : 1) + off * 0.1 * loose, kn = (sn > 0 ? 0.75 : 0.35) * (i ? 1.2 : 1) - off * 0.12 * loose;
      bend(k, 'UpperLeg_' + sd, -th, 0, sn * 0.07 * loose, w);
      bend(k, 'LowerLeg_' + sd, kn, 0, 0, w);
      bend(k, 'Foot_' + sd, 0.5, 0, 0, w);
    }
    bend(k, 'Spine', 0.05 + c * 0.03, 0, a * 0.04 * loose, w); bend(k, 'Chest', 0.03, 0, 0, w);
    bend(k, 'Head', 0.16 + b * 0.05, (i ? -0.3 : 0.3), 0, w);
  }

  let phase: 'sink' | 'landing' | 'ground' | 'leap' = 'sink';
  let pt = 0, time = 0, sink = SINK, landed = false;
  let eyesOn = 0, eyesTo = 0, blinkT = 9, bunnyT = -1, glow = 0, glowTo = 0, lookUp = 0, leapT = -1;
  let camW = 0, camH = 0;

  const host: IntroHost = {
    anchor(who) {
      const i = who === 'mila' ? 1 : 0, k = kids[i];
      const v = new THREE.Vector3(k.root.position.x, k.root.position.y + (k.height > 0.5 ? k.height : 1.5) * 1.03 + 0.06, k.root.position.z).project(cam);
      return { x: (v.x * 0.5 + 0.5) * camW, y: (-v.y * 0.5 + 0.5) * camH };
    },
    spoke(who) { sfx(who === 'mila' ? 'mila' : 'keira'); kids[who === 'mila' ? 1 : 0].kick?.(0.9); },
    cue(name, player: IntroPlayer) {
      if (name === 'start') { player.fadeTo(0, 1.6); sfx('drift'); }
      else if (name === 'land') { phase = 'landing'; pt = 0; mound.position.y = -SINK * 2.6; }
      else if (name === 'talk') { A[0].twTo = 0.55; A[1].twTo = -0.5; lookUp = 0; }
      else if (name === 'eyes') { bunny.visible = true; eyesTo = 1; blinkT = 0.9; A[0].twTo = 0.2; A[1].twTo = -0.15; sfx('blink'); }
      else if (name === 'boing') { bunnyT = 0; A[0].twTo = 0.9; A[1].twTo = 0.95; }
      else if (name === 'glow') { glowTo = 1; seats.visible = true; sfx('glow'); A[1].twTo = -0.35; }
      else if (name === 'up') { lookUp = 1; A[0].twTo = 0.1; A[1].twTo = -0.1; }
      else if (name === 'hop') { A[1].hopT = 0; A[1].twTo = -0.3; }
      else if (name === 'leap') { phase = 'leap'; leapT = 0; lookUp = 0; }
    },
  };

  function update(dt: number, player: IntroPlayer) {
    time += dt; pt += dt;
    // ---- going down
    if (phase === 'landing' && !landed) {
      mound.position.y += SINK * dt;
      if (mound.position.y >= 0) {
        mound.position.y = 0; landed = true; phase = 'ground'; pt = 0; sink = 0; sfx('land');
        for (const [i, a] of A.entries()) { a.air = false; a.crouch = 1; poof(X[i]); a.twTo = i ? -0.25 : 0.3; }
      }
    }
    const v = sink;
    wall.tex.offset.y -= v * dt / tileH * 0.55;   // far away, so it slides slower
    for (const d of drift) {
      d.y += v * d.s * dt + (landed ? Math.sin(time * 0.5 + d.ph) * 0.02 * dt : 0);
      if (d.y > 6.2) d.y -= 10;
      d.o.position.set(d.x + Math.sin(time * 0.35 + d.ph) * 0.08, d.y, d.z);
      d.o.rotation.x += d.rx * dt * (landed ? 0.25 : 1); d.o.rotation.z += d.rz * dt * (landed ? 0.25 : 1);
    }
    const pos = moteG.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < MOTES; i++) { let y = pos.getY(i) + (v * 0.8 + 0.04) * dt; if (y > 6) y -= 9; pos.setY(i, y); }
    pos.needsUpdate = true;
    hole.position.y += v * 0.42 * dt; hole.scale.multiplyScalar(Math.max(0.9, 1 - dt * 0.16 * (v / SINK)));
    (hole.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - time * 0.06);

    // ---- the dust bunny
    eyesOn += (eyesTo - eyesOn) * Math.min(1, dt * 10);
    blinkT -= dt; if (blinkT < -0.14 && eyesTo > 0 && bunnyT < 0) blinkT = 0.7 + Math.random() * 0.5;
    const shut = blinkT < 0 && blinkT > -0.14;
    for (const e of eyes) e.scale.set(eyesOn, shut ? 0.08 : eyesOn, 1);
    if (bunnyT >= 0) {
      const t0 = bunnyT; bunnyT += dt;
      bodyM.color.lerp(new THREE.Color(0x8a8292), Math.min(1, dt * 3));
      // three hops, each one higher and further, off into the dark on the right
      const HOPS = [{ d: 0.45, h: 0.5, dx: 0.42 }, { d: 0.55, h: 0.85, dx: 0.7 }, { d: 0.7, h: 1.5, dx: 1.4 }];
      let t = bunnyT - 0.25, x = BUNNY0.x, y = BUNNY0.y, hopStart = 0.25, sq = 0;
      if (t < 0) sq = Math.sin(Math.min(1, bunnyT / 0.25) * Math.PI) * 0.35;
      for (const h of HOPS) {
        if (t0 < hopStart && bunnyT >= hopStart) sfx('boing');
        if (t <= 0) break;
        const u = Math.min(1, t / h.d);
        x += h.dx * u; y = BUNNY0.y + (u < 1 ? 4 * h.h * u * (1 - u) : 0);
        t -= h.d; hopStart += h.d;
      }
      bunny.position.set(x, y, BUNNY0.z); bunny.scale.set(1 + sq * 0.5, 1 - sq, 1);
      for (const [i, e] of ears.entries()) e.rotation.z = (i ? -1 : 1) * (0.25 + Math.sin(bunnyT * 14) * 0.25);
      if (x > 3.6) bunny.visible = false;
    }

    // ---- light
    glow += (glowTo - glow) * Math.min(1, dt * 0.9);
    warm.intensity = glow * 2.6; hemi.intensity = 0.75 + glow * 0.5;
    wall.mat.color.copy(WALL0).lerp(WALL1, glow);
    (shaft.material as THREE.MeshBasicMaterial).opacity = glow * 0.5 * (0.92 + Math.sin(time * 1.7) * 0.08);
    (scene as any).environmentIntensity = 0.22 + glow * 0.3;

    // ---- the girls
    for (const [i, a] of A.entries()) {
      const k = a.k;
      a.tw += (a.twTo - a.tw) * Math.min(1, dt * 5);
      let y = 0;
      if (phase === 'leap') {
        // knees bend, then up and away toward the light: Mila first, Keira half a beat behind
        const t = leapT - (i ? 0 : 0.14);
        if (t < 0.28) { a.crouch = Math.sin(Math.min(1, Math.max(0, t) / 0.28) * Math.PI / 2) * 0.9; k.crouchOv = a.crouch; k.airVy = 0; if (k.soft !== true) { k.soft = true; k.play('jump', 0.12); } }
        else { const u = t - 0.28; if (a.vy === 0) { a.vy = 9.5; sfx('leap'); } y = a.vy * u - 0.5 * 7 * u * u; k.soft = false; k.crouchOv = Math.max(0, 0.9 - u * 9); k.airVy = a.vy - 7 * u; }
      } else if (a.air) {
        // sinking: arms floating up, hair-slow, turning a little as they drift
        if (!k.soft) { k.soft = true; k.play('jump', 0.01); }
        k.crouchOv = 0; k.airVy = -6.5 + Math.sin(time * 0.9 + a.bob) * 1.2;
        y = Math.sin(time * 0.8 + a.bob) * 0.07 + (i ? 0.16 : 0);
        a.twTo = (i ? -0.3 : 0.35) + Math.sin(time * 0.45 + a.bob) * 0.25;
      } else if (a.hopT < 0.62) {
        // Mila cannot stand still when something goes boing
        a.hopT += dt; const u = a.hopT;
        if (u < 0.14) { k.soft = true; k.play('jump', 0.1); k.crouchOv = u / 0.14 * 0.7; k.airVy = 0; }
        else { const w = u - 0.14, T = 0.48; y = Math.max(0, 4 * 0.42 * (w / T) * (1 - w / T)); k.crouchOv = w > T - 0.06 ? 0.5 : 0; k.airVy = (1 - 2 * w / T) * 5; if (w >= T) { a.crouch = 0.7; poof(X[i]); } }
      } else {
        // standing in the fluff: the landing squash, then her ordinary idle
        a.crouch = Math.max(0, a.crouch - dt * 2.4);
        if (a.crouch > 0.02) { k.soft = true; k.play('jump', 0.1); k.crouchOv = ss(a.crouch) * 0.85; k.airVy = 0; }
        else if (k.soft) { k.soft = false; k.crouchOv = null; k.airVy = null; k.play('idle', 0.3); }
      }
      k.twirl = a.tw; k.spin = a.air ? 0 : -lookUp * 0.1;
      k.root.position.set(X[i], y - (a.air ? 0 : 0.04), 0);
      k.update(dt);
      a.fw += ((a.air ? 1 : 0) - a.fw) * Math.min(1, dt * (a.air ? 4 : 9));
      floatPose(k, i, time, a.fw);
    }
    if (phase === 'leap') { leapT += dt; if (leapT > 0.55) player.fadeTo(1, 0.45); }

    for (const p of puffs) {
      if (p.t > 1) { p.s.visible = false; continue; }
      p.t += dt * 1.3; p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.vy *= 1 - dt * 2; p.vx *= 1 - dt * 2;
      const sc = 0.25 + p.t * 0.6; p.s.scale.set(sc, sc, 1); p.s.material.opacity = 0.7 * (1 - p.t);
    }

    // ---- camera: straight on. It drifts in a little once they land and tips up when the light comes on.
    const narrow = cam.aspect < 0.8;
    const dist = THREE.MathUtils.clamp(2.75 / (0.768 * cam.aspect), 5.4, 7.6) - (landed ? ss(pt / 3) * 0.45 : 0);
    const up = ss(lookUp > 0 ? glow * 1.4 : 0) * (narrow ? 0.5 : 0.35) + (phase === 'leap' ? ss(leapT / 0.9) * 0.5 : 0);
    cam.position.set(0, 1.25 + up * 0.6, dist);
    cam.lookAt(0, 1.2 + up, 0);
  }

  function render(renderer: THREE.WebGLRenderer, w: number, h: number) {
    camW = w; camH = h;
    if (cam.aspect !== w / h) { cam.aspect = w / h; cam.updateProjectionMatrix(); }
    renderer.render(scene, cam);
  }

  /** Hand the girls back as they were found. */
  function end() {
    for (const k of kids) { scene.remove(k.root); k.soft = false; k.crouchOv = null; k.airVy = null; k.twirl = 0; k.spin = 0; k.play('idle', 0); }
    wall.tex.dispose();
  }

  return { host, update, render, end, scene, cam };
}
