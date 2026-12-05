// The standalone's story: how the family came by the couch (Luke 2026-12-01: "a family that comes into possession of a
// couch that sends them to this world ... funny, mysterious and unique").
// Evening, the end of somebody's driveway: a couch with a sign. FREE, and under that, smaller, please. Then the living
// room: it hums, Dad says it is the fridge, the remote slides down the back by itself, and it goes down a long way.
// The shared part (bubbles, skip, remembering) is src/intro.ts. This plays in the game's own scene, in the living room
// the title uses, so the last picture of the story IS the start screen.
import * as THREE from 'three';
import type { IntroDef, IntroHost, IntroPlayer } from './intro';
import type { CastHero } from './cast';
import type { Room } from './family';
import { SEAT_Y, SPOT, CRACK, COUCH_HALF, DAD_SIT, MOM_SIT, BACK_Y } from './family';
import { makeRemote } from './couch';

export const FAMILY_INTRO: IntroDef = {
  id: 'family',
  speakers: { dad: { name: 'Dad', color: '#a8392e' }, mom: { name: 'Mom', color: '#b9861c' }, iris: { name: 'Iris', color: '#2f5d50' }, lulu: { name: 'Lulu', color: '#c8352f' } },
  beats: [
    { cue: 'curb', wait: 2.6 },
    { who: 'dad', say: 'Would you look at that. A perfectly good couch.', cue: 'point' },
    { who: 'mom', say: 'The sign says FREE.' },
    { who: 'mom', say: 'And under that, smaller, it says PLEASE.' },
    { who: 'dad', say: "People don't know what they've got." },
    { cue: 'home', wait: 3.0 },
    { who: 'lulu', say: 'The couch is humming.', cue: 'hum' },
    { who: 'dad', say: "That's the fridge." },
    { who: 'iris', say: 'The fridge is in the kitchen.' },
    { cue: 'remote', wait: 3.3 },
    { who: 'dad', say: "Where's the remote?" },
    { who: 'lulu', say: 'It went down the back. It goes down a really long way.', cue: 'peer' },
    { who: 'iris', say: "Couches don't go down." },
    { who: 'mom', say: 'This one seems to.' },
    { who: 'dad', say: "Well, somebody go and get it. I'm comfortable.", cue: 'settle' },
    // round 14 (Luke: "the kids make him go and get it. he resists at first with the 'I'm comfortable' line but eventually goes in")
    { who: 'iris', say: 'You lost it, Dad.', cue: 'stare' },
    { who: 'lulu', say: 'YOU go!' },
    { who: 'dad', say: "I'm comfortable." },
    { who: 'mom', say: 'Go on, dear. It is your remote.' },
    { who: 'lulu', say: 'Go! Go! Go! Go!', cue: 'chant' },
    { who: 'dad', say: '...Fine. But I am not happy about it.', cue: 'sigh' },
    { cue: 'out', wait: 0.9 },
  ],
};

export interface View {
  camera: THREE.PerspectiveCamera; fov: number; roomY: number;
  hemi: THREE.HemisphereLight; sun: THREE.DirectionalLight; rim: THREE.DirectionalLight;
  sky: THREE.Object3D; draw(): void;
  dust(x: number, y: number, z: number, n: number): void;
}
type Sfx = 'hum' | 'gone' | 'thump' | 'dad' | 'mom' | 'iris' | 'lulu';
const ss = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

