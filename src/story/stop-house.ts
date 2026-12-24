// STORY MODE stop 0, THE HOUSE: Dad comes home from the plant with glowing shoes, "shoes on, we're going on vacation", and has to
// find the truck keys, round up the kids and grab the plunger. It ends at the truck, where Dad shrinks, which is why he is
// bug-sized on the windshield in the drive that follows.
import * as THREE from 'three';
import { Actor } from './actor';
import { buildHouse, XMIN, XMAX, Z0, Z1, ROOMS, PROPS, COUCH_F, COUCH_L, PLANT_X } from './house';
import { Engine, Def, Hooks, Line, Todo, Box, D, $, phys, loadG } from './engine';

export const HOUSE: Def = {
  music: 'home',
  key: 'cw.story.house.v1', x: 1.9, z: -2.4, x0: XMIN, x1: XMAX, z0: Z0, z1: Z1, cam: [ROOMS.kids[0] + 2.2, XMAX - 2.6],
  items: { keys: [0, 'TRUCK KEYS'], charger: [1, 'PHONE CHARGER'], stool: [2, 'STEP STOOL'], puffs: [3, 'CHEESE PUFFS'], raisin: [4, 'A RAISIN'], shoe: [5, 'THE OTHER SHOE'], jar: [6, 'EMPTY JAR'], goo: [7, 'GREEN GOO'], gold: [8, 'GOLDEN BUG'], letter: [9, 'COUPONS'], coins: [10, '35 CENTS'], plunger: ['🪠', 'THE PLUNGER'] },
  secrets: ['raisin', 'coins', 'letter', 'phone', 'tv', 'gold', 'goo'],
  names: { dad: 'DAD', sis: 'SIS', bro: 'BUD', gary: 'GARY', mom: 'MOM (VOICEMAIL)', tv: 'THE NEWS', phone: 'THE PHONE' }, glyph: { mom: '📞', tv: '📺', phone: '☎️' },
};

