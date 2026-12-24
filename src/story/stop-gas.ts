// STORY MODE stop 1, LAST CHANCE GAS: the kids drove here, Dad is back to full size ("it wears off"), and the tank is empty.
// The main job is a swap chain: the pump is prepay and Dad's wallet is in his locker at the plant; Dale from work owes him twenty
// but won't go near his cab because a moth-deer is sitting on the headlights; the deer wants a light; the capsule machine has a
// tiny flashlight for a quarter; Dale pays in a scratch ticket; the dime left over scratches it. And the hose is chewed through,
// which is the first job for the GREEN GOO from the garage (green sticks). Side jobs: the restroom key, the raccoon, the radio,
// the payphone, the ice chest, the orange drip under the tanker.
import * as THREE from 'three';
import { Actor } from './actor';
import { buildGas, XMIN, XMAX, Z0, Z1, PROPS } from './gas';
import { Engine, Def, Hooks, Todo, Box, D, Q, loadG } from './engine';

const CARRY = ['goo', 'gold', 'coins', 'raisin', 'letter'];   // what comes along from the house
export const GAS: Def = {
  music: 'station',
  key: 'cw.story.gas.v1', x: -9.45, z: 1.5, x0: XMIN, x1: XMAX, z0: Z0, z1: Z1, cam: [XMIN + 2.2, XMAX - 2.6], tiny: true, again: 'START THE GAS STATION OVER',
  items: { plunger: ['🪠', 'THE PLUNGER'], goo: [7, 'GREEN GOO'], gold: [8, 'GOLDEN BUG'], coins: [10, '35 CENTS'], raisin: [4, 'A RAISIN'], letter: [9, 'COUPONS'], gold2: [8, 'ANOTHER GOLDEN BUG'],
    light: [0, 'TINY FLASHLIGHT', 2], dime: [1, 'TEN CENTS', 2], ticket: [2, 'SCRATCH TICKET', 2], twenty: [3, 'TWENTY BUCKS', 2], cup: [4, 'PAPER CUP', 2], cupgoo: [5, 'GREEN GOO', 2], wckey: [6, 'RESTROOM KEY', 2], orange: [7, 'ORANGE GOO', 2] },
  secrets: ['board', 'radio', 'coon', 'slush', 'gold2', 'call', 'tank4', 'orange', 'wc'],
  names: { dad: 'DAD', sis: 'SIS', bro: 'BUD', dot: 'DOT', dale: 'DALE', coon: 'THE RACCOON', deer: 'KEVIN', radio: 'THE RADIO', phone: 'THE PAYPHONE' }, glyph: { radio: '📻', phone: '☎️' },
  init: () => { let got: string[] = []; try { const j = JSON.parse(localStorage.getItem('cw.story.house.v1') || 'null'); if (j?.f?.done) got = (j.items as string[]).filter((i) => CARRY.includes(i)); } catch { /* storage blocked */ } return ['plunger', ...got]; },
};