export function makeFamilyIntro(room: Room, cast: CastHero[], hipH: number[], view: View, sfx: (s: Sfx) => void) {
  const [iris, lulu, george, mom, dad] = cast, Y = view.roomY;
  const who: Record<string, CastHero> = { iris, lulu, mom, dad };
  const keep = { hc: view.hemi.color.clone(), hg: view.hemi.groundColor.clone(), sc: view.sun.color.clone(), rc: view.rim.color.clone() };
  let scene: 'curb' | 'home' = 'curb', t = 0, sceneT = 0, hum = 0, humTo = 0, remoteT = -1, peer = 0, push = 0, chant = 0;
  const RS = 0.36;
  const remote = makeRemote(); remote.scale.setScalar(RS); remote.visible = false; room.group.add(remote);
  // round 20 (Luke: "I think the remote passes through lulu"): it lay on the seat and slid back between Lulu and Mom, straight
  // through Mom's hand and Lulu's elbow. Now it lies on TOP of the back of the couch, in the gap between their heads, stands
  // itself up, walks to the edge and drops down the face of the back cushion into the crack, behind everybody's arms.
  const R0 = new THREE.Vector3(0.46, BACK_Y + 0.03, -0.13), RZ = Number(new URLSearchParams(location.search).get('rz') ?? 0.085);
  const head = new THREE.Vector3();
  const KNEEL: Record<string, [number, number, number]> = { Hips: [0.75, 0, 0], Spine: [0.25, 0, 0], Chest: [0.1, 0, 0], Neck: [0.2, 0, 0], Head: [0.45, 0, 0],
    UpperLeg_L: [-0.75, 0, 0.08], LowerLeg_L: [1.72, 0, 0], Foot_L: [0.7, 0, 0], UpperLeg_R: [-0.75, 0, -0.08], LowerLeg_R: [1.72, 0, 0], Foot_R: [0.7, 0, 0],
    UpperArm_L: [-1.5, 0, 0.25], LowerArm_L: [-0.5, 0, 0], Hand_L: [0, 0, 0], UpperArm_R: [-1.5, 0, -0.25], LowerArm_R: [-0.5, 0, 0], Hand_R: [0, 0, 0] };

  function reset(k: CastHero) { k.seat = ''; k.sip = 0; k.lookAt = 0; k.eyeShut = null; k.napping = false; k.soft = false; k.crouchOv = null; k.airVy = null; k.spin = 0; k.twirl = 0; k.lean = 0; k.ov = null; k.ovW = 1; k.root.scale.setScalar(1); k.root.rotation.set(0, 0, 0); k.root.visible = true; k.play('idle', 0); }
  function toCurb() {
    scene = 'curb'; sceneT = 0;
    room.indoors.visible = false; room.curb.visible = true; room.sign.visible = true; room.lamp.intensity = 0; room.tv.intensity = 0; remote.visible = false;
    // the last of the sun behind the houses, the street light just come on
    view.hemi.color.set(0x8f93cc); view.hemi.groundColor.set(0x3a3040); view.hemi.intensity = 0.95;
    view.sun.color.set(0xffd9a0); view.sun.intensity = 1.9; view.rim.color.set(0xff9a5a); view.rim.intensity = 1.2;
    for (const k of cast) reset(k);
    // Dad and Mom at the curb, either side of the sign, turned in to look at it. The girls are still in the car. George is not sure.
    dad.root.position.set(-0.9, Y, 0.95); dad.twirl = 0.95;
    mom.root.position.set(1.05, Y, 1.0); mom.twirl = -0.8;
    george.root.position.set(0.25, Y, 1.75); george.twirl = Math.PI + 0.35;
    iris.root.visible = false; lulu.root.visible = false;
  }
  function toHome() {
    scene = 'home'; sceneT = 0;
    room.indoors.visible = true; room.curb.visible = false; room.sign.visible = false;
    view.hemi.color.copy(keep.hc); view.hemi.groundColor.copy(keep.hg); view.sun.color.copy(keep.sc); view.rim.color.copy(keep.rc);
    view.hemi.intensity = 0.62; view.sun.intensity = 1.05; view.rim.intensity = 0.5;
    for (const k of cast) reset(k);
    dad.seat = 'dad'; dad.eyeShut = 0.5; dad.root.position.set(SPOT.dad.x, Y + SEAT_Y + DAD_SIT - hipH[4], SPOT.dad.z);
    mom.seat = 'mom'; mom.eyeShut = 0.16; mom.root.position.set(SPOT.mom.x, Y + SEAT_Y + MOM_SIT - hipH[3], SPOT.mom.z);
    // the girls sitting for once, legs swinging
    iris.seat = 'kid'; iris.root.position.set(SPOT.kids[0].x, Y + SEAT_Y + 0.07 - hipH[0], 0.3);
    lulu.seat = 'kid'; lulu.root.position.set(SPOT.kids[1].x + 0.03, Y + SEAT_Y + 0.07 - hipH[1], 0.32);
    george.napping = true; george.root.position.set(SPOT.george.x, Y + SPOT.george.y, SPOT.george.z);
    remote.visible = true; remote.position.copy(R0); remote.rotation.set(-Math.PI / 2, 0, 0.5); remote.scale.setScalar(RS);
  }

  const host: IntroHost = {
    anchor(w) {
      const k = who[w]; if (!k) return null;
      k.root.updateMatrixWorld(true);
      (k.nodes.Head ?? k.root).getWorldPosition(head); head.y += 0.3; head.project(view.camera);
      return { x: (head.x * 0.5 + 0.5) * window.innerWidth, y: (-head.y * 0.5 + 0.5) * window.innerHeight };
    },
    spoke(w) { sfx(w as Sfx); const k = who[w]; if (k && !k.seat) k.kick(-2.5); },
    cue(name, player: IntroPlayer) {
      if (name === 'curb') { toCurb(); player.fadeTo(0, 1.4); }
      else if (name === 'point') { dad.play('wave', 0.2); }
      else if (name === 'home') { player.fadeTo(1, 0.5); setTimeout(() => { toHome(); player.fadeTo(0, 1.0); sfx('thump'); }, 620); }
      else if (name === 'hum') { humTo = 0.45; sfx('hum'); lulu.lookAt = 0.5; }
      else if (name === 'remote') { remoteT = 0; humTo = 0.8; }
      else if (name === 'peer') { peer = 1; humTo = 0.5; lulu.ovW = 0; }
      else if (name === 'settle') { humTo = 0.12; dad.eyeShut = 0.4; }
      else if (name === 'stare') { peer = 0; lulu.ov = null; lulu.ovW = 1; lulu.seat = 'kid'; lulu.spin = 0; lulu.twirl = 0; lulu.root.position.set(SPOT.kids[1].x + 0.03, Y + SEAT_Y + 0.07 - hipH[1], 0.32); lulu.play('idle', 0.2); iris.lookAt = -0.6; lulu.lookAt = -0.7; mom.lookAt = -0.5; mom.eyeShut = 0.16; }
      else if (name === 'chant') { chant = 1; }
      else if (name === 'sigh') { chant = 0; dad.eyeShut = 1; dad.kick(-4); }
      else if (name === 'out') { /* the story ends on the start screen's own picture */ }
    },
  };

  function update(dt: number, _player: IntroPlayer) {
    t += dt; sceneT += dt;
    hum += (humTo - hum) * Math.min(1, dt * 3);
    if (scene === 'home') {
      // the remote: nobody touches it.
      if (remoteT >= 0 && remote.visible) {
        remoteT += dt;
        // it stands itself up on end, slides back between them, and drops straight down the back
        const u = remoteT / 2.5, up = ss(u / 0.26), sl = ss((u - 0.3) / 0.4), dn = ss((u - 0.72) / 0.28), len = 0.45 * RS;
        remote.position.set(R0.x, R0.y + up * len - dn * dn * (BACK_Y - SEAT_Y + len * 2 + 0.1), THREE.MathUtils.lerp(R0.z, RZ, sl));
        remote.rotation.set(-Math.PI / 2 * (1 - up) - 0.12 * up * (1 - dn), 0, 0.5 * (1 - up) + Math.sin(t * 26) * 0.05 * up * (1 - dn));
        if (u >= 1) { remote.visible = false; sfx('gone'); view.dust(remote.position.x, Y + SEAT_Y + 0.08, remote.position.z + 0.05, 14); humTo = 0.35; }
        dad.lookAt = -0.25 * ss((u - 0.9) * 4); dad.eyeShut = 0.5 + 0.4 * ss((u - 0.9) * 4);
      }
      // Lulu gets up on her knees and looks down the back
      if (peer > 0) {
        // round 20 (Luke: "her feet go through the couch when she looks down the couch"): she used to stand in a crouch with her
        // feet sunk a foot into the seat. Now she kneels ON the cushion, shins flat on it, and leans over to look down the back.
        lulu.seat = ''; lulu.play('idle', 0.25); lulu.spin = 0; lulu.ov = KNEEL; lulu.ovW = Math.min(1, lulu.ovW + dt * 4);
        lulu.twirl += (Math.PI * 0.94 - lulu.twirl) * Math.min(1, dt * 5);
        lulu.root.position.x = SPOT.kids[1].x + 0.03; lulu.root.position.z = 0.36;
        // her knees rest on the cushion: measure where they are and put them there (her build is set on the bones, so it is measured, not assumed)
        lulu.root.updateWorldMatrix(true, true); const kn = lulu.nodes.LowerLeg_L, ft = lulu.nodes.Foot_L;
        if (kn && ft) { const low = Math.min(kn.getWorldPosition(head).y - 0.075, ft.getWorldPosition(head).y - 0.06); lulu.root.position.y += (Y + SEAT_Y + 0.005 - low) * Math.min(1, dt * 14); }
        iris.lookAt += (0.55 - iris.lookAt) * Math.min(1, dt * 4); mom.lookAt += (-0.45 - mom.lookAt) * Math.min(1, dt * 3); mom.eyeShut = 1;
      }
      // the girls bounce on the cushion, chanting at him
      if (chant > 0) for (const [k, ph] of [[iris, 0], [lulu, 1.3]] as const) { const b = Math.abs(Math.sin(t * 7 + ph)); k.root.position.y = Y + SEAT_Y + 0.07 - hipH[k === iris ? 0 : 1] + b * 0.09; }
      dad.sip = 0;
    } else {
      // at the curb George has a careful sniff, and backs off
      george.root.position.z = 1.75 + Math.sin(t * 0.8) * 0.12;
    }
    room.update(dt, t, hum);
    if (scene === 'curb') { room.lamp.intensity = 0; room.tv.intensity = 0; } else room.lamp.intensity = 3.3;
    for (const k of cast) if (k.root.visible) k.update(dt);
    // the camera: the title's own view of the room; at the curb a slow push in on the sign
    push += dt;
    const th = Math.tan(THREE.MathUtils.degToRad(view.fov / 2)), a = view.camera.aspect;
    const d = Math.max((COUCH_HALF + 0.22) / (th * a), 8.8) * (scene === 'curb' ? 1.06 - 0.05 * ss(sceneT / 9) : 1), hh = th * d;
    view.camera.fov = view.fov; view.camera.updateProjectionMatrix();
    view.camera.position.set(scene === 'curb' ? 0.25 : 0, Y + 1.5, d);
    view.camera.lookAt(0, Y + 1.0 + hh * 0.1, 0);
    view.sky.position.copy(view.camera.position);
  }
  function render() { view.draw(); }
  function end() {
    remote.removeFromParent();
    room.indoors.visible = true; room.curb.visible = false; room.sign.visible = false;
    view.hemi.color.copy(keep.hc); view.hemi.groundColor.copy(keep.hg); view.sun.color.copy(keep.sc); view.rim.color.copy(keep.rc);
    for (const k of cast) reset(k);
  }
  return { host, update, render, end };
}