export async function house(E: Engine): Promise<Hooks> {
  const { scene, F, S, dad, say, give, take, has, secret, save, tone, add, findPath, npcBox, regrid, refresh, glowTex } = E;
  const H = await buildHouse(scene); E.blockers.push(...H.blockers);
  const [sis, bro] = await Promise.all([Actor.make('sis', ['idle', 'run', 'talk', 'win'], 0.72, 0.85), Actor.make('bro', ['idle', 'run', 'talk', 'win'], 0.66, 0.85)]);
  await sis.wear('story/props/sis-glasses.glb', 'Head', [-0.0283, 18.644, 25.348], [-0.02748, 0.01867, 0.01867, 0.99927], 41.25);   // Luke's pick 2026-12-23: Sis 2 with glasses (fit numbers from story/kids3/README.md)
  for (const a of [sis, bro]) scene.add(a.root); E.cast.sis = sis; E.cast.bro = bro;
  sis.walkClip = bro.walkClip = 'run'; sis.speed = 3.0; bro.speed = 3.2;
  const half = (id: string): [number, number] => (H.props[id] as any)?.half ?? [0.5, 0.4];
  const front = (id: string, dx = 0, gap = 0.5): [number, number] => [PROPS[id].x + dx, Math.min(Z1 - 0.5, PROPS[id].z + half(id)[1] + gap)];

  // ---------- small things that come and go: stool, pickle jar, goo, golden bug, window bugs ----------
  const phys = (c: number, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.3, ...o });
  const stool = new THREE.Group(); { const red = phys(0xe2392f); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.06, 20), red); top.position.y = 0.36; stool.add(top); for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.36, 8), red); l.position.set(Math.cos(i * 1.57 + 0.78) * 0.17, 0.18, Math.sin(i * 1.57 + 0.78) * 0.17); stool.add(l); }
    const ph = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.2, 0.015), phys(0x1d2a4d)); ph.position.set(0, 0.5, 0); ph.rotation.x = -0.25; ph.name = 'phone'; stool.add(ph); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.17), new THREE.MeshBasicMaterial({ color: 0x9be8ff })); scr.position.set(0, 0.5, 0.009); scr.rotation.x = -0.25; scr.name = 'phone'; stool.add(scr); stool.traverse((o: any) => { if (o.isMesh) o.castShadow = true; }); }
  scene.add(stool);
  const jar = new THREE.Group(); { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.18, 16), new THREE.MeshPhysicalMaterial({ color: 0xcdeee0, transparent: true, opacity: 0.45, roughness: 0.05, clearcoat: 1 })); g.position.y = 0.09; const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 16), phys(0xe8b23a)); lid.position.y = 0.195; const pk = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.08, 4, 8), phys(0x4c9a3a)); pk.position.set(0.01, 0.07, 0); pk.rotation.z = 0.4; jar.add(pk, g, lid); jar.position.set(5.95, 0.94, Z0 + 0.34); } scene.add(jar);
  const goo = new THREE.Group(); { const m = new THREE.MeshPhysicalMaterial({ color: 0x4dff3a, emissive: 0x2bd41e, emissiveIntensity: 0.9, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.9 }); for (const [x, z, r] of [[0, 0, 0.2], [0.17, 0.06, 0.11], [-0.14, 0.1, 0.09], [0.05, -0.15, 0.08]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10), m); b.scale.y = 0.38; b.position.set(x, r * 0.25, z); goo.add(b); } const l = new THREE.PointLight(0x5cff48, 1.4, 2.2, 2); l.position.y = 0.3; goo.add(l); goo.position.set(12.75, 0, -1.9); } scene.add(goo);
  const bugSrc = (await Promise.all(['fly3', 'dot', 'hop'].map((n) => loadG(`plunge/bob/${n}.glb`)))).filter(Boolean).map((g) => { const o = g.scene as THREE.Object3D, b = new THREE.Box3().setFromObject(o), s = 1 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y); o.scale.setScalar(s); o.position.set(-((b.min.x + b.max.x) / 2) * s, -((b.min.y + b.max.y) / 2) * s, -b.max.z * s); const p = new THREE.Group(); p.add(o); return p; });
  const bugs: { o: THREE.Object3D; x: number; y: number; ph: number; w: number; h: number; cx: number; cy: number }[] = [];
  if (bugSrc.length) H.windows.forEach(([x, y, w, h], wi) => { const n = wi === 3 ? 2 : 4; for (let i = 0; i < n; i++) { const o = bugSrc[(wi + i) % bugSrc.length].clone(true); const s = 0.26 + ((i * 7 + wi * 3) % 5) * 0.03; o.scale.setScalar(s); o.rotation.z = (i - 1.5) * 0.5; scene.add(o); bugs.push({ o, x: 0, y: 0, ph: i * 1.7 + wi, w: w / 2 - 0.2, h: h / 2 - 0.18, cx: x, cy: y + h / 2 }); } });
  // more of them out on the driveway and all over the truck (Luke: "bugs all over the windows ... on the driveway as you make your way to the car")
  const hoppers: { o: THREE.Object3D; x: number; z: number; ph: number; y: number }[] = [];
  if (bugSrc.length) { const spots: [number, number, number][] = [[16.3, -2.6, 0], [17.0, 2.3, 0], [22.9, 0.4, 0], [23.6, -0.9, 0], [16.2, 0.9, 0], [22.6, 2.6, 0], [19.2, -1.0, 1.52], [20.6, -1.25, 2.38], [21.4, -0.8, 1.5], [18.3, -0.9, 1.35]];
    spots.forEach(([x, z, y], i) => { const o = bugSrc[i % bugSrc.length].clone(true), h = new THREE.Group(); o.rotation.x = -Math.PI / 2; o.position.z = 0; h.add(o); h.scale.setScalar(0.3 + (i % 3) * 0.05); h.rotation.y = i * 1.3; scene.add(h); hoppers.push({ o: h, x, z, y, ph: i * 2.1 }); }); }
  const gold = new THREE.Group(); if (bugSrc[1]) { const o = bugSrc[1].clone(true); o.traverse((m: any) => { if (m.isMesh) m.material = new THREE.MeshPhysicalMaterial({ color: 0xffc928, metalness: 1, roughness: 0.18, emissive: 0x7a5200, emissiveIntensity: 0.5 }); }); o.scale.setScalar(0.24); gold.add(o); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe27a, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(0.7); gold.add(sp); gold.position.set(PLANT_X, 1.32, -2.62); scene.add(gold); }

  const kidsIn = () => (F.broGone ? 1 : 0) + (F.sisGone ? 1 : 0);
  // ---------- the people ----------
  const onCouch = (along: number, out: number): [number, number] => [PROPS.couch.x + COUCH_L[0] * along + COUCH_F[0] * out, PROPS.couch.z + COUCH_L[1] * along + COUCH_F[1] * out];   // a spot along the seat, and out in front of it
  const couchSeat = onCouch(0.55, 0.08), truckSide = (): [number, number] => [PROPS.truck.x - half('truck')[0] - 0.55, 0.6];
  const kidSpot = (i: number): [number, number] => [truckSide()[0] - 1.0 - i * 0.8, 2.2 - i * 0.35];
  const sendKid = (a: Actor, i: number) => { const [x, z] = kidSpot(i); a.y = 0; a.bounce = 0; if (a === bro) a.place(...onCouch(0.55, 0.95)); regrid(); a.play('run'); a.go(findPath(a.x, a.z, x, z), () => { a.play('idle'); a.face(PROPS.truck.x, 0); refresh(); }); };
  const placeAll = () => {
    dad.place(S.x, S.z, 0);
    if (F.sisGone) sis.place(...kidSpot(1), 1.2); else if (F.intro) sis.place(-5.6, 0.7, -1.3); else sis.place(-2.3, 0.6, 0.9);
    if (F.broGone) { bro.place(...kidSpot(0), 1.2); bro.y = 0; bro.bounce = 0; } else { bro.place(couchSeat[0], couchSeat[1], -1.2); bro.y = PROPS.couch.h * 0.44; bro.bounce = 0.16; }
  };
  placeAll();
  if (H.props.gary) { goo.visible = false; E.snap('gary', H.props.gary, 0, PROPS.gary.h, PROPS.gary.h * 1.25); }

  // ---------- the things you can use ----------
  const P = PROPS;
  add('bro', couchSeat[0], couchSeat[1], 1.0, 0.5, onCouch(0.55, 1.0), 'TALK', () => {
    if (has('shoe')) return say([D('One shoe.'), ['bro', "It's wet."], D("It's been through a lot. We all have."), ['bro', 'TRUCK!']], () => { take('shoe'); F.broGone = 1; save(); sendKid(bro, 0); refresh(); });
    if (!F.bro1) return say([D('Have you seen my keys?'), ['bro', 'I gave them to Gary.'], D("Who's Gary?"), ['bro', 'He lives behind the freezer. He likes shiny stuff.'], D("We don't have a Gary."), ['bro', 'We do now. He pays rent in buttons.'], ['bro', "He's got my other shoe too."]], () => { F.bro1 = 1; save(); });
    say(F.keys ? [['bro', "I can't go on vacation with one shoe."], D("People do it all the time.")] : [['bro', 'Gary only trades for cheese puffs. Everybody knows that.']]);
  }, { on: () => !F.broGone, hot: () => !F.bro1 || has('shoe') });
  add('couch', ...onCouch(-0.5, 0.1), 0.6, 0.7, onCouch(-0.5, 1.0), 'SEARCH', () => {
    const n = (F.couch = (F.couch || 0) + 1); save();
    if (n === 1) say([D('...'), D('I found a raisin.')], () => { secret('raisin'); give('raisin'); });
    else if (n === 2) say([D('Thirty-five cents.'), D("That's the vacation fund.")], () => { secret('coins'); give('coins'); });
    else if (n === 3) say([D("A phone charger. And it's warm."), D('Why is it warm.')], () => give('charger'));
    else say([D('Just couch now.')]);
  }, { hot: () => !!F.sis1 && (F.couch || 0) < 3 });
  add('tv', P.tv.x, P.tv.z, 0.9, 0.6, [P.tv.x + 0.35, P.tv.z + 1.05], 'WATCH', () => say([['tv', "...officials say the smell is 'within normal limits'..."], ['tv', "...and remind residents that the deer have 'always looked like that'."], D('Nothing good on.')], () => secret('tv')));
  add('window', -0.9, Z0, 2.2, 0.8, [-0.9, -2.55], 'LOOK', () => say([D('More than this morning.'), D("They're just looking.")]));
  add('door', 2.0, Z0, 1.2, 0.6, [2.0, -2.5], 'LOOK', () => say([D('Bugs on the porch. Big ones.'), D("We'll go out through the garage.")]));
  add('plant', PLANT_X, -2.9, 1.2, 0.5, [PLANT_X + 0.15, -2.25], () => (F.s_gold ? 'LOOK' : 'GRAB'), () => { if (F.s_gold) return say([D("Your mother's fern."), D('It was doing better before I started helping.')]); say([D('Huh. A gold one.')], () => { secret('gold'); give('gold'); }); }, { hot: () => !F.s_gold });
  add('sis', -5.6, 0.7, 0.9, 0.5, [-4.9, 1.3], 'TALK', () => {
    if (F.keys) return say([D('Truck. Now.'), ['sis', "Is there Wi-Fi where we're going?"], D('...'), D('Sure.'), ['sis', "That's the longest you've ever thought about anything."]], () => { F.sisGone = 1; save(); sendKid(sis, 1); refresh(); });
    if (has('charger')) return say([D('One charger.'), ['sis', 'Took you long enough.'], ['sis', "The stool's yours. Don't make it weird."]], () => { take('charger'); F.sisDone = F.stool = 1; save(); give('stool'); });
    if (F.sisDone) return say([['sis', "I'm at four percent. Thanks for nothing."]]);
    say([D('I need the step stool.'), ['sis', "I'm using it."], D('For what?'), ['sis', 'Content.'], ['sis', "Find my charger and it's yours. I'm at three percent."]], () => { F.sis1 = 1; save(); });
  }, { on: () => !F.sisGone, hot: () => (!!F.fridge1 && !F.sis1) || has('charger') || (!!F.keys && !F.sisGone) });
  add('bunk', P.bunk.x, P.bunk.z, 1.2, 0.8, front('bunk', 0, 0.45), 'LOOK', () => say([D('Top bunk: hers. Bottom bunk: his.'), D('Three in the morning: mine.')]));
  add('fridge', P.fridge.x, P.fridge.z, 1.9, 0.6, front('fridge', -0.1, 0.75), () => (F.puffs ? 'LOOK' : 'REACH'), () => {
    if (F.puffs) return say([D('Nothing but mustard. Four kinds.')]);
    if (has('stool')) return say([D("Got 'em.", () => { take('stool'); F.puffs = 1; refresh(); }), D('One for quality control.')], () => give('puffs'));
    say([D('Cheese puffs. Top of the fridge.'), D('Where your mother hides them. From me.'), D("Can't reach. I need the step stool.")], () => { F.fridge1 = 1; save(); });
  }, { hot: () => (!!F.bro1 || !!F.gary1) && !F.puffs });
  add('jar', 5.95, Z0 + 0.34, 1.15, 0.4, [5.95, -2.2], 'TAKE', () => say([D('One pickle left.'), D('...'), D('Empty jar.')], () => { F.jar = 1; save(); give('jar'); }), { on: () => !F.jar });
  add('phone', 7.05, Z0, 1.5, 0.45, [6.85, -2.2], () => (F.s_phone ? 'LOOK' : 'ANSWER?'), () => {
    if (F.s_phone) return say([D('Not yet.')]);
    say([['phone', 'MOM calling.'], D('...'), D('Not yet.'), ['mom', "Hi, it's me. Quick question."], ['mom', 'Why does the raccoon at my work have antennae?'], ['mom', 'Call me.'], D('...'), D('Could be a lot of things.')], () => secret('phone'));
  }, { hot: () => !F.s_phone });
  add('table', P.table.x, P.table.z, 1.0, 0.7, [P.table.x - half('table')[0] - 0.45, P.table.z], 'LOOK', () => {
    if (F.s_letter) return say([D('Cereal for supper again. No complaints.')]);
    say([D('Mail.'), D("'CLEARWATER WASTE SOLUTIONS. Re: Tank 4. URGENT.'"), D('Coupons.')], () => { secret('letter'); give('letter'); });
  }, { hot: () => !F.s_letter });
  add('gary', P.gary.x, P.gary.z, 0.7, 0.6, [P.gary.x + 1.0, -2.0], () => (has('puffs') ? 'TRADE' : 'TALK'), () => {
    if (has('puffs')) return say([D('Trade you.'), ['gary', 'SQUEAK!']], () => { take('puffs'); F.keys = 1; save(); give('keys', () => give('shoe', () => say([D('Pleasure doing business.'), ['gary', '*burp*', () => { F.gooOut = 1; refresh(); E.snd('frog_croak', () => tone(140, 0.4, 0.09, 'sawtooth', 0, 60)); E.snd('tox_splat', undefined, { at: 0.25, vol: 0.6 }); }], D("...That's new."), D('Nobody touch that.')]))); });
    if (F.keys) return say([['gary', 'Squeak.'], D("You're welcome.")]);
    say([D("That's a mouse."), D("That's... most of a mouse."), ['gary', 'Squeak.'], D('Those are my keys.'), ['gary', 'Squeak.'], D("Okay. He's sitting on them harder.")], () => { F.gary1 = 1; save(); });
  }, { hot: () => !F.keys });
  add('goo', 12.75, -1.9, 0.3, 0.45, [12.75, -1.25], 'SCOOP', () => { if (!has('jar')) return say([D("I'm not touching that with my hands."), D('Not again.')]); say([D("I've handled worse."), D('This morning, for example.')], () => { take('jar'); F.goo = 1; save(); secret('goo'); give('goo'); }); }, { on: () => !!F.gooOut && !F.goo, hot: () => true });
  add('freezer', P.freezer.x, P.freezer.z, 1.0, 0.7, front('freezer', 0, 0.45), 'LOOK', () => say([D('Fish sticks from two summers ago.'), D("That's not a best-before date. That's a suggestion.")]));
  add('bench', P.bench.x, P.bench.z, 1.2, 0.8, front('bench', 0, 0.45), () => (F.plunger ? 'LOOK' : 'TAKE'), () => {
    if (F.plunger) return say([D("I'll fix that shelf when we get back."), D("I've been saying that since the Olympics."), D('Not the last ones.')]);
    say([D('Not leaving without this.'), D("It's a plumbing tool, not a hat. I know that now.")], () => { F.plunger = 1; save(); give('plunger'); });
  }, { hot: () => !!F.keys && !F.plunger });
  add('bikes', P.bikes.x, P.bikes.z, 0.8, 0.6, [P.bikes.x - half('bikes')[0] - 0.45, P.bikes.z - 0.5], 'LOOK', () => say([D('Flat. Both of them.'), D("That's on me.")]));
  add('truck', P.truck.x, P.truck.z, 1.4, 1.6, truckSide(), () => (F.keys && kidsIn() === 2 && F.plunger ? 'GET IN' : 'LOOK'), () => {
    if (!F.keys) return say([D('Locked. Need the keys.')]);
    if (kidsIn() < 2) return say([D('Need the kids. Both of them.'), D('I counted.')]);
    if (!F.plunger) return say([D('Forgot something in the garage.')]);
    finale();
  }, { hot: () => !!F.keys && kidsIn() === 2 && !!F.plunger });

  // ---------- the ending: Dad shrinks at the truck ----------
  const finale = () => {
    E.busy = true; sis.root.visible = bro.root.visible = false; tone(180, 0.12, 0.06, 'square'); tone(170, 0.12, 0.06, 'square', 0.25); E.snd('horn', undefined, { at: 0.7, vol: 0.7 }); E.snd('tyres', undefined, { at: 1.3 });
    say([['bro', 'I call the steering wheel!'], ['sis', "You can't reach the pedals."], ['bro', 'YOU do the pedals.'], D('Nobody is driving but'), D('...')], () => {
      E.busy = true; E.resize(-1);
      setTimeout(() => say([D('...Huh.'), ['bro', "DAD'S TINY!"], ['sis', 'Can we keep him like this?'], D('Can either of you drive?'), ['sis', 'No.'], ['bro', 'No!'], D('Good enough.'), D("Don't tell your mother.")], () => { F.done = 1; save(); refresh(); endCard(); }), 1700);
    });
  };
  const endCard = () => E.endCard('THE KIDS ARE DRIVING', "Dad's the size of a bug, so somebody has to keep the windshield clear. Next: the driveway.", 'HIT THE ROAD', 'plunger.html?story=1');
  const ringEl = $('#ring');
  const intro = () => {
    E.busy = true; dad.place(1.95, -2.7, 0); dad.go(findPath(dad.x, dad.z, -1.3, 0.1), () => { E.busy = false; dad.face(-1, -1);
      say([D("Shoes on. We're going on vacation."), ['sis', "It's Tuesday."], D('Best day for it. No lineups.'), ['bro', 'Dad, why are your shoes glowing?'], D("They're new."), ['sis', "Where's Mom?"], D("We're picking her up on the way."), ['sis', 'Does she know that?'], D('She will.'), D('...Keys. I had keys eleven seconds ago.')],
        () => { F.intro = 1; save(); refresh(); sis.play('run'); sis.go(findPath(sis.x, sis.z, -5.6, 0.7), () => { sis.play('idle'); sis.face(-6.6, 0.3); refresh(); }); });
    });
  };

  return {
    showTodo: () => !!F.intro && !F.done,
    todo: () => { const L: Todo[] = [];
    if (!F.keys) { L.push(['Find the truck keys']); if (F.sis1 && !F.sisDone) L.push(['Find her charger', 'sub']); else if (F.fridge1 && !F.puffs) L.push([F.stool ? 'Stool to the fridge' : 'Get the step stool', 'sub']); else if (F.gary1 || F.bro1) L.push([F.puffs ? 'Cheese puffs to Gary' : 'Gary wants cheese puffs', 'sub']); }
    else if (!F.done) { L.push(['Find the truck keys', 'ok']); L.push([`Round up the kids (${kidsIn()}/2)`, kidsIn() === 2 ? 'ok' : '']); L.push(['Grab the plunger', F.plunger ? 'ok' : '']); if (kidsIn() === 2 && F.plunger) L.push(['Get in the truck']); }
      return L; },
    refresh: () => {
    stool.visible = !F.stool || !!F.puffs; if (F.puffs) { const [fx, fz] = front('fridge', -0.1, 0.32); stool.position.set(fx, 0, fz); } else stool.position.set(-6.6, 0, 0.3);
    stool.traverse((o) => { if (o.name === 'phone') o.visible = !F.stool; });
    jar.visible = !F.jar; goo.visible = !!F.gooOut && !F.goo; gold.visible = !F.s_gold;
    },
    dyn: () => { const d: Box[] = [npcBox(sis)]; if (F.broGone) d.push(npcBox(bro)); if (stool.visible) d.push(npcBox(stool.position, 0.2)); return d; },
    start: () => { if (!F.intro) setTimeout(intro, 500); else if (F.done) endCard(); },
    frame: (dt, tAll) => {
      if (((tAll * 12) | 0) !== (((tAll - dt) * 12) | 0)) H.tvDraw(tAll);   // the news, 12 pictures a second
    for (const b of bugs) { b.x = Math.sin(tAll * 0.23 + b.ph) * b.w; b.y = Math.cos(tAll * 0.31 + b.ph * 1.7) * b.h; b.o.position.set(b.cx + b.x, b.cy + b.y, Z0 + 0.03); b.o.rotation.z = Math.sin(tAll * 0.4 + b.ph) * 0.8; }
    for (const h of hoppers) { const k = (tAll * 0.9 + h.ph) % 3.2, hop = k < 0.5 ? Math.sin((k / 0.5) * Math.PI) : 0; h.o.position.set(h.x, h.y + 0.12 + hop * 0.28, h.z); if (hop > 0) h.o.rotation.y += dt * 2.5; }
    const gp = H.props.gary; if (gp) { const s = 1 + Math.sin(tAll * 3.1) * 0.035; gp.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); }
    if (gold.visible) { gold.rotation.y = Math.sin(tAll * 1.3) * 0.5; gold.position.y = 1.32 + Math.sin(tAll * 2.2) * 0.03; (gold.children[1] as THREE.Sprite).material.opacity = 0.55 + Math.sin(tAll * 6) * 0.35; }
    if (goo.visible) goo.scale.set(1 + Math.sin(tAll * 2.4) * 0.05, 1 + Math.cos(tAll * 2.4) * 0.1, 1 + Math.sin(tAll * 2.4) * 0.05);
      const near = E.near, talking = E.talking, shrink = E.morph;
    const ringing = !!F.intro && !F.s_phone && !talking && !shrink && near?.id !== 'phone' && Math.sin(tAll * 1.1) > 0.2; if (ringing) { const [x, y] = E.toScreen(7.05, 1.95, Z0); ringEl.style.display = 'block'; ringEl.style.transform = `translate(calc(${x}px - 50%), ${y}px)`; if (Math.abs(dad.x - 6) < 3.5 && Math.floor(tAll * 9) % 9 === 0 && Math.floor((tAll - dt) * 9) !== Math.floor(tAll * 9)) tone(1900, 0.05, 0.02, 'square'); } else ringEl.style.display = 'none';
    },
    state: () => ({ finale }),
  };
}