export async function gas(E: Engine): Promise<Hooks> {
  const { scene, F, dad, say, give, take, has, secret, save, tone, add, findPath, npcBox, refresh, glowTex } = E;
  const G = await buildGas(scene); E.blockers.push(...G.blockers);
  const [sis, bro, dot, dale] = await Promise.all([Actor.make('sis', ['idle', 'run', 'talk', 'win'], 0.72, 0.85), Actor.make('bro', ['idle', 'run', 'talk', 'win'], 0.66, 0.85), Actor.make('dot', ['idle', 'talk', 'shrug'], 0.97, 0.85), Actor.make('dale', ['idle', 'talk', 'shrug', 'scratch'], 1.0, 0.85)]);
  await sis.wear('story/props/sis-glasses.glb', 'Head', [-0.0283, 18.644, 25.348], [-0.02748, 0.01867, 0.01867, 0.99927], 41.25);   // Luke's pick 2026-12-23: Sis 2 with glasses (fit numbers from story/kids3/README.md)
  for (const a of [sis, bro, dot, dale]) scene.add(a.root); Object.assign(E.cast, { sis, bro, dot, dale }); sis.walkClip = bro.walkClip = 'run'; sis.speed = 3.0; bro.speed = 3.2;
  const P = PROPS, half = (id: string): [number, number] => (G.props[id] as any)?.half ?? [0.5, 0.4];
  const front = (id: string, dx = 0, gap = 0.5): [number, number] => [P[id].x + dx, Math.min(Z1 - 0.5, P[id].z + half(id)[1] + gap)];

  // ---------- small things: goo puddles, the patch on the hose, bugs on the shop window ----------
  const blob = (col: number, em: number, x: number, z: number, s = 1) => { const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: col, emissive: em, emissiveIntensity: 0.9, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.9 }); for (const [bx, bz, r] of [[0, 0, 0.2], [0.17, 0.06, 0.11], [-0.14, 0.1, 0.09], [0.05, -0.15, 0.08]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r * s, 16, 10), m); b.scale.y = 0.38; b.position.set(bx * s, r * s * 0.25, bz * s); g.add(b); } const l = new THREE.PointLight(col, 1.2, 2.2, 2); l.position.y = 0.3; g.add(l); g.position.set(x, 0, z); scene.add(g); return g; };
  const GOO: [number, number] = [11.6, 2.55], ORG: [number, number] = [10.7, -0.25];
  const green = blob(0x4dff3a, 0x2bd41e, ...GOO, 0.9), orange = blob(0xff8a1f, 0xd45a0a, ...ORG, 0.8);
  const patch = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 10), new THREE.MeshPhysicalMaterial({ color: 0x4dff3a, emissive: 0x2bd41e, emissiveIntensity: 0.9, roughness: 0.08, clearcoat: 1 })); patch.scale.set(1, 1.5, 1); patch.position.set(P.pump1.x - half('pump1')[0] - 0.05, 1.0, P.pump1.z + 0.15); scene.add(patch);
  const beam = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff3a0, blending: THREE.AdditiveBlending, depthWrite: false })); beam.scale.setScalar(0.9); scene.add(beam);
  const bugSrc = (await Promise.all(['fly3', 'dot', 'hop'].map((n) => loadG(`plunge/bob/${n}.glb`)))).filter(Boolean).map((g) => { const o = g.scene as THREE.Object3D, b = new THREE.Box3().setFromObject(o), s = 1 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y); o.scale.setScalar(s); o.position.set(-((b.min.x + b.max.x) / 2) * s, -((b.min.y + b.max.y) / 2) * s, -b.max.z * s); const p = new THREE.Group(); p.add(o); return p; });
  const bugs: { o: THREE.Object3D; ph: number; w: number; h: number; cx: number; cy: number }[] = [];
  if (bugSrc.length) G.windows.forEach(([x, y, w, h]) => { for (let i = 0; i < 5; i++) { const o = bugSrc[i % bugSrc.length].clone(true); o.scale.setScalar(0.24 + (i % 3) * 0.04); scene.add(o); bugs.push({ o, ph: i * 1.7, w: w / 2 - 0.2, h: h / 2 - 0.18, cx: x, cy: y + h / 2 }); } });
  if (bugSrc[1]) { const o = bugSrc[1].clone(true); o.rotation.x = -Math.PI / 2; o.traverse((m: any) => { if (m.isMesh) m.material = new THREE.MeshPhysicalMaterial({ color: 0xffc928, metalness: 1, roughness: 0.18, emissive: 0x7a5200, emissiveIntensity: 0.5 }); }); o.scale.setScalar(0.22); }

  // ---------- the people ----------
  const truckEnd = (): [number, number] => [P.truck.x - half('truck')[0] - 0.6, P.truck.z + 0.2];
  const kidSpot = (i: number): [number, number] => [truckEnd()[0] - 0.3 - i * 0.75, P.truck.z + 1.3 + i * 0.3];
  const BUD1: [number, number] = [7.5, 1.35], BUD2: [number, number] = [12.5, 0.95], DEER2: [number, number] = [13.3, 0.25], SIS1: [number, number] = [1.0, -1.7], SIS2: [number, number] = [8.5, -2.2];
  const deer = G.props.deer, coon = G.props.coon; let deerFly = 0; const deerFrom = new THREE.Vector3();
  const run = (a: Actor, to: [number, number], look: [number, number]) => { a.play('run'); a.go(findPath(a.x, a.z, to[0], to[1]), () => { a.play('idle'); a.face(look[0], look[1]); refresh(); }); };
  const placeAll = () => {
    dot.place(P.counter.x, P.counter.z - half('counter')[1] - 0.5, 0); dale.place(9.9, 2.3, 0.6);
    if (F.full) { bro.place(...kidSpot(0), 1.2); sis.place(...kidSpot(1), 1.2); }
    else if (F.intro) { bro.place(...(F.deerGone ? BUD2 : BUD1), F.deerGone ? 1.2 : 2.6); sis.place(...(F.wc ? SIS2 : SIS1), F.wc ? 0.6 : 3.6); }
    else { bro.place(-10.3, 0.75, 1.2); sis.place(-10.2, 2.05, 1.9); }
    if (deer && F.deerGone) deer.position.set(DEER2[0], 0, DEER2[1]);
  };
  placeAll();
  if (coon) E.snap('coon', coon, 0, P.coon.h, P.coon.h * 1.1); if (deer) E.snap('deer', deer, 0, P.deer.h, P.deer.h * 1.0);

  // ---------- the things you can use ----------
  const goo = () => (has('goo') ? 'goo' : has('cupgoo') ? 'cupgoo' : '');
  const kidsBack = () => !!F.full && !bro.path.length && !sis.path.length;
  // the pumps
  add('pump1', P.pump1.x, P.pump1.z, 1.6, 0.6, front('pump1', 0, 0.6), () => (!F.pump1 || F.full ? 'LOOK' : !F.patched && goo() ? 'FIX HOSE' : F.paid && F.patched ? 'PUMP GAS' : 'LOOK'), () => {
    if (F.full) return say([D('Full. First time since March.')]);
    if (!F.pump1) return say([D('Prepay. Of course.'), D('And something chewed right through the hose.'), D("Those aren't raccoon teeth."), D("That's more teeth than that.")], () => { F.pump1 = 1; save(); });
    if (!F.patched && goo()) return say([D('Green stuff sticks to everything.'), D('Ask my shoes.', () => { take(goo()); F.patched = 1; E.snd('slurp', () => tone(160, 0.35, 0.08, 'sawtooth', 0, 90)); refresh(); }), D('It holds.'), D("That's not up to code. Nothing I've done today is.")], () => { save(); });
    if (F.paid && F.patched) return say([D('Twenty dollars of regular.'), D('...'), D("That's it? That's twenty?")], () => { F.full = 1; save(); for (let i = 0; i < 5; i++) tone(300 + i * 90, 0.1, 0.05, 'triangle', i * 0.09); run(bro, kidSpot(0), [P.truck.x, P.truck.z]); run(sis, kidSpot(1), [P.truck.x, P.truck.z]); refresh(); });
    say(F.patched ? [D('Hose holds. Dot still wants her twenty.')] : [D('Still a hole in the hose.'), D('Need something sticky. Real sticky.')]);
  }, { hot: () => !F.pump1 || (!F.full && ((!F.patched && !!goo()) || (!!F.paid && !!F.patched))) });
  add('pump2', P.pump2.x, P.pump2.z, 1.6, 0.6, front('pump2', 0, 0.6), 'LOOK', () => say([D("'OUT OF ORDER.' Since 2009, says the tape."), D("The tape's in better shape than the pump.")]));
  add('truck', P.truck.x, P.truck.z, 1.4, 1.6, truckEnd(), () => (kidsBack() ? 'GET IN' : 'LOOK'), () => {
    if (!F.full) return say([D('Empty.'), D("The needle's past E. It's pointing at the cup holder.")]);
    if (!kidsBack()) return say([D('Waiting on two kids. Same as always.')]);
    finale();
  }, { hot: () => kidsBack() });
  add('ice', P.ice.x, P.ice.z, 1.0, 0.7, front('ice', 0, 0.45), () => (F.s_gold2 ? 'LOOK' : 'OPEN'), () => { if (F.s_gold2) return say([D('Ice. Six dollars a bag.'), D("It's frozen water, Dot.")]); say([D('Ice, ice, ice...'), D('And one gold bug. Chilled.')], () => { secret('gold2'); give('gold2'); }); }, { hot: () => !F.s_gold2 });
  add('payphone', P.payphone.x, P.payphone.z, 1.5, 0.5, front('payphone', 0, 0.5), () => (!has('coins') && !F.cap ? 'COIN RETURN' : F.s_call ? 'LOOK' : 'ANSWER?'), () => {
    if (!has('coins') && !F.cap) return say([D('Always check the coin return.'), D('Thirty-five cents.'), D('This is the most I have ever made off a phone call.')], () => give('coins'));
    if (F.s_call) return say([D('Wrong number.')]);
    say([['phone', 'RING. RING.'], D('...Hello?'), ['phone', 'This is Clearwater Waste Solutions with a message for... ALL... employees.'], ['phone', 'Do not... return... to work.'], D('Wrong number.')], () => secret('call'));
  }, { hot: () => (!has('coins') && !F.cap && !!F.deer1) || !F.s_call });
  add('sign', P.sign.x, P.sign.z, 2.0, 0.6, [P.sign.x + 0.9, P.sign.z + 0.9], 'LOOK', () => say([D("'Last gas for 90 miles.'"), D("Somebody wrote 'last everything' under it.")]));
  // the shop
  add('dot', P.counter.x, P.counter.z - 0.6, 1.5, 0.7, front('counter', 0, 0.55), () => (has('ticket') ? 'SCRATCH' : F.sis1 && !F.wcKey ? 'ASK' : 'TALK'), () => {
    dot.face(dad.x, dad.z);
    if (has('ticket') && has('dime')) return say([D('Mind if I scratch this here?'), ['dot', "It's a free country. For now."], D('Cherry.', () => E.snd('coin', () => tone(900, 0.05, 0.04, 'square'))), D('Cherry.', () => E.snd('coin', () => tone(1000, 0.05, 0.04, 'square'), { rate: 1.12 })), D('...'), D('Cherry.', () => { take('ticket'); take('dime'); E.jingle(); }), ['dot', 'Huh. Twenty bucks.'], ['dot', 'First winner since the smell started.']],
      () => give('twenty', () => say([D('Twenty on pump one.'), ['dot', "Pump one's got a hole in it."], D('I know a guy.', () => { take('twenty'); F.paid = 1; save(); refresh(); })])));
    if (F.sis1 && !F.wcKey) return say([D('My daughter needs the restroom.'), ['dot', "Key's on the plunger."], D('...'), ['dot', 'Not that one.'], D("How'd you know which..."), ['dot', 'Yours glows.']], () => { F.wcKey = 1; save(); give('wckey'); });
    if (!F.dot1) return say([D('Twenty on pump one.'), ['dot', 'Twenty dollars, then.'], D("My wallet's in my locker. At work."), ['dot', 'So go to work.'], D("We're on vacation."), ['dot', "It's Tuesday."], D('People keep saying that.'), ['dot', 'Cash only. Pump two is broke. And do not feed the raccoon.']], () => { F.dot1 = 1; save(); });
    if (F.paid) return say([['dot', "Seven letters. 'Everything is fine.'"], D('...NOTHING?'), ['dot', 'Fits.']]);
    say([['dot', 'Still twenty.'], D('Still working on it.')]);
  }, { hot: () => !F.dot1 || (has('ticket') && has('dime')) || (!!F.sis1 && !F.wcKey) });
  add('radio', P.counter.x + half('counter')[0] - 0.25, P.counter.z, 1.35, 0.35, [P.counter.x + half('counter')[0] + 0.45, P.counter.z + 0.7], 'LISTEN', () => say([['radio', '...Clearwater reminds you the lake is OPEN for the long weekend...'], ['radio', "...and that swimming is 'at your own discretion'."], D("We're not going to the lake.")], () => secret('radio')), { hot: () => !F.s_radio });
  add('board', 3.35, Z0, 1.6, 0.6, [3.35, -2.0 + 0.0], 'READ', () => say([D("'LOST CAT. Answers to Mittens.'"), D("'Six legs now. Still answers to Mittens.'"), D("'LOST DOG. Very friendly. Flies.'"), D("'FOUND: one normal squirrel.' ...Somebody crossed out 'normal'.")], () => secret('board')), { hot: () => !F.s_board });
  add('slush', P.slush.x, P.slush.z, 1.3, 0.6, front('slush', 0.1, 0.5), () => (!has('cup') && !goo() && !F.patched ? 'TAKE A CUP' : !has('cup') && !!F.s_orange && !has('orange') ? 'TAKE A CUP' : 'LOOK'), () => {
    const cup = () => { if (!has('cup') && ((!goo() && !F.patched) || (!!F.s_orange && !has('orange')))) say([D("'Cups: free. Slush: $1.99.'"), D('Finally, a business I understand.')], () => give('cup')); };
    if (F.s_slush) return cup(), undefined;
    say(!F.wc && !F.full ? [D("The lime one's glowing."), D("Lime shouldn't glow."), ['sis', "It's called 'Electric Lime'."], D("It's unplugged.")] : [D("The lime one's glowing."), D("Lime shouldn't glow."), D("And it's unplugged.")], () => { secret('slush'); cup(); });
  }, { hot: () => !F.s_slush || (!has('cup') && !goo() && !F.patched && !!F.pump1) });
  add('capsule', P.capsule.x, P.capsule.z, 1.2, 0.5, front('capsule', -0.1, 0.55), () => (F.cap ? 'LOOK' : 'TURN'), () => {
    if (F.cap) return say([D('Out of quarters.'), D('The grand prize was the flashlight. I peaked.')]);
    if (!has('coins')) return say([D("'25 cents. Grand prize: a tiny flashlight.'"), D(has('raisin') ? 'I have a raisin.' : 'I have pocket lint.')]);
    say([D('One quarter.', () => E.snd('coin', () => tone(220, 0.12, 0.07, 'square'))), D('...', () => tone(140, 0.2, 0.07, 'square'))], () => { take('coins'); F.cap = 1; save(); give('light', () => give('dime', () => say([D('A flashlight. Batteries included.'), D('Best thing to happen to me today. By a lot.')]))); });
  }, { hot: () => !F.cap && has('coins') && !!F.deer1 });
  add('shelf', P.shelf.x, P.shelf.z, 1.2, 0.8, front('shelf', 0, 0.45), 'LOOK', () => say([D('Jerky, nine dollars. Jerky, nine dollars.'), D("'Mystery jerky', two dollars."), D('No.')]));
  add('sis', SIS1[0], SIS1[1], 0.9, 0.5, [SIS1[0] + 0.7, SIS1[1] + 0.7], 'TALK', () => {
    sis.face(dad.x, dad.z);
    if (has('wckey')) return say([D('Restroom key.'), ['sis', 'Why is it on a plunger?'], D('Everything good is.')], () => { take('wckey'); F.wc = 1; save(); run(sis, SIS2, [dad.x, 0]); refresh(); });
    if (F.sis1) return say([['sis', 'Dad. Key. This is not a drill.']]);
    say([['sis', 'I need the restroom.'], D('Ask the lady for the key.'), ['sis', "I did. She said 'ask your father'."], D('She knows me already.')], () => { F.sis1 = 1; save(); });
  }, { on: () => !F.wc && !F.full && !!F.intro, hot: () => !F.sis1 || has('wckey') });
  // the back lot
  add('sis2', SIS2[0], SIS2[1], 0.9, 0.5, [SIS2[0] + 0.6, SIS2[1] + 0.9], 'TALK', () => {
    sis.face(dad.x, dad.z);
    if (F.s_wc) return say([['sis', 'There was also a moth in there the size of a pizza. It held the door.']]);
    say([['sis', 'Somebody wrote on the wall in there.'], ['sis', "'TANK 4 LEAKS. TELL NO ONE. - D.'"], D('Could be any D.'), ['sis', 'Your name starts with D.'], D("So does Dale's."), ['sis', "Who's Dale?"], D('Nobody. Wash your hands.')], () => secret('wc'));
  }, { on: () => !!F.wc && !F.full && !sis.path.length, hot: () => !F.s_wc });
  add('wc', 7.5, Z0, 1.2, 0.5, [7.5, -2.3], 'LOOK', () => say(F.wc ? [D('Occupied. Or haunted.')] : [D('Locked.'), D("'Key at the counter. No exceptions. Yes, you.'")]), { on: () => !F.wc || !!F.full });
  add('dale', 9.9, 2.3, 1.5, 0.6, [11.0, 2.35], 'TALK', () => {
    dale.face(dad.x, dad.z);
    if (!F.dale1) return say([['dale', "Hey! It's you! Tank 4!"], D('Never heard of it.'), ['dale', 'We carpool.'], D('Not in front of the kids, Dale.'), D('You owe me twenty bucks. Playoff pool.'), ['dale', "Sure, sure. Wallet's in my cab."], ['dale', "And I am not going near my cab."], D('Why not?'), ['dale', "There's a deer on it."], ['dale', "It has wings. It's been looking at me since nine."]], () => { F.dale1 = 1; save(); });
    if (F.deerGone && !F.ticket) return say([['dale', "It moved? It moved. Okay. Okay."], ['dale', "...All I've got is this."], ['dale', "It's a winner. I can feel it."]], () => { F.ticket = 1; save(); give('ticket'); });
    if (!F.deerGone) return say([['dale', "It likes the headlights. I left them on. That's on me."], D('It wants a light. Got it.')]);
    if (!F.s_tank4) return say([['dale', 'Hey. Between us. Tank 4.'], D('...'), ['dale', "The pipe said DO NOT PLUNGE."], D('It said it in very small letters.'), ['dale', 'It was a sign. A big one. With a light on it.'], ['dale', 'You plunged it anyway.'], D("I'm a maintenance man, Dale. I saw a clog."), ['dale', 'It was a valve.'], D('I know that now.')], () => secret('tank4'));
    say([['dale', "They want me to haul this load to the lake. I'm not doing that."], D('Good.'), ['dale', "I'm on lunch."]]);
  }, { hot: () => !F.dale1 || (!!F.deerGone && !F.ticket) || (!!F.ticket && !F.s_tank4) });
  add('deer', P.deer.x, P.deer.z, 1.1, 0.6, [P.deer.x - 1.0, P.deer.z + 0.85], () => (has('light') ? 'FLASHLIGHT' : 'LOOK'), () => {
    if (has('light')) return say([D('Hey. Kevin. Look at this.', () => { F.deerGone = 1; save(); deerFly = 0.001; deerFrom.copy(deer!.position); run(bro, BUD2, DEER2); tone(700, 0.3, 0.05, 'sine', 0, 1400); }), D('Bud. Hold this. Point it at the fence. Do not move.'), ['bro', 'FOREVER?'], D('Till I say.'), ['bro', 'Best vacation EVER.']], () => { take('light'); refresh(); });
    if (!F.deer1) return say([D("That's a deer."), D("That's a deer with a lot going on."), ['bro', 'His name is Kevin.'], D("We're not naming it."), ['bro', 'Kevin likes the headlights.']], () => { F.deer1 = 1; save(); });
    say([D('He wants a light.'), D('I have a plunger.')]);
  }, { on: () => !F.deerGone, hot: () => (!!F.dale1 && !F.deer1) || has('light') });
  add('bro', BUD1[0], BUD1[1], 0.8, 0.45, [BUD1[0] - 0.8, BUD1[1] + 0.5], 'TALK', () => say([['bro', 'Dad. DAD. It has WINGS.'], D('Lots of things have wings.'), ['bro', "Deer don't!"], D('Some do. Now.')]), { on: () => !!F.intro && !F.deerGone && !bro.path.length });
  add('bro2', BUD2[0], BUD2[1], 0.8, 0.45, [BUD2[0] - 0.8, BUD2[1] + 0.6], 'TALK', () => say([['bro', 'Kevin blinked.'], ['bro', 'I think. He has no eyelids.']]), { on: () => !!F.deerGone && !F.full && !bro.path.length });
  add('tanker', P.tanker.x + 1.2, P.tanker.z, 1.6, 1.2, [P.tanker.x + 1.4, P.tanker.z + half('tanker')[1] + 0.6], 'LOOK', () => say([D("Clearwater. That's one of ours."), D("That's one of theirs. I'm on vacation.")]));
  add('orange', ORG[0], ORG[1], 0.3, 0.45, [ORG[0] - 0.1, ORG[1] + 0.75], () => (F.s_orange && has('cup') ? 'SCOOP' : F.s_orange ? 'LOOK' : 'POKE'), () => {
    if (has('orange')) return say([D('Orange pops. Green sticks.'), D("That's more than they told us at orientation.")]);
    if (F.s_orange && has('cup')) return say([D('Gently.'), D('Gently...')], () => { take('cup'); give('orange'); });
    if (F.s_orange) return say([D("I'd take some if I had a cup."), D("I can't believe I just said that.")]);
    say([D("Dale's truck is dripping."), D('Orange. Nobody touch th-', () => { E.flash(); E.snd('puff_pop', () => { tone(90, 0.5, 0.12, 'sawtooth', 0, 40); tone(1200, 0.15, 0.08, 'square'); }); }), D('...'), D('Orange pops. Good to know.')], () => secret('orange'));
  }, { on: () => !has('orange') || true, hot: () => !F.s_orange });
  add('dumpster', P.dumpster.x, P.dumpster.z, 1.2, 0.8, [P.dumpster.x - half('dumpster')[0] - 0.5, P.dumpster.z - 0.4], 'LOOK', () => say([D('Pizza boxes. A boot. Another boot.'), D("Different boot. That's a shame.")]));
  add('coon', P.coon.x, P.coon.z, 0.8, 0.5, [P.coon.x - 0.3, P.coon.z - 0.95], 'TALK', () => {
    if (F.s_coon) return say([['coon', 'Chrrk.'], D('Dot says not to feed you.'), ['coon', 'Chrrk.'], D("I wasn't going to. I have a raisin and it's mine.")]);
    say([D('Antennae.'), D("She wasn't kidding."), ['coon', 'Chrrk.'], D("That's my hubcap."), ['coon', 'Chrrk.'], D('Keep it. It suits you.')], () => secret('coon'));
  }, { hot: () => !F.s_coon });
  add('green', GOO[0], GOO[1], 0.3, 0.45, [GOO[0] - 0.1, GOO[1] - 0.7], () => (has('cup') && !goo() && !F.patched ? 'SCOOP' : 'LOOK'), () => {
    if (has('cup') && !goo() && !F.patched) return say([D('Raccoon drool. Sticky.'), D('I used to have a desk.')], () => { take('cup'); give('cupgoo'); });
    say(goo() || F.patched ? [D('Same stuff as the garage.'), D('It gets around.')] : [D('Green. Sticky. Glowing.'), D("I'm not scooping that with my hands. Not again.")]);
  }, { hot: () => !goo() && !F.patched && !!F.pump1 });

  // ---------- the ending: back in the truck, and the shoes do it again ----------
  const endCard = () => E.endCard('BACK ON THE ROAD', "Dad's bug-sized again and Main Street is crawling. Mom's shift ends at five.", 'HIT THE ROAD', 'plunger.html?story=2');
  const finale = () => {
    E.busy = true; sis.root.visible = bro.root.visible = false; tone(180, 0.12, 0.06, 'square'); tone(170, 0.12, 0.06, 'square', 0.25); E.snd('horn', undefined, { at: 0.7, vol: 0.7 }); E.snd('tyres', undefined, { at: 1.3 });
    say([['sis', "You're big again. So you're driving."], D("I'm driving."), ['bro', 'Aww.'], D('Seatbelts.'), ['bro', 'Can Kevin come?'], D('Kevin has a job here.')], () => {
      E.busy = true; E.resize(-1);
      setTimeout(() => say([D('...'), ['sis', "It's the shoes. It's definitely the shoes."], D('They were on sale.'), ['bro', 'I CALL THE WHEEL!'], ['sis', 'I call not explaining this to Mom.'], D('Signal your turns. That is all I ask.')], () => { F.done = 1; save(); refresh(); endCard(); }), 1700);
    });
  };
  const intro = () => {
    E.busy = true;
    say([['bro', 'I DROVE!'], ['sis', 'I did the pedals. He did the screaming.'], D("We'll call that a learning experience."), ['sis', 'For who?'], D('The mailbox, mostly.')], () => {
      E.busy = true; E.resize(1);
      setTimeout(() => say([D('...Oh good. It wears off.'), ['bro', 'Aww.'], D("Tank's empty. Nobody wander off.", () => { run(bro, BUD1, [P.deer.x, P.deer.z]); run(sis, SIS1, [P.slush.x, P.slush.z]); }), D('...'), D('Great talk.')], () => { F.intro = 1; save(); E.busy = false; refresh(); }), 1500);
    });
  };

  return {
    showTodo: () => !!F.intro && !F.done,
    todo: () => { const L: Todo[] = [];
      if (F.full) { L.push(['Fill the tank', 'ok'], ['Get in the truck']); return L; }
      L.push(['Fill the tank']); if (!F.pump1 && !F.dot1) return L;
      L.push(['Pay Dot twenty bucks', F.paid ? 'ok sub' : 'sub'], ['Fix the chewed hose', F.patched ? 'ok sub' : 'sub']);
      if (!F.paid) { if (has('ticket')) L.push(['Scratch the ticket at the counter']); else if (F.dale1 && !F.deerGone) L.push([has('light') ? 'Show Kevin the flashlight' : F.deer1 ? 'Kevin wants a light' : "Get the deer off Dale's truck"]); else if (F.deerGone) L.push(['Dale owes you twenty']); else if (F.dot1) L.push(['Find twenty bucks']); }
      else if (!F.patched) L.push([goo() ? 'Goo the hose' : 'Find something sticky']); else L.push(['Pump the gas']);
      return L; },
    refresh: () => { green.visible = true; orange.visible = !has('orange'); patch.visible = !!F.patched; beam.visible = !!F.deerGone && !F.full; },
    dyn: () => { const d: Box[] = [npcBox(dale, 0.3)]; if (!bro.path.length) d.push(npcBox(bro)); if (!sis.path.length) d.push(npcBox(sis)); if (deer) d.push(npcBox(deer.position, 0.45)); if (coon) d.push(npcBox(coon.position, 0.4)); return d; },
    start: () => { if (Q.get('at') === 'town') { E.busy = true; E.endCard('NEXT STOP: MAIN STREET', 'You made it out of the gas station. Main Street is being built right now.', 'DRIVE AGAIN', 'plunger.html?story=2'); } else if (!F.intro) setTimeout(intro, 500); else if (F.done) endCard(); },
    frame: (dt, t) => {
      for (const b of bugs) { b.o.position.set(b.cx + Math.sin(t * 0.23 + b.ph) * b.w, b.cy + Math.cos(t * 0.31 + b.ph * 1.7) * b.h, Z0 + 0.03); b.o.rotation.z = Math.sin(t * 0.4 + b.ph) * 0.8; }
      for (const [g, k] of [[green, 2.4], [orange, 3.3]] as [THREE.Group, number][]) if (g.visible) g.scale.set(1 + Math.sin(t * k) * 0.05, 1 + Math.cos(t * k) * 0.1, 1 + Math.sin(t * k) * 0.05);
      if (coon) { const s = 1 + Math.sin(t * 2.6) * 0.03; coon.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); }
      if (deer) { if (deerFly) { deerFly += dt; const k = Math.min(1, deerFly / 1.6), e = k * k * (3 - 2 * k); deer.position.set(deerFrom.x + (DEER2[0] - deerFrom.x) * e, Math.sin(k * Math.PI) * 1.6, deerFrom.z + (DEER2[1] - deerFrom.z) * e); deer.rotation.z = Math.sin(deerFly * 30) * 0.12 * (1 - k); if (k >= 1) { deerFly = 0; deer.rotation.z = 0; refresh(); } }
        else { deer.position.y = Math.abs(Math.sin(t * 1.4)) * 0.03; deer.rotation.y = Math.sin(t * 0.7) * 0.08; } }
      if (beam.visible) { beam.position.set(DEER2[0] + 0.9 + Math.sin(t * 1.7) * 0.06, 0.7 + Math.cos(t * 2.3) * 0.05, DEER2[1] - 0.3); (beam.material as THREE.SpriteMaterial).opacity = 0.75 + Math.sin(t * 9) * 0.1; }
    },
    state: () => ({ finale }),
  };
}
