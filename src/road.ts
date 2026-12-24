// PLUNGER GAME: ROAD TRIP (Luke 2026-12-09: "I say we go all in on the windshield. Wherever the car is is the setting ...
// Day night rain thunder snow hot cold bugs ... But maybe it's just a family vacation.")
// We are in the family car looking out through the windshield. Dad is out on the glass with a toilet plunger while the
// road rushes at us. Flick = he flies that way and plunges on (swings under the cup); tap = he pops straight out off the
// glass and back. Bugs, bird droppings and vacation junk slide down the glass; the wiper sweeps right across (be off the
// glass). Hit while stuck on = wiped down the windshield. The cup only holds a moment. One number: things dodged.
// Same play as phone.ts (the phone-screen test), new setting.
import { gltfLoader } from './gltf';
import { shrinkTextures } from './gltex';
import { loadStreet, loadNose, Street, TILE, NOSE, glassArt, CRISP, TT, ONELOOK } from './roadart';
const DIOCAM = ((q) => [+(q.get('lift') ?? -3), THREE.MathUtils.degToRad(+(q.get('tilt') ?? 0))])(new URLSearchParams(location.search));   // the diorama Driveway's world camera: down at car height, looking straight ahead (Luke 2026-12-22: "looks like im flying ... closer to the ground", driving through the town)
const BIRD = ((q) => [+(q.get('lift') ?? 10), THREE.MathUtils.degToRad(+(q.get('tilt') ?? 8))])(new URLSearchParams(location.search));   // toy town's world camera: how much higher, how far it looks down
import * as THREE from 'three';
import type { CastHero } from './cast';
import type { Audio } from './audio';
import { MARBLE, findBelly, MARBLE_V_DECL, MARBLE_V, MARBLE_F_DECL, MARBLE_COL, MARBLE_ROUGH, MARBLE_EM, MARBLE_WET } from './marble';
import { BELLY, bellyMat, ID, ID0, LAND, heart, cysts, splatTex, GOO_UNI, GOO_V, GOO_FU, GOO_COL, GOO_EM, GOO_WET, type BugId } from './bugfx';
import { Fx, C } from './vfx';
import { DadLife } from './dadlife';
import { CarFolk } from './carfolk';
import { RoadMusic, type Track } from './roadmusic';
import { RoadSfx } from './roadsfx';
import { goCss, GO_HTML, GO_PRESS_MS, goIcon, goSkin, type GoIcon } from './gobtn';
import { NAMES } from './bugnames';
import { BUGCARD_CSS, BugCard, type CardBug } from './bugcard';
import { HOWTO_CSS, HOWTO_HTML, LESSON_HTML, HowTo, PHOTOS, TH, pol } from './howto';
import { BELLIES } from './bellies';
import { GooCover } from './boomgoo';
import { BELLY_CSS, BELLY_KEYS, bellyZip, bellyChip, bellySprite, glovebox } from './bellyui';
import { BELLY_BY, type BellyKey } from './bellies';
import { Hazards, HAZ_CSS, HAZ_SVG, HAZ_TIPS, HAZ_WHY, HAZ_AFTER, HAZ_FAIL } from './hazards';
import { hasEyes, addEyes, driveEyes, newEyes, goldEyes, BOB, type EyeState } from './bugeyes';
import { DadFace } from './dadface';
import { WHO_CSS, whoButton, whoPicker } from './whoui';
import { makeCup, makeCup2, makeHandle2, DADBOB, TINY, HANG, SLAM, PUSH, FLY, STAB, canvasTex, ringTex, fogTex, type Ov } from './plunge';

export interface RoadHost {
  renderer: THREE.WebGLRenderer;
  env: THREE.Texture | null;
  audio: Audio;
  vibrate(ms: number): void;
  done(): void;
}

const GZ = 1.9;              // the glass (Dad hangs at z 0, the handle bridges the gap)
const VIEW_H = 14.5;           // Dad is about 1.9 tall: small on the screen
const L = 1.75;              // cup to hips
const GRIP = 1.2;            // how long the rubber holds
/** Luke 2026-12-13: Dad doesn't fall off just for hanging there. The cup only lets go when a curve shakes it loose (or a bug, the wiper, a sting...). ?grip = the old 1.2 s cup */
const HOLD = !/[?&]grip\b/.test(location.search);
const G = 34;                // falling
const JUMP_Z = 3.6;          // how far off the glass he goes in a jump
const STEP = 1 / 120;
const GY = -7.2;             // the road, far enough down that its near edge hides behind the dashboard
const CUP = 0.68;            // the cup's size
const TINY_UP = +(new URLSearchParams(location.search).get('tup') || 0);
const BOB_DROP = +(new URLSearchParams(location.search).get('bobdrop') || 0.16);
const HD_Q = new URLSearchParams(location.search).get('hd'), HD_SKIN = HD_Q !== '0', HD_DIR = HD_Q === 'simple' ? 'bobsimple' : 'bobhd';   // ?hd=simple: the flatter, less-detail test skins   // ?hd=0: the manual close-up uses the small in-game skin (before 2026-12-15)
const SWAY_A = 0.3, SWAY_W = 2.3, STORY_BUG_X = 2.0;   // the start card: how far Dad sways on the plunger and how fast; the Driveway's first bug sits clear of him on the right
const FIST_NEAR = 0.56, FIST_FAR = 0.85;   // how far apart his fists may be and still both hold the stick
const SAG_TILT = +(new URLSearchParams(location.search).get('sagt') || 1.0), SAG_BEND = +(new URLSearchParams(location.search).get('sagb') || 0.6);   // plunger b: how far the lip tips back and the bell bends
const FLICK = 2.0;           // a flick this long on the glass sends him this many times as far
const MAXD = 6.2, MIND = 1.3; // the farthest and the least a flick moves the cup
const TAP_MAX = 0.28;        // less movement than this is a tap: pop straight out and back
const POP = 0.52;            // how long a pop keeps him off the glass
// COFFEE is a stimulant (Luke 2026-12-12, balancing pass): short, and while it lasts he flies faster, plunges harder
// (the bug next to the one he lands on goes too) and a tap keeps him off the glass half a second longer. The cup never slips.
/** the double wipe (Luke 2026-12-12: "I like the double wipe but maybe we start it in level 3"): from the Highway on the wiper goes up AND back,
 *  a double timed hop. Same warning and same sweep speed; it pauses this long between. ?wipe2 forces it on every stop for tests */
// GROOVE (Luke 2026-12-13, test liked at 4:59 PM: "Yeah it's good", now the normal game; ?nogroove = off): glass hits tuned to the music's chord and nudged onto the beat. GLASS_F = each take's main
// note in Hz (tools/sfx/glass.py GAME order) so it can be bent to the chord
const GROOVE = !/[?&]nogroove\b/.test(location.search), GLASS_F = { glass_big: [196, 262, 72, 330, 148], glass_mid: [180, 210, 310] };
const WIPE2_ALL = /[?&]wipe2\b/.test(location.search), WIPE2_GAP = 0.4;
// ONE SKILL tests (Luke 2026-12-13, after the nephews' playtest: "something to grab onto, some skill you can hone").
// ?skill=a BULLSEYE (flick strength, hit dead centre), ?skill=b CLIMB THE GLASS (bug to bug, up), ?skill=c WAVES (clear the glass before the wipe).
// Each one strips the extras (puffers, hotheads, colour blast, fever, coffee, power, curve, red rings, creatures, hail) and gets the big green GO.
const SKM = ((/[?&]skill=([abc])/.exec(location.search) || [])[1] || '') as '' | 'a' | 'b' | 'c';
// ?tap (Luke 2026-12-21, after kids AND adults all tapped the bug by instinct): TAP A BUG = Dad flies to it and plunges it, tap bare
// glass = he hops off (the wiper dodge). The flick still works. The skill moves to the BEAT: after he lands on a bug a ring closes in
// on the cup and goes green; tap the next bug while it's green and the streak (points, FEVER, star 2) lives. Too soon (tapping while
// he's still flying, or spamming) or too late and the streak starts over. Bugs also get away sooner, so the order you take them matters.
const TAP = /[?&]tap\b/.test(location.search) && !SKM;
const TAP_R = 1.25;               // a tap this close to a bug (on the glass) goes for it
const BEAT_LO = 0.16, BEAT_HI = 0.62;   // the green part of the ring, in seconds after he lands on a bug
const TAP_ESC = 0.8;              // bugs get away this much sooner
// TAP TEACHES THE FLICK (Luke 2026-12-21 picked "keep flick, fix teaching" after the tap test had "no skill"): everyone taps the bug,
// so a tap on a bug shows the flick right there: a ring on that bug and the thumb flicking from Dad toward it, "FLICK!". Dad stays put
// (no hop), time does NOT slow (Luke 2026-12-11: slow-mo hints feel like lag). It stops after FH_N real flicks. Never while the wiper
// is coming (a tap there is the dodge). ?noteach = off.
const FH = !/[?&]noteach\b/.test(location.search), FH_N = 6, FH_T = 1.6;
const OLDSPLAT = /[?&]oldsplat\b/.test(location.search), SPL_HOLD = 0.2, SPL_SAFE = 1.2, SPL_LIFE = 2;   // splats: full for a blink, then gone in 2 s, slippery for the first 1.2 s (Luke 2026-12-15: 5.5 s still too slow, clean the screen up; ?oldsplat = 14 s like before)
const SKA = SKM === 'a', SKB = SKM === 'b', SKC = SKM === 'c';
// ?boom (Luke 2026-12-13): every bug is a time bomb. Leave one too long and it blows, goo over the whole windshield, start the stop again. ?boom=8 sets every fuse to 8 s
// ?porc (Luke 2026-12-13): Gus the porcupine bug turns up on every stop but the driveway. 5 s after he lands he fires his quills all round him: a quill that hits Dad knocks him off. For a wilderness stop later
const PORC_FORCE = /[?&]porc\b/.test(location.search), PORC = !/[?&]noporc\b/.test(location.search) && !SKM, PORC_LV = 3, PORC_T = 3;   // part of the game (Luke approved 2026-12-13): Gus comes once a stop from the Hailstorm on; ?porc = every stop but the driveway, ?noporc = never   // Luke 2026-12-13: 3 s (was 5)
// ?move (Luke 2026-12-13): the bugs move on the glass. Crawlers wander, hoppers hop, runners scuttle off when Dad lands near them, so you lead the flick
// (no aim snap onto a crawler or a hopper). Now and then one turns all the way round, so you see them from every side.
// Bert the jackhammer weevil (Luke's pick C, drill-bit snout) comes too: he walks, rears up and hammers the glass. Three hammerings crack the windshield and the run is over
// Luke 2026-12-13 12:23 PM PT: "make them part of the game": moving bugs from the Gas Station (stop 2), Bert from the Highway (stop 3). ?move still turns both on everywhere, the driveway too
const PRESS_T = 0.2, PRESS_D = 1.1, FLIP_D = 1.9;   // a bug that takes more than one hit: how long it stays pressed under the cup, how far back the cup sits, how far Bert flips (2026-12-15)
const STICK = /[?&]belly\b/.test(location.search), GRIP_ALL = !/[?&]grip=two\b/.test(location.search),   /* Luke 2026-12-23 11:06 AM PT: 'i like that behaviour. lets make it default for all the bugs from now on' (?grip=two = only the tick + go beetle) */ GRIP_OFF = /[?&]hover\b/.test(location.search), GRIP_CI = [7, 57];   // Luke 2026-12-23 (second go): belly-to-the-glass hid what the bugs look like ("they look best from face on or the side"), so it is only ?belly now. GRIP = they face you and the GLASS shows they are stuck to it: tick + go beetle first (?grip=all = every bug, ?hover = off)
const STICK_OLD = !/[?&]hover\b/.test(location.search);   // Luke 2026-12-23: bugs never just hover. On the glass they are planted on their feet and crawl with their legs; in the air the winged ones beat their wings (?hover = before)
const STORY = new URLSearchParams(location.search).has('story') ? Math.max(1, Math.min(2, +(new URLSearchParams(location.search).get('story') || 1) || 1)) : 0;   // came from STORY MODE (story.html): straight into the Driveway, and a win goes back to the story
const WINGED = new Set(['moth', 'skeeter', 'firefly', 'stink', 'dot', 'fly3', 'june', 'batbug', 'hopper', 'stalk', 'rainbow', 'tenline', 'gobeetle', 'beetle', 'stalk2', 'stalk3', 'skeeter2', 'gob2', 'herc', 'prionus', 'mantis', 'leaf', 'rosy']);
const MOVE = /[?&]move\b/.test(location.search) && !SKM, MOVE_LV = 0, JACK_LV = 2, JACK_CI = 25, JACK_WALK = 0.35, JACK_REAR = 0.35, JACK_DRILL = 0.7, JACK_HP = 3, JACK_KB = 0.75;   // Luke 2026-12-13: quicker (all three goes inside ~5 s) and three stomps to squash him
/** ?zap (Luke 2026-12-13): Rod, a rare hopping bug full of electricity, once a stop. Plunge him (a small pickup) and a solid blue ZAP button is yours
 *  until you use it: press it and lightning hits every bug on the glass, each bursts like a star. The big moment is the button, not Rod */
const ZAP_FORCE = /[?&]zap\b/.test(location.search), ZAP = !/[?&]nozap\b/.test(location.search) && !SKM, ZAP_LV = 1;   // part of the game (Luke approved 2026-12-13): Rod comes once a stop from the Gas Station on; ?zap = every stop, ?nozap = never
// Gail the storm spider (Luke 2026-12-13): the tunnel's special. Drops on a silk line, shoots a web; a hit sticks Dad to the glass for 2 s (holds through a curve, but the wiper gets him). Once a stop. ?storm = straight to the tunnel, and she comes early
const STORM = /[?&]storm\b/.test(location.search) && !SKM, STORM_CI = 27, STORM_WEB = 2, STORM_SHOTS = 3, STORM_AIM = 0.85, STORM_LOCK = 0.5, STORM_FLY = 0.42, STORM_R = 1.15;
const BOOM = /[?&]boom\b/.test(location.search) && !SKM, BOOM_S = +(new URLSearchParams(location.search).get('boom') || 0), BOOM_T = [9, 7, 6, 6, 6, 6, 6, 6, 6, 6];   // Luke: shorter (was 14/11/10)
// ?waves (Luke 2026-12-13: "things get out of control for awhile but then all of the sudden there's a calm", Plants vs Zombies style).
// Every stop after the driveway comes in THREE swarms, each a bit nastier. Before one: a buzz builds and the sky goes dark, a cloud of bugs comes up the road,
// then the swarm hits the glass. Clear it and the sun comes out, the music softens and the family gets ONE line in. No "WAVE 1 OVER" sign: the bar has three bumps
const WAVES = !/[?&]nowaves\b/.test(location.search) && !SKM;   // Luke 2026-12-13 12:05 PM PT: "that is working. I like the pace." On for everyone; ?nowaves = the old steady chaos
// Luke 2026-12-13 9:44 AM PT: "a long break in a break with a frantic pace. It needs to be more subtle." So, the way Plants vs Zombies does it: the stop is
// a steady FLOW (lighter than the plain game), and at each flag a short HUGE swarm spikes it. The wiper ends the swarm, a breath (1.6 s), and the flow is back.
// The calm is the flow, felt against the spike before it
const WV_AT = [0.33, 0.66, 1];       // where each swarm ends (a flag on the bar), a share of the bugs before the boss
const WV_HUGE = [5, 6, 7];           // the last this many bugs before a flag are the huge swarm
const WV_FLOW = 1.25, WV_SP = [0.62, 0.56, 0.5];   // the gap between bugs (x the stop's own) in the flow, and in each swarm
const WV_BURST = [3, 4, 5];          // how many hit the glass at once when a swarm lands
const WV_BUILD = 2.0, WV_CALM = 1.6, WV_MOP = 6, WV_GRACE = 3.5;   // the buzz before, the breath after, the longest the last stragglers get (stops with no wiper)
// GET THEM ALL (Luke 2026-12-13: "you should have to kill all the bugs to pass the level ... you can still finish the level if you don't, but to unlock the next level
// you have to kill them all. The bugs need to wander off eventually and it gets harder as the levels progress"). A plain bug that sits on the glass this long flies off
// (it GOT AWAY); one the wiper throws off is gone too, so get them before it comes (the wiper that ends a swarm waits up to WV_GRACE for the glass to clear). Make the stop with none got away = CLEAN SWEEP, and only that opens the next stop (it replaces the star gates).
// The golden bug, the puffers, Gus, Bert, the creatures and the bosses have their own rules and never count
const ESC_T = [18, 14, 13, 10, 9, 9, 8, 8, 7, 7], ESC_WARN = 2.2;
const WV_LINE: [string, string][] = [
  ['KIDS', 'Is it over?'], ['DAD', 'That’s all of them.'], ['MOM', 'Don’t jinx it.'],
  ['KIDS', 'One’s on your face.'], ['MOM', 'Honey. Your face.'], ['DAD', 'I’ve made peace.'],
  ['KIDS', 'Again!'], ['MOM', 'I packed sandwiches.'], ['DAD', 'Nobody open a window.'], ['KIDS', 'It’s quiet. Too quiet.'],
  ['KIDS', 'We’re adopted.'], ['KIDS', 'Telling my therapist.'],
  ['MOM', 'Stay in the car.'], ['DAD', 'I can hear more.'], ['KIDS', 'Can we get fries?'],
];
const WV_SAY = ['Here they come.', 'Oh good. More.', 'That’s a lot.'];   // Dad, under his breath, as the next one comes
const A_PERF = 0.3, A_GOOD = 0.66, A_HIT = 1.05;   // bullseye: within this of the middle = PERFECT, GOOD, and the edge (he slips off)
const C_WAVES = [4, 5, 5, 6, 7];   // waves: bugs in each wave
const ZIP_W = 0.08, ZIP_GO = 0.17, ZIP_HOLD = 0.32;   // coffee run: the world at 8% speed, 0.17 s across, 0.32 s on each plunge (real seconds)
const JOE = 6, JOE_FLY = 0.72, JOE_POP = 0.5, JOE_JOLT = 1.8;

const LINES = [
  'The wipers work.',
  'Are we there yet?',
  'Next rest stop. Please.',
  'That was a June bug. It’s July.',
  'Tell your mother to pull over.',
  'Five more miles.',
  'It’s a plumbing tool. I know that now.',
  'Nobody touch the washer fluid.',
  'This is still better than the middle seat.',
];
const WIDE = 4, SMALL = 5;
const BUGS = ['fly', 'lady', 'moth', 'beetle', 'mosq'];
function pic(n: string) { const t = new THREE.TextureLoader().load(`plunge/${n}.png`); t.colorSpace = THREE.SRGBColorSpace; return t; }
function webTex() { return canvasTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 4; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 124, 128 + Math.sin(a) * 124); g.stroke(); } for (let r = 26; r < 126; r += 22) { g.beginPath(); for (let i = 0; i <= 10; i++) { const a = i / 10 * 6.283, a2 = (i - 0.5) / 10 * 6.283; if (!i) g.moveTo(128 + r, 128); else g.quadraticCurveTo(128 + Math.cos(a2) * r * 0.86, 128 + Math.sin(a2) * r * 0.86, 128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.stroke(); } }); }
/** the family in the car, and what Dad says back through the glass */
const CHAT: [string, string, string][] = [
  // ONE voice per line (Luke 2026-12-13: no back and forth). Family lines are [who, line, ''], Dad alone is ['', '', line]
  ['', '', 'It’s a plumbing tool. I know that now.'],
  ['KIDS', 'Dad, people are looking.', ''],
  ['', '', 'This is the plan.'],
  ['MOM', 'Honey, come inside.', ''],
  ['', '', 'I am the view.'],
  ['MOM', 'The neighbours are filming.', ''],
  ['', '', 'Slide my coffee under the wiper.'],
  ['KIDS', 'We’re adopted.', ''],
  ['', '', 'Tell them I’m outside.'],
  ['MOM', 'We should have flown.', ''],
  ['', '', 'I am flying.'],
  ['KIDS', 'Telling my therapist.', ''],
  ['KIDS', 'Dad’s on the car again.', ''],
  ['', '', 'Best seat in the car.'],
  ['MOM', 'He wanted to do this.', ''],
  ['KIDS', 'I have to pee.', ''],
  ['', '', 'Mom’s driving. I’m managing.'],
  ['MOM', 'Everybody buckled?', ''],
  ['KIDS', 'Is this normal?', ''],
  ['', '', 'Don’t wait up.'],
  ['MOM', 'I told him to bring a jacket.', ''],
  ['KIDS', 'Is Dad allowed out there?', ''],
  ['', '', 'I can still see the house.'],
  ['MOM', 'Somebody tell Grandma we’ll be late.', ''],
];
/** after a run the family says what everybody saw (Luke 2026-12-12: no time to read in the frenzy, so the talk is before and after).
 *  The writing bar (Luke 2026-12-12): OBLIVIOUS understatement. The family is calm and mundane about absurd chaos, Dad states the obvious flat.
 *  "Should we stop the car?" after a giant wiper flings him. "It's a plumbing tool. I know that now." Short, no explanations, no names.
 *  Each cause has a few; the first is the one Luke already kept, then they take turns. ONE voice shows, never a back and forth (Luke 2026-12-13):
 *  the family line alone, or with no family line, Dad alone. */
const AFTER: Record<string, [string, string, string][]> = {
  wiper: [['MOM', 'Was that me?', ''], ['', '', 'I’m on the hood.'], ['MOM', 'Should we stop the car?', ''], ['', '', 'We’ve met.'], ['MOM', 'Did the wiper get him again?', ''], ['', '', 'Let’s not make a thing of it.']],
  web: [['', '', 'I was all tied up.'], ['KIDS', 'The spider won.', ''], ['', '', 'I had plans.'], ['MOM', 'Why didn’t you move?', ''], ['', '', 'I saw it coming. I just couldn’t leave.']],
  grip: [['', '', 'I got off.'], ['KIDS', 'Dad fell off.', ''], ['MOM', 'He’ll catch up.', ''], ['', '', 'I’m in the ditch.'], ['KIDS', 'Is Dad allowed out there?', ''], ['', '', 'Let’s not make a thing of it.']],
  splat: [['', '', 'That was not a bug.'], ['KIDS', 'Dad slipped in the guts.', ''], ['', '', 'Slippery. Noted.'], ['MOM', 'Wipe your feet before you come in.', '']],
  bug: [['KIDS', 'A bug sat on Dad.', ''], ['', '', 'I’ve seen things. Mostly bugs.'], ['MOM', 'Something big just hit the glass.', ''], ['', '', 'It’s his windshield now.'], ['KIDS', 'Dad’s under that one.', '']],
  bee: [['', '', 'Right in the flannel.'], ['MOM', 'Are you allergic to bees?', ''], ['', '', 'We’re about to find out.'], ['KIDS', 'The bee got Dad.', '']],
  frog: [['', '', 'It licked me.'], ['KIDS', 'Can we keep the frog?', ''], ['', '', 'He kept me.'], ['MOM', 'Wash your face before Grandma’s.', '']],
  hot: [['', '', 'Took it personally.'], ['MOM', 'What did you say to him?', ''], ['', '', 'I plunged his friend.']],
  puff: [['', '', 'I’m covered in something.'], ['MOM', 'Is this covered by insurance?', ''], ['KIDS', 'Something popped.', ''], ['', '', 'Mostly me.']],
  spr: [['', '', 'I showered already.'], ['MOM', 'You’re soaking wet.', ''], ['', '', 'It’s raining. Just on me.']],
  ball: [['', '', 'Good foot on that kid.'], ['KIDS', 'Can we keep the ball?', ''], ['', '', 'Nobody tell him he scored.']],
  hail: [['', '', 'Ice. Sure. Why not.'], ['KIDS', 'It got Dad.', ''], ['', '', 'I’m dented.'], ['MOM', 'I’ll add it to the list.', '']],
  quill: [['KIDS', 'Dad, you look like a cactus.', ''], ['', '', 'I’m a pincushion now.'], ['MOM', 'Hold still. I’ll get the tweezers.', ''], ['', '', 'He kept some of me.']],
  crack: [['MOM', 'Is that the windshield?', ''], ['', '', 'It was.'], ['MOM', 'We just had that fixed.', ''], ['', '', 'That one’s coming out of my allowance.'], ['KIDS', 'Dad broke the car.', '']],
  boom: [['MOM', 'I can’t see anything.', ''], ['', '', 'I’m wearing it now.'], ['KIDS', 'It’s all over Dad.', ''], ['', '', 'I was there.']],
  blind: [['MOM', 'I can’t see the road.', ''], ['', '', 'Neither can I. I’m facing you.'], ['MOM', 'Is it bug season?', ''], ['KIDS', 'Mom’s driving by feel.', '']],
  boss: [['KIDS', 'Dad. Big one.', ''], ['', '', 'I noticed.'], ['', '', 'I’m gone. He’s fine.'], ['MOM', 'Was that a bird?', '']],
  swerve: [['MOM', 'Sorry! Deer.', ''], ['', '', 'Deer’s fine.'], ['', '', 'I saw it. Up close.'], ['MOM', 'Squirrel!', '']],
  pop: [['KIDS', 'Okay. Cool.', ''], ['', '', 'Group rate.'], ['MOM', 'What was that bang?', ''], ['', '', 'Teamwork.']],
  gold: [['', '', 'Going in the glovebox.'], ['KIDS', 'Dad got a gold one!', ''], ['MOM', 'Is that real gold?', ''], ['', '', 'Real enough.']],
  coffee: [['MOM', 'Was that my coffee?', ''], ['', '', 'I’m vibrating.'], ['KIDS', 'Dad’s shaking.', ''], ['', '', 'I could rotate the tires.']],
  zap: [['', '', 'My fillings are humming.'], ['MOM', 'Did the lights just flicker?', ''], ['KIDS', 'Dad’s hair is standing up.', ''], ['', '', 'I’m the power company.']],
  swipe: [['MOM', 'Now do the inside.', ''], ['', '', 'I could do this for a living.'], ['KIDS', 'I can see!', ''], ['', '', 'Streak free.']],
  street: [['', '', 'We’re at the end of our street.']],
};
/** the big lose titles and the line that sits under each one, for the game feel pass (Luke 2026-12-12: "WIPEOUT!" then the punchline).
 *  The card's punchline comes from AFTER[cause]; the title waits for that pass to give it its slam */
export const FAIL_TITLE: Record<string, string> = { ball: 'HEADER!', crack: 'CRACKED!', quill: 'POKED!', boom: 'KERSPLOOSH!', wiper: 'WIPEOUT!', web: 'WEB WIPED!', grip: 'LET GO!', fall: 'LET GO!', bug: 'SQUASHED!', bee: 'STUNG!', frog: 'LICKED!', hot: 'HOTHEADED!', puff: 'KABOOM!', spr: 'HOSED!', hail: 'DENTED!', blind: 'BUGGED OUT!', boss: 'FLATTENED!', swerve: 'FLUNG!', splat: 'SLIPPED!' };
/** short talk in the middle of a run, only at a calm moment right after something happens, one a while at most (see beat()) */
const QUIP: Record<string, [string, string, string][]> = {
  // in the run: one voice, [who, line, ''] (Dad too, as DAD), never an answer back
  dodge: [['MOM', 'Did I get you?', ''], ['MOM', 'Sorry. Wipers.', ''], ['KIDS', 'Almost got Dad!', ''], ['DAD', 'Wipers. I know.', '']],
  swerve: [['MOM', 'Squirrel!', ''], ['KIDS', 'Wheee.', ''], ['MOM', 'Sorry! Pothole.', ''], ['DAD', 'Not wheee.', '']],
  bee: [['KIDS', 'The bee missed!', ''], ['MOM', 'Was that a bee?', ''], ['DAD', 'She’ll be back.', '']],
  pop: [['KIDS', 'Whoa.', ''], ['MOM', 'What was that?', ''], ['KIDS', 'Do it again.', ''], ['DAD', 'Don’t tell your mother.', '']],
  coffee: [['MOM', 'Was that my coffee?', ''], ['MOM', 'That was decaf.', ''], ['KIDS', 'Dad’s going fast.', '']],
  power: [['KIDS', 'Dad did a move.', ''], ['MOM', 'Are you hurt?', ''], ['DAD', 'Still got it.', '']],
  half: [['MOM', 'How’s it going?', ''], ['KIDS', 'Dad, wave!', ''], ['MOM', 'Need anything?', ''], ['KIDS', 'I have to pee.', ''], ['KIDS', 'Having fun?', ''], ['DAD', 'Windy.', '']],
  gold: [['KIDS', 'Dad! A gold one!', ''], ['DAD', 'Everybody stay calm.', '']],
  chain: [['KIDS', 'Okay. Cool.', ''], ['MOM', 'Showing off?', ''], ['KIDS', 'Dad’s in the zone.', '']],
  swell: [['KIDS', 'That one’s swelling.', ''], ['DAD', 'Let it.', '']],
  back: [['KIDS', 'He’s back.', ''], ['MOM', 'Oh. Still out there?', ''], ['DAD', 'Still out here.', '']],
  hailw: [['MOM', 'Should I pull over?', ''], ['DAD', 'Now you ask.', '']],
  tunnel: [['MOM', 'Can you see?', ''], ['KIDS', 'Hold your breath!', ''], ['MOM', 'Headlights. Where?', '']],
  black: [['MOM', 'Everyone here?', ''], ['KIDS', 'Dad? Blink.', ''], ['MOM', 'Nobody touch anything.', '']],
  hailv: [['KIDS', 'Dad, is it over?', ''], ['DAD', 'It’s never over.', '']],
  spr: [['DAD', 'That’s personal.', '']],
};
const turn: Record<string, number> = {};
/** the next of a list in turn: the first time it is the first one (the line Luke kept), then round */
function next<T>(key: string, l: T[]): T { const i = turn[key] ?? 0; turn[key] = i + 1; return l[i % l.length]; }
const YUM = ['That’s supper.', 'Protein.', 'Juicy.', 'That one waved.', 'Crunchy.'];
const STOP_SAY: [string, string, string][] = [
  ['MOM', 'Fill it up. And get down.', 'Nobody buy jerky.'],
  ['KIDS', 'It’s just a fork.', 'It’s the biggest one.'],
  ['MOM', 'It has a pool.', 'It has a pool-shaped area.'],
  ['KIDS', 'Can we go in the maze?', 'I’m already lost.'],
  ['MOM', 'Don’t tell Grandma.', 'She’s watching from the window.'],
];
const SECRETS = false;   // the secret road sign: off until a detour stop exists (a pickup that leads nowhere only confuses)
const MAXB = 9;   // this many bugs on the glass and nobody can see the road (Luke 2026-12-13: 9, was 8); the warning shows the count from MAXB - 3
const FLYT = 0.8;   // how long a bug takes to come out of the distance and hit the glass
interface Boss { ci?: number; sp?: string; move?: 'track' | 'quake'; tip?: string; name: string; hp: number; sc: number; intro: [string, string, string]; slam: string[]; bye: string }
interface Level { name: string; nu: string[]; to?: string; need: number; puff?: number; pop?: number; gate?: number; wiper: boolean; tox?: number; bee?: number; spider?: number; frog?: boolean; swerve?: boolean; hail?: boolean; open?: boolean; story?: boolean; crit?: number[]; gold?: boolean; dark?: boolean; boss?: Boss; sp: [number, number]; aim?: number; wg?: [number, number]; swg?: [number, number, number]; wipe2?: boolean; soft?: boolean; stain?: number; hint: string; who: string; q: string; a: string; done: [string, string, string]; tool?: string; secret?: string }
/** the stops of the trip: each one is a level with a finish line, and each adds one new thing */
/** the bugs that live in the tunnel: firefly, honeypot ant, june beetle, grub, tick, maggot for now (the glowing ones read best in the dark). New tunnel bugs go here */
const TUNNEL_CRIT: number[] = [17, 18, 19, 20, 21, 22, 9, 9, 0, 33];   // the tunnel's own six (cave cricket, roach, bat bug, angler, pill bug, mole cricket), then glowy visitors: firefly, honeypot, Doug
// soft: the swarms are one bug smaller, start one bug later and come a little slower (Luke 2026-12-13 8 PM PT could not pass the Gas Station)
const LEVELS: Level[] = [
  { name: 'THE DRIVEWAY', nu: ['flick', 'tap'], to: 'YOU GOT OUT OF', need: 24, puff: 9, pop: 4, wiper: false, story: true, gold: true, crit: ONELOOK ? [7, 53, 54, 55, 56, 57] : [7, 53, 54, 45, 40, 0, 1, 3], boss: { ci: ONELOOK ? 57 : 2, name: ONELOOK ? 'BIG GO BEETLE' : 'BIG LAVA BEETLE', hp: 3, sc: 2.15, intro: ['', '', ''], slam: ['', '', ''], bye: 'SORRY, BIG GUY' }, sp: [1.5, 0.88], hint: 'FLICK DAD ONTO A BUG<br>POP THE PUFFER WHEN IT’S CROWDED', who: '', q: '', a: '', done: ['', '', ''] },
  { name: 'GAS STATION', nu: ['wiper', 'hot', 'bee'], need: 28, puff: 4, pop: 5, gold: true, crit: ONELOOK ? [55, 56, 57, 10, 11, 36, 5, 12] : [3, 45, 0, 1, 5, 6, 11, 36, 36], boss: { sp: 'bee', move: 'track', tip: 'MOVE LATE', name: 'QUEEN BEE', hp: 4, sc: 2.0, intro: ['', '', ''], slam: ['', '', ''], bye: 'BYE, YOUR MAJESTY' }, wiper: true, swerve: true, tox: 0.18, bee: 0.14, soft: true, sp: [1.35, 0.85], aim: 0.18, wg: [11, 7], hint: 'SPIKY ONES GET MAD. PLUNGE THEM FIRST<br>SPLATS DON’T HOLD. THE WIPER CLEANS THEM', who: '', q: '', a: 'I’m on the windshield.', done: ['', '', ''], tool: 'SQUEEGEE', secret: 'WORLD’S BIGGEST FORK' },
  { name: 'THE HIGHWAY', nu: ['spider', 'frog', 'jack'], to: 'YOU GOT THROUGH', need: 32, puff: 4, pop: 6, gate: 3, gold: true, crit: ONELOOK ? [7, 12, 38, 22, 53, 54, 11, 36, 10, 28] : [7, 12, 37, 37, 3, 0, 1, 6, 11, 36, 5], boss: { sp: 'frog', move: 'quake', tip: 'TAP WHEN HE LANDS', name: 'BULLFROG', hp: 4, sc: 2.1, intro: ['', '', ''], slam: ['', '', ''], bye: 'LATER, FROG' }, wiper: true, swerve: true, tox: 0.16, bee: 0.14, spider: 0.14, frog: true, wipe2: true, soft: true, stain: 6, sp: [1.3, 0.86], aim: 0.2, wg: [8.5, 5.5], hint: 'SPIDERS WEB YOU. FROGS GRAB YOU.<br>PLUNGE THEM FIRST', who: '', q: '', a: '', done: ['', '', ''] },
  { name: 'HAILSTORM', nu: ['hail'], to: 'YOU GOT THROUGH THE', need: 26, puff: 4, pop: 4, gate: 5, wiper: false, hail: true, crit: ONELOOK ? [38, 22, 28, 7, 12, 55, 56, 10, 57, 36] : [33, 16, 38, 39, 33, 7, 12, 3, 0, 37, 6], swerve: true, swg: [18, 17, 6], bee: 0.14, sp: [1.2, 0.8], aim: 0.32, hint: 'PLUNGE THE BUGS<br>RED DOTS = HAIL. DON’T BE UNDER ONE', who: '', q: '', a: 'It’s fine. It’s small.', done: ['', '', ''] },
  // THE TUNNEL (Luke 2026-12-13, change-up stop: LIGHTS OUT). 2026-12-14 polish: the breather after the Hailstorm (sawtooth): soft swarms, a little slower, fewer aimed bugs, the wiper a bit rarer (sweep timing untouched). TUNNEL_CRIT = the bug kinds that live in the tunnel: the bug thread adds the new tunnel bugs' CRIT indexes there
  { name: 'THE TUNNEL', nu: ['dark'], to: 'YOU GOT THROUGH', need: 30, puff: 5, pop: 5, gate: 6, gold: true, dark: true, crit: TUNNEL_CRIT, wiper: true, swerve: true, tox: 0.14, soft: true, sp: [1.3, 0.86], aim: 0.16, wg: [11, 7], hint: 'THE LAMPS LIGHT THE GLASS<br>FLICK WHEN YOU CAN SEE', who: 'KIDS', q: 'Is it night now?', a: '', done: ['', '', ''] },
];
/** the hailstorm: each wave is a few volleys of red dots, then the ice comes down on them */
const HAILW = [{ n: 6, warn: 2.4, vol: 1 }, { n: 9, warn: 2.0, vol: 1 }, { n: 10, warn: 1.7, vol: 2 }, { n: 12, warn: 1.4, vol: 3 }];
const HR = 0.8;
/** hail2 (Luke picked it 2026-12-14; ?hail1 = old storm): the swarms are the storm, with a light shower between them. Golden bugs are on.
 *  Bugs run to hide under Dad when the ice is coming: stay put, jump off LATE, and the hail ICES the lot for you (they count).
 *  Jump off early and they see you go. From swarm 2 a big ice rock lands, stays and slides down the glass: hop it, or flick onto it and SMASH it.
 *  Ice scrubs the goo it lands on, so the glass stays grippy. Default since Luke's pick 2026-12-14 */
const HAIL2 = !/[?&]hail1\b/.test(location.search);
const BELLY_ON = /[?&]belly\b/.test(location.search);   // Luke 2026-12-23: goo belly collecting is out (the jar of bug goo stays). ?belly = the old collecting, to look at   // Luke 2026-12-14: the new storm is the game (?hail1 = the old one)
const H2_LATE = 1.0, H2_ROCK = 0.95;   // leave his dot in the last H2_LATE s and they stay; rock size
if (HAIL2) Object.assign(LEVELS[3], { need: 30, gold: true, hint: 'RED CIRCLE = ICE IS COMING<br>GET OUT BEFORE IT LANDS' });
const CRIT = ['grub', 'moth', 'fuzz', 'beetle', 'puff', 'spike', 'bean', 'tick', 'skeeter', 'firefly', 'stink', 'dot', 'fly3', 'aphid', 'honey', 'maggot', 'june', 'cricket', 'roach', 'batbug', 'angler', 'pillbug', 'molecricket', 'porc', 'thorn', 'jack', 'zap', 'storm', 'hopper', 'stalk', 'devil', 'peanut', 'herc', 'rosy', 'leaf', 'rainbow', 'hop', 'prionus', 'tenline', 'mantis', 'gobeetle', 'ghchrome', 'ghemerald', 'ghcopper', 'ghlava', 'doug', 'dougsprite', 'honeysprite', 'battsprite', 'spidersprite', 'doug2', 'tick2', 'stalk2', 'stalk3', 'cricket2', 'skeeter2', 'pill2', 'gob2'];   // 45: Luke's own Rodin bugs start here (RAW below)   // 28-34: the weird bugs (Luke 2026-12-13 picked 3,4,5,6,7,9,10 off sheet 66); 7-16: goo bugs (Luke 2026-12-12); 17-22: tunnel bugs
/** who each kind is, and how it takes it when the one next to it gets plunged */
type Mood = 'gasp' | 'mad' | 'laugh' | 'cower' | 'ooh' | 'slimed';
const PERS = ['shy', 'flit', 'goof', 'tough', 'puffer', 'hot', 'goof', 'tough', 'flit', 'goof', 'tough', 'shy', 'flit', 'shy', 'goof', 'goof', 'tough', 'flit', 'tough', 'flit', 'goof', 'shy', 'tough', 'goof', 'goof', 'tough', 'flit', 'tough', 'shy', 'flit', 'tough', 'goof', 'tough', 'flit', 'shy', 'goof', 'flit', 'tough', 'shy', 'shy', 'goof', 'flit', 'flit', 'flit', 'flit'];
const SHINY = [43, 41, 42, 44], SHINY_NAME: Record<number, string> = { 41: 'CHROME HOPPER', 42: 'EMERALD HOPPER', 43: 'COPPER HOPPER', 44: 'LAVA HOPPER' }, RAINBOW_CI = 35;   // the special grasshoppers (Luke 2026-12-13 picked chrome, emerald, copper, lava): one a stop from the Gas Station, each stop its own. Roy the rainbow scarab: once a stop from the Highway, plunge him = GOLD RUSH
const PUFF = 4, HOT = 5, PORC_CI = 23, ZAP_CI = 26;          // the puffer (pop it in a crowd) and the hothead (squish his neighbour and he comes for you)
const PUFFT = 8.5;                // how long a puffer takes to blow on its own
const puffR = (sw: number) => 1.6 + 1.1 * sw;   // how far its pop reaches: the longer you wait, the bigger
if (SKM) for (const v of LEVELS) {
  v.puff = undefined; v.aim = 0; v.swerve = false; v.tox = 0; v.bee = 0; v.spider = 0; v.frog = false; v.tool = undefined; v.secret = undefined; v.gate = 0; v.hail = false;
  v.crit = (v.crit ?? [0, 1, 2, 3]).filter((c) => c !== PUFF && c !== HOT); if (v.crit.length < 3) v.crit.push(2);
  v.nu = v.story ? ['flick', 'tap'] : SKB ? [] : ['wiper'];
  if (!SKA) { v.boss = undefined; v.gold = false; }
  if (SKB) { v.wiper = false; v.need = 40; v.hint = 'FLICK UP, BUG TO BUG<br>DON’T SINK OFF THE BOTTOM'; }
  if (SKC) { v.wiper = true; v.need = C_WAVES.reduce((a, b) => a + b, 0); v.hint = 'POP EVERY BUG<br>BEFORE THE WIPER COMES'; }
  if (SKA) v.hint = 'HIT THE MIDDLE OF THE BUG<br>DEAD CENTRE = PERFECT';
}
/** LUKE'S OWN BUGS, AS HE IMPORTED THEM (2026-12-16: "can't we just use them as i imported them", "i'll just create it in there,
 *  import it here and you can throw it in the game"). A key in RAW is a set of his Rodin models in public/plunge/raw/:
 *  <key>.glb = flying (on the way in and sitting on the glass), <key>-flat.glb = squashed (the moment it hits the glass and
 *  when the plunger gets it), <key>-hit.glb = dizzy (seeing stars after the hit). The game shows them UNTOUCHED: his skin, his
 *  shine, his eyes, his goo ball, his wings. No code eyes, no goo shader, no recolour. To add his next bug: drop the three
 *  files in, add the key to CRIT + RAW, a GOO colour, a name (bugnames.ts), a landing (bugfx.ts ID) and a stop's crit list. */
const RAW = new Set(['doug', 'dougsprite', 'honeysprite', 'battsprite', 'spidersprite', 'doug2']);
/** ?bug=dougsprite (2026-12-17, Luke: "lets do an experiment with the sprites", then "here's the sprite package. put it in game"):
 *  Doug as Luke's own animated 2D sprites, a flat card playing his frame sheets at 12.5 fps (80 ms a frame, like his GIFs):
 *  PRE-SQUISH on the way in (calm, sees the glass, screams, curls up), GLASS HIT once he lands (splat, squashed flat, peels off),
 *  then IDLE FLUTTER on a loop (looks round, tongue, belly glow), with his 360 SPIN now and then and when the wiper goes over him. Panic loop when the plunger comes, curl-up when it's right there.
 *  He turns to face Dad (the drawing flips). All 144 frames sit in one sheet, public/plunge/raw/dougsprite.webp (14 x 15, 256 px).
 *  Not in any stop's list: test flag only */
/** ?bug=honeysprite (2026-12-17, Luke: "lets get this guy in there too"): the honey beetle, cut from his video clips (white
 *  background keyed out, 12 fps): fly-in that panics and curls up, the honey splat on the glass, stars, the honey-glow idle, and when
 *  he gets away he waves bye and flies off. The plunged clip has the plunger in it, so it is left out. Sheet honeysprite.webp 13 x 13.
 *  SMOOTH (Luke 2026-12-17 "i want everything looking super fluid"): a clip change crossfades (the old frame fades out over XF s),
 *  he turns round by squashing through thin instead of snapping, and he leans into where he is going and stretches with speed */
type SprClip = [number, number];   // [first frame, how many]
interface SprGraph { loops: Record<string, SprClip>; hold: Record<string, number>; moves: Record<string, SprClip>; hub?: string; fidget?: string; rest?: string }   // hub = the pose every move goes through (fly); fidget = a loop that shares the hub pose (flutter); rest = how he sits on the glass (sit)
interface SprKind { acts?: Record<string, [number, number, number]>; sheets?: number; graph?: SprGraph; cols: number; rows: number; w: number; fps: number; fly: SprClip; land: SprClip; idle: SprClip; panic: SprClip; brace: SprClip; squash: number; dizzy?: SprClip; spin?: SprClip; tongue?: SprClip; recover?: SprClip; bye?: SprClip; off?: SprClip }
const SPRS: Record<string, SprKind> = {
  // Doug, Luke's 24 fps set (2026-12-17): same ten clips and layout as the honey beetle
  dougsprite: { cols: 16, rows: 17, w: 2.7, fps: 12, fly: [0, 53], land: [195, 12], idle: [89, 53], panic: [195, 12], brace: [206, 1], squash: 206,
    graph: { loops: { fly: [0, 53], flutter: [53, 36], sit: [89, 53], dizzy: [142, 53] }, hold: { brace: 206 },
      moves: { 'fly>brace': [195, 12], 'brace>fly': [207, 12], 'fly>dizzy': [219, 12], 'dizzy>fly': [231, 12], 'fly>sit': [243, 12], 'sit>fly': [255, 12] } } },
  // honey beetle, Luke's 24 fps set (2026-12-17): loops at 12 fps with in-between blending, moves between them at 24 fps. Every move goes through FLY
  honeysprite: { cols: 16, rows: 17, w: 3.0, fps: 12, fly: [0, 53], land: [195, 12], idle: [89, 53], panic: [195, 12], brace: [206, 1], squash: 206,
    graph: { loops: { fly: [0, 53], flutter: [53, 36], sit: [89, 53], dizzy: [142, 53] }, hold: { brace: 206 },
      moves: { 'fly>brace': [195, 12], 'brace>fly': [207, 12], 'fly>dizzy': [219, 12], 'dizzy>fly': [231, 12], 'fly>sit': [243, 12], 'sit>fly': [255, 12] } } },
  // the battery beetle, Luke's 24 fps set (2026-12-17): the same ten flying clips and layout
  battsprite: { cols: 16, rows: 17, w: 3.0, fps: 12, fly: [0, 53], land: [191, 12], idle: [88, 51], panic: [191, 12], brace: [202, 1], squash: 202,
    graph: { loops: { fly: [0, 53], flutter: [53, 35], sit: [88, 51], dizzy: [139, 52] }, hold: { brace: 202 },
      moves: { 'fly>brace': [191, 12], 'brace>fly': [203, 12], 'fly>dizzy': [215, 12], 'dizzy>fly': [227, 12], 'fly>sit': [239, 12], 'sit>fly': [251, 12] } } },
  // the storm spider, Luke's walking set (2026-12-17): he stands instead of flying, hunkers down on the glass, gets up to crackle
  spidersprite: { cols: 16, rows: 17, w: 2.6, fps: 12, fly: [0, 51], land: [187, 12], idle: [0, 51], panic: [187, 12], brace: [198, 1], squash: 198,
    graph: { hub: 'stand', fidget: 'crackle', rest: 'crouch', loops: { stand: [0, 51], crackle: [51, 34], crouch: [85, 51], dizzy: [136, 51] }, hold: { brace: 198 },
      moves: { 'stand>brace': [187, 12], 'brace>stand': [199, 12], 'stand>dizzy': [211, 12], 'dizzy>stand': [223, 12], 'stand>crouch': [235, 12], 'crouch>stand': [247, 12] } } },
  // ?bug=doug2 (2026-12-17): the green bug again, Luke's magenta-background set made to the game's needs (no ground, locked camera, every clip
  // starts and ends on the same flying pose). acts = name: [first cell, how many, step]; step 2 = every other frame kept (plays at 12 fps, in-between blended).
  // Two sheets (doug2-0.webp, doug2-1.webp, 18 x 18 x 224 px), made by tools/plunge/sprite17/pack-acts.py
  doug2: { cols: 18, rows: 18, sheets: 2, w: 3.3, fps: 12, fly: [0, 72], land: [534, 18], idle: [104, 53], panic: [385, 37], brace: [72, 32], squash: 422,   // Luke's WACKY-face redo (2026-12-17, 16 clips): no glass-hit clip, the game does the hit; land + take-off join flying and sitting
    acts: { flutter: [0, 72, 1], brace: [72, 32, 1], sit: [104, 53, 2], dizzy: [157, 53, 2], tongue: [210, 37, 2], wink: [247, 28, 2], cheeks: [275, 37, 2], spin: [312, 37, 2], scoot: [349, 36, 2], scared: [385, 37, 2], plunged: [422, 1, 1], wiped: [423, 37, 2], laugh: [460, 37, 2], away: [497, 37, 2], land: [534, 18, 1], takeoff: [552, 20, 1] } },
};
const SPRITE = new Set(Object.keys(SPRS)), XF = 0.13;
const SPR_JOIN = new Set(['flutter>brace', 'brace>hit']);
const SPRFX = !new URLSearchParams(location.search).has('nofx');   // the sprite bugs' own particle effects (goo splash on the hit, stars round the head, dust on the hood): ?nofx = off, to compare
let STAR_G: THREE.ShapeGeometry | undefined;   // clips Luke made to follow on from each other: no crossfade wanted
/** SPRITE DEPTH (Luke 2026-12-17: the sprites "look too much like 2d, like a cutout"; "more seamless, smooth and 3d"). All in the card's own
 *  shader, from the drawing's own outline: a light side and a dark side that swing round as he leans and turns, edges that roll away darker
 *  so he reads as round, a glass glare sliding over him, soft and hazy while he is far off, and (shadow = true) a soft shadow of him on the
 *  glass that sits tight when he is pressed on it and drops away when he lifts off. ?flat2d = the plain cards, to compare */
const HOOD_ALL = new URLSearchParams(location.search).has('hood'), HOOD_Y = 0.75;   // how far above the dashboard line he sits on the hood
const SPR3D = !new URLSearchParams(location.search).has('flat2d');
function spr3d(mm: THREE.MeshBasicMaterial, K: SprKind, shadow = false) {
  const u = { uGrid: { value: new THREE.Vector2(K.cols, K.rows) }, uSoft: { value: 0 }, uSh: { value: 1 }, uL: { value: new THREE.Vector2(-0.55, 0.8) }, uGl: { value: 2 }, uFog: { value: new THREE.Color(1, 1, 1) }, uHaze: { value: 0 }, uShadow: { value: shadow ? 1 : 0 } };
  mm.userData.u = u;
  mm.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uGrid, uL; uniform float uSoft, uSh, uGl, uHaze, uShadow; uniform vec3 uFog;').replace('#include <map_fragment>', `
      vec2 cg = vMapUv * uGrid, c0 = (floor(cg) + 0.04) / uGrid, c1 = (floor(cg) + 0.96) / uGrid, lc = fract(cg);
      #define SA(o, l) texture2D(map, clamp(vMapUv + (o) / uGrid, c0, c1), l).a
      vec4 sd = texture2D(map, vMapUv, uSoft);
      if (uShadow > 0.5) { float w = smoothstep(0., 0.09, lc.x) * smoothstep(1., 0.91, lc.x) * smoothstep(0., 0.09, lc.y) * smoothstep(1., 0.91, lc.y); float sa = SA(vec2(0.), 5.) * 0.2 + (SA(vec2(-0.06, 0.), 5.) + SA(vec2(0.06, 0.), 5.) + SA(vec2(0., -0.06), 5.) + SA(vec2(0., 0.06), 5.) + SA(vec2(-0.045, -0.045), 5.) + SA(vec2(0.045, -0.045), 5.) + SA(vec2(-0.045, 0.045), 5.) + SA(vec2(0.045, 0.045), 5.)) * 0.1; sd = vec4(0.05, 0.08, 0.12, w * smoothstep(0.15, 0.95, sa)); }
      else {
        float aL = SA(vec2(-0.05, 0.), 3.), aR = SA(vec2(0.05, 0.), 3.), aD = SA(vec2(0., -0.05), 3.), aU = SA(vec2(0., 0.05), 3.), aC = SA(vec2(0.), 4.5);
        float ndl = dot(vec2(aL - aR, aD - aU), uL), gl = smoothstep(0.16, 0., abs(lc.x + lc.y * 0.6 - uGl));
        sd.rgb *= 1. + uSh * (clamp(ndl, -0.45, 0.45) * 0.55 - (1. - aC) * 0.2) * smoothstep(0.5, 0.95, sd.a);   /* the see-through wings stay clean */
        sd.rgb += uSh * gl * 0.09;
        sd.rgb = mix(sd.rgb, uFog, uHaze);
      }
      diffuseColor *= sd;`);
  };
  mm.customProgramCacheKey = () => 'spr3d';
}
const SPR_MAPS = new WeakMap<THREE.Object3D, THREE.Texture[]>();   // a bug whose drawings fill more than one sheet: this card's own copy of each sheet
function sprFrame(m: THREE.Mesh, f: number, K: SprKind) { const mp = SPR_MAPS.get(m), per = K.cols * K.rows; if (mp) { (m.material as THREE.MeshBasicMaterial).map = mp[Math.min(mp.length - 1, Math.floor(f / per))]; f %= per; } const t = (m.material as THREE.MeshBasicMaterial).map!; t.offset.set((f % K.cols) / K.cols, 1 - (Math.floor(f / K.cols) + 1) / K.rows); }
const ONLY = (new URLSearchParams(location.search).get('bug') || '').split(',').map((b) => CRIT.indexOf(b.trim())).filter((c) => c >= 0), ONLY_CI = ONLY[0] ?? -1;   // ?bug=dougsprite,honeysprite: a mix   // ?bug=doug: every ordinary bug is that kind (to try one out)
const WHO = CRIT.map((k) => NAMES[k]?.name ?? '');
/** RATE THE BUGS (Luke 2026-12-18: "test each one on the phone, 1 at a time it hits the glass and goes through all its
 *  animations, then i rate it from 1-10 and send it back"). plunger.html?rate: the Driveway with nothing else on, one 3D bug at a
 *  time flies in, hits the glass, shows its looks (ooh, gasp at a near miss, laugh, cower, mad, slimed), then Dad plunges it and
 *  it comes back again till it gets a score. Scores stay on the phone (cw.rate.v1); the last card copies them all for Claude.
 *  ?rate=grub,moth: only those. Sprites are left out (Luke 2026-12-17: bugs stay 3D) */
const RATE = RATE_ON(), RATE_KEY = 'cw.rate.v1';
const RATE_LIST = ((q) => q ? q.split(',').map((b) => b.trim()).filter((b) => CRIT.includes(b.split(':')[0])) : CRIT.filter((k) => !/sprite|doug2/.test(k)))(new URLSearchParams(location.search).get('rate'));
const RATE_BG = 0x7d8b9c;   // the plain backdrop behind the glass in the bug test view
// sac looks to try on a new-rules bug (Luke 2026-12-18 "try something like the ones in this photo and add a third for fun"): ?rate=tick2:1,tick2:2,tick2:3
const SAC_LOOKS: Record<number, { c: number; name: string }> = { 1: { c: 0xff7a1e, name: 'grape' }, 2: { c: 0xf07a10, name: 'gummy' }, 3: { c: 0xff5a1a, name: 'lava lamp' }, 4: { c: 0xff7410, name: 'old Gord' }, 5: { c: 0xffa018, name: 'clear, honey gel' }, 6: { c: 0xffd0a0, name: 'clear, clear jelly' }, 7: { c: 0x9be22a, name: 'clear, lime slime' }, 8: { c: 0xff3048, name: 'clear, strawberry jelly' }, 9: { c: 0x36b4ff, name: 'clear, blue gel' }, 10: { c: 0xa8f070, name: 'light green gel' }, 11: { c: 0xff9a30, name: 'orange gel' }, 12: { c: 0x3aa8ff, name: 'blue gel' }, 13: { c: 0x9ce860, name: 'light green gummy' }, 16: { c: 0x9ce860, name: 'green, glowing core in a clear skin' }, 17: { c: 0xa8c88c, name: 'like the first picture' }, 18: { c: 0xa8c88c, name: 'clear, part full of glowing fluid' }, 19: { c: 0xd81828, name: 'cherry candy belly' }, 20: { c: 0xd81828, name: 'cherry candy, more of the body' }, 14: { c: 0xff8414, name: 'orange gummy' }, 15: { c: 0x3a98ff, name: 'blue gummy' } };
const SAC_CYCLE = (new URLSearchParams(location.search).get('sacs') || '').split(',').map(Number).filter((n) => n > 0); let sacN = 0;   // ?bug=cricket2&sacs=19,20: in real play the new bugs take these sac looks in turn (Luke 2026-12-21: both cricket bellies in the game to compare)
let SAC_NOW = 0;   // the sac look the next bug is made with (set by the test view only)
const RATE_BEATS: [number, string][] = [[2.2, 'ooh'], [4, 'near'], [6.4, 'laugh'], [8.4, 'cower'], [10.2, 'mad'], [12, 'slimed'], [14, 'plunge']];   // plain bug names, from the one name table (bugnames.ts)
// where the eyes [x, y, z, size] and the mouth [x, y, z, half width, half height] are on each sculpt, so the faces can move
interface FaceLm { eyes: number[][]; mouth: number[] }
const FACE: Record<string, FaceLm> = {"grub": {"eyes": [[-0.118, 0.563, 0.564, 0.093], [0.115, 0.563, 0.564, 0.093]], "mouth": [-0.001, 0.38, 0.524, 0.166, 0.05]}, "moth": {"eyes": [[-0.243, 0.347, 0.402, 0.093], [0.235, 0.347, 0.403, 0.093], [-0.004, 0.47, 0.419, 0.06]], "mouth": [-0.004, 0.138, 0.442, 0.199, 0.033]}, "fuzz": {"eyes": [[-0.127, 0.565, 0.543, 0.083], [0.116, 0.565, 0.545, 0.083]], "mouth": [0, 0.382, 0.504, 0.15, 0.05]}, "beetle": {"eyes": [[-0.152, 0.746, 0.44, 0.073], [0.147, 0.746, 0.441, 0.073]], "mouth": [-0.003, 0.447, 0.549, 0.15, 0.04]}, "bee3": {"eyes": [[-0.248, 0.282, 0.454, 0.091], [0.229, 0.282, 0.462, 0.091]], "mouth": [-0.011, 0.141, 0.522, 0.114, 0.03]}, "spider3": {"eyes": [[-0.148, 0.016, 0.785, 0.079], [0.066, 0.049, 0.785, 0.079]], "mouth": [-0.099, -0.166, 0.846, 0.148, 0.04]}, "puff": {"eyes": [[-0.009, 0.675, 0.352, 0.15]], "mouth": [-0.003, 0.399, 0.312, 0.133, 0.04]}, "spike": {"eyes": [[-0.121, 0.564, 0.611, 0.083], [0.112, 0.564, 0.611, 0.083]], "mouth": [-0.004, 0.381, 0.571, 0.15, 0.05]}, "bean": {"eyes": [[-0.229, 0.679, 0.692, 0.083], [0.223, 0.679, 0.692, 0.083]], "mouth": [-0.003, 0.479, 0.737, 0.116, 0.04]}, "frog3": {"eyes": [[-0.183, 0.458, 0.221, 0.084], [0.189, 0.458, 0.22, 0.084]], "mouth": [-0.008, 0.329, 0.381, 0.266, 0.038]}, "tick": {"eyes": [[-0.066, -0.137, 0.888, 0.056], [0.075, -0.137, 0.893, 0.056]], "mouth": [-0.002, -0.265, 0.902, 0.102, 0.026]}, "skeeter": {"eyes": [[-0.125, 0.191, 0.877, 0.11], [0.163, 0.191, 0.819, 0.11]], "mouth": [0.04, 0.032, 0.906, 0.096, 0.027]}, "firefly": {"eyes": [[-0.142, 0.318, 0.878, 0.093], [0.279, 0.311, 0.874, 0.093]], "mouth": [-0.017, 0.196, 0.945, 0.14, 0.031]}, "stink": {"eyes": [[-0.151, 0.547, 0.505, 0.083], [0.148, 0.547, 0.505, 0.083]], "mouth": [-0.018, 0.397, 0.591, 0.133, 0.04]}, "dot": {"eyes": [[-0.184, 0.563, 0.742, 0.15], [0.165, 0.563, 0.738, 0.15]], "mouth": [-0.002, 0.38, 0.703, 0.073, 0.033]}, "fly3": {"eyes": [[-0.202, 0.595, 0.684, 0.199], [0.197, 0.595, 0.685, 0.199]], "mouth": [-0.003, 0.263, 0.581, 0.116, 0.05]}, "aphid": {"eyes": [[-0.184, 0.513, 0.386, 0.1], [0.165, 0.513, 0.39, 0.1]], "mouth": [-0.018, 0.314, 0.507, 0.083, 0.027]}, "honey": {"eyes": [[-0.155, -0.002, 0.795, 0.09], [0.144, -0.002, 0.797, 0.09]], "mouth": [-0.002, -0.115, 0.833, 0.079, 0.018]}, "maggot": {"eyes": [[-0.161, 0.513, 0.725, 0.074], [0.146, 0.525, 0.723, 0.074]], "mouth": [-0.001, 0.378, 0.693, 0.098, 0.044]}, "june": {"eyes": [[-0.219, 0.647, 0.668, 0.116], [0.213, 0.647, 0.669, 0.116]], "mouth": [-0.003, 0.448, 0.704, 0.15, 0.05]}, "cricket": {"eyes": [[-0.108, 0.254, 0.648, 0.083], [0.115, 0.254, 0.645, 0.083]], "mouth": [-0.002, 0.101, 0.654, 0.066, 0.027]}, "roach": {"eyes": [[-0.126, 0.518, 0.514, 0.073], [0.132, 0.518, 0.509, 0.073]], "mouth": [0, 0.369, 0.515, 0.133, 0.033]}, "batbug": {"eyes": [[-0.106, 0.25, 0.606, 0.066], [0.101, 0.25, 0.61, 0.066]], "mouth": [0.001, 0.127, 0.629, 0.083, 0.027]}, "angler": {"eyes": [[-0.156, 0.285, 0.312, 0.034], [0.139, 0.285, 0.314, 0.034]], "mouth": [-0.001, -0.095, 0.273, 0.197, 0.113]}, "pillbug": {"eyes": [[-0.237, -0.321, 0.889, 0.082], [0.243, -0.321, 0.888, 0.082]], "mouth": [-0.003, -0.449, 0.921, 0.07, 0.019]}, "molecricket": {"eyes": [[-0.169, 0.589, 0.474, 0.06], [0.163, 0.589, 0.475, 0.06]], "mouth": [-0.003, 0.446, 0.501, 0.1, 0.033]}, "porc": {"eyes": [[-0.117, 0.173, 0.626, 0.046], [0.108, 0.173, 0.626, 0.046]], "mouth": [-0.007, 0.046, 0.644, 0.077, 0.026]}, "thorn": {"eyes": [[-0.186, 0.17, 0.649, 0.076], [0.178, 0.17, 0.651, 0.076]], "mouth": [-0.004, 0.036, 0.707, 0.136, 0.027]}, "jack": {"eyes": [[-0.128, 0.271, 0.372, 0.05], [0.123, 0.28, 0.374, 0.05]], "mouth": [0.0, 0.16, 0.42, 0.09, 0.025]}, "zap": {"eyes": [[-0.2, 0.465, 0.83, 0.08], [0.176, 0.474, 0.837, 0.08]], "mouth": [-0.007, 0.32, 0.861, 0.14, 0.035]}};
interface FaceU { uLegT?: { value: number }; uWalk?: { value: number }; uBlink: { value: THREE.Vector3 }; uBulge: { value: number }; uJaw: { value: number }; uBeat: { value: number }; uGT: { value: number }; uGlow: { value: number }; uWet: { value: number }; uLump: { value: number }; uGoo: { value: THREE.Color }; uGT2: { value: number }; uSlosh: { value: number } }
const FACE_BOB: Record<string, FaceLm> = { hopper: { eyes: [[-0.187, 0.183, 0.826, 0.1], [0.159, 0.183, 0.825, 0.1]], mouth: [-0.001, -0.03, 0.825, 0.11, 0.03] }, stalk: { eyes: [[-0.524, 0.721, 0.926, 0.108], [0.475, 0.721, 0.936, 0.108]], mouth: [-0.028, 0.029, 0.717, 0.08, 0.025] }, devil: { eyes: [[-0.161, 0.246, 0.793, 0.09], [0.228, 0.246, 0.774, 0.09]], mouth: [0.048, 0.087, 0.841, 0.13, 0.03] }, peanut: { eyes: [[-0.125, 0.48, 0.511, 0.075], [0.124, 0.48, 0.512, 0.075]], mouth: [-0.009, 0.363, 0.445, 0.08, 0.025] }, herc: { eyes: [[-0.208, 0.346, 0.228, 0.085], [0.191, 0.346, 0.23, 0.085]], mouth: [-0.012, 0.247, 0.31, 0.12, 0.03] }, rosy: { eyes: [[-0.162, 0.174, 0.828, 0.1], [0.157, 0.174, 0.825, 0.1]], mouth: [-0.003, -0.025, 0.87, 0.12, 0.03] }, leaf: { eyes: [[-0.211, 0.553, 0.268, 0.1], [0.197, 0.553, 0.268, 0.1]], mouth: [-0.002, 0.378, 0.324, 0.08, 0.025] }, spike: { eyes: [[-0.116, 0.564, 0.606, 0.083], [0.117, 0.564, 0.606, 0.083]], mouth: [0.001, 0.381, 0.501, 0.15, 0.05] }, puff: { eyes: [[-0.008, 0.673, 0.315, 0.15]], mouth: [-0.002, 0.398, 0.231, 0.133, 0.04] }, firefly: { eyes: [[-0.51, 0.42, 0.888, 0.084], [-0.233, 0.42, 0.882, 0.084]], mouth: [-0.369, 0.289, 0.947, 0.09, 0.03] }, skeeter: { eyes: [[-0.151, 0.231, 0.743, 0.133], [0.198, 0.231, 0.687, 0.133]], mouth: [0.049, 0.038, 0.713, 0.116, 0.033] }, aphid: { eyes: [[-0.185, 0.513, 0.335, 0.1], [0.164, 0.513, 0.344, 0.1]], mouth: [-0.019, 0.314, 0.458, 0.083, 0.027] }, honey: { eyes: [[-0.228, -0.002, 0.856, 0.133], [0.214, -0.002, 0.86, 0.133]], mouth: [-0.002, -0.169, 0.921, 0.117, 0.027] }, maggot: { eyes: [[-0.218, 0.695, 0.401, 0.1], [0.198, 0.712, 0.404, 0.1]], mouth: [-0.001, 0.513, 0.486, 0.133, 0.06] }, june: { eyes: [[-0.218, 0.648, 0.529, 0.116], [0.214, 0.648, 0.527, 0.116]], mouth: [-0.002, 0.449, 0.593, 0.15, 0.05] }, cricket: { eyes: [[-0.184, 0.37, 0.654, 0.08], [0.139, 0.37, 0.658, 0.08]], mouth: [-0.001, 0.247, 0.709, 0.09, 0.025] }, angler: { eyes: [[-0.185, 0.346, 0.354, 0.04], [0.163, 0.346, 0.36, 0.04]], mouth: [-0.002, -0.103, 0.365, 0.233, 0.133] }, batbug: { eyes: [[-0.109, 0.249, 0.383, 0.066], [0.098, 0.249, 0.384, 0.066]], mouth: [-0.002, 0.126, 0.396, 0.083, 0.027] }, pillbug: { eyes: [[-0.307, -0.415, 0.752, 0.107], [0.318, -0.415, 0.744, 0.107]], mouth: [-0.002, -0.581, 0.777, 0.091, 0.025] }, molecricket: { eyes: [[-0.167, 0.591, 0.534, 0.06], [0.165, 0.591, 0.534, 0.06]], mouth: [-0.001, 0.448, 0.522, 0.1, 0.033] }, thorn: { eyes: [[-0.198, 0.187, 0.667, 0.083], [0.201, 0.187, 0.66, 0.083]], mouth: [0.002, 0.04, 0.777, 0.149, 0.03] }, porc: { eyes: [[-0.154, 0.224, 0.837, 0.06], [0.139, 0.224, 0.845, 0.06]], mouth: [-0.011, 0.058, 0.862, 0.1, 0.034] }, jack: { eyes: [[-0.201, 0.423, 0.687, 0.078], [0.192, 0.437, 0.701, 0.078]], mouth: [-0.001, 0.249, 0.782, 0.141, 0.039] }, zap: { eyes: [[-0.208, 0.481, 0.528, 0.083], [0.18, 0.49, 0.543, 0.083]], mouth: [-0.009, 0.331, 0.596, 0.145, 0.036] }, bee3: { eyes: [[-0.084, 0.438, 0.598, 0.073], [0.173, 0.438, 0.594, 0.073]], mouth: [0.04, 0.258, 0.632, 0.12, 0.03] }, frog3: { eyes: [[-0.181, 0.458, 0.223, 0.084], [0.191, 0.458, 0.222, 0.084]], mouth: [-0.006, 0.329, 0.369, 0.266, 0.038] }, spider3: { eyes: [[-0.174, 0.02, 0.832, 0.091], [0.073, 0.058, 0.836, 0.091]], mouth: [-0.117, -0.19, 0.861, 0.171, 0.046] }, storm: { eyes: [[-0.119, 0.203, 0.614, 0.1], [0.107, 0.203, 0.614, 0.1]], mouth: [-0.003, -0.097, 0.571, 0.12, 0.03] }, grub: { eyes: [[-0.136, 0.564, 0.522, 0.093], [0.097, 0.564, 0.527, 0.093]], mouth: [-0.016, 0.384, 0.5, 0.13, 0.05] }, moth: { eyes: [[-0.184, 0.371, 0.376, 0.08], [0.131, 0.371, 0.378, 0.08]], mouth: [-0.028, 0.281, 0.376, 0.08, 0.025] }, fuzz: { eyes: [[-0.101, 0.562, 0.546, 0.08], [0.118, 0.562, 0.544, 0.08]], mouth: [0.012, 0.383, 0.505, 0.15, 0.05] }, beetle: { eyes: [[-0.148, 0.75, 0.44, 0.08], [0.144, 0.75, 0.441, 0.08]], mouth: [-0.002, 0.437, 0.388, 0.14, 0.04] }, bean: { eyes: [[-0.203, 0.565, 0.627, 0.08], [0.23, 0.565, 0.618, 0.08]], mouth: [-0.003, 0.365, 0.695, 0.116, 0.04] }, tick: { eyes: [[-0.113, -0.254, 0.921, 0.075], [0.112, -0.254, 0.922, 0.075]], mouth: [-0.001, -0.441, 0.885, 0.1, 0.026] }, tick2: { eyes: [[-0.147, -0.069, 0.898, 0.152], [0.149, -0.069, 0.897, 0.152]], mouth: [0, -0.277, 0.775, 0.1, 0.026] }, stalk2: { eyes: [[-0.358, 0.495, 0.9, 0.14], [0.358, 0.495, 0.9, 0.14]], mouth: [0, 0.06, 0.8, 0.06, 0.02] }, cricket2: { eyes: [[-0.29, 0.17, 0.86, 0.15], [0.29, 0.17, 0.86, 0.15]], mouth: [0, -0.02, 0.8, 0.06, 0.02] }, skeeter2: { eyes: [[-0.2, 0.26, 0.84, 0.11], [0.2, 0.26, 0.84, 0.11]], mouth: [0, 0.05, 0.7, 0.05, 0.02] }, pill2: { eyes: [[-0.36, -0.27, 0.865, 0.12], [0.385, -0.29, 0.865, 0.12]], mouth: [0, -0.4, 0.6, 0.05, 0.02] }, gob2: { eyes: [[-0.224, 0.79, 0.555, 0.135], [0.197, 0.793, 0.555, 0.135]], mouth: [0, 0.55, 0.45, 0.05, 0.02] }, stalk3: { eyes: [[-0.408, 0.475, 0.9, 0.14], [0.356, 0.579, 0.9, 0.14]], mouth: [0, 0.06, 0.8, 0.06, 0.02] }, dot: { eyes: [[-0.189, 0.563, 0.771, 0.106], [0.184, 0.563, 0.771, 0.106]], mouth: [-0.002, 0.33, 0.759, 0.073, 0.033] }, fly3: { eyes: [[-0.201, 0.629, 0.705, 0.166], [0.198, 0.629, 0.705, 0.166]], mouth: [-0.002, 0.277, 0.643, 0.116, 0.05] }, stink: { eyes: [[-0.207, 0.53, 0.54, 0.083], [0.166, 0.53, 0.546, 0.083]], mouth: [-0.001, 0.364, 0.596, 0.15, 0.04] }, roach: { eyes: [[-0.128, 0.531, 0.516, 0.073], [0.131, 0.531, 0.518, 0.073]], mouth: [-0.002, 0.388, 0.526, 0.15, 0.035] }, rainbow: { eyes: [[-0.123, 0.75, 0.432, 0.08], [0.157, 0.75, 0.434, 0.08]], mouth: [-0.003, 0.478, 0.571, 0.12, 0.03] }, hop: { eyes: [[-0.206, 0.361, 0.713, 0.092], [0.176, 0.361, 0.72, 0.092]], mouth: [-0.021, 0.018, 0.713, 0.1, 0.03] }, prionus: { eyes: [[-0.161, 0.278, 0.501, 0.063], [0.158, 0.278, 0.501, 0.063]], mouth: [-0.001, 0.038, 0.406, 0.12, 0.03] }, tenline: { eyes: [[-0.202, 0.324, 0.485, 0.113], [0.26, 0.324, 0.469, 0.113]], mouth: [0.038, 0.098, 0.473, 0.1, 0.03] }, mantis: { eyes: [[-0.441, 0.516, 0.543, 0.126], [0.071, 0.516, 0.541, 0.126]], mouth: [-0.181, 0.31, 0.576, 0.12, 0.03] }, gobeetle: { eyes: [[-0.181, 0.789, 0.498, 0.15], [0.174, 0.789, 0.499, 0.15]], mouth: [-0.002, 0.53, 0.474, 0.15, 0.04] }, ghchrome: { eyes: [[-0.171, 0.318, 0.722, 0.076], [0.166, 0.318, 0.721, 0.076]], mouth: [-0.003, 0.109, 0.745, 0.1, 0.03] }, ghemerald: { eyes: [[-0.183, 0.359, 0.733, 0.086], [0.181, 0.359, 0.734, 0.086]], mouth: [-0.001, 0.097, 0.743, 0.1, 0.03] }, ghcopper: { eyes: [[-0.167, 0.332, 0.719, 0.075], [0.166, 0.332, 0.718, 0.075]], mouth: [-0.001, 0.104, 0.753, 0.1, 0.03] }, ghlava: { eyes: [[-0.195, 0.368, 0.712, 0.086], [0.188, 0.368, 0.712, 0.086]], mouth: [-0.004, 0.091, 0.737, 0.1, 0.03] } };   // ?bob remakes (filled once the models exist)
/** NEW BUG RULES (Luke 2026-12-18 after rating every bug): no goo ball; head with the eyes sculpted in (the game draws pupils and
 *  lids on them, bugeyes KIND sculpt), chest with legs and wings that move, the abdomen a bloated gummy sac in an accent colour.
 *  legs = [from, to, half width] in mesh units: the part of the sculpt below that paddles; sac = the accent colour the sculpt's
 *  cream sac paint turns into. tick2 = the first one (Gord redone). Try it: plunger.html?rate=tick,tick2 */
/** where the sac is, once per corner of the sculpt: the sculpt's pale cream paint read at full sharpness (the shader's own test, in linear colour) */
function sacAttr(me: THREE.Mesh, map: THREE.Texture | null, gr: number, candy: boolean, eyes?: number[][], key = '') {
  const g = me.geometry; if (g.getAttribute('aSac') || !map?.image) return;
  const im = map.image as ImageBitmap, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const cx = cv.getContext('2d', { willReadFrequently: true })!; cx.drawImage(im, 0, 0);
  const px = cx.getImageData(0, 0, cv.width, cv.height).data, P = g.getAttribute('position'), U = g.getAttribute('uv'), out = new Float32Array(P.count);
  const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < P.count; i++) {
    const x = Math.min(cv.width - 1, Math.max(0, Math.floor(U.getX(i) * cv.width))), y = Math.min(cv.height - 1, Math.max(0, Math.floor((map.flipY ? 1 - U.getY(i) : U.getY(i)) * cv.height))), o = (y * cv.width + x) * 4;
    const r = lin(px[o]), gg = lin(px[o + 1]), b = lin(px[o + 2]), mx = Math.max(r, gg, b), st = (mx - Math.min(r, gg, b)) / Math.max(mx, 0.001), vx = P.getX(i) / gr, vy = P.getY(i) / gr, vz = P.getZ(i) / gr;
    if (eyes) { let e = 1; for (const q of eyes) e *= ss(q[3] * 1.25, q[3] * 1.6, Math.hypot(vx * gr - q[0], vy * gr - q[1], vz * gr - q[2] + q[3])); out[i] = ss(0.64, 0.52, st) * ss(0.1, 0.2, mx) * ss(0.78, 0.86, r / Math.max(gg, 0.001)) * ss(0.92, 0.8, b / Math.max(r, 0.001)) * e;
      if (key === 'pill2') out[i] = Math.max(out[i], ss(0.1, -0.15, vz) * ss(0.15, -0.08, vy) * ss(-0.52, -0.44, vy));   /* Luke 2026-12-21: 'the original image showed more blue sac': the low rear flank glows through the plates */
      continue; }   // 21+: just the cream paint, wherever it is, less the eye whites
    out[i] = candy ? Math.max(ss(0.58, 0.5, st) * ss(0.1, 0.2, mx) * ss(0.4, 0.34, Math.abs(vx)) * (1 - ss(0.3, 0.5, vz) * ss(-0.12, -0.04, vy)) * ss(0.2, 0.12, vy), ss(-0.24, -0.3, vy) * ss(0.34, 0.28, Math.abs(vx)) * ss(0.42, 0.34, vz))   /* and the underside of the belly whatever its paint: Rodin left it brown, and it faces us as he flies in */
      : Math.max(ss(0.5, 0.36, st) * ss(0.1, 0.2, mx) * ss(0.9, 0.98, r / Math.max(gg, 0.001)) * (1 - ss(0.3, 0.5, vz) * ss(0.08, 0.03, st)) * (1 - ss(0.42, 0.56, vz)), Math.max(ss(-0.1, -0.16, vz) * ss(0, -0.05, vy) * ss(0.3, 0.24, Math.abs(vx)), ss(0.06, -0.02, vz) * ss(-0.05, -0.11, vy) * ss(0.26, 0.2, Math.abs(vx)))); }   // the stalk-eye fly: and the underside of his sac, behind the legs
  if (NEWBUG[key]?.ball) {   // a perfectly round sac (Luke 2026-12-21 on the skeeter): fit a ball to the sac and pull its skin onto it
    let cx = 0, cy = 0, cz = 0, n = 0; for (let i = 0; i < P.count; i++) if (out[i] > 0.6) { cx += P.getX(i); cy += P.getY(i); cz += P.getZ(i); n++; }
    if (n > 50) { cx /= n; cy /= n; cz /= n; let rr = 0; for (let i = 0; i < P.count; i++) if (out[i] > 0.6) rr += Math.hypot(P.getX(i) - cx, P.getY(i) - cy, P.getZ(i) - cz); rr /= n; const N = g.getAttribute('normal'); { let sx = 0, sy = 0, sz = 0; for (let i = 0; i < P.count; i++) if (out[i] > 0.6) { sx += (P.getX(i) - cx) ** 2; sy += (P.getY(i) - cy) ** 2; sz += (P.getZ(i) - cz) ** 2; } const ax = Math.sqrt(3 * sx / n) * 1.07, ay = Math.sqrt(3 * sy / n) * 1.07, az = Math.sqrt(3 * sz / n) * 1.07; for (let i = 0; i < P.count; i++) if (((P.getX(i) - cx) / ax) ** 2 + ((P.getY(i) - cy) / ay) ** 2 + ((P.getZ(i) - cz) / az) ** 2 < 1) out[i] = 1; }   /* everything inside the ball is the ball, whatever its paint (bare patches underneath) */
      for (let i = 0; i < P.count; i++) { const w = ss(0.3, 0.7, out[i]); if (w <= 0) continue; const dx = P.getX(i) - cx, dy = P.getY(i) - cy, dz = P.getZ(i) - cz, d = Math.hypot(dx, dy, dz) || 1, k = 1 + w * (rr / d - 1); P.setXYZ(i, cx + dx * k, cy + dy * k, cz + dz * k); if (N) { const nx = N.getX(i) + w * (dx / d - N.getX(i)), ny = N.getY(i) + w * (dy / d - N.getY(i)), nz = N.getZ(i) + w * (dz / d - N.getZ(i)), nl = Math.hypot(nx, ny, nz) || 1; N.setXYZ(i, nx / nl, ny / nl, nz / nl); } }
      P.needsUpdate = true; if (N) N.needsUpdate = true; } }
  g.setAttribute('aSac', new THREE.BufferAttribute(out, 1));
}
const NEWBUG: Record<string, { legs?: [number, number, number]; sac?: number; look?: number; sacZ?: [number, number]; tone?: number; shift?: boolean; wing?: [number, number]; body?: [number, number, number]; wingC?: number; ball?: boolean; cases?: boolean; size?: number }>   /* size: Luke 2026-12-21 'scale the bugs slightly down. the cricket takes up alot of screen' */ = { skeeter2: { size: 0.9, legs: [0.35, 0.65, 0.9], sac: 0xf05a10, look: 21, sacZ: [-3, -2.9], shift: true, body: [0.34, 0.2, 0.2], ball: true }, pill2: { size: 0.9, legs: [0.6, 0.78, 0.9], body: [0.62, 0.68, 0.8], sac: 0x28c4f0, look: 21, sacZ: [-3, -2.9], shift: true }, gob2: { size: 0.9, legs: [0.55, 0.8, 0.9], body: [0.6, 0.78, 0.6], cases: true, sac: 0xb4f028, look: 21, sacZ: [-3, -2.9], shift: true }, tick2: { legs: [0.48, 0.6, 0.47], sac: 0xf07a10, look: 4, sacZ: [-0.15, 0.35] }, stalk2: { legs: [0.36, 0.48, 0.62], sac: 0x9ce860, look: 13, sacZ: [-0.25, 0.1], tone: 0.74 }, stalk3: { size: 0.9, legs: [0.5, 0.62, 0.62], sac: 0xa8c88c, look: 18, sacZ: [-0.3, 0.05], tone: 0.7, shift: true, wing: [0.15, 0.03] }, cricket2: { size: 0.78, legs: [0.3, 0.55, 0.85], sac: 0xd81828, look: 19, sacZ: [-3, -2.9], tone: 1, shift: true } }   /* cricket2 = cave cricket B (Luke 2026-12-21: 'a juicy glowing belly that looks like candy', cherry); look 20 = more of the body candy */;   // stalk2 = the stalk-eye fly redone (Luke 2026-12-21: B's big sac, try light green / orange / blue)   // sacZ: the sac is the back of the sculpt, behind z -0.15..0.35 (it breathes and wobbles)   // look = SAC_LOOKS entry (Luke 9:50 AM PT: gummy, a little darker)
const NOFACE: FaceLm = { eyes: [], mouth: [0, 0, -99, 0.01, 0.01] };   // no moving face on this sculpt (yet)
const DROP = ONELOOK ? 0.5 : 0.38;   // drop shadow strength behind every bug
const PAINTED = new Set(['grub', 'moth', 'fuzz', 'beetle', 'puff', 'spike', 'bean', 'tick', 'skeeter', 'firefly', 'stink', 'dot', 'fly3', 'aphid', 'honey', 'maggot', 'june', 'cricket', 'roach', 'batbug', 'angler', 'pillbug', 'molecricket', 'porc', 'thorn', 'jack', 'zap', 'storm', 'hopper', 'stalk', 'devil', 'peanut', 'herc', 'rosy', 'leaf', 'rainbow', 'hop', 'prionus', 'tenline', 'mantis', 'bee3', 'gobeetle', 'ghchrome', 'ghemerald', 'ghcopper', 'ghlava', 'tick2', 'stalk2', 'stalk3', 'cricket2', 'skeeter2', 'pill2', 'gob2']);   // every goo bug: goo and cracks painted into the sculpt
const FACE_GLSL = `
for (int i = 0; i < 3; i++) { vec4 e = uE[i]; if (e.w > 0.0) { vec3 d = transformed - e.xyz; float w = exp(-dot(d.xy, d.xy) / (e.w * e.w)) * smoothstep(-e.w * 2.4, -e.w * 0.5, d.z);
  transformed.y -= d.y * w * 0.94 * uBlink[i]; transformed.xy += d.xy * w * uBulge * 0.5; transformed.z += w * uBulge * e.w * 0.9; } }
{ vec3 d = transformed - uM.xyz; float w = exp(-(d.x * d.x / (uMR.x * uMR.x) + d.y * d.y / (uMR.y * uMR.y * 7.0))) * smoothstep(-0.55, -0.12, d.z);
  float s = smoothstep(-uMR.y * 0.5, uMR.y * 0.5, d.y);
  transformed.y += w * uJaw * uMR.y * mix(-2.8, 0.8, s); transformed.x -= d.x * w * uJaw * 0.14; }
`;
const GOO = [0x78d62a, 0xa35cf0, 0xff8a1f, 0x18c9b4, 0xff6fc0, 0xe8362c, 0xdba41c, 0xff7a1a, 0xe8202c, 0xffd21f, 0x44e04a, 0xff5fb8, 0x22e0d0, 0xa8e030, 0xffa020, 0xb070ff, 0x3aa0ff, 0xd8a040, 0x30d040, 0x9a40ff, 0x20e0c0, 0x60d0ff, 0xff9a2a, 0x48d050, 0x5ad040, 0x3aa8ff, 0x5fe8ff, 0x58c8ff, 0x50e040, 0x40e868, 0x48e048, 0x78e030, 0x38d878, 0xff70c0, 0x60e040, 0xff5ad8, 0xffa020, 0xff8a1f, 0x22d8c8, 0x6ae040, 0x9ae830, 0x4aa8ff, 0x30e060, 0xff9a30, 0xff3a1a, 0x3ee04a, 0x3ee04a, 0xffa020, 0x5fe8ff, 0x9a7cff, 0x3ee04a, 0xffb347, 0x9ee05a, 0x9ee05a, 0xff3848, 0xff6a18, 0x38e0d0, 0xb4f028];   // what each kind is full of
const SPGOO: Record<string, number> = { bee: 0xffd21f, spider: 0x9a4a7a, frog: 0x2f9a4a };
const OUCH = ['Right in the flannel.', ''];   // the 3D creatures. 'fuzz' is Gary
interface Hail { m: THREE.Mesh; ring: THREE.Mesh; st: THREE.Mesh; x: number; y: number; r: number; at: number; me?: boolean; rock?: boolean; seen?: boolean }
interface IceRock { m: THREE.Mesh; x: number; y: number; r: number; t: number }
function crackTex() {
  return canvasTex(128, 128, (g) => {
    g.translate(64, 64); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + Math.random() * 0.5, r = 26 + Math.random() * 32; g.lineWidth = 1.5 + Math.random() * 2; g.beginPath(); g.moveTo(0, 0); const mx = Math.cos(a + 0.25) * r * 0.5, my = Math.sin(a + 0.25) * r * 0.5; g.lineTo(mx, my); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); }
    const gr = g.createRadialGradient(0, 0, 1, 0, 0, 22); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(220,240,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 22, 0, 6.3); g.fill();
  });
}
/** a real cracked-glass star for Bert (?move): sharp jagged spokes with rings joining them, a thin dark edge so it reads over the sky and the bugs */
function glassCrackTex() {
  return canvasTex(512, 512, (g) => {
    g.translate(256, 256); g.lineCap = 'round'; g.lineJoin = 'round';
    const N = 11 + Math.floor(Math.random() * 5), sp: [number, number][][] = [];
    for (let i = 0; i < N; i++) { const a = i / N * 6.283 + (Math.random() - 0.5) * 0.35, R = 150 + Math.random() * 100, pts: [number, number][] = [[0, 0]]; let r = 0, aa = a; while (r < R) { r += 14 + Math.random() * 26; aa += (Math.random() - 0.5) * 0.22; pts.push([Math.cos(aa) * r, Math.sin(aa) * r]); } sp.push(pts); }
    const ring = (rr: number) => { const out: [number, number][] = []; for (const pts of sp) { let best = pts[0]; for (const q of pts) if (Math.abs(Math.hypot(q[0], q[1]) - rr) < Math.abs(Math.hypot(best[0], best[1]) - rr)) best = q; out.push(best); } return out; };
    const draw = (w: number, col: string, dx: number) => {
      g.strokeStyle = col; g.lineWidth = w;
      for (const pts of sp) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + dx, y + dx) : g.moveTo(x + dx, y + dx))); g.stroke(); }
      for (const rr of [38, 85, 140]) { const rg = ring(rr); g.beginPath(); rg.forEach(([x, y], i) => { if (Math.random() < 0.8 || i === 0) { const m = (i ? g.lineTo : g.moveTo).bind(g); m(x + dx + (Math.random() - 0.5) * 6, y + dx + (Math.random() - 0.5) * 6); } else g.moveTo(x + dx, y + dx); }); g.closePath(); g.stroke(); }
    };
    draw(4.5, 'rgba(20,24,40,.45)', 2); draw(2.6, 'rgba(255,255,255,.95)', 0); draw(1, 'rgba(210,235,255,1)', -1);
    const gr = g.createRadialGradient(0, 0, 2, 0, 0, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 30, 0, 6.3); g.fill();
  });
}
const LATER = ['CAR WASH', 'CONSTRUCTION ZONE', 'LOGGING ROAD', 'MOUNTAIN PASS', 'GRANDMA’S'];
function toolTex() {
  return canvasTex(160, 160, (g) => {
    const gr = g.createRadialGradient(80, 80, 8, 80, 80, 78); gr.addColorStop(0, '#fff'); gr.addColorStop(0.45, '#ffe14a'); gr.addColorStop(0.8, 'rgba(255,200,40,.55)'); gr.addColorStop(1, 'rgba(255,200,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 160, 160);
    g.save(); g.translate(80, 80); g.rotate(-0.6); g.fillStyle = '#c8352f'; g.fillRect(-7, -6, 14, 56); g.fillStyle = '#8a8e96'; g.fillRect(-42, -22, 84, 16); g.fillStyle = '#14122a'; g.fillRect(-44, -30, 88, 9); g.restore();
  });
}
function signTex(text: string) {
  return canvasTex(256, 160, (g) => {
    g.fillStyle = '#8a8e96'; g.fillRect(122, 100, 12, 60); g.fillStyle = '#fff'; rr(g, 6, 6, 244, 104, 12); g.fill(); g.fillStyle = '#2f8a4f'; rr(g, 12, 12, 232, 92, 8); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 26px system-ui, sans-serif'; const w = text.split(' '), h = Math.ceil(w.length / 2); g.fillText(w.slice(0, h).join(' '), 128, 44); g.fillText(w.slice(h).join(' '), 128, 72); g.font = '700 15px system-ui, sans-serif'; g.fillStyle = '#ffe14a'; g.fillText('NEXT LEFT', 128, 94);
  });
}   // how many wide things and small things there are pictures for

// ---- CLARITY (round 8, Luke 2026-12-12: "easy to understand, easy to navigate, easy to connect the dots") ----
// One table says what every thing is, in a picture and two or three words. The stop card, the first-time tag on the
// glass, the lose card and the guide all read from it, so a thing is always called the same and shown the same.
interface Help { ic: string; t: string; s: string }
const HELP: Record<string, Help> = {
  flick: { ic: 'flick', t: 'FLICK', s: 'Dad flies that way' },
  tap: { ic: 'tap', t: 'TAP', s: 'Dad hops off the glass' },
  bug: { ic: 'c0', t: 'BUGS', s: 'Land on them' },
  grip: { ic: 'grip', t: 'HANG ON', s: 'Dad holds on till you flick' },
  splat: { ic: 'splat', t: 'SPLAT', s: 'Slippery. Don’t land on it' },
  red: { ic: 'red', t: 'RED RING', s: 'It lands on you. Move!' },
  gold: { ic: 'g0', t: 'GOLDEN BUG', s: 'Quick, before it goes' },
  puff: { ic: 'c4', t: 'PUFFER', s: 'Plunge her: all in her ring pop' },
  hot: { ic: 'c5', t: 'HOTHEAD', s: 'Squish his pal and he charges' },
  coffee: { ic: 'cup', t: 'COFFEE', s: 'Plunge it. Dad zips through three bugs' },
  power: { ic: 'power', t: 'POWER PLUNGE', s: 'Tap it. Clears the glass' },
  porc: { ic: 'c23', t: 'PORCUPINE', s: 'Plunge him before he fires' },
  jack: { ic: 'c25', t: 'JACKHAMMER', s: 'Three drills cracks the glass' },
  storm: { ic: 'c27', t: 'STORM SPIDER', s: 'Blue ring = her web. Move!' },
  spr: { ic: 'spr', t: 'SPRINKLER', s: 'Tap as it reaches you' },
  ball: { ic: 'ball', t: 'SOCCER BALL', s: 'Red ring = where it hits. Move' },
  wiper: { ic: 'wiper', t: 'WIPER', s: 'Tap as it reaches you. Wiped bugs count' },
  swerve: { ic: 'swerve', t: 'CURVE', s: 'Tap to hop off the glass. Don\'t get flung' },
  streak: { ic: 'streak', t: 'STREAK', s: 'Bug after bug, no bare glass' },
  blast: { ic: 'blast', t: 'COLOUR BLAST', s: '3 of one colour in a row pops them all' },
  fever: { ic: 'streak', t: 'FEVER', s: 'Streak of 10: double points' },
  bee: { ic: 'bee', t: 'BEE', s: 'Plunge her before she stings' },
  spider: { ic: 'spider', t: 'SPIDER', s: 'Sticky web. Land right on her' },
  frog: { ic: 'frog', t: 'FROG', s: 'Stay out of his row' },
  sq: { ic: 'sq', t: 'SQUEEGEE', s: 'Grab it, then tap SWIPE. Wipes the glass' },
  hail: { ic: 'hail', t: 'RED DOTS', s: 'Ice lands there. Get out in time' },
  dark: { ic: 'g0', t: 'LIGHTS OUT', s: 'Flick when a lamp lights the glass' },
  blind: { ic: 'blind', t: 'TOO MANY BUGS', s: `${MAXB} on the glass and Mom can’t see` },
  boss: { ic: 'red', t: 'THE BIG ONE', s: 'Stay out of the red ring, then plunge' },
  jar: { ic: 'jar', t: 'BUG JAR', s: '100 bugs = a spare plunger' },
  bank: { ic: 'jar', t: 'FINISH THE STOP', s: 'or the bugs spill' },
  star: { ic: 'star', t: 'STARS', s: 'Up to three a stop' },
  sweep: { ic: 'c0', t: 'CLEAN SWEEP', s: 'Get every bug. It opens the next stop' },
  away: { ic: 'c0', t: 'GOT AWAY', s: 'Wait too long and they fly off' },
  zap: { ic: 'c26', t: 'ZAPPER', s: 'Catch the sparky one, then tap ZAP' },
  spare: { ic: 'spare', t: 'SPARE PLUNGER', s: 'One more go when you fall' },
};
/** what got him, for the lose card: the picture, what happened, what to do next time */
const WHY: Record<string, [string, string, string]> = {
  grip: ['grip', 'SLID OFF THE BOTTOM', 'Keep flicking up, bug to bug'],
  splat: ['splat', 'SLIPPED ON A SPLAT', 'Splats are slippery. Land on bugs'],
  bug: ['red', 'A BUG LANDED ON YOU', 'Red ring on you = move'],
  bee: ['bee', 'THE BEE GOT YOU', 'Plunge her before she darts'],
  frog: ['frog', 'THE FROG GOT YOU', 'Stay out of his row'],
  hot: ['c5', 'THE HOTHEAD GOT YOU', 'Plunge him first, or keep moving'],
  puff: ['c4', 'THE PUFFER BLEW', 'Plunge her before she blows'],
  spr: ['spr', 'THE SPRINKLER GOT YOU', 'Tap as it reaches you'],
  ball: ['ball', 'THE BALL GOT YOU', 'Red ring on you = move'],
  wiper: ['wiper', 'THE WIPER GOT YOU', 'Tap as it reaches you'],
  web: ['wiper', 'WEBBED, THEN WIPED', 'Blue ring = her web. Move before it lands'],
  hail: ['hail', 'THE HAIL GOT YOU', 'Get out of the red circle before the ice lands'],
  blind: ['blind', 'TOO MANY BUGS', `Mom can’t see past ${MAXB}. Plunge faster`],
  quill: ['c23', 'GUS GOT YOU', 'Plunge him before he puffs up, or get clear'],
  crack: ['c25', 'BERT CRACKED THE GLASS', 'Plunge the driller before his third go'],
  boom: ['c4', 'A BUG BLEW UP', 'Plunge the shaky ones first'],
  boss: ['red', 'LANDED ON YOU', 'Stay out of the red ring'],
  swerve: ['swerve', 'THE CURVE THREW YOU', 'Hop off the glass when a curve comes'],
  fall: ['flick', 'DAD FELL OFF', 'Flick onto a bug to hang on'],
};
const INK = '#14122a';
// ---- POWER PLUNGE (Luke 2026-12-12): earned by plunging bugs, used when you choose. Dad lets go, shoots far out, comes back head first with the plunger out front, and the whole glass goes.
// Luke 2026-12-12: "lose the family reflections, it's too much" (?folk still shows them for a look)
const CARD = new URLSearchParams(location.search).get('card') === 'a' ? 'a' : 'b';   // the stop card in goo (Luke 2026-12-13 picked B): b = the letters are the goo, ?card=a = a goo plate under the name
const TAGS = /[?&]tags\b/.test(location.search);   // first-time tags in a run (Luke 2026-12-13: off, they cover the glass while you jump; ?tags brings them back)
const FOLK_OFF = !/[?&]folk\b/.test(location.search), FOLK_A = +(new URLSearchParams(location.search).get('folka') || 0) || undefined;   // the family's reflection off, for checks
const SUPER: Ov = { ...HANG, Head: [DADBOB ? -0.45 : -0.95, 0, 0], Spine: [-0.16, 0, 0], UpperLeg_L: [0.1, 0, 0.06], UpperLeg_R: [0.18, 0, -0.06], LowerLeg_L: [0.1, 0, 0], LowerLeg_R: [0.22, 0, 0], Foot_L: [0.7, 0, 0], Foot_R: [0.7, 0, 0] };
/** game feel pass (Luke 2026-12-12): streaks, colour blasts, fever, points and stars you can always earn */
const STREAK_STAR = [8, 10, 10, 8, 8];   // the hailstorm makes you jump to bare glass now and then: 8 there   // star 2: a streak this long, once, anywhere in the run
const FEVER_AT = 10, FEVER_T = 5;      // a streak of 10 lights the glass up for a few seconds: more bugs, double points
const PTS = 10;                        // one bug, before the streak multiplies it
const STARS2 = !/[?&]stars1\b/.test(location.search);   // Luke 2026-12-14 picked (?stars1 = old): star 2 = a clean sweep (nobody got away), star 3 = a points bar about twice as high. Every win was 3 stars before
const ptsStar = (need: number) => Math.round(need * PTS * (STARS2 ? 5.2 : 2.4) / 50) * 50;   // star 3: points (a run with good streaks gets there; a careful one does not)
const tier = (c: number) => c >= 10 ? 4 : c >= 6 ? 3 : c >= 3 ? 2 : 1;
const TIER_COL = ['#ffffff', '#ffffff', '#ffd23c', '#ff8a1f', '#ff4fb0'];
const LOSE_ALL = 0.35;   // the lose card is all in by then (a tap before it shows it all at once)
const RP_AT = [0.02, 0.1, 0.19, 0.28];   // when the replay frames are grabbed, after the hit
const SW_WARN = 1.5, SW_GO = 2.0;   // the curve: how long the sign shows, how long the car leans
const PW_T = 1.0, PW_A = 0.2, PW_B = 0.8, PW_FAR = -44, PW_NEED = [14, 18, 18, 14, 12], PW_SAY = ['I’m fine.', 'Felt that one.', 'Nailed it.'];
/** little drawn pictures for the things that are not creatures */
const SVG: Record<string, string> = {
  power: `<path d="M24 2 L29 13 L40 7 L37 19 L47 24 L37 29 L40 41 L29 35 L24 46 L19 35 L8 41 L11 29 L1 24 L11 19 L8 7 L19 13Z" fill="#ffd23c" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M15 33 L26 22" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M15 33 L26 22" stroke="#c4945c" stroke-width="3" stroke-linecap="round"/><path d="M22 14 L34 26 Q37 17 31 13 Q27 10 22 14Z" fill="#e8452f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
  flick: `<circle cx="13" cy="36" r="8" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M21 28 L35 14" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M21 28 L35 14" stroke="#ffd23c" stroke-width="3.5" stroke-linecap="round"/><path d="M27 7 L42 7 L42 22Z" fill="#ffd23c" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
  tap: `<circle cx="24" cy="24" r="20" fill="none" stroke="#ffd23c" stroke-width="2.5" stroke-dasharray="5 6"/><circle cx="24" cy="24" r="13.5" fill="none" stroke="${INK}" stroke-width="6"/><circle cx="24" cy="24" r="13.5" fill="none" stroke="#ffd23c" stroke-width="3"/><circle cx="24" cy="24" r="6.5" fill="#fff" stroke="${INK}" stroke-width="3"/>`,
  grip: `<circle cx="24" cy="24" r="9" fill="#c8352f" stroke="${INK}" stroke-width="3"/><path d="M24 5 A19 19 0 1 1 7.5 14.5" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M24 5 A19 19 0 1 1 7.5 14.5" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  red: `<circle cx="24" cy="24" r="12" fill="rgba(20,18,42,.4)"/><circle cx="24" cy="24" r="18" fill="none" stroke="${INK}" stroke-width="8"/><circle cx="24" cy="24" r="18" fill="none" stroke="#ff3b2a" stroke-width="4.5"/>`,
  wiper: `<path d="M5 38 A36 36 0 0 1 41 6" fill="none" stroke="#ffd23c" stroke-width="11" opacity=".8"/><path d="M9 42 L39 13" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M11 40 L37 15" stroke="#9a9ea6" stroke-width="2.5" stroke-linecap="round"/><circle cx="9" cy="42" r="4.5" fill="${INK}"/>`,
  spr: `<path d="M24 44 V30" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M24 44 V30" stroke="#8a8e96" stroke-width="3" stroke-linecap="round"/><g fill="#bfe3ff" stroke="${INK}" stroke-width="2.5"><path d="M24 6 q6 8 0 12 q-6 -4 0 -12Z"/><path d="M10 12 q7 6 3 11 q-7 -2 -3 -11Z"/><path d="M38 12 q-7 6 -3 11 q7 -2 3 -11Z"/></g>`,
  ball: `<circle cx="24" cy="24" r="19" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M24 15 L32 21 L29 31 L19 31 L16 21Z" fill="${INK}"/><path d="M24 15 V6 M32 21 L41 18 M29 31 L35 39 M19 31 L13 39 M16 21 L7 18" stroke="${INK}" stroke-width="2.5"/>`,
  swerve: `<path d="M12 43 C12 22 22 15 36 15" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M12 43 C12 22 22 15 36 15" fill="none" stroke="#ffd23c" stroke-width="4.5" stroke-linecap="round"/><path d="M33 5 L45 15 L33 25Z" fill="#ffd23c" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
  hail: `<circle cx="24" cy="27" r="17" fill="rgba(255,42,28,.5)" stroke="#ff3b2a" stroke-width="3.5"/><circle cx="24" cy="17" r="8" fill="#f2f8ff" stroke="${INK}" stroke-width="3"/>`,
  jar: `<path d="M13 13 H35 V34 A8 8 0 0 1 27 42 H21 A8 8 0 0 1 13 34Z" fill="#e9f2f4" stroke="${INK}" stroke-width="3"/><path d="M14.5 24 H33.5 V34 A6.5 6.5 0 0 1 27 40.5 H21 A6.5 6.5 0 0 1 14.5 34Z" fill="#7cc23a"/><rect x="11" y="5" width="26" height="8" rx="2" fill="#c8352f" stroke="${INK}" stroke-width="3"/>`,
  plunger: `<rect x="21.5" y="22" width="5" height="22" rx="2" fill="#c4945c" stroke="${INK}" stroke-width="3"/><path d="M8 25 A16 16 0 0 1 40 25 Z" fill="#c8352f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
  spare: `<rect x="21" y="3" width="6" height="27" rx="2.5" fill="#d9a66a" stroke="${INK}" stroke-width="3"/><rect x="22.6" y="6" width="1.8" height="20" rx=".9" fill="#fff" fill-opacity=".55"/><path d="M6 44 Q6 27 24 26 Q42 27 42 44 Z" fill="#e8452f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M11 38 Q12 31 20 30" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" stroke-linecap="round"/><path d="M6 44 H42" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  star: `<path d="M24 4 L30 17 L44 18.5 L33.5 28 L36.5 42 L24 35 L11.5 42 L14.5 28 L4 18.5 L18 17Z" fill="#ffc21c" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
  lock: `<path d="M15 22 V15 A9 9 0 0 1 33 15 V22" fill="none" stroke="${INK}" stroke-width="5"/><rect x="10" y="21" width="28" height="22" rx="4" fill="#b8b0a2" stroke="${INK}" stroke-width="3"/><circle cx="24" cy="31" r="3.5" fill="${INK}"/>`,
  blind: `<g stroke="${INK}" stroke-width="2.5"><circle cx="13" cy="14" r="8" fill="#78d62a"/><circle cx="33" cy="12" r="7" fill="#a35cf0"/><circle cx="24" cy="26" r="8" fill="#18c9b4"/><circle cx="11" cy="35" r="7" fill="#ff6fc0"/><circle cx="36" cy="34" r="8" fill="#dba41c"/></g>`,
  splat: `<path d="M24 6 q5 6 11 3 q-1 8 8 10 q-7 5 -3 12 q-8 0 -9 9 q-6 -6 -12 -1 q0 -8 -9 -9 q6 -6 1 -12 q8 0 9 -8 q3 3 4 -4Z" fill="#78d62a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="20" cy="20" r="3" fill="#d9ffb0"/>`,
};
/** the bug jar: a shiny glass jar with a screw lid and goo in it (Luke 2026-12-12). f = banked so far (0..1), a = this run on top (brighter), open = lid off (the spilled one) */
let JN = 0;
const jarArt = (f: number, a = 0, open = false) => {
  const id = 'jr' + (JN++), H = 41, top = 23, t = Math.max(0, Math.min(1, f + a)), lv = top + H * (1 - t), lb = top + H * (1 - Math.max(0, Math.min(1, f))), wet = t > 0.02;
  return `<svg class="jar3" viewBox="0 0 60 72" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="${id}"><path d="M10.5 27 Q10.5 19.5 17 18.5 H43 Q49.5 19.5 49.5 27 V55 Q49.5 65.5 39 65.5 H21 Q10.5 65.5 10.5 55Z"/></clipPath>`
    + `<linearGradient id="${id}g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".16" stop-color="#cfeaf2" stop-opacity=".3"/><stop offset=".5" stop-color="#9fd0e0" stop-opacity=".1"/><stop offset=".84" stop-color="#cfeaf2" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity=".55"/></linearGradient>`
    + `<linearGradient id="${id}a" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8fe23a"/><stop offset="1" stop-color="#2c7a14"/></linearGradient><linearGradient id="${id}b" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ecff8e"/><stop offset="1" stop-color="#9be22c"/></linearGradient>`
    + `<linearGradient id="${id}l" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#8a1c1a"/><stop offset=".3" stop-color="#ff7a62"/><stop offset=".55" stop-color="#d8372e"/><stop offset="1" stop-color="#7a1512"/></linearGradient></defs>`
    + `<ellipse cx="30" cy="67.5" rx="21" ry="3.6" fill="rgba(0,0,0,.3)"/>`
    + `<path d="M8 27 Q8 17 16 16 H44 Q52 17 52 27 V55 Q52 68 39 68 H21 Q8 68 8 55Z" fill="#a9d8e6" fill-opacity=".38" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
    + `<g clip-path="url(#${id})">` + (wet ? `<rect x="8" y="${lv.toFixed(1)}" width="44" height="50" fill="url(#${id}b)"/><rect x="8" y="${lb.toFixed(1)}" width="44" height="50" fill="url(#${id}a)"/><ellipse class="js" cx="30" cy="${lv.toFixed(1)}" rx="20" ry="3.2" fill="${a > 0.004 ? '#f6ffbc' : '#b6f060'}"/>`
      + (t > 0.14 ? `<circle class="bb" cx="20" cy="61" r="2.1" fill="#fff" fill-opacity=".55"/><circle class="bb b2" cx="37" cy="62" r="1.5" fill="#fff" fill-opacity=".5"/><circle class="bb b3" cx="29" cy="63" r="1.2" fill="#fff" fill-opacity=".5"/>` : '')
      + `<path d="M40 ${(lv + 6).toFixed(1)} q5 2 5 9" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>` : '')
    + `<rect x="8" y="16" width="44" height="52" fill="url(#${id}g)"/><ellipse cx="30" cy="63.5" rx="15" ry="2.2" fill="#fff" fill-opacity=".13"/></g>`
    + `<path d="M13.5 28 Q13.5 22.5 18.5 21.5" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2.4" stroke-linecap="round"/><rect x="13.6" y="31" width="3.6" height="21" rx="1.8" fill="#fff" fill-opacity=".72"/><rect x="13.9" y="55" width="3" height="4.5" rx="1.5" fill="#fff" fill-opacity=".6"/><rect x="44.2" y="33" width="2.4" height="13" rx="1.2" fill="#fff" fill-opacity=".4"/>`
    + `<path d="M12.5 15 H47.5 V20.5 Q47.5 22 46 22 H14 Q12.5 22 12.5 20.5Z" fill="#e4f4f8" fill-opacity=".7" stroke="${INK}" stroke-width="2.5"/><rect x="15" y="17" width="9" height="2" rx="1" fill="#fff" fill-opacity=".9"/>`
    + (open ? `<ellipse cx="30" cy="16" rx="14.5" ry="3.4" fill="#0e1424" fill-opacity=".55" stroke="${INK}" stroke-width="3"/><path d="M17 14.6 q13 -3.2 26 0" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/>`
      : `<rect x="11" y="4" width="38" height="13" rx="3.6" fill="url(#${id}l)" stroke="${INK}" stroke-width="3"/><rect x="15" y="6.6" width="30" height="2.3" rx="1.15" fill="#fff" fill-opacity=".55"/><path d="M19 11 v4.2 M25 11 v4.2 M31 11 v4.2 M37 11 v4.2 M43 11 v4.2" stroke="#000" stroke-opacity=".22" stroke-width="1.5" stroke-linecap="round"/>`)
    + `</svg>`;
};
const jarSvg = (f: number) => jarArt(f);
/** where each thing first turns up, so the guide knows what an old save has already met */
const MET: Record<string, number> = { gold: 0, puff: 0, coffee: 0, spr: 0, hot: 1, wiper: 1, bee: 1, swerve: 1, sq: 1, zap: 1, spider: 2, frog: 2, jack: 2, hail: 3, porc: 3, dark: 4, storm: 4 };
/** ?spread (test, 2026-12-14, held for Luke): one or two new things a stop instead of 18 in the first two. Nothing is removed; Bert, the shiny hoppers,
 *  the rainbow Gold Rush and the soccer ball wait for stops 6-10. FIRST = the first stop (0-based) each thing can show up */
const SPREAD = !/[?&]nospread\b/.test(location.search);   // Luke 2026-12-14 picked it (?nospread = old order)
const MAN_LATER = !/[?&]manfirst\b/.test(location.search);   // Luke 2026-12-14 picked (?manfirst = old): the Owner's Manual opens by itself on the second stop card, not before the very first flick (the hand-flick intro teaches the first stop)
/** FIRST-MINUTE HOOK (Luke 2026-12-22: "people give up before they get hooked", OK'd from pictures plunge/hook/1-3). Until the Driveway
 *  is first beaten: no stop card or GO (a bug smacks the glass, the kids yell, Dad climbs up, then the thumb), a giant first squish,
 *  flicks that bend to the bug, nothing that knocks Dad off or gets away, one gold bug, a big bug that takes one hit, a short stop
 *  (11 instead of 24) and no bars or buttons. ?nohook = the old first run. ?open=a = Dad already on the glass (no cold open). */
const HOOK = !/[?&]nohook\b/.test(location.search), HOOK_A = /[?&]open=a\b/.test(location.search), HK_NEED = 11;
const DRV0 = { need: LEVELS[0].need, hp: LEVELS[0].boss!.hp, puff: LEVELS[0].puff };
const FIRST = SPREAD ? { coffee: 2, zap: 3, sq: 4, shiny: 99, rainbow: 99, jack: 99, ball: 99 } : { coffee: 0, zap: ZAP_LV, sq: 0, shiny: 1, rainbow: 2, jack: JACK_LV, ball: 0 };
if (SPREAD) {
  LEVELS[0].puff = undefined;
  LEVELS[1].crit = (LEVELS[1].crit ?? []).filter((c) => c !== HOT); LEVELS[1].nu = ['wiper', 'bee', 'puff'];
  LEVELS[2].nu = ['spider', 'frog', 'hot', 'coffee'];
  LEVELS[3].nu = ['hail', 'porc', 'zap']; LEVELS[4].nu = ['dark', 'sq'];
  Object.assign(MET, { puff: 1, coffee: 2, hot: 2, zap: 3, sq: 4, jack: 9 });
}
SVG.streak = `<path d="M6 34 L14 26 L20 31 L30 16 L36 21 L44 8" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 34 L14 26 L20 31 L30 16 L36 21 L44 8" fill="none" stroke="#ff8a1f" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><text x="24" y="46" text-anchor="middle" font-family="Alfa Slab One, serif" font-size="15" fill="#ffd23c" stroke="${INK}" stroke-width="3" paint-order="stroke">x10</text>`;
SVG.blast = `<g stroke="${INK}" stroke-width="3"><circle cx="11" cy="36" r="7" fill="#a35cf0"/><circle cx="24" cy="36" r="7" fill="#a35cf0"/><circle cx="37" cy="36" r="7" fill="#a35cf0"/></g><path d="M24 4 L27 13 L36 9 L31 17 L40 20 L30 22 L24 26 L18 22 L8 20 L17 17 L12 9 L21 13Z" fill="#ffd23c" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
SVG.points = `<circle cx="24" cy="24" r="19" fill="#ffd23c" stroke="${INK}" stroke-width="3"/><text x="24" y="31" text-anchor="middle" font-family="Alfa Slab One, serif" font-size="13" fill="${INK}">PTS</text>`;
SVG.web = `<g fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.6"><path d="M24 2 V46 M2 24 H46 M8 8 L40 40 M40 8 L8 40"/><path d="M24 9 L34 14 L39 24 L34 34 L24 39 L14 34 L9 24 L14 14Z"/><path d="M24 16 L30 18 L32 24 L30 30 L24 32 L18 30 L16 24 L18 18Z"/></g>`;
Object.assign(SVG, HAZ_SVG); Object.assign(HELP, HAZ_TIPS); Object.assign(WHY, HAZ_WHY); Object.assign(AFTER, HAZ_AFTER); Object.assign(FAIL_TITLE, HAZ_FAIL);   // the 2026-12-23 hazards bring their own words and pictures (hazards.ts)
const svg = (k: string) => `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">${SVG[k] ?? ''}</svg>`;

// plunger.html?new plays as a first-time player on a clean slate of its own (the real save is not touched)
const FRESH = /[?&]new\b/.test(location.search);
const SAVE = RATE_ON() ? 'cw.road.rate' : /[?&]tap\b/.test(location.search) ? 'cw.road.tap' : FRESH ? 'cw.road.new' : 'cw.road.v1';   // ?rate keeps its own save, so rating bugs never touches the real game's
function RATE_ON() { return /[?&]rate\b/.test(location.search); }
if (FRESH) try { localStorage.removeItem(SAVE); } catch { /* blocked */ }
interface PSave { ggoo?: number; dd?: string; dn?: number; sg2?: number[]; clean?: number[]; escB?: number[]; best: number; plays: number; bugs: number; spare: number; spSeen?: number; beaten: number[]; tools: string[]; secrets: string[]; stars: number[]; chains: number[]; seen: number[]; chat: number; at: number; taught: Record<string, number>; sg: number[]; belly?: Record<string, number>; bellyNew?: boolean; named?: number[]; named2?: number[]; sq?: Record<number, number>; met?: Record<number, number> }
function load(): PSave { let s: PSave = { best: 0, plays: 0, bugs: 0, spare: 0, beaten: [], tools: [], secrets: [], stars: [], chains: [], seen: [], chat: 0, at: 0, taught: {}, sg: [] }; try { s = { ...s, ...JSON.parse(localStorage.getItem(SAVE) || '{}') }; } catch { /* blocked */ }
  if (!s.clean) s.clean = [...s.beaten];   // saves from before the clean-sweep rule keep every stop they had opened
  s.stars.forEach((n, i) => { if (s.sg[i] === undefined && n) s.sg[i] = [0, 1, 3, 7][Math.min(3, n)]; });   // saves from before each star was remembered on its own
  return s; }
/** the Daily Drive (Luke 2026-12-14 OK'd "a reason to come back tomorrow"): the first stop you MAKE each day drops bugs in the jar,
 *  10 a day on the road in a row, up to 50 (miss a day and it starts again at 1). 100 in the jar = a spare plunger, so a streak earns plungers. ?nodaily = off */
const DAILY = !/[?&]nodaily\b/.test(location.search);
const dayKey = (back = 0) => { const d = new Date(Date.now() - back * 864e5); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const dayGift = (n: number) => 10 * Math.min(5, Math.max(1, n));
/** the streak as it stands today: n days, and whether today's drive is done */
const dayNow = (s: PSave) => s.dd === dayKey() ? { n: s.dn ?? 1, done: true } : { n: s.dd === dayKey(1) ? (s.dn ?? 0) + 1 : 1, done: false };
function store(s: PSave) { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch { /* blocked */ } }

const mat = (c: number, r = 0.8, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
/** each stop is its own world behind the glass: the sky, the light, the ground, the haze */
interface World { sky: [number, string][]; gnd: number; fog: [number, number, number]; hemi: [number, number, number]; key: [number, number]; road: number }
// the sky behind the glass catches the edges of Dad and the bugs, a stop at a time: [colour, strength, which side the sun is]
const V2 = new THREE.Vector2();
/** a dark edge round a red warning ring, so it reads for red-green colour-blind players too (2026-12-14 polish) */
const inkEdge = (r0: number, r1: number, ro = 5) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 44), new THREE.MeshBasicMaterial({ color: 0x14122a, transparent: true, opacity: 0.8, depthWrite: false, depthTest: false, toneMapped: false })); m.renderOrder = ro; return m; };
const SOFT = [3.2, 0.82];   // the world behind the glass: how soft (the blur's reach, in dots of its half-size picture) and how much of its colour it keeps
// Dad's truck (Luke 2026-12-13: the kind of vehicle Dad would have, an old 70s/80s pickup, our own, no badges) and a bobblehead that stands out.
// a = cream/red two-tone, tan vinyl dash, hard-hat road crew bobblehead; b = green/cream, charcoal dash, grinning bass in a trucker cap; old = the wagon. art/pipeline/world/truck.py makes them
// the toy plunger (Luke 2026-12-13: "not sure about the plunger. we'll have to try it in game"): ?plunger=a = glossy toy cup straight on the glass,
// ?plunger=b = it lands straight, then its top lip peels and the bell sags under his weight. Anything else = the old red ring
const PLUNGER = (new URLSearchParams(location.search).get('plunger') || 'a').toLowerCase(), CUP2 = PLUNGER === 'a' || PLUNGER === 'b';   // the toy plunger a is the plunger (Luke 2026-12-13: "Plunger A with clay"); ?plunger=b bends, ?plunger=old is the first one
const TRUCK = (new URLSearchParams(location.search).get('truck') || 'b').toLowerCase();   // Luke 2026-12-13 picked b
const TRUCKS: Record<string, { sub: string; dog: number[] }> = {
  old: { sub: '', dog: [0.0997, 0.6821, 0.0785, 0.2364, 0.52, 0.184] },
  a: { sub: 'trucka/', dog: [0.1094, 0.4829, 0.0974, 0.3988, 0.437, 0] },
  b: { sub: 'truckb/', dog: [0.1094, 0.5154, 0.125, 0.4313, 0.503, 0] },
  one: { sub: 'truckone/', dog: [0.1094, 0.5154, 0.125, 0.4313, 0.503, 0] },   // ONE LOOK: hood + dash re-rendered as a glossy toy (art/pipeline/one/truckfit.py)
};
const NOSEK = ONELOOK && !new URLSearchParams(location.search).has('truck') ? TRUCKS.one : TRUCKS[TRUCK] || TRUCKS.b;
const DOG = NOSEK.dog;   // the bobblehead's head on the dash picture: neck x, y; head wide, tall; the neck across and up the head picture (art/pipeline/world/dog.py prints these)
const RIMS: [number, number, number][] = [[0xffe8c0, 1.1, -0.6], [0xff8a3c, 2.0, 0.6], [0xffffff, 0.9, -0.3], [0x8fd8c8, 1.1, 0.5], [0xffc070, 2.4, 0.3]];
const RIM = { c: { value: new THREE.Color(0, 0, 0) }, d: { value: new THREE.Vector3(-0.6, 0.75, -0.15).normalize() } };
function rimLit(sh: { uniforms: Record<string, THREE.IUniform>; fragmentShader: string }) {
  sh.uniforms.uRimC = RIM.c; sh.uniforms.uRimD = RIM.d;
  sh.fragmentShader = 'uniform vec3 uRimC; uniform vec3 uRimD;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'float rimF = pow(max(0.0, 1.0 - abs(normalize(normal).z)), 4.5);\nfloat rimS = saturate(dot(normalize(normal), uRimD) * 0.5 + 0.5); outgoingLight += uRimC * rimF * (0.12 + 0.88 * rimS * rimS);\n#include <opaque_fragment>');
}
/** give everything in `o` that edge light */
/** where a kind's goo blisters sit: found once by shooting rays at the sculpt from a belly, a shoulder and up the back (each kind always the same, clear of the face) */
const BELLY_R: Record<string, number> = { grub: 0.4, moth: 0.32, fuzz: 0.36, beetle: 0.36, puff: 0.38, spike: 0.32, bean: 0.36, bee3: 0.36, spider3: 0.3, frog3: 0.36 };
const BOILS = false;   // tiny blisters read as nothing (Luke): the whole body throbs instead
const BOIL_AT: Record<string, number[][]> = { grub: [[0, -0.45, 0.9], [0.85, 0.15, 0.4], [-0.6, 0.6, 0.2]], moth: [[0, -0.55, 0.85], [0.75, -0.15, 0.5]], fuzz: [[0, -0.5, 0.85], [-0.8, 0.2, 0.5], [0.6, 0.55, 0.3]], beetle: [[0, -0.6, 0.8], [0.85, -0.1, 0.4]], puff: [[0, -0.55, 0.85], [-0.75, -0.1, 0.6], [0.55, 0.65, 0.4]], spike: [[0, -0.6, 0.8], [0.7, 0.35, 0.55]], bean: [[0, -0.75, 0.66], [-0.9, -0.25, 0.3], [0.75, 0.55, 0.05]], bee3: [[0, -0.45, 0.9], [-0.7, 0.0, 0.6]], spider3: [[0, 0.5, 0.85], [0.6, 0.6, 0.5]], frog3: [[0, -0.45, 0.9], [-0.6, -0.4, 0.7]] };
function boilSpots(top: THREE.Object3D, key: string) {
  const at = BOIL_AT[key]; if (!at) return undefined;
  top.updateMatrixWorld(true); const rc = new THREE.Raycaster(), out: { p: THREE.Vector3; n: THREE.Vector3; r: number }[] = [];
  const box = new THREE.Box3().setFromObject(top), c = box.getCenter(new THREE.Vector3()), R = box.getSize(new THREE.Vector3()).length();
  at.forEach(([x, y, z], i) => {
    const d = new THREE.Vector3(x, y, z).normalize(); rc.set(c.clone().addScaledVector(d, R), d.clone().negate());
    const h = rc.intersectObject(top, true)[0]; if (!h || !h.face) return;
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.dot(d) < 0) n.negate();
    out.push({ p: h.point.clone(), n, r: [0.17, 0.13, 0.11][i] ?? 0.11 });
  });
  return out;
}
function rimAll(o: THREE.Object3D) { o.traverse((m) => { const mm = (m as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (mm && mm.isMeshStandardMaterial && !mm.userData.rim) { mm.userData.rim = 1; mm.onBeforeCompile = rimLit; mm.customProgramCacheKey = () => 'rim'; mm.needsUpdate = true; } }); }
const WORLDS: World[] = [
  { sky: [[0, '#3f8fd9'], [0.36, '#8ec6ee'], [0.5, '#e9f1e4']], gnd: 0x86b85e, fog: [0xe2ecdd, 70, 240], hemi: [0xf2f7ff, 0x7a7350, 1.35], key: [0xfff1dc, 1.6], road: 0xffffff },          // our street, morning
  { sky: [[0, '#2b2a6b'], [0.22, '#9a478c'], [0.39, '#ff8a48'], [0.5, '#ffdc90']], gnd: 0xc09a62, fog: [0xffc98a, 110, 340], hemi: [0xffcfa8, 0x6a4a5a, 1.25], key: [0xffb06a, 1.75], road: 0xffdcc0 },   // the edge of town, sunset
  { sky: [[0, '#1560c8'], [0.38, '#6ab4f2'], [0.5, '#f4f8f0']], gnd: 0xdcb646, fog: [0xf2f4e2, 150, 440], hemi: [0xf4f8ff, 0xa8923c, 1.45], key: [0xfff6e0, 1.8], road: 0xffffff },          // wheat country, noon
  { sky: [[0, '#12181e'], [0.3, '#313e48'], [0.44, '#5a675e'], [0.5, '#98a26e']], gnd: 0x3c4a3a, fog: [0x7c8870, 45, 200], hemi: [0xeef3f6, 0x6a7262, 1.45], key: [0xf6f8ff, 1.6], road: 0x8f96a0 },   // the storm (Luke 2026-12-13: the bugs this side of the glass stay in good light; the world behind has its own, from the art)
  { sky: [[0, '#14100c'], [0.5, '#1a140e']], gnd: 0x2a2218, fog: [0x1a140e, 30, 330], hemi: [0xffd2a0, 0x40301e, 0.9], key: [0xffc890, 0.9], road: 0x8a7c66 },   // the tunnel: sodium lamps (the dark itself is a screen over the glass, see darkDraw)
];
/** the light on the glass: bright and white everywhere, so the bugs pop against any world */
const RAW_TEX = 1024, RAW_SC = 2.5;   // Luke's own bugs keep a bigger skin; RAW_SC = how wide one is on the glass, wing tip to wing tip
const BUG_TEX = 512;   // a bug's skin, px (they were 768: too much for a phone with every kind loaded twice)
const BUG_LIGHT = { hemi: [0xfff0dc, 0x6a5440, 1.6] as [number, number, number], key: [0xfff4e4, 2.0] as [number, number] };
const TUN_W = 4;   // the tunnel's world
const TUN_N = 12, TUN_GAP = 48, TUN_AT = -2;   // roof lamps a side, how far apart, where one going over lights the glass
const DK_W = [0.42, 0.16];   // how bright the tunnel behind the glass is: lamps on, the blackout
const DK_BAND = 0.62, DK_A = [0.86, 0.93], DK_BLACK = 0.78;   // how long a lamp's light takes down the glass; how dark (lamps on, blackout); the blackout starts this far through
function skyTex(w = 0) {
  // the sky fills the top half of the windshield; the horizon sits in the middle
  const W = WORLDS[w], gc = '#' + W.fog[0].toString(16).padStart(6, '0');
  const t = canvasTex(256, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512); for (const [a, c] of W.sky) gr.addColorStop(a, c); gr.addColorStop(0.505, gc); gr.addColorStop(1, gc); g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
    const cloud = (x: number, y: number, sw: number, sh: number, c: string) => { g.fillStyle = c; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(x + (i - 2.5) * sw * 0.3, y - Math.sin(i * 1.3 + x) * sh * 0.3 - (i === 2 || i === 3 ? sh * 0.35 : 0), sw * 0.3, sh * (0.5 + 0.2 * Math.sin(i * 2.1 + x)), 0, 0, 6.3); g.fill(); } g.fillRect(x - sw * 0.9, y, sw * 1.8, sh * 0.3); };
    if (w === 0) { cloud(60, 70, 44, 14, 'rgba(255,255,255,.85)'); cloud(200, 130, 36, 11, 'rgba(255,255,255,.75)'); }
    if (w === 1) {
      const s = g.createRadialGradient(84, 250, 4, 84, 250, 130); s.addColorStop(0, 'rgba(255,250,215,1)'); s.addColorStop(0.12, 'rgba(255,236,160,.95)'); s.addColorStop(0.4, 'rgba(255,170,90,.4)'); s.addColorStop(1, 'rgba(255,150,80,0)'); g.fillStyle = s; g.fillRect(0, 100, 256, 156);
      for (const [x, y, sw] of [[190, 120, 70], [40, 150, 60], [150, 185, 90], [230, 215, 50], [20, 60, 50]]) { g.fillStyle = 'rgba(92,44,110,.55)'; g.beginPath(); g.ellipse(x, y, sw, 5, 0, 0, 6.3); g.fill(); g.fillStyle = 'rgba(255,150,110,.5)'; g.beginPath(); g.ellipse(x, y + 4, sw * 0.8, 2.5, 0, 0, 6.3); g.fill(); }
    }
    if (w === 2) { for (const [x, y, sw] of [[50, 50, 60], [190, 95, 70], [90, 150, 50], [230, 185, 44], [20, 205, 36], [150, 222, 30]]) { cloud(x, y + 3, sw, sw * 0.3, 'rgba(180,200,225,.8)'); cloud(x, y, sw, sw * 0.3, '#ffffff'); } }
    if (w === 3) { for (let i = 0; i < 14; i++) cloud((i * 67) % 256, 14 + (i * 41) % 190, 70, 24, i % 3 ? 'rgba(12,16,20,.55)' : 'rgba(70,84,90,.45)'); g.fillStyle = 'rgba(190,200,140,.25)'; g.fillRect(0, 232, 256, 24); }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function asphaltTex() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = '#4a4c52'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; g.fillRect((i * 97) % 256, (i * 61 + (i >> 2) * 7) % 256, 2, 2); }
    g.fillStyle = '#f4f1e6'; g.fillRect(10, 0, 8, 256); g.fillRect(238, 0, 8, 256);      // the edge lines
    g.fillStyle = '#f2c23c'; g.fillRect(123, 0, 10, 130);                                  // the centre dashes
  });
}
function hillsTex(w = 0) {
  const t = canvasTex(1024, 128, (g) => {
    g.clearRect(0, 0, 1024, 128);
    const ridge = (c: string, base: number, amp: number, f: number, flat = 0, jag = 0) => {
      g.fillStyle = c; g.beginPath(); g.moveTo(0, 128);
      for (let x = 0; x <= 1024; x += 4) { let v = Math.sin(x * f) + Math.sin(x * f * 2.7 + 1) * 0.4; if (flat) v = Math.max(-flat, Math.min(flat, v * 2.2)) / flat; g.lineTo(x, base - v * amp - (jag ? Math.abs(Math.sin(x * 0.19)) * jag + Math.abs(Math.sin(x * 0.071 + 2)) * jag : 0)); }
      g.lineTo(1024, 128); g.fill();
    };
    if (w === 0) { ridge('#8fa8c4', 60, 34, 0.011); ridge('#7c9a72', 88, 22, 0.023); }
    if (w === 1) {
      ridge('#8a5a96', 66, 26, 0.0123, 0.5); ridge('#6d4585', 92, 12, 0.0245);   // mesas, then the town against the sunset
      g.fillStyle = '#43305c'; for (let i = 0; i < 46; i++) { const x = (i * 131) % 1024, bw = 14 + (i * 7) % 22, bh = 10 + (i * 13) % 30; g.fillRect(x, 128 - bh - 8, bw, bh + 8); }
      for (const x of [140, 652]) { g.fillRect(x - 2, 62, 4, 60); g.fillRect(x + 16, 62, 4, 60); g.beginPath(); g.ellipse(x + 9, 58, 20, 13, 0, 0, 6.3); g.fill(); }   // water towers
      g.fillStyle = '#ffd98a'; for (let i = 0; i < 90; i++) g.fillRect((i * 53) % 1024, 100 + (i * 17) % 22, 2, 2);
    }
    if (w === 2) {
      ridge('#b4cbe0', 106, 5, 0.0061); ridge('#c9b85a', 118, 3, 0.0184);
      g.fillStyle = '#93abc2'; for (const x of [120, 470, 810]) { g.fillRect(x, 78, 16, 34); g.fillRect(x + 16, 90, 22, 22); g.beginPath(); g.moveTo(x - 2, 78); g.lineTo(x + 8, 68); g.lineTo(x + 18, 78); g.fill(); }   // grain elevators, far off
    }
    if (w === 3) { ridge('#2c373d', 54, 26, 0.0123, 0, 9); ridge('#1b2325', 92, 16, 0.0245, 0, 5); }
  });
  t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function dashTex() {
  // the bottom of the windshield from inside: the wood-panel wagon's hood past the glass, then the dashboard
  const t = canvasTex(512, 128, (g) => {
    g.clearRect(0, 0, 512, 128);
    g.fillStyle = '#8a3b2a'; g.beginPath(); g.moveTo(0, 128); g.lineTo(0, 52); g.quadraticCurveTo(256, 14, 512, 52); g.lineTo(512, 128); g.fill();
    const hl = g.createLinearGradient(0, 20, 0, 80); hl.addColorStop(0, 'rgba(255,255,255,.28)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hl; g.beginPath(); g.moveTo(0, 60); g.lineTo(0, 52); g.quadraticCurveTo(256, 14, 512, 52); g.lineTo(512, 60); g.quadraticCurveTo(256, 24, 0, 60); g.fill();
    g.fillStyle = '#1b1a1d'; g.beginPath(); g.moveTo(0, 128); g.lineTo(0, 92); g.quadraticCurveTo(256, 70, 512, 92); g.lineTo(512, 128); g.fill();
    g.fillStyle = '#2b2a2f'; g.beginPath(); g.moveTo(0, 100); g.lineTo(0, 92); g.quadraticCurveTo(256, 70, 512, 92); g.lineTo(512, 100); g.quadraticCurveTo(256, 78, 0, 100); g.fill();
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
/** wide things off the roof rack and out of the windows: a road map, a beach towel, a burger wrapper, a newspaper */
function wideTex(i: number) {
  const t = canvasTex(640, 160, (g) => {
    g.clearRect(0, 0, 640, 160);
    g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 10; g.shadowOffsetY = 5;
    const k = i % WIDE;
    if (k === 0) {   // the road map, half unfolded
      g.fillStyle = '#f3ecd6'; rr(g, 10, 12, 620, 132, 6); g.fill(); g.shadowColor = 'transparent';
      g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; for (let x = 165; x < 630; x += 155) { g.beginPath(); g.moveTo(x, 12); g.lineTo(x, 144); g.stroke(); }
      g.fillStyle = '#bfe0c4'; g.beginPath(); g.ellipse(180, 70, 90, 40, 0.2, 0, 7); g.fill(); g.fillStyle = '#b9daf0'; g.beginPath(); g.ellipse(470, 96, 110, 30, -0.1, 0, 7); g.fill();
      g.strokeStyle = '#d8453a'; g.lineWidth = 6; g.beginPath(); g.moveTo(30, 110); g.bezierCurveTo(160, 20, 300, 150, 420, 60); g.lineTo(610, 40); g.stroke();
      g.strokeStyle = '#e0a030'; g.lineWidth = 4; g.beginPath(); g.moveTo(60, 30); g.bezierCurveTo(240, 120, 380, 20, 600, 120); g.stroke();
      g.fillStyle = '#d8453a'; g.beginPath(); g.arc(420, 60, 9, 0, 7); g.fill();
    } else if (k === 1) {   // a striped beach towel
      g.fillStyle = '#fbf8f0'; rr(g, 10, 14, 620, 128, 14); g.fill(); g.shadowColor = 'transparent';
      g.save(); rr(g, 10, 14, 620, 128, 14); g.clip(); const cs = ['#f2a33a', '#fbf8f0', '#3a9bd8', '#fbf8f0', '#e0569a', '#fbf8f0']; for (let x = 0; x < 640; x += 44) { g.fillStyle = cs[(x / 44) % cs.length]; g.fillRect(x, 0, 44, 160); } g.restore();
      g.fillStyle = 'rgba(255,255,255,.7)'; for (let y = 22; y < 140; y += 10) { g.fillRect(4, y, 10, 4); g.fillRect(626, y, 10, 4); }
    } else if (k === 2) {   // a burger wrapper
      g.fillStyle = '#f6efe0'; g.beginPath(); g.moveTo(20, 30); g.lineTo(200, 12); g.lineTo(420, 28); g.lineTo(624, 16); g.lineTo(610, 140); g.lineTo(380, 126); g.lineTo(180, 146); g.lineTo(14, 128); g.closePath(); g.fill(); g.shadowColor = 'transparent';
      g.fillStyle = '#d8453a'; for (let x = 40; x < 600; x += 90) for (let y = 34; y < 130; y += 44) { g.beginPath(); g.arc(x + (y % 88 ? 45 : 0), y, 13, 0, 7); g.fill(); }
      g.fillStyle = '#f2c23c'; g.font = '900 54px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BIG BURGER', 320, 82);
    } else {   // yesterday's newspaper
      g.fillStyle = '#e9e6dc'; rr(g, 10, 12, 620, 132, 4); g.fill(); g.shadowColor = 'transparent';
      g.fillStyle = '#231a1a'; g.font = '900 40px Nunito, system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('LOCAL DAD STILL LOST', 28, 44);
      g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 76; y < 136; y += 12) { g.fillRect(28, y, 280, 5); g.fillRect(330, y, 180, 5); } g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(530, 70, 84, 62);
    }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
/** small things that hit the glass: bug splats, a ladybug, a bee, a bird's present, a leaf */
function smallTex(i: number) {
  const t = canvasTex(192, 192, (g) => {
    g.clearRect(0, 0, 192, 192); const k = i % SMALL, O = '#14122a';
    g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = O; g.lineWidth = 7;
    const legs = (y0: number, n = 3) => { g.lineWidth = 6; for (let j = 0; j < n; j++) for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(96 + sx * 34, y0 + j * 24); g.lineTo(96 + sx * 66, y0 - 10 + j * 30); g.lineTo(96 + sx * 76, y0 + 6 + j * 30); g.stroke(); } g.lineWidth = 7; };
    const wings = (c: string, w = 40, h = 22, y = 84, a = 0.6) => { g.fillStyle = c; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(96 + sx * 46, y, w, h, sx * a, 0, 7); g.fill(); g.stroke(); } };
    const body = (c: string, rx: number, ry: number, y = 108) => { g.fillStyle = c; g.beginPath(); g.ellipse(96, y, rx, ry, 0, 0, 7); g.fill(); g.stroke(); };
    const head = (c: string, y: number, r = 24) => { g.fillStyle = c; g.beginPath(); g.arc(96, y, r, 0, 7); g.fill(); g.stroke(); };
    const eyes = (y: number, r = 12, d = 15) => { for (const sx of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(96 + sx * d, y, r, 0, 7); g.fill(); g.lineWidth = 4; g.stroke(); g.lineWidth = 7; g.fillStyle = O; g.beginPath(); g.arc(96 + sx * (d - 2), y + 3, r * 0.45, 0, 7); g.fill(); } };
    const feelers = (y: number) => { g.lineWidth = 5; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(96 + sx * 10, y); g.quadraticCurveTo(96 + sx * 22, y - 26, 96 + sx * 36, y - 22); g.stroke(); } g.lineWidth = 7; };
    if (k === 0) { legs(86); wings('rgba(255,255,255,.9)'); body('#3a3f4a', 34, 44); head('#3a3f4a', 58); g.fillStyle = '#c8352f'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(96 + sx * 15, 54, 14, 0, 7); g.fill(); g.stroke(); } }   // a housefly, big red eyes
    else if (k === 1) { legs(90); head(O, 56, 22); body('#e0332b', 50, 54, 112); g.beginPath(); g.moveTo(96, 60); g.lineTo(96, 164); g.stroke(); g.fillStyle = O; for (const [x, y] of [[72, 92], [120, 92], [64, 126], [128, 126], [78, 150], [114, 150]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } eyes(52, 9, 12); feelers(38); }   // a ladybug
    else if (k === 2) { wings('rgba(255,255,255,.9)', 38, 20, 80); body('#f6c62e', 42, 52, 112); g.save(); g.beginPath(); g.ellipse(96, 112, 42, 52, 0, 0, 7); g.clip(); g.fillStyle = O; for (let y = 96; y < 170; y += 28) g.fillRect(40, y, 112, 13); g.restore(); head('#f6c62e', 58, 22); eyes(56, 10, 12); feelers(40); }   // a bee
    else if (k === 3) { legs(92, 3); wings('rgba(220,240,255,.85)', 44, 13, 92, 0.9); body('#8c6a4a', 16, 50, 116); head('#8c6a4a', 60, 18); eyes(58, 8, 10); g.beginPath(); g.moveTo(96, 46); g.lineTo(96, 12); g.stroke(); }   // a mosquito, all nose
    else if (k === 4) { wings('#d9c7a2', 50, 40, 100, 0.25); g.fillStyle = '#8a6f4a'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(96 + sx * 52, 104, 11, 0, 7); g.fill(); } body('#b59a6e', 18, 46, 106); head('#b59a6e', 58, 18); eyes(56, 8, 10); feelers(42); }   // a moth
    else { legs(88); head('#1f5a3a', 56, 22); body('#2f8a4f', 46, 54, 112); g.beginPath(); g.moveTo(96, 60); g.lineTo(96, 164); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 6; g.beginPath(); g.arc(96, 112, 34, 3.6, 4.6); g.stroke(); g.strokeStyle = O; g.lineWidth = 7; eyes(52, 9, 12); feelers(38); }   // a June bug
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
/** the stuff a plunger must not touch: green goo, bubbling. Only the wiper (or a squeegee) gets it off */
function toxTex() {
  return canvasTex(192, 192, (g) => {
    g.clearRect(0, 0, 192, 192); const O = '#12300c';
    const blob = (r0: number, c: string, st: boolean) => { g.fillStyle = c; g.beginPath(); for (let a = 0; a < 6.283; a += 0.22) { const r = r0 + Math.sin(a * 5) * r0 * 0.2 + Math.cos(a * 3 + 1) * r0 * 0.12; g.lineTo(96 + Math.cos(a) * r, 92 + Math.sin(a) * r); } g.closePath(); g.fill(); if (st) { g.strokeStyle = O; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke(); } };
    blob(62, '#58c41f', true); blob(44, '#8fe83a', false);
    g.fillStyle = '#58c41f'; g.strokeStyle = O; g.lineWidth = 6; for (const [x, w, h] of [[66, 12, 44], [104, 14, 58], [134, 10, 30]]) { rr(g, x - w / 2, 120, w, h, w / 2); g.fill(); g.stroke(); }
    g.fillStyle = '#eaffb0'; for (const [x, y, r] of [[70, 74, 13], [112, 62, 9], [118, 104, 11], [84, 108, 7]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = 4; g.stroke(); }
    g.strokeStyle = 'rgba(182,255,60,.9)'; g.lineWidth = 5; g.lineCap = 'round'; for (const x of [58, 96, 134]) { g.beginPath(); g.moveTo(x, 26); g.quadraticCurveTo(x - 10, 16, x, 6); g.stroke(); }
  });
}

const CSS = `
#rd canvas.dark { position:absolute; left:0; top:0; width:100%; height:100%; pointer-events:none; }
#rd { position:fixed; inset:0; z-index:40; touch-action:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; font-family:var(--slab); }
#rd.off { display:none; }
html.road #lvSheet { display:none; }
#rd .score { position:absolute; left:0; right:0; top:calc(16px + env(safe-area-inset-top)); text-align:center; font:400 clamp(48px,14vw,72px)/1 var(--slab); color:#fff; -webkit-text-stroke:4px #14122a; paint-order:stroke; text-shadow:0 5px 0 #14122a; pointer-events:none; }
#rd .goal { position:absolute; left:0; right:0; top:calc(84px + env(safe-area-inset-top)); text-align:center; font:700 13px/1 var(--type); letter-spacing:.16em; color:#fff; text-shadow:0 1px 3px #000,0 0 7px rgba(0,0,0,.75); pointer-events:none; opacity:0; transition:opacity .2s; }
#rd .goal.on { opacity:1; }
#rd .goal.bad { color:#ffd23c; animation:rdPulse .25s ease-in-out infinite alternate; }
#rd .stop { position:absolute; left:50%; top:34%; transform:translate(-50%,-50%) rotate(-3deg) scale(0); background:#2f8a4f; color:#fff; border:4px solid #fff; border-radius:10px; padding:12px 18px 10px; font:400 clamp(22px,7vw,32px)/1.05 var(--slab); text-align:center; width:max-content; max-width:84vw; box-shadow:0 6px 0 rgba(0,0,0,.3); transition:transform .25s cubic-bezier(.2,1.5,.4,1); pointer-events:none; }
#rd .stop.on { transform:translate(-50%,-50%) rotate(-3deg) scale(1); }
#rd .stop small { display:block; font:400 12px/1 var(--type); letter-spacing:.2em; margin-bottom:6px; opacity:.85; }
#rd .quit { all:unset; cursor:pointer; position:absolute; left:12px; top:calc(12px + env(safe-area-inset-top)); width:44px; height:44px; display:flex; align-items:center; justify-content:center; color:#fff; font:400 22px/1 system-ui; background:rgba(0,0,0,.3); border-radius:22px; z-index:2; }
#rd .ready { position:absolute; left:50%; top:calc(84px + env(safe-area-inset-top)); transform:translateX(-50%); text-align:center; width:min(90vw,420px); pointer-events:none; transition:opacity .2s; }
#rd .ready.hide { opacity:0; }
#rd .ready .tag { display:inline-block; background:#c8352f; color:#fff; font:400 13px/1 var(--type); letter-spacing:.26em; padding:6px 10px 5px 13px; transform:rotate(-2deg) translateY(10px); position:relative; z-index:1; }
#rd .ready h2 { margin:0; background:#231a1a; color:#fbf8f0; font:400 clamp(30px,9vw,44px)/1.02 var(--slab); padding:16px 16px 13px; border:3px solid #fbf8f0; box-shadow:0 6px 0 rgba(0,0,0,.3); transform:rotate(-1.5deg); }
#rd .ready .mom { display:inline-block; margin:14px 0 0; background:#fbf8f0; color:#231a1a; border-radius:10px; padding:8px 12px; font:400 15px/1.35 var(--type); text-align:left; box-shadow:0 3px 0 rgba(0,0,0,.25); }
#rd .ready .mom b { font:800 10px/1 'Nunito',system-ui,sans-serif; letter-spacing:.12em; color:#c8352f; margin-right:6px; }
#rd .hint { position:absolute; left:0; right:0; bottom:calc(60px + env(safe-area-inset-bottom)); text-align:center; color:#fff; font:400 17px/1.3 var(--type); letter-spacing:.14em; text-shadow:0 1px 3px rgba(0,0,0,.9); animation:rdPulse 1s ease-in-out infinite alternate; pointer-events:none; transition:opacity .2s; }
#rd .hint.hide { opacity:0; animation:none; }
@keyframes rdPulse { to { opacity:.45; } }
#rd .over { position:absolute; left:50%; top:20%; width:min(82vw,330px); transform:translate(-50%,0) rotate(-2deg) scale(0); background:#fbf8f0; border-radius:12px; padding:14px 16px 14px; text-align:center; box-shadow:0 10px 0 rgba(0,0,0,.25), 0 14px 40px rgba(0,0,0,.4); transition:transform .3s cubic-bezier(.2,1.4,.4,1); pointer-events:none; }
#rd .over.on { transform:translate(-50%,0) rotate(-2deg) scale(var(--fit,1)); transform-origin:50% 0; }
#rd .over .k { font:400 12px/1 var(--type); color:#c8352f; letter-spacing:.22em; }
#rd .over .n { font:400 72px/1 var(--slab); color:#231a1a; margin:6px 0 0; }
#rd .over .b { font:400 15px/1 var(--type); color:#7a6a5a; letter-spacing:.12em; margin-top:4px; }
#rd .over .b.new { color:#2f8a4f; }
#rd .over .q { margin-top:12px; font:400 17px/1.25 var(--type); color:#231a1a; border-top:2px dashed #d9cfbd; padding-top:10px; }
#rd .over .q b { display:block; font:800 10px/1 'Nunito',system-ui,sans-serif; letter-spacing:.12em; color:#c8352f; margin-bottom:4px; }
#rd .over .t { margin-top:12px; font:400 16px/1 var(--type); letter-spacing:.18em; color:#231a1a; opacity:0; transition:opacity .2s; }
#rd .over .t.on { opacity:1; animation:rdPulse 0.8s ease-in-out infinite alternate; }
#rd .say { position:absolute; max-width:min(60vw,220px); background:#fbf8f0; color:#231a1a; border-radius:12px; padding:7px 11px 8px; font:400 15px/1.2 var(--type); box-shadow:0 4px 0 rgba(0,0,0,.25); transform:translate(-50%,-100%); opacity:0; transition:opacity .12s; pointer-events:none; }
#rd .say.on { opacity:1; }
#rd .car { position:absolute; left:50%; bottom:calc(74px + env(safe-area-inset-bottom)); max-width:min(92vw,360px); width:max-content; transform:translate(-50%,10px); display:flex; align-items:center; gap:10px; background:#fbf8f0; color:#231a1a; border-radius:16px; padding:8px 14px 8px 8px; font:400 19px/1.25 var(--type); box-shadow:0 5px 0 rgba(0,0,0,.3); opacity:0; transition:opacity .15s, transform .15s; pointer-events:none; }
#rd .car img { width:52px; height:52px; border-radius:50%; background:#e9dfc6; border:3px solid #231a1a; object-fit:cover; flex:none; }
#rd .car.kids img { width:76px; object-position:center; border-radius:26px; }
#rd .car .re { display:none; margin-top:5px; padding-top:5px; border-top:2px dashed #d9cfbd; } #rd .car.two .re { display:block; }
#rd .car.on { opacity:1; transform:translate(-50%,0); }
#rd .car b { font:800 10px/1 'Nunito',system-ui,sans-serif; letter-spacing:.12em; color:#c8352f; margin-right:7px; }
#rd .chain { position:absolute; left:50%; top:calc(108px + env(safe-area-inset-top)); transform:translateX(-50%) rotate(-4deg); font:400 30px/1 var(--slab); color:#ffd23c; -webkit-text-stroke:3px #14122a; paint-order:stroke; pointer-events:none; opacity:0; }
#rd .chain.on { opacity:1; animation:rdChain .18s ease-out; }
@keyframes rdChain { from { transform:translateX(-50%) rotate(-4deg) scale(1.7); } to { transform:translateX(-50%) rotate(-4deg) scale(1); } }
#rd .score { display:none; }
#rd .hud { position:absolute; left:64px; right:14px; top:calc(14px + env(safe-area-inset-top)); pointer-events:none; opacity:0; transition:opacity .2s; }
#rd .hud.on { opacity:1; }
#rd .hud .bar { height:16px; background:#14122a; border-radius:9px; border:2px solid #fff; position:relative; margin-right:22px; }
#rd .hud .bar i { position:absolute; left:2px; top:2px; bottom:2px; width:0; background:#ffd23c; border-radius:6px; transition:width .2s; }
#rd .hud .bar u { position:absolute; right:-24px; top:-9px; width:22px; height:28px; background:conic-gradient(#fff 25%,#14122a 0 50%,#fff 0 75%,#14122a 0) 0 0/11px 11px; border:2px solid #14122a; text-decoration:none; }
#rd .hud .row { display:flex; justify-content:space-between; margin-top:9px; font:400 22px/1 var(--slab); color:#fff; -webkit-text-stroke:3px #14122a; paint-order:stroke; }
#rd .hud .pl { display:inline-block; width:18px; height:13px; background:#c8352f; border:2px solid #14122a; border-radius:11px 11px 3px 3px; margin-right:7px; position:relative; top:-6px; }
#rd .hud .pl::after { content:''; position:absolute; left:6px; top:11px; width:4px; height:13px; background:#c4945c; border:2px solid #14122a; border-top:0; }
#rd .hud .pl.gone { opacity:.25; }
#rd .map { position:absolute; inset:0; background:rgba(20,18,42,.62); display:none; flex-direction:column; align-items:center; padding:calc(62px + env(safe-area-inset-top)) 14px calc(14px + env(safe-area-inset-bottom)); overflow:auto; }
#rd .map.on { display:flex; }
#rd .map h2 { margin:0 0 8px; background:#231a1a; color:#fbf8f0; font:400 clamp(28px,8.5vw,40px)/1 var(--slab); padding:12px 16px 9px; border:3px solid #fbf8f0; transform:rotate(-1.5deg); }
#rd .map .tot { color:#fff; font:400 14px/1.4 var(--type); letter-spacing:.1em; text-align:center; margin-bottom:8px; }
#rd .map .tot b { color:#ffd23c; font-weight:400; }
#rd .map .st { all:unset; box-sizing:border-box; display:flex; align-items:center; gap:10px; width:min(92vw,360px); min-height:46px; margin:3px 0; padding:5px 12px 5px 6px; background:#fbf8f0; color:#231a1a; border-radius:24px; font:400 17px/1.1 var(--slab); box-shadow:0 3px 0 rgba(0,0,0,.3); cursor:pointer; }
#rd .map .st em { font:400 16px/36px var(--slab); width:36px; height:36px; border-radius:50%; background:#c8352f; color:#fff; text-align:center; flex:none; }
#rd .map .st span { flex:1; }
#rd .map .st small { font:400 11px/1 var(--type); letter-spacing:.12em; color:#2f8a4f; }
#rd .map .st.go small { background:#ffd23c; color:#231a1a; padding:7px 9px 5px; border-radius:6px; font-size:13px; }
#rd .map .st.no { background:rgba(251,248,240,.35); color:#fff; box-shadow:none; cursor:default; min-height:36px; font-size:14px; }
#rd .map .st.no em { background:#6b6257; width:28px; height:28px; line-height:28px; font-size:13px; margin-left:4px; }
#rd .map .st.no small { color:#fff; opacity:.8; }
#rd .map .st.sec { background:#2f8a4f; color:#fff; min-height:36px; font-size:14px; cursor:default; }
#rd .map .st.sec em { background:#fff; color:#2f8a4f; width:28px; height:28px; line-height:28px; margin-left:4px; }
#rd .map .st.sec small { color:#ffe14a; }
#rd.hail { overflow:hidden; }   /* no dark wash over the screen: it dimmed the bugs too (Luke 2026-12-13). The storm world is dark by itself */
#rd.hail::before { content:''; position:absolute; left:-50%; top:-50%; width:200%; height:200%; background:repeating-linear-gradient(102deg,transparent 0 26px,rgba(255,255,255,.07) 26px 27px,transparent 27px 61px,rgba(255,255,255,.045) 61px 62px); animation:rdRain .5s linear infinite; pointer-events:none; }
@keyframes rdRain { from { transform:translate(0,-124px); } to { transform:translate(-26px,0); } }
#rd .tut { position:absolute; left:50%; top:66%; pointer-events:none; display:none; }
#rd .tut.on { display:block; }
#rd .tut i { position:absolute; width:46px; height:46px; margin:-23px; border-radius:50%; background:rgba(255,255,255,.88); border:4px solid #14122a; box-shadow:0 4px 0 rgba(0,0,0,.3); animation:rdTut 1.25s ease-in-out infinite; }
@keyframes rdTut { 0% { transform:translate(0,0) scale(1.2); opacity:0; } 14% { opacity:1; transform:translate(0,0) scale(1); } 62% { transform:translate(var(--dx),var(--dy)) scale(.92); opacity:1; } 100% { transform:translate(var(--dx),var(--dy)) scale(.92); opacity:0; } }
#rd .pops { position:absolute; inset:0; pointer-events:none; overflow:hidden; }
#rd .pops span { position:absolute; transform:translate(-50%,-50%); font:400 30px/1 var(--slab); color:#fff; -webkit-text-stroke:4px #14122a; paint-order:stroke; white-space:nowrap; animation:rdPop .75s ease-out forwards; }
#rd .pops span.g { color:#ffd23c; font-size:40px; }
#rd .pops span.c { color:#ffd23c; }
#rd .pops span.e { font-size:26px; color:#fff; -webkit-text-stroke:5px #14122a; animation:rdEmo .8s ease-out forwards; }
#rd .pops span.e.r { color:#ff5a3c; }
@keyframes rdEmo { 0% { transform:translate(-50%,-30%) scale(.3); opacity:0; } 18% { transform:translate(-50%,-60%) scale(1.25); opacity:1; } 70% { transform:translate(-50%,-80%) scale(1); opacity:1; } 100% { transform:translate(-50%,-110%) scale(1); opacity:0; } }
#rd .over .lost { margin-top:8px; color:#c8352f; font:400 20px/1.1 var(--slab); letter-spacing:.02em; }
#rd .over .lost small { display:block; font:400 11px/1.3 var(--type); letter-spacing:.1em; color:#7a6a5a; margin-top:3px; }
#rd .hud .bugs b { color:#ffd23c; font-weight:inherit; }
@keyframes rdPop { 0% { transform:translate(-50%,-50%) scale(.3); opacity:0; } 18% { transform:translate(-50%,-70%) scale(1.25); opacity:1; } 70% { opacity:1; } 100% { transform:translate(-50%,-190%) scale(1); opacity:0; } }
#rd .over .stars { display:flex; justify-content:center; gap:6px; margin:8px 0 4px; }
#rd .over .stars b { font:400 46px/1 var(--slab); color:#d9cfbd; }
#rd .over .stars b.y { color:#ffc21c; -webkit-text-stroke:3px #14122a; paint-order:stroke; animation:rdStar .4s cubic-bezier(.2,1.6,.4,1) backwards; }
#rd .over .stars b.y:nth-child(2) { animation-delay:.25s; } #rd .over .stars b.y:nth-child(3) { animation-delay:.5s; }
@keyframes rdStar { from { transform:scale(3) rotate(-40deg); opacity:0; } to { transform:none; opacity:1; } }
#rd .over .why { font:400 13px/1.55 var(--type); letter-spacing:.08em; color:#7a6a5a; text-align:left; display:inline-block; }
#rd .over .why .y { color:#2f8a4f; }
#rd .map .st small.sr { color:#f0a800; font:700 22px/1 system-ui,sans-serif; letter-spacing:.06em; background:none; opacity:1; }
#rd .warn { position:absolute; left:50%; top:30%; transform:translate(-50%,-50%) rotate(-3deg); background:#ffd23c; color:#14122a; border:5px solid #14122a; border-radius:12px; padding:10px 20px 6px; font:400 clamp(34px,11vw,50px)/1 var(--slab); text-align:center; white-space:nowrap; box-shadow:0 6px 0 rgba(0,0,0,.35); opacity:0; pointer-events:none; }
#rd .warn small { display:block; font:400 15px/1.4 var(--type); letter-spacing:.2em; }
#rd .warn.on { opacity:1; animation:rdWarn .18s ease-in-out infinite alternate; }
@keyframes rdWarn { from { transform:translate(-50%,-50%) rotate(-3deg) scale(1); background:#ffd23c; } to { transform:translate(-50%,-50%) rotate(-3deg) scale(1.1); background:#ff7a3c; } }
#rd .hud .bar.bump { animation:rdBump .16s ease-out; }
@keyframes rdBump { from { transform:scaleY(1.9); } to { transform:scaleY(1); } }
#rd .hud .bar.hot { height:22px; box-shadow:0 0 14px 3px rgba(255,150,40,.9); }
#rd .hud .bar.hot i { background:repeating-linear-gradient(-45deg,#ff7a3c 0 10px,#ffd23c 10px 20px); background-size:28px 28px; animation:rdStripe .35s linear infinite; }
@keyframes rdStripe { to { background-position:28px 0; } }
#rd .hud .bar.hot u { animation:rdFlag .2s ease-in-out infinite alternate; }
@keyframes rdFlag { from { transform:rotate(-12deg) scale(1.2); } to { transform:rotate(12deg) scale(1.2); } }
#rd .goal.near { font-size:22px; color:#ffd23c; -webkit-text-stroke:3px #14122a; paint-order:stroke; font-family:var(--slab); letter-spacing:.04em; }
#rd .fx { position:absolute; inset:0; overflow:hidden; pointer-events:none; }
#rd .fx i { position:absolute; left:50%; top:38%; width:12px; height:18px; animation:rdConf 1.5s cubic-bezier(.1,.6,.4,1) forwards; }
@keyframes rdConf { to { transform:translate(var(--x),var(--y)) rotate(var(--r)); opacity:0; } }
#rd .flash { position:absolute; inset:0; background:#fff; opacity:0; pointer-events:none; }
#rd .flash.on { animation:rdFlash .2s ease-out; }
@keyframes rdFlash { from { opacity:.5; } to { opacity:0; } }
`;
/** round 7 (2026-12-12): the talk before and after, the bug jar, the holiday snap, the map, coffee */
const CSS2 = `
#rd .ready .mom { display:block; background:none; box-shadow:none; padding:0; margin:14px auto 0; width:min(86vw,360px); }
#rd .tk { display:flex; align-items:flex-end; gap:8px; margin:8px 0 0; text-align:left; }
#rd .tk img { width:46px; height:46px; border-radius:50%; background:#e9dfc6; border:3px solid #231a1a; object-fit:cover; flex:none; }
#rd .tk img.kd { width:64px; border-radius:23px; }
#rd .tk p { margin:0; background:#fbf8f0; color:#231a1a; border-radius:14px 14px 14px 4px; padding:8px 12px 9px; font:400 17px/1.25 var(--type); box-shadow:0 4px 0 rgba(0,0,0,.25); }
#rd .tk p b { display:block; font:800 10px/1 'Nunito',system-ui,sans-serif; letter-spacing:.12em; color:#c8352f; margin-bottom:3px; }
#rd .tk.me { justify-content:flex-end; }
#rd .tk.me p { background:#ffe9a8; border-radius:14px 14px 4px 14px; }
#rd .over .q { border-top:2px dashed #d9cfbd; margin-top:10px; padding-top:2px; }
#rd .over .q .tk p { box-shadow:0 3px 0 rgba(0,0,0,.12); background:#efe6d2; font-size:16px; }
#rd .over .q .tk.me p { background:#ffe9a8; }
#rd .over { top:calc(120px + env(safe-area-inset-top)); }
#rd .over.pic { top:calc(168px + env(safe-area-inset-top)); }
#rd .hud .row { align-items:flex-start; }
#rd .hud .pl.sp { background:#f0a800; margin-left:-2px; }
#rd .hud .jar { display:flex; align-items:center; gap:6px; flex-direction:row-reverse; }
#rd .hud .jar .gl { position:relative; width:30px; height:36px; border:3px solid #fff; border-top-width:2px; border-radius:7px 7px 11px 11px; background:rgba(20,18,42,.45); overflow:hidden; box-shadow:0 0 0 2px #14122a; margin-top:6px; }
#rd .hud .jar .gl::before { content:''; position:absolute; left:4px; top:3px; width:4px; height:20px; border-radius:2px; background:rgba(255,255,255,.45); z-index:2; }
#rd .hud .jar::after { content:''; position:absolute; right:-3px; top:-1px; width:36px; height:8px; background:#c8352f; border:2px solid #14122a; border-radius:3px; }
#rd .hud .jar { position:relative; }
#rd .hud .jar i, #rd .hud .jar u { position:absolute; left:0; right:0; bottom:0; transition:height .25s; text-decoration:none; }
#rd .hud .jar i { background:#5aa02c; }
#rd .hud .jar u { background:#b6f04a; }
#rd .hud .jar em { font:400 22px/1 var(--slab); font-style:normal; color:#b6f04a; -webkit-text-stroke:3px #14122a; paint-order:stroke; }
#rd .hud .jar.gulp .gl { animation:rdGulp .22s ease-out; }
@keyframes rdGulp { 0% { transform:scale(1.25,.85); } 60% { transform:scale(.92,1.1); } 100% { transform:none; } }
#rd .pops i.jb { position:absolute; width:14px; height:14px; margin:-7px; border-radius:50%; background:#b6f04a; border:3px solid #14122a; animation:rdJar .55s cubic-bezier(.5,0,.8,.4) forwards; }
@keyframes rdJar { 0% { transform:translate(0,0) scale(1.3); } 30% { transform:translate(calc(var(--dx) * .2), calc(var(--dy) * .2 - 40px)) scale(1.2); } 100% { transform:translate(var(--dx),var(--dy)) scale(.6); } }
#rd .bigjar { display:flex; align-items:center; gap:10px; margin:10px auto 0; text-align:left; width:max-content; max-width:100%; }
#rd .bigjar .gl { position:relative; width:40px; height:50px; border:3px solid #231a1a; border-top:9px solid #c8352f; border-radius:6px 6px 14px 14px; background:#e9f2f4; overflow:hidden; flex:none; }
#rd .bigjar .gl i, #rd .bigjar .gl u { position:absolute; left:0; right:0; bottom:0; text-decoration:none; }
#rd .bigjar .gl i { background:#5aa02c; } #rd .bigjar .gl u { background:#b6f04a; animation:rdFill .9s .4s ease-out backwards; }
@keyframes rdFill { from { height:0; } }
#rd .bigjar.spill .gl { transform:rotate(-70deg); border-top-color:#8a8e96; }
#rd .bigjar .tx b { display:block; font:400 17px/1.1 var(--slab); color:#2f8a4f; letter-spacing:.01em; }
#rd .bigjar.spill .tx b { color:#c8352f; }
#rd .bigjar .tx small { display:block; font:400 11px/1.3 var(--type); letter-spacing:.08em; color:#7a6a5a; margin-top:3px; }
#rd .over .spare { margin-top:6px; font:400 18px/1 var(--slab); color:#f0a800; -webkit-text-stroke:1px #14122a; animation:rdStar .5s .9s cubic-bezier(.2,1.6,.4,1) backwards; }
#rd .over .snap { position:absolute; right:-8px; top:-150px; width:118px; background:#fff; padding:7px 7px 6px; box-shadow:0 6px 18px rgba(0,0,0,.35); transform:rotate(6deg); animation:rdSnap .5s cubic-bezier(.2,1.3,.4,1) backwards; }
#rd .over .snap img { display:block; width:104px; height:104px; object-fit:cover; background:#ccc; }
#rd .over .snap small { display:block; font:400 10px/1.2 var(--type); color:#231a1a; letter-spacing:.06em; margin-top:4px; text-align:center; }
@keyframes rdSnap { from { transform:rotate(-30deg) translateY(-60px) scale(1.4); opacity:0; } }
#rd .map { background:#3d6b8f; padding:calc(14px + env(safe-area-inset-top)) 10px calc(18px + env(safe-area-inset-bottom)); display:none; flex-direction:column; align-items:center; }
#rd .map.on { display:flex; }
#rd .map .mh { width:min(94vw,390px); text-align:center; }
#rd .map .mh h2 { display:inline-block; margin:0 0 8px; }
#rd .map .ms { display:flex; align-items:center; justify-content:space-between; gap:6px; background:#fbf8f0; border-radius:14px; padding:6px 10px; box-shadow:0 4px 0 rgba(0,0,0,.3); margin-bottom:10px; }
#rd .map .ms .bigjar { margin:0; } #rd .map .ms .bigjar .gl { width:28px; height:36px; border-top-width:7px; } #rd .map .ms .bigjar .tx b { font-size:14px; } #rd .map .ms .bigjar .tx small { font-size:9px; max-width:150px; }
#rd .map .ms .sb { font:400 20px/1 var(--slab); color:#f0a800; -webkit-text-stroke:1px #14122a; white-space:nowrap; }
#rd .map .ms .sp { font:400 9px/1.2 var(--type); letter-spacing:.06em; color:#7a6a5a; width:52px; text-align:center; }
#rd .map .ms .sp i { display:inline-block; width:10px; height:8px; background:#f0a800; border:2px solid #14122a; border-radius:6px 6px 2px 2px; margin:0 1px 3px; }
#rd .map .mb { position:relative; width:min(94vw,390px); aspect-ratio:360/640; flex:none; border:4px solid #fbf8f0; border-radius:10px; box-shadow:0 8px 0 rgba(0,0,0,.3); overflow:hidden; }
#rd .map .mb svg { position:absolute; inset:0; width:100%; height:100%; }
#rd .map .pin { all:unset; position:absolute; transform:translate(-50%,-50%); display:flex; align-items:center; gap:6px; cursor:pointer; z-index:2; }
#rd .map .pin.l { flex-direction:row-reverse; }
#rd .map .pin em { font:400 17px/34px var(--slab); font-style:normal; width:34px; height:34px; border-radius:50%; background:#c8352f; color:#fff; text-align:center; border:3px solid #fbf8f0; box-shadow:0 3px 0 rgba(0,0,0,.35); flex:none; }
#rd .map .pin span { display:block; background:#fbf8f0; border-radius:8px; padding:4px 7px 4px; box-shadow:0 2px 0 rgba(0,0,0,.25); white-space:nowrap; }
#rd .map .pin.l span { text-align:right; }
#rd .map .pin b { display:block; font:400 12px/1.1 var(--slab); color:#231a1a; font-weight:400; }
#rd .map .pin small { display:block; font:400 10px/1.2 var(--type); letter-spacing:.08em; color:#2f8a4f; }
#rd .map .pin .sr { color:#f0a800; font:700 14px/1 system-ui,sans-serif; letter-spacing:.04em; } #rd .map .pin .sr i { color:#cfc4ad; font-style:normal; }
#rd .map .pin.go em { background:#ffd23c; color:#231a1a; animation:rdPin .7s ease-in-out infinite alternate; }
#rd .map .pin.go small { color:#c8352f; font-weight:700; }
@keyframes rdPin { to { transform:scale(1.15); box-shadow:0 0 0 6px rgba(255,210,60,.5), 0 3px 0 rgba(0,0,0,.35); } }
#rd .map .pin.no, #rd .map .pin.soon { cursor:default; }
#rd .map .pin.no em, #rd .map .pin.soon em { background:#8a8378; width:26px; height:26px; line-height:26px; font-size:13px; }
#rd .map .pin.no span, #rd .map .pin.soon span { background:rgba(251,248,240,.75); }
#rd .map .pin.no b, #rd .map .pin.soon b { color:#6b6257; }
#rd .map .pin.no small, #rd .map .pin.soon small { color:#8a8378; }
#rd .map .sec { position:absolute; transform:translate(-50%,-50%) rotate(-4deg); background:#2f8a4f; color:#fff; font:400 8px/1.2 var(--type); letter-spacing:.06em; padding:3px 6px; border-radius:4px; text-align:center; z-index:1; }
#rd .map .auto { position:absolute; width:0; height:0; z-index:3; pointer-events:none; }
#rd .map .auto b { position:absolute; left:-9px; top:-15px; width:18px; height:30px; background:#3f8fd9; border:3px solid #14122a; border-radius:7px 7px 5px 5px; transform:rotate(var(--r,0deg)); box-shadow:inset 0 7px 0 #bfe0f8, 0 3px 0 rgba(0,0,0,.3); }
#rd .map .auto.park b { animation:rdCar .6s ease-in-out infinite alternate; left:calc(-9px + var(--ox)); top:-15px; }
@keyframes rdCar { to { transform:rotate(var(--r,0deg)) translateY(-3px); } }
`;
/** round 8 (2026-12-12): the clarity pass. One look for every hint: a cream tile with the thing's picture and a few words */
const CSS3 = `
#rd .ic { display:inline-block; width:44px; height:44px; flex:none; background:center/contain no-repeat; }
#rd .ic svg, #rd .ms svg, #rd .pin em svg, #rd .pz svg, #rd .spare svg { width:100%; height:100%; display:block; }
#rd .chip, #rd .tip, #rd .toast { display:flex; align-items:center; gap:9px; background:#fbf8f0; color:#231a1a; border:3px solid #14122a; border-radius:14px; padding:5px 14px 5px 6px; box-shadow:0 4px 0 rgba(0,0,0,.3); text-align:left; font:800 13px/1.2 'Nunito',system-ui,sans-serif; letter-spacing:0; text-shadow:none; }
#rd .chip b, #rd .tip b, #rd .toast b { display:block; font:400 17px/1.05 var(--slab); letter-spacing:.01em; margin-bottom:2px; }
#rd .hint { bottom:calc(70px + env(safe-area-inset-bottom)); animation:none; display:flex; justify-content:center; letter-spacing:0; }
#rd .hint .nu, #rd .hint .goals { display:flex; flex-direction:column; gap:7px; width:min(80vw,310px); }
#rd .hint .boomh { font:400 17px/1.15 var(--type); color:#fff; text-align:center; background:#c8352f; padding:8px 12px; border-radius:10px; letter-spacing:.04em; box-shadow:0 4px 0 rgba(0,0,0,.25); }
#rd .hint small { font:400 12px/1 var(--type); letter-spacing:.24em; color:#fff; text-shadow:0 1px 3px #000, 0 0 8px rgba(0,0,0,.7); text-align:center; }
#rd .goals div, #rd .over .why div { display:flex; align-items:center; gap:7px; text-align:left; font:800 13px/1.15 'Nunito',system-ui,sans-serif; color:#8a7f70; }
#rd .goals div { background:rgba(251,248,240,.93); border:3px solid #14122a; border-radius:12px; padding:3px 12px 3px 8px; box-shadow:0 3px 0 rgba(0,0,0,.3); }
#rd .goals em, #rd .over .why em { font:400 22px/1 system-ui,sans-serif; font-style:normal; color:#cfc4ad; width:22px; text-align:center; flex:none; }
#rd .goals .y, #rd .over .why .y { color:#231a1a; } #rd .goals .y em, #rd .over .why .y em { color:#f0a800; -webkit-text-stroke:1px #14122a; }
#rd .goals .ic, #rd .over .why .ic { width:34px; height:34px; }
#rd .over .why { display:block; margin:2px auto 0; width:max-content; max-width:100%; letter-spacing:0; }
#rd .over .why i { font-style:normal; color:#b0a590; font-weight:800; }
#rd .over .stars b.nu { animation:rdStar .5s .3s cubic-bezier(.2,1.6,.4,1) backwards; }
#rd .over .got { display:flex; align-items:center; justify-content:center; gap:10px; margin:8px 0 6px; font:800 15px/1.2 'Nunito',system-ui,sans-serif; color:#231a1a; text-align:left; letter-spacing:0; }
#rd .over .got .ic { width:52px; height:52px; }
#rd .over .short { font:400 12px/1.3 var(--type); letter-spacing:.14em; color:#7a6a5a; }
#rd .over .n { font-size:25px; }
#rd .bigjar .pz { width:30px; height:30px; flex:none; position:relative; margin-left:4px; } #rd .bigjar .pz::before { content:'▸'; position:absolute; left:-13px; top:6px; font:700 14px/1 system-ui,sans-serif; color:#7a6a5a; font-style:normal; }
#rd .over .spare { display:flex; align-items:center; justify-content:center; gap:6px; } #rd .over .spare svg { width:26px; height:26px; }
#rd .tip { position:absolute; transform:translate(-50%,-100%); margin-top:-64px; white-space:nowrap; z-index:3; animation:rdTip 2.7s ease-out forwards; }
#rd .tip::after { content:''; position:absolute; left:calc(50% + var(--ax,0px)); bottom:-14px; margin-left:-10px; border:10px solid transparent; border-top-color:#14122a; border-bottom:0; }
#rd .tip.dn { transform:translate(-50%,0); margin-top:64px; }
#rd .tip.flat { transform:translate(-50%,-50%); margin-top:0; } #rd .tip.flat::after { display:none; }
#rd .goal.bad { font:400 20px/1 var(--slab); color:#ff6a4a; -webkit-text-stroke:3px #14122a; paint-order:stroke; letter-spacing:.04em; text-shadow:none; }
#rd .tip.dn::after { bottom:auto; top:-14px; border:10px solid transparent; border-bottom-color:#14122a; border-top:0; }
@keyframes rdTip { 0% { opacity:0; scale:.6; } 6% { opacity:1; scale:1.08; } 10% { scale:1; } 88% { opacity:1; } 100% { opacity:0; } }
#rd .cue { position:absolute; transform:translate(-50%,-50%); display:flex; flex-direction:column; align-items:center; pointer-events:none; animation:rdCue .65s ease-out forwards; z-index:3; }
#rd .cue .ic { width:96px; height:96px; } #rd .cue b { font:400 34px/1 var(--slab); color:#ffd23c; -webkit-text-stroke:5px #14122a; paint-order:stroke; margin-top:-6px; }
@keyframes rdCue { 0% { scale:.4; opacity:0; } 15% { scale:1.2; opacity:1; } 30% { scale:1; } 80% { opacity:1; } 100% { opacity:0; scale:1.1; } }
#rd .warn { display:flex; align-items:center; gap:8px; padding:8px 18px 6px 10px; } #rd .warn .ic { width:50px; height:50px; } #rd .warn small { font:800 11px/1.3 'Nunito',system-ui,sans-serif; letter-spacing:.12em; }
#rd .stop { top:calc(182px + env(safe-area-inset-top)); font-size:clamp(20px,6vw,28px); padding:9px 16px 8px; }
#rd .vig { position:absolute; inset:0; pointer-events:none; opacity:0; transition:opacity .3s; background:radial-gradient(ellipse at center, transparent 48%, rgba(190,30,20,.6) 100%); }
#rd .vig.on { opacity:.55; } #rd .vig.hi { opacity:1; animation:rdPulse .25s ease-in-out infinite alternate; }
#rd .pops span.pn { animation:none; opacity:1; font-size:24px; color:#fff; -webkit-text-stroke:4px #14122a; }
#rd .pops span.pn.big { color:#ffd23c; font-size:30px; } #rd .pops span.pn.bump { animation:rdPn .2s ease-out; }
@keyframes rdPn { from { scale:1.7; } to { scale:1; } }
#rd .chain { display:none; }
#rd .hud .pl { width:24px; height:16px; border-width:3px; border-radius:14px 14px 3px 3px; margin-right:6px; top:-2px; } #rd .hud .pl::after { left:7px; top:13px; width:5px; height:13px; }
#rd .hud .bar .bz { position:absolute; right:0; top:0; bottom:0; border-left:2px solid #fff; border-radius:0 7px 7px 0; background:repeating-linear-gradient(-45deg,#c8352f 0 6px,#8a1f1a 6px 12px); }
#rd .hud .bar .bz.on { animation:rdPulse .3s ease-in-out infinite alternate; }
#rd .hud .bar i { z-index:1; } #rd .hud .bar u { z-index:1; }
#rd .hud .bar .cr { position:absolute; top:-9px; width:26px; height:15px; margin-left:-15px; background:#3f8fd9; border:3px solid #14122a; border-radius:6px 9px 4px 4px; box-shadow:inset -7px 3px 0 -1px #bfe0f8; text-decoration:none; transition:left .2s; z-index:2; }
#rd .hud .bar .cr::before, #rd .hud .bar .cr::after { content:''; position:absolute; bottom:-7px; width:7px; height:7px; border-radius:50%; background:#14122a; } #rd .hud .bar .cr::before { left:0; } #rd .hud .bar .cr::after { right:0; }
#rd .hud .sg { position:absolute; left:50%; transform:translateX(-50%); display:flex; gap:3px; top:26px; } #rd .hud { position:absolute; }
#rd .hud .sg b { font:400 24px/1 system-ui,sans-serif; color:rgba(20,18,42,.45); -webkit-text-stroke:2px rgba(255,255,255,.75); paint-order:stroke; }
#rd .hud .sg b.y { color:#ffc21c; -webkit-text-stroke:3px #14122a; } #rd .hud .sg b.nu { animation:rdStar .5s cubic-bezier(.2,1.6,.4,1) backwards; }
#rd .toast { position:absolute; left:50%; bottom:calc(26px + env(safe-area-inset-bottom)); transform:translate(-50%,140%); width:max-content; max-width:92vw; transition:transform .25s cubic-bezier(.2,1.3,.4,1); pointer-events:none; z-index:6; }
#rd .toast.on { transform:translate(-50%,0); opacity:1; }
#rd .toast { opacity:0; }
#rd .tips { position:absolute; inset:0; pointer-events:none; overflow:hidden; }
#rd .map .ms { justify-content:flex-start; gap:12px; padding:5px 8px 5px 10px; cursor:pointer; }
#rd .map .ms > span { display:flex; align-items:center; gap:3px; font:400 20px/1 var(--slab); color:#231a1a; }
#rd .map .ms svg { width:30px; height:30px; } #rd .map .ms .sb { -webkit-text-stroke:0; color:#231a1a; } #rd .map .ms b { font-weight:400; }
#rd .map .ms .mj i { font:800 12px/1 'Nunito',system-ui,sans-serif; font-style:normal; color:#7a6a5a; } #rd .map .ms .mj u { text-decoration:none; font:700 14px/1 system-ui,sans-serif; color:#7a6a5a; margin:0 1px 0 4px; } #rd .map .ms .mj svg:last-child { width:24px; height:24px; }
#rd .map .ms .sp { width:auto; } #rd .map .ms .sp b { font-size:16px; } #rd .map .ms .tl .ic { width:30px; height:30px; }
#rd .map .ms .mm { margin-left:auto; width:34px; height:34px; border-radius:50%; background:#fbf8f0; border:3px solid #14122a; justify-content:center; font:400 20px/1 system-ui; box-shadow:0 3px 0 rgba(0,0,0,.3); }
#rd .map .ms .mm.no, #rd .mus.no { text-decoration:line-through; opacity:.6; }
#rd .map .ms .mm + .q { margin-left:0; }
#rd .mus { all:unset; cursor:pointer; position:absolute; left:16px; top:calc(66px + env(safe-area-inset-top)); width:36px; height:36px; display:flex; align-items:center; justify-content:center; color:#fff; font:400 18px/1 system-ui; background:rgba(16,14,36,.45); border:2px solid rgba(255,255,255,.6); box-sizing:border-box; border-radius:18px; z-index:2; }
#rd .mvol { position:absolute; left:12px; top:calc(108px + env(safe-area-inset-top)); z-index:30; display:none; align-items:center; gap:10px; padding:10px 14px; background:#fbf8f0; border:3px solid #14122a; border-radius:14px; box-shadow:0 4px 0 rgba(0,0,0,.3); font:400 14px/1 var(--slab); color:#231a1a; }
#rd .mvol.on { display:flex; } #rd .mvol.m { left:auto; right:14px; top:calc(132px + env(safe-area-inset-top)); }
#rd .mvol input { width:150px; height:28px; accent-color:#e8412c; touch-action:auto; }
#rd .map .ms .q { margin-left:auto; width:34px; height:34px; border-radius:50%; background:#ffd23c; border:3px solid #14122a; justify-content:center; font:400 20px/1 var(--slab); box-shadow:0 3px 0 rgba(0,0,0,.3); }
#rd .map .pin { transform:none; width:0; height:0; display:block; }
#rd .map .pin em { position:absolute; left:-17px; top:-17px; }
#rd .map .pin > span { position:absolute; left:23px; top:0; transform:translateY(-50%); }
#rd .map .pin.l > span { left:auto; right:23px; }
#rd .map .pin small span { display:inline-block; background:none; box-shadow:none; padding:0; }
#rd .map .pin.no em, #rd .map .pin.soon em { left:-13px; top:-13px; } #rd .map .pin.no em { width:30px; height:30px; left:-15px; top:-15px; background:#fbf8f0; padding:3px; box-sizing:border-box; }
#rd .map .pin.soon em { width:16px; height:16px; left:-8px; top:-8px; border-width:2px; } #rd .map .pin.soon > span { background:none; box-shadow:none; padding:0 2px; } #rd .map .pin.soon b { color:#8a8378; font-size:11px; }
#rd .map .pin.no { cursor:pointer; } #rd .map .pin.no > span { background:rgba(251,248,240,.85); }
#rd .map .pin small .gob { background:#ffd23c; color:#231a1a; border:2px solid #14122a; border-radius:7px; padding:3px 8px 2px; font:400 14px/1 var(--slab); letter-spacing:.04em; margin-top:2px; }
#rd .map .pin .need { color:#231a1a; font:800 11px/1 'Nunito',system-ui,sans-serif; letter-spacing:.04em; }
#rd .map .pin.go b { font-size:14px; }
#rd .map .pin.shake { animation:rdShake .3s; } @keyframes rdShake { 25% { translate:-5px 0; } 50% { translate:5px 0; } 75% { translate:-3px 0; } }
#rd .map .pin.hey em { animation:rdPin .35s ease-in-out 6 alternate; }
#rd .map .more { position:absolute; left:50%; transform:translate(-50%,-50%) rotate(-2deg); background:#231a1a; color:#fbf8f0; font:400 10px/1 var(--type); letter-spacing:.2em; padding:5px 9px 4px; border-radius:4px; white-space:nowrap; z-index:1; }
#rd .guide { position:absolute; inset:0; z-index:5; background:rgba(20,18,42,.72); display:none; overflow:auto; padding:calc(18px + env(safe-area-inset-top)) 0 calc(18px + env(safe-area-inset-bottom)); -webkit-overflow-scrolling:touch; touch-action:pan-y; }
#rd .guide.on { display:block; }
#rd .guide .gc { width:min(92vw,380px); margin:0 auto; background:#fbf8f0; border-radius:14px; padding:12px 12px 14px; box-shadow:0 8px 0 rgba(0,0,0,.3); text-align:center; }
#rd .guide h2 { display:inline-block; margin:0 0 4px; background:#231a1a; color:#fbf8f0; font:400 26px/1 var(--slab); padding:9px 14px 7px; transform:rotate(-1.5deg); }
#rd .guide h3 { margin:12px 0 5px; font:400 12px/1 var(--type); letter-spacing:.26em; color:#c8352f; }
#rd .guide .chip { border:0; box-shadow:none; background:#efe6d2; margin:5px 0; padding:4px 12px 4px 6px; }
#rd .guide p { margin:8px 0 0; font:800 12px/1.2 'Nunito',system-ui,sans-serif; color:#8a7f70; }
#rd .guide small { display:block; margin-top:12px; font:400 13px/1 var(--type); letter-spacing:.2em; color:#231a1a; animation:rdPulse .8s ease-in-out infinite alternate; }
`;
/** the graphics pass, segment 5 (2026-12-12): the map is a painted fold-out map; the HUD, cards and buttons get depth, gloss and paper */
const CSS5 = `
#rd .pw { position:absolute; right:12px; bottom:calc(var(--dash, 120px) + 14px); width:74px; height:74px; padding:0; border:0; border-radius:50%; background:conic-gradient(#ffd23c var(--p, 0deg), rgba(20,18,42,.55) 0); box-shadow:0 0 0 3px #14122a, 0 5px 0 3px rgba(0,0,0,.35); opacity:0; transform:scale(.6); transition:opacity .25s, transform .25s; pointer-events:none; -webkit-tap-highlight-color:transparent; touch-action:none; z-index:6; }
#rd .pw.on { opacity:1; transform:none; }
#rd .pw span { position:absolute; inset:7px; border-radius:50%; background:#2a2745; box-shadow:inset 0 0 0 3px #14122a; display:flex; align-items:center; justify-content:center; }
#rd .pw span svg { width:44px; height:44px; filter:grayscale(1) brightness(.75); opacity:.7; }
#rd .pw b { position:absolute; left:50%; bottom:-9px; transform:translateX(-50%) rotate(-3deg); font:400 12px/1 var(--slab); letter-spacing:.06em; color:#14122a; background:#ffd23c; border:2.5px solid #14122a; border-radius:7px; padding:3px 6px 2px; opacity:0; }
#rd .pw.full { pointer-events:auto; animation:rdPw .7s ease-in-out infinite alternate; }
#rd .pw.full span { background:radial-gradient(circle at 50% 35%, #fff6c8, #ffb62a); }
#rd .pw.full span svg { filter:none; opacity:1; width:52px; height:52px; }
#rd .pw.full b { opacity:1; }
#rd .pw.full:active { transform:scale(.92); animation:none; }
@keyframes rdPw { from { transform:scale(1); box-shadow:0 0 0 3px #14122a, 0 5px 0 3px rgba(0,0,0,.35), 0 0 0 0 rgba(255,210,60,.7); } to { transform:scale(1.09); box-shadow:0 0 0 3px #14122a, 0 5px 0 3px rgba(0,0,0,.35), 0 0 0 12px rgba(255,210,60,0); } }
#rd.bam { animation:rdBam .45s cubic-bezier(.2,.8,.3,1); }
@keyframes rdBam { 0% { transform:translate(0,14px) rotate(.6deg); } 18% { transform:translate(-9px,-10px) rotate(-.8deg); } 36% { transform:translate(8px,7px) rotate(.5deg); } 54% { transform:translate(-6px,-4px); } 72% { transform:translate(4px,3px); } 100% { transform:none; } }
#rd .map { background:radial-gradient(130% 80% at 50% 28%, rgba(44,62,98,.9), rgba(13,13,30,.95)); }
#rd .map .mb { border:6px solid #fbf6e6; border-radius:8px; box-shadow:0 2px 0 #d5c9aa, 0 10px 0 rgba(0,0,0,.3), 0 20px 44px rgba(0,0,0,.5); background:#efe6cc; }
#rd .map .mb::after { content:''; position:absolute; inset:0; pointer-events:none; z-index:1; box-shadow:inset 0 0 36px rgba(90,60,20,.28);
  background:linear-gradient(90deg, transparent 33%, rgba(70,45,20,.13) 33.3%, rgba(255,255,255,.2) 33.8%, transparent 34.6%, transparent 66%, rgba(70,45,20,.13) 66.3%, rgba(255,255,255,.2) 66.8%, transparent 67.6%), linear-gradient(180deg, transparent 49.5%, rgba(70,45,20,.13) 49.75%, rgba(255,255,255,.2) 50.05%, transparent 50.5%); }
#rd .map .pin em { background:radial-gradient(circle at 34% 26%, #ff8f7e, #d63a30 52%, #9c1d1b); border:3px solid #fff8e8; box-shadow:0 4px 0 rgba(50,22,10,.5), 0 7px 10px rgba(0,0,0,.35), inset 0 -3px 0 rgba(0,0,0,.16); text-shadow:0 1px 0 rgba(0,0,0,.35); }
#rd .map .pin.go em { background:radial-gradient(circle at 34% 26%, #fff6b8, #ffd23c 52%, #e8960f); text-shadow:0 1px 0 rgba(255,255,255,.5); }
#rd .map .pin > span { background:linear-gradient(#fffdf4,#f1e7cd); border:2px solid #231a1a; border-radius:10px; padding:4px 8px 4px; box-shadow:0 3px 0 rgba(35,26,26,.55), 0 6px 10px rgba(0,0,0,.25); }
#rd .map .pin.no em { background:linear-gradient(#fffdf4,#e9dfc6); }
#rd .map .pin.no > span { background:rgba(251,246,230,.9); border-color:#7a6a5a; box-shadow:0 2px 0 rgba(35,26,26,.3); }
#rd .map .pin.soon em { width:14px; height:14px; left:-7px; top:-7px; background:#fbf6e6; border:3px solid #4d4f5a; box-shadow:0 2px 0 rgba(0,0,0,.3); }
#rd .map .pin.soon > span { display:none; }
#rd .map .pin.soon.end em { width:22px; height:22px; left:-11px; top:-11px; background:radial-gradient(circle at 34% 26%, #fff, #e9dfc6); border-color:#c8352f; }
#rd .map .pin.soon.end > span { display:block; background:linear-gradient(#fffdf4,#f1e7cd); border:2px solid #231a1a; padding:3px 7px; box-shadow:0 3px 0 rgba(35,26,26,.45); } #rd .map .pin.soon.end b { color:#231a1a; font-size:12px; }
#rd .map .more { background:#231a1a; border:2px solid #fbf6e6; box-shadow:0 3px 0 rgba(0,0,0,.3); padding:6px 10px 5px; z-index:2; }
#rd .map .auto b { left:-13px; top:-24px; width:26px; height:48px; background:url(plunge/ui/car.webp) center/contain no-repeat; border:0; border-radius:0; box-shadow:none; filter:drop-shadow(0 4px 2px rgba(20,10,0,.45)); }
#rd .map .auto b { left:-11px; top:-20px; width:22px; height:40px; }
#rd .map .auto.park b { left:calc(-11px + var(--ox)); top:-20px; }
#rd .quit { background:rgba(16,14,36,.55); border:2px solid rgba(255,255,255,.75); box-sizing:border-box; box-shadow:0 3px 0 rgba(0,0,0,.3); }
/* PAUSE (2026-12-14 polish): the top-left button pauses a run; leaving the app pauses it too, and the sound sleeps */
#rd .quit i { display:block; width:5px; height:16px; margin:0 2.5px; border-radius:2px; background:#fff; }
#rd .pz { position:absolute; inset:0; z-index:40; display:none; align-items:center; justify-content:center; background:rgba(12,10,30,.62); backdrop-filter:blur(3px); -webkit-backdrop-filter:blur(3px); }
#rd .pz.on { display:flex; }
#rd.pzon .gobig { z-index:41; }
#rd .say.hush { opacity:0 !important; transition:opacity .12s; }
/* a phone on its side: the game is made upright (2026-12-14 polish); laptops and tablets are tall enough and never see this */
#rd .rot { position:absolute; inset:0; z-index:60; display:none; align-items:center; justify-content:center; text-align:center; background:#14122a; color:#fff; }
#rd .rot div { display:flex; flex-direction:column; align-items:center; gap:10px; }
#rd .rot b { font:400 30px/1.05 'Alfa Slab One',serif; letter-spacing:.5px; } #rd .rot small { font:800 16px/1.2 Nunito,system-ui; opacity:.8; }
@media (orientation:landscape) and (max-height:500px) and (pointer:coarse) { #rd .rot { display:flex; } }
#rd .pz .pzc { margin-bottom:min(30vh,240px); }
#rd .pzc { display:flex; flex-direction:column; gap:14px; align-items:stretch; width:min(78vw,300px); }
#rd .pzc h3 { margin:0 0 6px; text-align:center; font:400 44px/1 'Alfa Slab One',serif; color:#fff; letter-spacing:1px; text-shadow:0 4px 0 #14122a, 0 0 14px rgba(0,0,0,.5); }
#rd .pzc button { all:unset; cursor:pointer; text-align:center; padding:14px 0; border-radius:18px; font:900 22px/1 Nunito,system-ui; color:#fff; letter-spacing:.5px; background:linear-gradient(#5a5876,#3a3856); box-shadow:0 5px 0 #1c1a30, 0 8px 16px rgba(0,0,0,.35); }
#rd .pzc button:active { transform:translateY(3px); box-shadow:0 2px 0 #1c1a30; }
#rd .pzc .pzgo { padding:20px 0; font-size:30px; background:linear-gradient(#8ef05a,#3cb81e); box-shadow:0 6px 0 #1f6e0e, 0 10px 20px rgba(0,0,0,.35); text-shadow:0 2px 0 rgba(0,0,0,.25); }
#rd .pzc .pzbz.off, #rd .pzc .pzsnd.off { background:linear-gradient(#8a3a3a,#5a2222); }
#rd .hud .bar { height:18px; border-radius:11px; background:linear-gradient(#0c0b1c,#262442); box-shadow:0 3px 0 rgba(0,0,0,.35), 0 6px 12px rgba(0,0,0,.25), inset 0 2px 4px rgba(0,0,0,.7); }
#rd .hud .bar::before { content:''; position:absolute; left:10px; right:8px; top:50%; height:2px; margin-top:-1px; background:repeating-linear-gradient(90deg, rgba(255,255,255,.28) 0 7px, transparent 7px 15px); }
#rd .hud .bar i { background:linear-gradient(#fff6ae,#ffd23c 42%,#f29c0c); border-radius:8px; box-shadow:inset 0 -2px 0 rgba(150,70,0,.3), 0 0 8px rgba(255,200,60,.5); }
#rd .hud .bar i::after { content:''; position:absolute; left:4px; right:4px; top:2px; height:3px; border-radius:2px; background:rgba(255,255,255,.7); }
#rd .hud .bar .bz { border-radius:0 9px 9px 0; background:repeating-linear-gradient(-45deg,#e0453c 0 6px,#8a1f1a 6px 12px); box-shadow:inset 0 3px 0 rgba(255,255,255,.22); }
#rd .hud .bar u { border-radius:3px; box-shadow:0 3px 0 rgba(0,0,0,.35), inset 0 0 0 1px rgba(255,255,255,.6); transform:rotate(4deg); }
#rd .hud .bar .cr { top:-11px; width:20px; height:38px; margin-left:-10px; background:url(plunge/ui/car.webp) center/contain no-repeat; border:0; border-radius:0; box-shadow:none; transform:rotate(90deg); filter:drop-shadow(-3px 0 1px rgba(0,0,0,.45)); }
#rd .hud .bar .cr::before, #rd .hud .bar .cr::after { display:none; }
#rd .hud .pl { background:radial-gradient(circle at 34% 24%, #ff9484, #d23a30 55%, #8e1c1a); box-shadow:0 3px 0 rgba(0,0,0,.3); }
#rd .hud .pl.sp { background:radial-gradient(circle at 34% 24%, #ffe08a, #f0a800 55%, #b06c00); }
#rd .hud .pl::after { background:linear-gradient(90deg,#e0b47c,#b07c44); }
#rd .hud .sg b { text-shadow:0 3px 0 rgba(0,0,0,.3); }
#rd .hud .sg b.y { color:#ffcf2e; text-shadow:0 3px 0 rgba(0,0,0,.35), 0 0 12px rgba(255,205,60,.95); }
#rd .hud .jar .gl { background:linear-gradient(90deg, rgba(255,255,255,.22), rgba(20,18,42,.5) 28%, rgba(20,18,42,.5) 72%, rgba(255,255,255,.14)); box-shadow:0 0 0 2px #14122a, 0 4px 0 2px rgba(0,0,0,.28); }
#rd .hud .jar i { background:linear-gradient(#6fc032,#3f8a1c); } #rd .hud .jar u { background:linear-gradient(#d4ff6a,#9ee030); box-shadow:0 0 8px rgba(190,255,90,.8); }
#rd .hud .jar::after { background:linear-gradient(#f0574c,#b52a24); border-radius:4px; box-shadow:inset 0 2px 0 rgba(255,255,255,.35); }
#rd .ready h2, #rd .map h2 { background:linear-gradient(#33282a,#191112); box-shadow:0 6px 0 rgba(0,0,0,.35), 0 16px 30px rgba(0,0,0,.35), inset 0 0 0 1px rgba(255,255,255,.1); text-shadow:0 2px 0 rgba(0,0,0,.5); }
#rd .ready .tag { box-shadow:0 3px 0 rgba(0,0,0,.3); background:linear-gradient(#de4a40,#b82a25); }
#rd .tk p { box-shadow:0 4px 0 rgba(0,0,0,.28), 0 10px 18px rgba(0,0,0,.18); }
#rd .tk img { box-shadow:0 3px 0 rgba(0,0,0,.28); }
#rd .over { border-radius:14px; background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .4  0 0 0 0 .28  0 0 0 0 .1  0 0 0 .11 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E"), linear-gradient(#fffbf1,#f5ebd3);
  box-shadow:inset 0 0 0 2px rgba(255,255,255,.9), inset 0 0 30px rgba(150,105,45,.2), 0 0 0 2.5px #231a1a, 0 9px 0 2.5px rgba(20,12,8,.6), 0 26px 50px rgba(0,0,0,.5), 0 0 0 200vmax rgba(12,12,28,.3); }
#rd .over::before { content:''; position:absolute; left:50%; top:-20px; width:96px; height:27px; margin-left:-48px; transform:rotate(-3deg); background:linear-gradient(rgba(255,232,150,.9),rgba(238,200,96,.9)); box-shadow:0 2px 3px rgba(0,0,0,.28); clip-path:polygon(0 0,4% 18%,0 36%,4% 54%,0 72%,4% 90%,0 100%,100% 100%,96% 82%,100% 64%,96% 46%,100% 28%,96% 10%,100% 0); }
#rd .over .t { display:inline-block; margin-top:14px; padding:12px 22px 9px; background:linear-gradient(#ffe778,#ffc81e); border:3px solid #231a1a; border-radius:13px; box-shadow:0 5px 0 #231a1a, inset 0 2px 0 rgba(255,255,255,.6); font:400 19px/1 var(--slab); letter-spacing:.05em; color:#231a1a; }
/* ONE SKILL tests: one number at the top, no extras, a huge green GO */
#rd.sk .chain, #rd.sk .pts, #rd.sk .pw, #rd.sk .score { display:none !important; }
#rd .skp { position:absolute; left:50%; top:calc(env(safe-area-inset-top) + 118px); transform:translateX(-50%); background:#fffbe9; color:#14122a; border:3px solid #14122a; border-radius:99px; padding:8px 16px 7px; font:900 19px/1 system-ui, sans-serif; letter-spacing:.02em; white-space:nowrap; box-shadow:0 4px 0 rgba(20,18,42,.35); opacity:0; transition:opacity .2s; pointer-events:none; z-index:5; }
#rd .skp.on { opacity:1; }
#rd.sk .over.lose .t { display:block; width:min(72vw,270px); margin:18px auto 0; padding:22px 0 17px; font:400 50px/1 var(--slab); letter-spacing:.06em; color:#fff; background:linear-gradient(#6be585,#22a944); border:4px solid #14122a; border-radius:24px; box-shadow:0 8px 0 #14122a, inset 0 3px 0 rgba(255,255,255,.45); -webkit-text-stroke:2px #14122a; paint-order:stroke fill; opacity:1 !important; animation:none !important; transition:none !important; }
#rd .over .t.on { animation:rdBtn .7s ease-in-out infinite alternate; }
@keyframes rdBtn { to { transform:scale(1.06); } }
#rd .over .stars b { text-shadow:0 4px 0 rgba(0,0,0,.12); }
#rd .over .stars b.y { color:#ffcf2e; text-shadow:0 4px 0 rgba(0,0,0,.3), 0 0 18px rgba(255,200,40,.9); }
#rd .guide .gc { background:linear-gradient(#fffbf1,#f5ebd3); box-shadow:inset 0 0 0 2px rgba(255,255,255,.9), inset 0 0 30px rgba(150,105,45,.18), 0 0 0 2.5px #231a1a, 0 9px 0 2.5px rgba(20,12,8,.6), 0 26px 50px rgba(0,0,0,.5); }
#rd .guide h2 { background:linear-gradient(#33282a,#191112); box-shadow:0 4px 0 rgba(0,0,0,.3); }
#rd .guide .chip { background:linear-gradient(#f4ecd8,#ebe0c6); box-shadow:inset 0 0 0 1.5px rgba(35,26,26,.14), 0 2px 0 rgba(35,26,26,.12); }
#rd { --type:'Nunito',system-ui,sans-serif; }
#rd .tk p, #rd .say, #rd .car { font:800 16px/1.25 'Nunito',system-ui,sans-serif; background:#fbf8f0; border:3px solid #14122a; border-radius:14px; box-shadow:0 4px 0 rgba(0,0,0,.3); }
#rd .tk { margin:9px 0 0; } #rd .tk p { padding:7px 13px 8px; max-width:88%; border-radius:14px 14px 14px 5px; }
#rd .tk.me p { background:#ffe9a8; border-radius:14px 14px 5px 14px; }
#rd .tk p b, #rd .car b { font:900 10px/1 'Nunito',system-ui,sans-serif; letter-spacing:.14em; }
#rd .say { font-size:15px; padding:6px 12px 6px; }
#rd .car { font-size:17px; padding:9px 15px; } #rd .car .re { border-top:2px dashed #cfc4ad; }
#rd .over .q .tk p { font-size:15px; border-width:2.5px; box-shadow:0 3px 0 rgba(0,0,0,.2); background:#fffdf6; } #rd .over .q .tk.me p { background:#ffe9a8; }
#rd .over.on .q .tk.late { animation:tkLate .32s cubic-bezier(.3,1.6,.5,1) .95s both; }   /* Dad's answer comes a beat after: the timing is the joke */
@keyframes tkLate { from { opacity:0; transform:translateY(8px) scale(.85); } to { opacity:1; transform:none; } }
#rd .over .k, #rd .over .b, #rd .over .why, #rd .over .lost small, #rd .ready .tag, #rd .hint, #rd .goal, #rd .warn small, #rd .stop small, #rd .map .more, #rd .guide h3, #rd .guide small { font-weight:800; }
#rd .warn { box-shadow:0 6px 0 #14122a, 0 18px 30px rgba(0,0,0,.4), inset 0 3px 0 rgba(255,255,255,.55); }
#rd .stop { box-shadow:0 6px 0 rgba(0,0,0,.4), 0 16px 30px rgba(0,0,0,.35), inset 0 0 0 2px #2f8a4f, inset 0 0 0 4px rgba(255,255,255,.35); background:linear-gradient(#37a05c,#257443); }
`;
// the review round (Luke 2026-12-12): real goo for the splat pictures, a shiny jar
const CSS6 = `
#rd .ic.gsp { position:relative; }
#rd .ic.gsp b { position:absolute; inset:-10%; background:url(plunge/goo0.png) center/contain no-repeat; filter:drop-shadow(0 2px 0 rgba(20,18,42,.3)); animation:rdGoo 3.4s cubic-bezier(.3,1.3,.5,1) infinite; }
#rd .ic.gsp.many b:nth-child(1) { inset:-16% 26% 30% -18%; }
#rd .ic.gsp.many b:nth-child(2) { inset:-8% -20% 34% 30%; background-image:url(plunge/goo2.png); filter:hue-rotate(185deg) saturate(1.2) drop-shadow(0 2px 0 rgba(20,18,42,.3)); animation-delay:.28s; }
#rd .ic.gsp.many b:nth-child(3) { inset:30% -2% -18% 4%; filter:hue-rotate(75deg) drop-shadow(0 2px 0 rgba(20,18,42,.3)); animation-delay:.56s; }
@keyframes rdGoo { 0% { transform:scale(0) rotate(-30deg); } 5% { transform:scale(1.32,.78) rotate(4deg); } 9% { transform:scale(.88,1.14) rotate(-2deg); } 13% { transform:scale(1.07,.95); } 17% { transform:scale(1); } 40% { transform:scale(1.05,.96) translateY(1px); } 62% { transform:scale(.97,1.05) translateY(2px); } 84% { transform:scale(1.03,.98) translateY(3px); opacity:1; } 94% { transform:scale(.9,1.2) translateY(9px); opacity:0; } 100% { transform:scale(0); opacity:0; } }
#rd .chip.demo { animation:rdInR .55s calc(.35s + var(--i) * .5s) cubic-bezier(.2,1.25,.4,1) backwards; }
@keyframes rdInR { from { transform:translateX(130%) rotate(4deg); opacity:0; } 60% { opacity:1; } }
#rd .dm { position:relative; display:block; width:58px; height:58px; flex:none; border-radius:12px; overflow:hidden; background:linear-gradient(#bfe2f2 0 55%, #8b97a6 55%); box-shadow:inset 0 0 0 2.5px #14122a; }
#rd .dm > * { position:absolute; display:block; text-decoration:none; font-style:normal; }
#rd .dm .rd { left:46%; top:55%; width:8%; height:45%; background:repeating-linear-gradient(#ffe066 0 5px, transparent 5px 10px); }
#rd .dm .me { width:12px; height:12px; border-radius:50%; background:#e8452f; box-shadow:0 0 0 2px #14122a, 0 9px 0 -2px #d8372e; right:12px; top:22px; }
#rd .dm .tp { right:2px; top:3px; font:400 10px/1 var(--slab); color:#ffd23c; -webkit-text-stroke:2.5px #14122a; paint-order:stroke; opacity:0; }
#rd .d-wiper .bl { left:50%; bottom:2px; width:4px; height:56px; margin-left:-2px; border-radius:2px; background:linear-gradient(90deg,#14122a 0 45%,#c9d0d8 45%); transform-origin:50% 100%; animation:dmWipe 2.6s ease-in-out infinite; }
@keyframes dmWipe { 0%,8% { transform:rotate(-78deg); } 50%,58% { transform:rotate(78deg); } 100% { transform:rotate(-78deg); } }
#rd .d-wiper .me, #rd .d-spr .me { animation:dmHop 2.6s infinite; }
#rd .d-wiper .tp, #rd .d-spr .tp { animation:dmTap 2.6s infinite; }
@keyframes dmHop { 0%,26% { transform:none; } 32% { transform:translateY(-16px) scale(1.1); } 46% { transform:translateY(-16px) scale(1.1); } 54%,100% { transform:none; } }
@keyframes dmTap { 0%,22% { opacity:0; transform:scale(.5); } 27%,40% { opacity:1; transform:scale(1.15); } 48%,100% { opacity:0; } }
#rd .d-spr .wt { left:-20%; bottom:0; width:140%; height:30px; border-radius:50% 50% 0 0; border-top:5px dotted #6fc3ff; transform:translateX(-60%); animation:dmSpr 2.6s linear infinite; }
@keyframes dmSpr { 0% { transform:translateX(-80%); } 60%,100% { transform:translateX(70%); } }
#rd .dm .a, #rd .dm .b { width:34px; height:34px; } #rd .dm .a .ic, #rd .dm .b .ic { width:100%; height:100%; }
#rd .dm .cu { width:20px; height:12px; border-radius:50% 50% 40% 40%; background:#e8452f; box-shadow:0 0 0 2px #14122a; }
#rd .d-hot .a { left:1px; top:20px; animation:dmPal 3.2s infinite; } #rd .d-hot .b { right:0; top:16px; animation:dmMad 3.2s infinite; }
#rd .d-hot .cu { left:8px; top:2px; animation:dmCup1 3.2s infinite; }
@keyframes dmCup1 { 0%,22% { transform:translateY(-26px); } 32% { transform:translateY(22px) scaleY(.7); } 40% { transform:translateY(22px); } 48%,100% { transform:translateY(-26px); } }
@keyframes dmPal { 0%,32% { transform:none; } 38%,94% { transform:scale(0); } 100% { transform:none; } }
@keyframes dmMad { 0%,40% { transform:none; filter:none; } 44% { transform:translateX(-2px) rotate(-8deg) scale(1.1); filter:drop-shadow(0 0 4px #ff2a1c) brightness(1.15); } 48% { transform:translateX(2px) rotate(8deg) scale(1.1); filter:drop-shadow(0 0 4px #ff2a1c) brightness(1.15); } 52% { transform:translateX(-2px) rotate(-8deg) scale(1.15); filter:drop-shadow(0 0 5px #ff2a1c) brightness(1.15); } 58% { transform:translateX(2px) rotate(6deg) scale(1.15); filter:drop-shadow(0 0 5px #ff2a1c) brightness(1.15); } 70%,82% { transform:translateX(-26px) scale(1.35); filter:drop-shadow(0 0 5px #ff2a1c) brightness(1.15); opacity:1; } 88% { opacity:0; transform:translateX(-26px) scale(1.35); } 92% { transform:none; filter:none; opacity:0; } 100% { opacity:1; } }
#rd .d-hot .mad { right:4px; top:2px; font:400 14px/1 var(--slab); color:#ff3b2a; -webkit-text-stroke:2.5px #14122a; paint-order:stroke; opacity:0; animation:dmBang 3.2s infinite; }
@keyframes dmBang { 0%,40% { opacity:0; transform:scale(.4); } 46%,66% { opacity:1; transform:scale(1.2); } 72%,100% { opacity:0; } }
#rd .dm .cu::after { content:''; position:absolute; left:50%; top:-14px; width:4px; height:15px; margin-left:-2px; background:#c4945c; box-shadow:0 0 0 1.5px #14122a; z-index:-1; }
#rd .d-bee .a { left:12px; top:14px; animation:dmDart 2.8s infinite; } #rd .d-bee .cu { left:19px; top:0; animation:dmCup2 2.8s infinite; }
@keyframes dmDart { 0% { transform:translate(-12px,8px); } 12% { transform:translate(10px,-8px); } 24% { transform:translate(-8px,-4px); } 36% { transform:translate(12px,8px); } 48% { transform:translate(0,2px); } 62% { transform:translate(0,2px) scale(1.1,.85); } 70%,92% { transform:translate(0,2px) scale(0); } 100% { transform:translate(-12px,8px); } }
@keyframes dmCup2 { 0%,40% { transform:translateY(-22px); } 54% { transform:translateY(22px) scaleY(.7); } 62% { transform:translateY(22px); } 74%,100% { transform:translateY(-22px); } }
#rd .d-spider .wb { inset:2px; animation:dmWeb 3s infinite; } #rd .d-spider .wb svg { width:100%; height:100%; }
#rd .d-spider .th { left:50%; top:0; width:1.5px; height:24px; background:#fff; animation:dmThr 3s infinite; transform-origin:top; }
#rd .d-spider .a { left:14px; top:12px; animation:dmDrop 3s infinite; }
@keyframes dmWeb { 0%,30% { transform:scale(.2) rotate(-40deg); opacity:0; } 55%,90% { transform:none; opacity:1; } 100% { opacity:0; } }
@keyframes dmDrop { 0% { transform:translateY(-34px); } 30%,80% { transform:translateY(2px); } 86% { transform:translateY(-3px); } 100% { transform:translateY(-34px); } }
@keyframes dmThr { 0% { transform:scaleY(0); } 30%,80% { transform:scaleY(1); } 100% { transform:scaleY(0); } }
#rd .d-frog .a { left:1px; top:16px; } #rd .d-frog .me { top:23px; animation:dmYank 2.6s infinite; }
#rd .d-frog .tg { left:22px; top:28px; height:5px; width:30px; border-radius:3px; background:#ff7aa8; box-shadow:0 0 0 1.5px #14122a; transform-origin:left; animation:dmTongue 2.6s infinite; }
@keyframes dmTongue { 0%,30% { transform:scaleX(0); } 40%,52% { transform:scaleX(1); } 66%,100% { transform:scaleX(0); } }
@keyframes dmYank { 0%,40% { transform:none; } 52% { transform:translateX(-2px); } 66% { transform:translateX(-26px) scale(.7); opacity:1; } 72% { opacity:0; } 90% { opacity:0; transform:none; } 100% { opacity:1; } }
#rd .d-hail .rg { left:15px; top:24px; width:28px; height:28px; border-radius:50%; background:rgba(255,42,28,.4); box-shadow:0 0 0 3px #ff3b2a; animation:dmRing 2.4s infinite; }
#rd .d-hail .ic2 { left:22px; top:0; width:14px; height:14px; border-radius:50%; background:radial-gradient(circle at 35% 35%,#fff,#cfe4f4); box-shadow:0 0 0 2px #14122a; animation:dmIce 2.4s cubic-bezier(.5,0,1,1) infinite; }
@keyframes dmRing { 0% { transform:scale(.3); opacity:0; } 20% { opacity:1; } 60% { transform:scale(1); } 66% { transform:scale(1.25); background:rgba(255,255,255,.7); } 80%,100% { transform:scale(1.3); opacity:0; } }
@keyframes dmIce { 0%,30% { transform:translateY(-20px) scale(.6); } 62% { transform:translateY(31px) scale(1.2); } 70% { transform:translateY(31px) scale(1.5,.6); opacity:1; } 80%,100% { transform:translateY(31px); opacity:0; } }
#rd .d-swerve .rd, #rd .d-swerve .me { animation:dmSw 2.4s ease-in-out infinite alternate; transform-origin:50% 120%; }
#rd .d-swerve .gr { right:6px; top:16px; width:24px; height:24px; border-radius:50%; border:3px solid #fff; border-right-color:transparent; border-bottom-color:transparent; animation:dmGrip 1.2s linear infinite; }
@keyframes dmSw { from { transform:rotate(-14deg) translateX(-6px); } to { transform:rotate(14deg) translateX(6px); } }
@keyframes dmGrip { from { transform:rotate(0); opacity:1; } to { transform:rotate(360deg); opacity:.3; } }
#rd .d-flick .me { right:auto; left:8px; top:auto; bottom:10px; animation:dmFly 2s cubic-bezier(.3,0,.3,1) infinite; }
#rd .d-flick .ar { left:10px; bottom:14px; width:42px; height:5px; border-radius:3px; background:#ffd23c; box-shadow:0 0 0 2px #14122a; transform-origin:left; transform:rotate(-42deg); animation:dmArrow 2s infinite; }
@keyframes dmArrow { 0% { transform:rotate(-42deg) scaleX(0); } 30%,45% { transform:rotate(-42deg) scaleX(1); } 55%,100% { transform:rotate(-42deg) scaleX(0); opacity:0; } }
@keyframes dmFly { 0%,40% { transform:none; } 70%,85% { transform:translate(28px,-28px); } 100% { transform:none; opacity:0; } }
#rd .d-tap .me { right:23px; top:17px; animation:dmPop 1.6s infinite; }
#rd .d-tap .rp { left:13px; top:13px; width:32px; height:32px; border-radius:50%; box-shadow:0 0 0 3px #ffd23c, 0 0 0 5px #14122a; animation:dmRip 1.6s infinite; }
@keyframes dmPop { 0%,20% { transform:none; } 30% { transform:translateY(-10px) scale(1.15); } 50%,100% { transform:none; } }
@keyframes dmRip { 0%,18% { transform:scale(.2); opacity:0; } 24% { opacity:1; } 60%,100% { transform:scale(1.2); opacity:0; } }
#rd .dm .bob { left:12px; top:12px; width:34px; height:34px; animation:dmBob 1.4s ease-in-out infinite alternate; } @keyframes dmBob { to { transform:translateY(-4px) scale(1.06); } }
#rd .cele { position:absolute; inset:0; pointer-events:none; overflow:hidden; opacity:0; }
#rd .cele.on { opacity:1; transition:opacity .3s; }
#rd .cele .ry { position:absolute; left:50%; top:30%; width:240vmax; height:240vmax; margin:-120vmax 0 0 -120vmax; background:repeating-conic-gradient(from 0deg, rgba(255,214,90,.34) 0 7deg, rgba(255,214,90,0) 7deg 18deg); -webkit-mask:radial-gradient(circle, #000 0, #000 18%, transparent 52%); mask:radial-gradient(circle, #000 0, #000 18%, transparent 52%); animation:rdRays 22s linear infinite; }
#rd .cele .gl { position:absolute; left:50%; top:30%; width:120vmin; height:120vmin; margin:-60vmin 0 0 -60vmin; background:radial-gradient(circle, rgba(255,236,160,.55), rgba(255,200,80,0) 60%); }
#rd .cele.on .ry, #rd .cele.on .gl { animation:rdRays 22s linear infinite, rdRayIn .6s cubic-bezier(.2,1.3,.4,1) backwards; }
@keyframes rdRays { to { transform:rotate(360deg); } }
@keyframes rdRayIn { from { transform:scale(.2); opacity:0; } }
#rd .cele .cf { perspective:600px; }
#rd .cele .cf i { position:absolute; top:-20px; border-radius:2px; background-image:linear-gradient(135deg,rgba(255,255,255,.45),rgba(255,255,255,0) 50%,rgba(0,0,0,.18)); animation:rdFall 3s cubic-bezier(.3,.6,.6,1) backwards; }
@keyframes rdFall { from { transform:translate(0,0) rotate(0) rotateX(0); opacity:1; } 85% { opacity:1; } to { transform:translate(var(--sx),105vh) rotate(var(--r)) rotateX(var(--fx)); opacity:0; } }
#rd .over.win .stars { gap:2px; margin:6px 0 6px; }
#rd .over.win .stars b { font-size:58px; color:#e6dcc6; -webkit-text-stroke:3px #c9bea6; paint-order:stroke; }
#rd .over.win .stars b:nth-child(2) { font-size:70px; transform:translateY(-8px); }
#rd .over.win .stars b.y { color:#ffc21c; -webkit-text-stroke:4px #14122a; text-shadow:0 0 18px rgba(255,200,40,.8); animation:rdStar2 .5s cubic-bezier(.2,1.7,.4,1) backwards; }
#rd .over.win .stars b.y:nth-child(1) { animation-delay:.45s; } #rd .over.win .stars b.y:nth-child(2) { animation-delay:.77s; } #rd .over.win .stars b.y:nth-child(3) { animation-delay:1.09s; }
@keyframes rdStar2 { from { transform:scale(3.2) rotate(-60deg); opacity:0; } 70% { opacity:1; } }
#rd .over.win .stars b.y:nth-child(2) { animation-name:rdStar2m; } @keyframes rdStar2m { from { transform:translateY(-8px) scale(3.2) rotate(-60deg); opacity:0; } to { transform:translateY(-8px); } }
#rd .rw { position:absolute; inset:0; z-index:8; display:flex; flex-direction:column; align-items:center; justify-content:center; background:rgba(14,12,30,.78); animation:rdRwIn .25s ease-out; pointer-events:auto; overflow:hidden; }
#rd .rw.out { opacity:0; transition:opacity .25s; }
@keyframes rdRwIn { from { opacity:0; } }
#rd .rw .ry { position:absolute; left:50%; top:44%; width:200vmax; height:200vmax; margin:-100vmax 0 0 -100vmax; background:repeating-conic-gradient(rgba(255,214,90,.3) 0 8deg, rgba(255,214,90,0) 8deg 20deg); -webkit-mask:radial-gradient(circle, #000 0, transparent 40%); mask:radial-gradient(circle, #000 0, transparent 40%); animation:rdRays 16s linear infinite; }
#rd .rw .it { position:relative; width:150px; height:150px; animation:rdRwPop .7s .1s cubic-bezier(.2,1.6,.4,1) backwards, rdRwBob 1.6s .8s ease-in-out infinite alternate; filter:drop-shadow(0 8px 0 rgba(0,0,0,.35)) drop-shadow(0 0 24px rgba(255,210,60,.7)); }
#rd .rw .it svg { width:100%; height:100%; }
@keyframes rdRwPop { from { transform:scale(0) rotate(-30deg); } }
@keyframes rdRwBob { to { transform:translateY(-8px) rotate(4deg); } }
#rd .rw b { position:relative; margin-top:18px; font:400 34px/1 var(--slab); color:#ffd23c; -webkit-text-stroke:6px #14122a; paint-order:stroke; transform:rotate(-3deg); animation:rdRwPop .5s .35s cubic-bezier(.2,1.6,.4,1) backwards; text-align:center; }
#rd .rw small { position:relative; margin-top:10px; font:900 13px/1 'Nunito',system-ui,sans-serif; letter-spacing:.16em; color:#fbf8f0; opacity:.85; animation:rdRwIn .4s .6s backwards; }
#rd .rw em { position:absolute; bottom:calc(40px + env(safe-area-inset-bottom)); font:900 12px/1 'Nunito',system-ui,sans-serif; letter-spacing:.2em; color:#fbf8f0; font-style:normal; opacity:.6; animation:rdPulse .8s ease-in-out infinite alternate; }
#rd .rw s { position:absolute; left:50%; top:44%; width:16px; height:16px; margin:-8px; background:#ffe14a; clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%); animation:rdSpk 1.2s ease-out infinite; transform:rotate(var(--a)) translateY(-95px); }
@keyframes rdSpk { 0% { transform:rotate(var(--a)) translateY(-70px) scale(0); opacity:1; } 60% { transform:rotate(var(--a)) translateY(-118px) scale(1.2); opacity:1; } 100% { transform:rotate(var(--a)) translateY(-130px) scale(0); opacity:0; } }
#rd .hud .lives { display:flex; align-items:flex-end; gap:1px; }
#rd .hud .pl, #rd .hud .pl.sp { width:22px; height:28px; background:none; border:0; border-radius:0; box-shadow:none; margin:0; top:0; filter:drop-shadow(0 2px 0 rgba(0,0,0,.35)); }
#rd .hud .pl::after { display:none; } #rd .hud .pl svg { width:100%; height:100%; display:block; }
#rd .hud .pl.sp { width:19px; height:24px; }
#rd .hud .pl.gone { opacity:.25; filter:grayscale(1); }
#rd .hud .pl.in { animation:rdSpIn .6s var(--d,.5s) cubic-bezier(.2,1.6,.4,1) backwards; }
#rd .hud .pl.in::before { content:''; position:absolute; left:50%; top:50%; width:44px; height:44px; margin:-22px; border-radius:50%; background:radial-gradient(circle, rgba(255,230,120,.95), rgba(255,210,60,0) 65%); animation:rdSpGlow 1.1s var(--d,.5s) ease-out backwards; opacity:0; pointer-events:none; }
#rd .hud .pl { position:relative; }
@keyframes rdSpIn { from { transform:translate(60px,30px) scale(2.6) rotate(30deg); opacity:0; } 60% { opacity:1; } }
@keyframes rdSpGlow { 0% { opacity:0; transform:scale(.3); } 40% { opacity:1; transform:scale(1.3); } 100% { opacity:0; transform:scale(1.6); } }
#rd .hud .pm { font:400 16px/1 var(--slab); font-style:normal; color:#ffd23c; -webkit-text-stroke:3px #14122a; paint-order:stroke; margin-left:3px; }
#rd .flysp { position:absolute; width:26px; height:32px; margin:-16px 0 0 -13px; z-index:6; pointer-events:none; transition:left .6s cubic-bezier(.4,0,.6,1), top .6s cubic-bezier(.6,-.4,.7,1), transform .6s; filter:drop-shadow(0 0 10px rgba(255,220,90,.9)); }
#rd .flysp.go { transform:scale(2.2) rotate(360deg); } #rd .flysp svg { width:100%; height:100%; }
#rd .flysp.pop { transform:scale(3.4); opacity:0; transition:transform .35s ease-out, opacity .35s; }
#rd .map .cld { position:absolute; width:120px; height:46px; margin:-23px 0 0 -60px; transform:scale(var(--k,1)); pointer-events:none; z-index:1; border-radius:30px; background:radial-gradient(ellipse at 50% 30%, #ffffff, #eef1f6 60%, #d5dbe6); box-shadow:0 6px 10px rgba(40,50,80,.22); filter:blur(.7px); opacity:.96; animation:rdCld 7s ease-in-out infinite alternate; }
#rd .map .cld::before, #rd .map .cld::after { content:''; position:absolute; border-radius:50%; background:radial-gradient(circle at 45% 35%, #ffffff, #eef1f6 62%, #dde2eb); }
#rd .map .cld::before { left:16px; top:-24px; width:52px; height:52px; } #rd .map .cld::after { left:54px; top:-34px; width:46px; height:46px; }
@keyframes rdCld { from { transform:translateX(-6px) scale(var(--k,1)); } to { transform:translateX(6px) scale(var(--k,1)); } }
#rd .map .pin { z-index:2; }
#rd .wedge { position:absolute; inset:0; pointer-events:none; opacity:0; transition:opacity .3s; }
#rd .wedge.r { background:radial-gradient(125% 72% at 100% 100%, rgba(255,24,24,.92), rgba(255,40,30,.45) 40%, rgba(255,60,40,0) 72%); }
#rd .wedge.l { background:radial-gradient(125% 72% at 0% 100%, rgba(255,24,24,.92), rgba(255,40,30,.45) 40%, rgba(255,60,40,0) 72%); }
#rd .wedge.pre { animation:rdWpre .55s ease-in-out infinite alternate; }
#rd .wedge.go { animation:rdWgo .14s ease-in-out infinite alternate; }
@keyframes rdWpre { from { opacity:.15; } to { opacity:.85; } }   /* Luke 2026-12-13: bigger, redder, stronger (the clay street ate the old glow) */
@keyframes rdWgo { from { opacity:.6; } to { opacity:1; } }
#rd .pw.near { animation:rdPwNear .5s ease-in-out infinite; }
@keyframes rdPwNear { 0%,100% { transform:rotate(0) scale(1); } 20% { transform:rotate(-9deg) scale(1.05); } 40% { transform:rotate(8deg) scale(1.05); } 60% { transform:rotate(-5deg); } 80% { transform:rotate(3deg); } }
#rd .pw.rdy::after { content:''; position:absolute; inset:-6px; border-radius:50%; box-shadow:0 0 0 6px #ffd23c; animation:rdPwRing .8s ease-out 3 both; pointer-events:none; }
@keyframes rdPwRing { from { transform:scale(1); opacity:1; } to { transform:scale(2.4); opacity:0; } }
#rd .pw.rdy span { animation:rdPwPop .5s cubic-bezier(.2,1.8,.4,1); }
@keyframes rdPwPop { from { transform:scale(.4); } }
#rd .hud .joe { display:none; position:absolute; left:2px; top:58px; width:40px; height:40px; border-radius:50%; background:conic-gradient(#ffd23c var(--f,360deg), rgba(20,18,42,.5) 0); box-shadow:0 0 0 2.5px #14122a, 0 3px 0 2px rgba(0,0,0,.3); }
#rd .hud .joe.on { display:inline-block; animation:rdSpIn .5s cubic-bezier(.2,1.6,.4,1); }
#rd .hud .joe i { position:absolute; inset:4px; border-radius:50%; background:#2a2745 center/130% no-repeat; box-shadow:inset 0 0 0 2px #14122a; }
#rd .hud .joe b { position:absolute; right:-8px; bottom:-6px; font:400 15px/1 var(--slab); color:#ffd23c; -webkit-text-stroke:3px #14122a; paint-order:stroke; }
#rd .hud .joe.low { animation:rdPwNear .35s ease-in-out infinite; }
#rd .hud .joe.low b { color:#ff6a4a; }
#rd .jar3 { display:block; width:100%; height:100%; overflow:visible; }
#rd .jar3 .js { transform-box:fill-box; transform-origin:center; animation:rdJs 1.5s ease-in-out infinite alternate; }
#rd .jar3 .bb { animation:rdBub 2.6s ease-in infinite; } #rd .jar3 .b2 { animation-delay:.9s; animation-duration:3.1s; } #rd .jar3 .b3 { animation-delay:1.7s; animation-duration:2.2s; }
@keyframes rdJs { from { transform:scaleY(.75); } to { transform:scaleY(1.25); } }
@keyframes rdBub { 0% { transform:translate(0,0); opacity:0; } 15% { opacity:1; } 80% { opacity:.8; } 100% { transform:translate(1.5px,-26px); opacity:0; } }
#rd .hud .jar .gl { width:36px; height:43px; border:0; border-radius:0; background:none; box-shadow:none; overflow:visible; margin-top:2px; filter:drop-shadow(0 3px 0 rgba(0,0,0,.25)); }
#rd .hud .jar .gl::before { display:none; }
#rd .bigjar .gl { width:46px; height:55px; border:0; border-radius:0; background:none; overflow:visible; }
#rd .bigjar.spill .gl { transform:none; } #rd .bigjar.spill .gl .jar3 { transform:rotate(-72deg); transform-origin:50% 60%; }
#rd .bigjar .gl .pud { position:absolute; left:-52%; bottom:-22%; width:74%; height:62%; background:url(plunge/goo2.png) center/contain no-repeat; transform-origin:80% 60%; animation:rdPud .9s .35s cubic-bezier(.2,1.4,.4,1) backwards; }
@keyframes rdPud { from { transform:scale(0); } }
#rd .map .ms .bigjar .gl { width:32px; height:38px; }
#rd .mj .jar3 { width:26px; height:31px; display:inline-block; vertical-align:middle; }
`;
const CSS7 = `
#rd .hud .esc { position:absolute; left:0; top:44px; display:none; align-items:center; gap:4px; background:#c8352f; border:2px solid #fff; border-radius:10px; padding:2px 7px 2px 5px; -webkit-text-stroke:0; color:#fff; box-shadow:0 2px 0 rgba(0,0,0,.35); }
#rd .hud .esc.on { display:inline-flex; }
#rd .hud .esc b { font:400 20px/1 var(--slab); -webkit-text-stroke:0; }
#rd .hud .esc small { font:800 8px/1 'Nunito',system-ui,sans-serif; letter-spacing:.06em; -webkit-text-stroke:0; }
#rd .hud .esc.bump { animation:rdWf .5s cubic-bezier(.2,1.8,.4,1); }
#rd .over .sweep { margin:8px auto 2px; padding:6px 12px; border-radius:12px; background:#fbe9e7; border:2px solid #c8352f; color:#14122a; text-align:center; max-width:280px; }
#rd .over .sweep b { display:block; font:400 22px/1.05 var(--slab); color:#c8352f; }
#rd .over .sweep span { display:block; font:800 11px/1.3 'Nunito',system-ui,sans-serif; letter-spacing:.05em; }
#rd .over .sweep.y { background:#fff6cf; border-color:#2f8a4f; } #rd .over .sweep.y b { color:#2f8a4f; }
#rd .over .sweep.dly { background:#e8f1fb; border-color:#2b6cb0; animation:rdDly .5s .6s cubic-bezier(.2,1.8,.4,1) both; } #rd .over .sweep.dly b { color:#2b6cb0; font-size:19px; }
@keyframes rdDly { from { transform:scale(.4); opacity:0; } }
#rd .map .ms .dy { flex-direction:column; gap:0; white-space:nowrap; font:400 15px/1 var(--slab); color:#2b6cb0; } #rd .map .ms .dy small { font:800 9px/1.1 'Nunito',system-ui,sans-serif; letter-spacing:.04em; color:#7a6a5a; white-space:nowrap; }
#rd .hud .bar .wf { position:absolute; top:50%; width:20px; height:20px; margin:-12px 0 0 -12px; border-radius:50%; background:#14122a; border:2px solid #fff; z-index:2; box-shadow:0 2px 0 rgba(0,0,0,.35); }
#rd .hud .bar .wf i { position:absolute; left:7px; top:3px; width:2px; height:12px; background:#fff; }
#rd .hud .bar .wf i::after { content:''; position:absolute; left:2px; top:0; border-left:8px solid #c8352f; border-top:4px solid transparent; border-bottom:4px solid transparent; }
#rd .hud .bar .wf.got { background:#ffd23c; border-color:#fff; }
#rd .hud .bar .wf.got i { background:#14122a; }
#rd .hud .bar .wf.pop { animation:rdWf .7s cubic-bezier(.2,1.8,.4,1); }
@keyframes rdWf { 0% { transform:scale(1); } 30% { transform:scale(1.9) rotate(-12deg); box-shadow:0 0 18px 6px rgba(255,210,60,.9); } 100% { transform:scale(1); } }
/* ---- game feel pass (2026-12-12): points, streak badge, shouts, colour blast, FEVER, power plunge wind-up, the curve, the lose card */
#rd .pts { position:absolute; right:12px; top:calc(122px + env(safe-area-inset-top)); display:flex; flex-direction:column; align-items:flex-end; gap:3px; gap:6px; pointer-events:none; opacity:0; transition:opacity .2s; white-space:nowrap; }
#rd .pts.on { opacity:1; }
#rd .pts b { font:400 24px/1 var(--slab); color:#fff; -webkit-text-stroke:4px #14122a; paint-order:stroke; text-shadow:0 3px 0 rgba(0,0,0,.35); }
#rd .pts small { font:900 11px/1 'Nunito',system-ui,sans-serif; letter-spacing:.06em; color:#fff; background:rgba(20,18,42,.6); border-radius:7px; padding:3px 6px 2px; }
#rd .pts small.y { background:#ffc21c; color:#14122a; }
#rd .pts.bump b { animation:gfBump .22s ease-out; display:inline-block; }
@keyframes gfBump { from { transform:scale(1.35); } to { transform:none; } }
#rd .chain { display:flex !important; position:absolute; left:10px; right:auto; top:calc(120px + env(safe-area-inset-top)); transform:translateX(-14px) rotate(-3deg); align-items:center; gap:7px; background:rgba(20,18,42,.82); border:3px solid #14122a; border-radius:14px; padding:4px 10px 5px 8px; box-shadow:0 4px 0 rgba(0,0,0,.3); opacity:0; transition:opacity .2s, transform .2s; -webkit-text-stroke:0; font:inherit; color:#fff; pointer-events:none; }
#rd .chain.on { opacity:1; transform:rotate(-3deg); animation:none; }
#rd .chain { gap:10px; }
#rd .chain b { font:400 30px/1 var(--slab); color:#fff; -webkit-text-stroke:3px #14122a; paint-order:stroke; min-width:44px; text-align:center; }
#rd .chain[data-t="2"] b { color:#ffd23c; } #rd .chain[data-t="3"] b { color:#ff8a1f; } #rd .chain[data-t="4"] b { color:#ff4fb0; }
#rd .chain span { display:flex; flex-direction:column; gap:3px; }
#rd .chain small { font:900 10px/1 'Nunito',system-ui,sans-serif; letter-spacing:.08em; color:#fff; white-space:nowrap; }
#rd .chain u { display:block; width:70px; height:7px; border-radius:4px; background:rgba(255,255,255,.18); overflow:hidden; }
#rd .chain u i { display:block; height:100%; background:linear-gradient(90deg,#ffd23c,#ff8a1f,#ff4fb0); border-radius:4px; transition:width .15s; }
#rd .chain em { display:flex; gap:3px; }
#rd .chain em i { width:10px; height:10px; border-radius:50%; border:2px solid var(--c); background:transparent; }
#rd .chain em i.y { background:var(--c); box-shadow:0 0 6px var(--c); }
#rd .chain.bump b { animation:gfBump .2s ease-out; }
#rd .chain.fv { background:linear-gradient(120deg,#ff4fb0,#ff8a1f,#ffd23c,#7cc23a,#3f8fd9,#a35cf0); background-size:300% 100%; animation:gfFev 1s linear infinite; }
#rd .chain.fv b { color:#fff; }
#rd .chain.fv u i { background:#fff; }
#rd .chain.brk { animation:gfBrk .5s ease-out; }
@keyframes gfFev { to { background-position:300% 0; } }
@keyframes gfBrk { 0% { opacity:1; transform:rotate(-3deg); filter:none; } 30% { opacity:1; transform:rotate(-9deg) translateY(6px); filter:grayscale(1) brightness(.7); } 100% { opacity:0; transform:rotate(-14deg) translateY(30px); filter:grayscale(1); } }
#rd .pops span.pt { font-size:24px; color:#fff; -webkit-text-stroke:4px #14122a; }
#rd .pops span.pt.t2 { color:#ffd23c; font-size:27px; } #rd .pops span.pt.t3 { color:#ff8a1f; font-size:30px; } #rd .pops span.pt.t4 { color:#ff4fb0; font-size:33px; }
#rd .pops span.pt.fv { color:#fff; text-shadow:0 0 12px #ff4fb0, 0 0 22px #ffd23c; }
#rd .shout { position:absolute; left:50%; top:36%; transform:translate(-50%,-50%); font:400 clamp(40px,13vw,60px)/1 var(--slab); -webkit-text-stroke:6px #14122a; paint-order:stroke; text-shadow:0 6px 0 rgba(0,0,0,.35); white-space:nowrap; pointer-events:none; animation:gfShout 1.05s cubic-bezier(.2,1.4,.4,1) forwards; z-index:3; }
#rd .shout.cb { font-size:clamp(34px,11vw,50px); }
#rd .shout.fv { color:#fff !important; text-shadow:0 0 18px #ff4fb0, 0 0 34px #ffd23c, 0 6px 0 rgba(0,0,0,.35); font-size:clamp(56px,18vw,84px); }
#rd .shout.zp { color:#e8fbff !important; -webkit-text-stroke:6px #102a4a; text-shadow:0 0 16px #4fd8ff, 0 0 34px #7a6bff, 0 6px 0 rgba(0,0,0,.35); font-size:clamp(56px,18vw,84px); }
#rd .shout.ft { top:30%; font-size:clamp(44px,14vw,64px); }
@keyframes gfShout { 0% { transform:translate(-50%,-50%) scale(2.6) rotate(-8deg); opacity:0; } 14% { transform:translate(-50%,-50%) scale(.92) rotate(-4deg); opacity:1; } 24% { transform:translate(-50%,-50%) scale(1.05) rotate(-4deg); } 32%,78% { transform:translate(-50%,-50%) scale(1) rotate(-4deg); opacity:1; } 100% { transform:translate(-50%,-62%) scale(.9) rotate(-4deg); opacity:0; } }
#rd .fevg { position:absolute; inset:0; pointer-events:none; opacity:0; transition:opacity .3s; box-shadow:inset 0 0 26px 8px rgba(255,79,176,.6), inset 0 0 60px 16px rgba(255,210,60,.28); animation:gfFevG .5s ease-in-out infinite alternate; }
#rd.fever .fevg { opacity:1; }
#rd .zapg { position:absolute; inset:0; pointer-events:none; opacity:0; transition:opacity .25s; box-shadow:inset 0 0 28px 9px rgba(80,220,255,.65), inset 0 0 70px 18px rgba(150,120,255,.3); animation:rdZapG .09s steps(2) infinite; }
#rd.zap .zapg { opacity:1; }
@keyframes rdZapG { from { filter:brightness(1); } to { filter:brightness(1.5); } }
#rd .zapb { position:absolute; left:50%; top:calc(76px + env(safe-area-inset-top)); transform:translateX(-50%) scale(.6); opacity:0; pointer-events:none; display:flex; flex-direction:column; align-items:center; gap:4px; transition:opacity .2s, transform .25s cubic-bezier(.3,1.6,.5,1); }
#rd .zapb.on { opacity:1; transform:translateX(-50%) scale(1); }
#rd .zapb b { font:400 30px/1 var(--slab); color:#e8fbff; -webkit-text-stroke:4px #102a4a; paint-order:stroke; text-shadow:0 0 12px #4fd8ff, 0 0 26px #7a6bff; letter-spacing:1px; animation:rdZapT .12s steps(2) infinite; }
@keyframes rdZapT { from { transform:translate(0,0); } to { transform:translate(1px,-1px); } }
#rd .zapb u { display:block; width:150px; height:12px; border-radius:8px; background:rgba(16,42,74,.85); border:3px solid #102a4a; overflow:hidden; }
#rd .zapb u i { display:block; height:100%; width:100%; background:linear-gradient(90deg,#7a6bff,#4fd8ff,#fff); box-shadow:0 0 10px #4fd8ff; }
#rd .zpb { position:absolute; right:12px; bottom:calc(var(--dash, 120px) + 104px); width:80px; height:80px; padding:0; border:0; border-radius:50%; background:#5fe8ff; box-shadow:0 0 0 3px #102a4a, 0 5px 0 3px rgba(0,0,0,.35), 0 0 22px 4px rgba(80,220,255,.7); opacity:0; transform:scale(.4) rotate(-30deg); transition:opacity .2s, transform .35s cubic-bezier(.3,1.7,.5,1); pointer-events:none; -webkit-tap-highlight-color:transparent; }
#rd .zpb.on { opacity:1; transform:none; pointer-events:auto; animation:rdZpb .45s ease-in-out infinite alternate; }
#rd .zpb.on:active { transform:scale(.9); animation:none; }
#rd .zpb span { position:absolute; inset:7px; border-radius:50%; background:radial-gradient(circle at 50% 35%, #e8fbff, #39b8ff 55%, #5a4bff); box-shadow:inset 0 0 0 3px #102a4a; display:flex; align-items:center; justify-content:center; }
#rd .zpb span svg { width:50px; height:50px; filter:drop-shadow(0 0 6px #fff); animation:rdZapT .1s steps(2) infinite; }
#rd .zpb b { position:absolute; left:50%; bottom:-9px; transform:translateX(-50%) rotate(-3deg); font:400 13px/1 var(--slab); letter-spacing:.08em; color:#e8fbff; background:#2f7dff; border:2.5px solid #102a4a; border-radius:7px; padding:3px 7px 2px; }
#rd .zpb.end { animation:rdZpbEnd .2s steps(2) infinite; }
@keyframes rdZpb { from { box-shadow:0 0 0 3px #102a4a, 0 5px 0 3px rgba(0,0,0,.35), 0 0 14px 2px rgba(80,220,255,.5); } to { box-shadow:0 0 0 3px #102a4a, 0 5px 0 3px rgba(0,0,0,.35), 0 0 30px 9px rgba(80,220,255,.95); } }
@keyframes rdZpbEnd { 50% { opacity:.45; } }
/* the squeegee button (Luke 2026-12-14): picked up = yours till you tap it. Rounded square so it reads apart from the round ZAP */
#rd .sqb { position:absolute; right:13px; bottom:calc(var(--dash, 120px) + 104px); width:78px; height:78px; padding:0; border:0; border-radius:24px; background:#9fd4ff; box-shadow:0 0 0 3px #0e2350, 0 5px 0 3px rgba(0,0,0,.35), 0 0 20px 3px rgba(90,170,255,.7); opacity:0; transform:scale(.4) rotate(30deg); transition:opacity .2s, transform .35s cubic-bezier(.3,1.7,.5,1), bottom .25s; pointer-events:none; -webkit-tap-highlight-color:transparent; touch-action:none; z-index:6; }
#rd .zpb.on ~ .sqb { bottom:calc(var(--dash, 120px) + 196px); }
#rd .sqb.on { opacity:1; transform:none; pointer-events:auto; animation:rdSqb .55s ease-in-out infinite alternate; }
#rd .sqb.on:active { transform:scale(.9); animation:none; }
#rd .sqb span { position:absolute; inset:7px; border-radius:18px; background:radial-gradient(circle at 50% 30%, #f4fbff, #5aa8ff 55%, #2152d6); box-shadow:inset 0 0 0 3px #0e2350; display:flex; align-items:center; justify-content:center; overflow:hidden; }
#rd .sqb span::after { content:''; position:absolute; left:-60%; top:0; width:40%; height:100%; background:linear-gradient(90deg, transparent, rgba(255,255,255,.75), transparent); transform:skewX(-20deg); animation:rdSqShine 1.6s ease-in-out infinite; }
#rd .sqb span svg { width:50px; height:50px; filter:drop-shadow(0 2px 0 rgba(14,35,80,.4)); animation:rdSqWig 1.6s ease-in-out infinite; }
#rd .sqb b { position:absolute; left:50%; bottom:-9px; transform:translateX(-50%) rotate(-3deg); font:400 13px/1 var(--slab); letter-spacing:.08em; color:#fff; background:#2152d6; border:2.5px solid #0e2350; border-radius:7px; padding:3px 7px 2px; }
@keyframes rdSqb { from { box-shadow:0 0 0 3px #0e2350, 0 5px 0 3px rgba(0,0,0,.35), 0 0 12px 2px rgba(90,170,255,.5); } to { box-shadow:0 0 0 3px #0e2350, 0 5px 0 3px rgba(0,0,0,.35), 0 0 28px 8px rgba(120,190,255,.95); } }
@keyframes rdSqShine { 0%, 45% { left:-60%; } 75%, 100% { left:120%; } }
@keyframes rdSqWig { 0%, 60%, 100% { transform:none; } 70% { transform:translateX(-4px) rotate(-6deg); } 85% { transform:translateX(4px) rotate(6deg); } }
#rd .shout.sw { color:#fff !important; -webkit-text-stroke:6px #0e2350; text-shadow:0 0 16px #5aa8ff, 0 6px 0 rgba(0,0,0,.35); font-size:clamp(52px,17vw,80px); }
#rd .joeg { position:absolute; inset:0; pointer-events:none; opacity:0; transition:opacity .3s; box-shadow:inset 0 0 34px 12px rgba(255,170,50,.7), inset 0 0 90px 30px rgba(140,70,20,.35); animation:rdJoeG .11s steps(2) infinite; z-index:5; }
#rd.joe .joeg { opacity:1; }
@keyframes rdJoeG { from { transform:translate(0,0); } to { transform:translate(2px,-1px); } }
#rd .joecup { position:absolute; left:calc(50% - min(30vw,140px)); top:calc(36% - min(30vw,140px)); width:min(60vw,280px); height:min(60vw,280px); background-size:contain; background-repeat:no-repeat; pointer-events:none; z-index:7; filter:drop-shadow(0 8px 0 rgba(0,0,0,.35)); animation:rdJoeCup .75s cubic-bezier(.3,1.4,.5,1) forwards; }
@keyframes rdJoeCup { 0% { transform:scale(.2) rotate(20deg); opacity:0; } 25% { transform:scale(1.15) rotate(-6deg); opacity:1; } 55% { transform:scale(1) rotate(-38deg) translate(-6%,-6%); opacity:1; } 80% { transform:scale(1.05) rotate(-70deg) translate(-8%,-10%); opacity:1; } 100% { transform:scale(.1) rotate(-90deg) translate(0,60%); opacity:0; } }
#rd .shout.cf { color:#fff3d6 !important; -webkit-text-stroke:6px #3b1d0c; paint-order:stroke; text-shadow:0 0 16px #ffb62a, 0 0 34px #ff7a1a, 0 6px 0 rgba(0,0,0,.35); font-size:clamp(56px,18vw,86px); }
#rd .shout.cf.sm { top:62%; font-size:clamp(40px,12vw,58px); }
#rd .zapb.end b { animation:rdZapEnd .25s steps(2) infinite; }
@keyframes rdZapEnd { 50% { opacity:.25; } }
@keyframes gfFevG { from { filter:hue-rotate(0deg); } to { filter:hue-rotate(70deg); } }
#rd .pwo { position:absolute; inset:0; pointer-events:none; opacity:0; display:grid; place-items:center; }
#rd .pwo i { position:absolute; inset:-20%; background:repeating-conic-gradient(from 0deg, rgba(255,255,255,.0) 0deg 7deg, rgba(255,246,200,.35) 7deg 9deg), radial-gradient(circle at 50% 50%, rgba(20,18,42,0) 18%, rgba(20,18,42,.72) 70%); }
#rd .pwo b { position:relative; top:-22%; font:400 clamp(44px,14vw,66px)/.95 var(--slab); color:#ffd23c; -webkit-text-stroke:6px #14122a; paint-order:stroke; text-align:center; text-shadow:0 6px 0 rgba(0,0,0,.4), 0 0 30px rgba(255,200,40,.8); transform:rotate(-5deg); }
#rd .pwo.on { opacity:1; transition:opacity .08s; }
#rd .pwo.on i { animation:gfSpin 3s linear infinite; }
#rd .pwo.on b { animation:gfPwT .55s cubic-bezier(.2,1.5,.4,1) both; }
#rd .pwo.go { opacity:0; transition:opacity .12s; }
@keyframes gfSpin { to { transform:rotate(30deg) scale(1.05); } }
@keyframes gfPwT { from { transform:rotate(-5deg) scale(3); opacity:0; } to { transform:rotate(-5deg) scale(1); opacity:1; } }
#rd .warn .hold { width:46px; height:46px; flex:none; border-radius:50%; background:radial-gradient(circle,#fff 0 30%, transparent 32%); border:4px solid #14122a; box-shadow:0 0 0 4px #fff inset; animation:gfHold .6s ease-in-out infinite alternate; }
@keyframes gfHold { from { transform:scale(1); background-color:rgba(255,255,255,.0); } to { transform:scale(.82); background-color:rgba(127,224,255,.9); } }
/* the lose card plays in order: title + replay, a beat, the line, Dad's answer, then what got you and try again */
#rd .over .ft, #rd .over .rp { display:none; }
#rd .over.lose { display:flex; flex-direction:column; align-items:center; top:calc(196px + env(safe-area-inset-top)); padding-top:10px; }
#rd .over.lose .ft { display:block; order:0; font:400 clamp(46px,15vw,62px)/1 var(--slab); color:#e8362c; -webkit-text-stroke:5px #231a1a; paint-order:stroke; text-shadow:0 5px 0 rgba(0,0,0,.25); white-space:nowrap; margin:2px 0 2px; }
#rd .over.lose .ft span { display:inline-block; }
#rd .over.lose.on .ft span { animation:gfLetter .42s cubic-bezier(.2,1.6,.4,1) calc(.05s + var(--i) * .04s) both; }
@keyframes gfLetter { from { transform:translateY(-60px) scale(2) rotate(-14deg); opacity:0; } to { transform:none; opacity:1; } }
#rd .over.lose .rp { display:block; position:absolute; left:50%; top:-150px; width:132px; margin-left:-66px; background:#fff; padding:7px 7px 6px; box-shadow:0 6px 18px rgba(0,0,0,.4); transform:rotate(-5deg); }
#rd .over.lose.on .rp { animation:gfRp .45s cubic-bezier(.2,1.3,.4,1) both; }
#rd .over.lose .rp img { display:block; width:118px; height:118px; object-fit:cover; background:#556; }
#rd .over.lose .rp small { display:block; font:900 10px/1.2 'Nunito',system-ui,sans-serif; color:#c8352f; letter-spacing:.14em; margin-top:4px; text-align:center; }
#rd .over.lose .rp::after { content:'●'; position:absolute; left:12px; top:11px; color:#ff2a1a; font-size:12px; animation:rdPulse .5s ease-in-out infinite alternate; }
@keyframes gfRp { from { transform:translateY(-40px) rotate(-25deg) scale(.6); opacity:0; } to { transform:rotate(-5deg); opacity:1; } }
#rd .over.lose .q { order:5; width:100%; border-top:2px dashed #d9cfbd; margin-top:10px; padding-top:4px; }   /* the line sits at the bottom of the card (Luke 2026-12-13) */
#rd .over.lose .k { order:2; margin-top:6px; width:100%; }
#rd .over.lose .n { order:3; } #rd .over.lose .b { order:4; } #rd .over.lose .t { order:6; }
/* Luke 2026-12-13: no staggered reveal, the whole card is there at once; only the title letters and the replay move, in place */
@keyframes gfIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:none; } }
#rd .over.lose.all, #rd .over.lose.all * { animation-delay:0s !important; }
/* THE BIG GREEN GO (Luke 2026-12-13, after his nephews played): one word, there straight away, a tap anywhere does the same. Lines still play for whoever waits */
#rd .over .t { display:none !important; }
${goCss('#rd .gobig', 'absolute')}
${HOWTO_CSS}
/* Luke 2026-12-23: he missed the progress bar on the first Driveway, so the top bar stays on in the first minute too (the hook had hidden it) */
#rd.hk1 .score, #rd.hk1 .pts, #rd.hk1 .goal, #rd.hk1 .pw, #rd.hk1 .mus, #rd.hk1 .chain { display:none !important; }
${BUGCARD_CSS}
${BELLY_CSS}
${WHO_CSS}
#rd.go-up .hint { bottom:calc(min(44vw,184px) + 30px + env(safe-area-inset-bottom)); }
/* with GO up, the stop's new things sit in one row of picture tiles over it (fewer words, Dad stays in view) */
#rd.go-up .hint .nu, #rd.go-up .hint .goals { flex-direction:row; flex-wrap:wrap; justify-content:center; width:min(94vw,380px); gap:8px; }
#rd.go-up .hint .nu small { flex-basis:100%; }
#rd.go-up .hint .chip { flex-direction:column; gap:4px; padding:6px 6px 5px; width:104px; box-sizing:border-box; text-align:center; }
#rd.go-up .hint .chip span { font-size:0; } #rd.go-up .hint .chip b { font-size:15px; margin:0; }
#rd.go-up .hint .goals > div { flex:1 1 0; min-width:0; flex-direction:column; text-align:center; font-size:11px; padding:6px 4px; }
#rd.go-up .over.lose { top:calc(150px + env(safe-area-inset-top)); }
#rd.go-up .map { padding-bottom:calc(214px + env(safe-area-inset-bottom)); }
/* short phones (iPhone SE, small Androids, 2026-12-14 polish): a smaller bug button so the goal tiles don't sit on Dad and the map pins stay clear */
@media (max-height:720px) {
  #rd .gobig { width:clamp(112px,21vh,150px); height:clamp(112px,21vh,150px); margin-left:calc(clamp(112px,21vh,150px) / -2); bottom:calc(8px + env(safe-area-inset-bottom)); }
  #rd.go-up .hint { bottom:calc(clamp(112px,21vh,150px) + 16px + env(safe-area-inset-bottom)); }
  #rd.go-up .hint .goals > div { flex-direction:row; justify-content:center; padding:4px 5px; font-size:10px; gap:4px; }
  #rd.go-up .hint .goals > div svg, #rd.go-up .hint .goals > div img, #rd.go-up .hint .goals > div i { width:22px !important; height:22px !important; flex:none; }
  #rd.go-up .map { padding-bottom:calc(168px + env(safe-area-inset-bottom)); }
}
@media (max-height:740px) { #rd .over.lose { top:calc(150px + env(safe-area-inset-top)); padding-bottom:10px; } #rd .over.lose .rp { top:-118px; width:104px; margin-left:-52px; } #rd .over.lose .rp img { width:90px; height:90px; } #rd .over.lose .bigjar { display:none; } #rd .over.lose .ft { font-size:44px; } }
/* THE LINES AS MOVIE SUBTITLES (Luke 2026-12-13 picked B over comic bubbles and a taped note): in a run, white words on a dark strip across the bottom,
   the name small and coloured above; on a card, a quote with big red quote marks and "— MOM" under it. Read at a glance, no boxes to look at */
#rd .car { position:absolute; left:0; right:0; width:auto; max-width:none; bottom:calc(84px + env(safe-area-inset-bottom)); transform:translateY(12px); display:block; text-align:center; background:linear-gradient(rgba(14,12,30,0), rgba(14,12,30,.86) 24%, rgba(14,12,30,.86) 76%, rgba(14,12,30,0)); border:0; border-radius:0; box-shadow:none; padding:18px 22px; color:#fff; font:800 22px/1.25 'Nunito',system-ui,sans-serif; text-shadow:0 2px 0 #000; transition:opacity .2s, transform .2s; }
#rd .car.on { opacity:1; transform:none; }
#rd .car b { display:block; margin:0 0 6px; font:900 12px/1 'Nunito',system-ui,sans-serif; letter-spacing:.2em; color:#ff7a5c; text-shadow:none; }
#rd .car.kids b { color:#7cc4ff; } #rd .car.dad b { color:#ffd23c; }
#rd .tk, #rd .tk.me { display:block; margin:10px 0 4px; text-align:center; }
#rd .tk p, #rd .tk.me p, #rd .over .q .tk p, #rd .over .q .tk.me p { display:inline-block; max-width:92%; margin:0; padding:2px 4px; background:none; border:0; border-radius:0; box-shadow:none; color:#231a1a; font:800 20px/1.25 'Nunito',system-ui,sans-serif; }
#rd .tk p q { quotes:'“' '”'; }
#rd .tk p q::before, #rd .tk p q::after { font:400 30px/0 'Alfa Slab One',serif; color:#e8362c; vertical-align:-9px; margin:0 3px; }
#rd .tk p b, #rd .over .q .tk p b, #rd .over .q .tk.me p b { position:static; display:block; margin:6px 0 0; font:900 11px/1 'Nunito',system-ui,sans-serif; letter-spacing:.2em; color:#9a8e78; background:none; border:0; padding:0; }
#rd .tk p b::before { content:'— '; }
#rd .ready .tk p { color:#fff; text-shadow:0 2px 0 rgba(0,0,0,.6); } #rd .ready .tk p b { color:#e9e2d2; }
/* Dad's own little line next to him: just the words, white with a dark edge, no box */
#rd .say { background:none; border:0; box-shadow:none; padding:0; color:#fff; font:900 19px/1.15 'Nunito',system-ui,sans-serif; text-shadow:-2px -2px 0 #14122a, 2px -2px 0 #14122a, -2px 2px 0 #14122a, 2px 2px 0 #14122a, 0 3px 0 #14122a; text-align:center; }
`;
const CSS8 = `
/* THE STOP CARD IN GOO (Luke 2026-12-13: "underwhelming"; move the UI toward the green GO: slimy, gooey, alive, without overdoing it).
   No more red tag: the trip is ten goo bubbles (done ones full, this one big with its number). The name: card-a = on a goo plate with the GO's thick side,
   card-b = the letters are the goo. Both splat in, then jiggle now and then */
#rd .ready.card-a .tag, #rd .ready.card-b .tag { display:none; }
#rd .ready .trip { display:none; }
#rd .ready.card-a .trip, #rd .ready.card-b .trip { display:flex; justify-content:center; align-items:center; gap:7px; margin:0 auto 12px; height:38px; }
#rd .ready .trip i { width:12px; height:12px; border-radius:50%; background:rgba(255,255,255,.3); box-shadow:inset 0 0 0 2px rgba(23,63,5,.75), 0 2px 0 rgba(0,0,0,.3); animation:gTripIn .4s cubic-bezier(.3,1.7,.5,1) calc(var(--i) * 35ms) backwards; }
#rd .ready .trip i.done, #rd .ready .trip i.now { background:radial-gradient(circle at 36% 30%, #fbffd8 0 12%, #d4f84e 26%, #86d21c 64%, #3f8c0c 100%); box-shadow:inset 0 0 0 2px #173f05, 0 2px 0 rgba(0,0,0,.3); }
#rd .ready .trip i.now { position:relative; width:38px; height:38px; display:grid; place-items:center; box-shadow:inset 0 0 0 3px #173f05, inset 0 -5px 0 rgba(29,82,5,.4), 0 4px 0 #173f05, 0 0 18px 2px rgba(196,242,62,.75); animation:gTripIn .5s cubic-bezier(.3,1.7,.5,1) .3s backwards, gNow 1.8s ease-in-out 1s infinite; }
#rd .ready .trip i.now b { font:400 21px/1 var(--slab); color:#fffbea; -webkit-text-stroke:6px #173f05; paint-order:stroke fill; margin-top:2px; }
#rd .ready .trip i.now::after { content:''; position:absolute; left:8px; top:6px; width:9px; height:6px; border-radius:50%; background:rgba(255,255,255,.85); transform:rotate(-30deg); }
@keyframes gTripIn { from { transform:scale(0); } }
@keyframes gNow { 0%,60%,100% { transform:none; } 68% { transform:scale(1.16,.86); } 78% { transform:scale(.92,1.1) translateY(-3px); } 88% { transform:scale(1.03,.97); } }
#rd .ready.card-a h2, #rd .ready.card-b h2 { position:relative; display:inline-block; max-width:94%; box-sizing:border-box; text-shadow:none; color:#fffbea; }
#rd .ready.card-a h2, #rd .ready.card-b h2 { font-size:min(var(--fs,44px), 11vw); }
#rd .ready h2 .wd { display:inline-block; white-space:nowrap; font-style:normal; }
#rd .ready h2 span em { display:inline-block; font-style:normal; white-space:pre; }
#rd .ready.card-a h2 { padding:16px 24px 14px; border:4px solid #173f05; border-radius:44px 54px 46px 40px / 50px 42px 54px 46px; transform:rotate(-1.5deg);
  background:linear-gradient(105deg, rgba(255,255,255,0) 42%, rgba(255,255,255,.42) 50%, rgba(255,255,255,0) 58%) no-repeat -160% 0 / 60% 100%,
    radial-gradient(circle at 22% 78%, rgba(244,255,200,.6) 0 3px, transparent 4px), radial-gradient(circle at 84% 70%, rgba(244,255,200,.55) 0 4px, transparent 5px), radial-gradient(circle at 70% 86%, rgba(244,255,200,.5) 0 2px, transparent 3px), radial-gradient(circle at 9% 40%, rgba(244,255,200,.5) 0 2.5px, transparent 3.5px),
    radial-gradient(ellipse 75% 90% at 46% 38%, #eaff8a 0, #c4f23e 26%, #86d21c 64%, #4f9e10 90%, #3a840c 100%);
  box-shadow:inset 0 -9px 0 rgba(29,82,5,.35), inset 0 0 0 2px rgba(230,255,154,.35), 0 10px 0 #3f8c0c, 0 10px 0 4px #173f05, 0 22px 26px rgba(0,0,0,.35);
  animation:gPlate .6s cubic-bezier(.3,1.4,.5,1) backwards, gJig 3.6s ease-in-out 1.2s infinite, gGlint 3.6s ease-in-out .8s infinite; transform-origin:50% 100%; }
#rd .ready.card-a h2::before { content:''; position:absolute; left:18px; top:7px; width:38%; height:11px; border-radius:20px; background:linear-gradient(90deg, rgba(255,255,255,.9), rgba(255,255,255,0)); transform:rotate(-3deg); pointer-events:none; }
#rd .ready.card-a h2::after { content:''; position:absolute; right:22px; top:9px; width:8px; height:8px; border-radius:50%; background:rgba(255,255,255,.85); }
#rd .ready.card-a h2 span em { -webkit-text-stroke:9px #173f05; paint-order:stroke fill; filter:drop-shadow(0 4px 0 #173f05); }
#rd .ready.card-b h2 { background:none; border:0; box-shadow:none; padding:4px 6px 10px; transform:rotate(-2deg); line-height:1.05; }
#rd .ready.card-b h2 { font-size:min(calc(var(--fs,44px) * 1.25), 13vw); }
#rd .ready.card-b h2 span em { color:#b8ec38; -webkit-text-stroke:11px #173f05; paint-order:stroke fill; filter:drop-shadow(0 5px 0 #173f05) drop-shadow(0 12px 12px rgba(0,0,0,.35)); }
#rd .ready.card-b h2 span em:nth-child(odd) { color:#c4f23e; } #rd .ready.card-b h2 .wd:first-child em:first-child { color:#e6ff8a; }
#rd .ready.card-a h2 span em, #rd .ready.card-b h2 span em { animation:gLet .55s cubic-bezier(.3,1.6,.5,1) calc(.15s + var(--j) * 40ms) backwards, gWave 3.6s ease-in-out calc(1.2s + var(--j) * 70ms) infinite; }
#rd .ready.card-b h2 span em { animation:gLet .55s cubic-bezier(.3,1.6,.5,1) calc(.1s + var(--j) * 45ms) backwards, gWaveB 3.6s ease-in-out calc(1.2s + var(--j) * 80ms) infinite; }
@keyframes gPlate { 0% { transform:rotate(-1.5deg) scale(.3,.2); opacity:0; } 40% { transform:rotate(-1.5deg) scale(1.12,.86); opacity:1; } 62% { transform:rotate(-1.5deg) scale(.95,1.06); } 82% { transform:rotate(-1.5deg) scale(1.02,.98); } }
@keyframes gJig { 0%,70%,100% { transform:rotate(-1.5deg); border-radius:44px 54px 46px 40px / 50px 42px 54px 46px; } 76% { transform:rotate(-1.5deg) scale(1.04,.95); border-radius:54px 44px 40px 50px / 42px 54px 46px 50px; } 84% { transform:rotate(-1.5deg) scale(.98,1.03); } 92% { transform:rotate(-1.5deg) scale(1.01,.99); } }
@keyframes gGlint { 0%,50% { background-position:-160% 0, 0 0, 0 0, 0 0, 0 0, 0 0; } 80%,100% { background-position:260% 0, 0 0, 0 0, 0 0, 0 0, 0 0; } }
@keyframes gLet { from { transform:translateY(-26px) scale(.4,1.5); opacity:0; } 60% { transform:translateY(3px) scale(1.15,.85); opacity:1; } }
@keyframes gWave { 0%,64%,100% { transform:none; } 70% { transform:translateY(-4px) scale(.96,1.05); } 78% { transform:translateY(1px) scale(1.04,.96); } }
@keyframes gWaveB { 0%,60%,100% { transform:none; } 67% { transform:translateY(-7px) scale(.92,1.1); } 75% { transform:translateY(2px) scale(1.1,.9); } 84% { transform:scale(.98,1.02); } }
`;
function ensureCss() { if (document.getElementById('roadCss')) return; const st = document.createElement('style'); st.id = 'roadCss'; st.textContent = CSS + CSS2 + CSS3 + CSS5 + CSS6 + CSS7 + CSS8 + HAZ_CSS; document.head.appendChild(st); }

type Phase = 'ready' | 'hang' | 'jump' | 'fall' | 'wiped' | 'over' | 'out';
/** Gail on her silk: drop in, hang, aim (the ring locks on), shoot, a few times, then back up the line */
interface Storm { ph: 'drop' | 'hang' | 'aim' | 'up'; t: number; y1: number; shots: number; tx: number; ty: number; ring?: THREE.Mesh; life: number }
interface Shot { m: THREE.Mesh; strand: THREE.Mesh; x0: number; y0: number; x1: number; y1: number; t: number; mark: boolean }
interface Thing { gr?: boolean; bird?: boolean; gs?: { ph: 'hold' | 'slip' | 'climb'; t: number; d: number; v: number; sq: number; hop: boolean }; sto?: number; stp?: number; stz?: number; wga?: number; wfx?: THREE.Group; hoodD?: { ph: 'fall' | 'sit' | 'up'; t: number; y0: number; v: number }; stain?: boolean; kb?: number; kbf?: { x0: number; y0: number; x1: number; y1: number }; pips?: THREE.Mesh; dr?: { m: THREE.Mesh; u: Record<string, { value: number }>; h0: number; H: number; d: number }[]; esc?: number; gone?: number; m: THREE.Mesh; x: number; y: number; w: number; h: number; v: number; counted: boolean; kind: 'wide' | 'small' | 'tool' | 'sign' | 'tox' | 'cup'; fling?: number; born: number; pop?: number; fly?: number; walk?: number; body?: THREE.Object3D; jx?: number; jv?: number; sp?: 'bee' | 'spider' | 'frog'; tm?: number; dart?: { x: number; y: number }; tongue?: THREE.Mesh; side?: number; gold?: boolean; boss?: number; sc?: number; off?: boolean; halo?: THREE.Mesh; sh?: THREE.Mesh; face?: FaceU; ci?: number; mood?: Mood; moodT?: number; lx?: number; ly?: number; scx?: number; scy?: number; swell?: number; ring?: THREE.Mesh; mats?: THREE.MeshStandardMaterial[]; fuse?: number; flat?: number; wsw?: number; mad?: boolean; emo?: number; tag?: HTMLElement; blT?: number; talkT?: number; sl?: number; slv?: number; id?: BugId; beatP?: number; press?: number; evT?: number; evS?: number; seal?: THREE.Mesh; trailT?: number; belly?: THREE.Mesh; boils?: THREE.Mesh[]; ioff?: number[]; fp?: number[]; col?: number; aim?: boolean; thud?: boolean; nw?: number; cring?: THREE.Mesh; bt?: number; bt0?: number; bglow?: THREE.Mesh; qf?: number; gait?: 'crawl' | 'hop' | 'flee' | 'jack' | 'zoom'; hd?: number; zb?: { n: number; h: number; d: number; x0: number; y0: number; x1: number; y1: number; dj?: number; out?: boolean; ck: number; dg?: number }; gT?: number; gPh?: number; hop?: { x0: number; y0: number; x1: number; y1: number; t: number; spin: boolean; zoom?: boolean }; spT?: number; spin?: number; mvo?: number[]; mvy?: number; mvx?: number; jk?: { ph: 'walk' | 'rear' | 'drill'; t: number; tick: number }; jhp?: number; daze?: number; eyes?: EyeState; eblT?: number; erollT?: number; glr?: number; ss?: Storm; shiny?: number; rb?: boolean; spr?: { dzg?: number; nx?: string; dzT?: number; sd?: number; act?: string; a0?: number; fg?: number; bl?: [number, number]; st8?: string; want?: string; mv?: { c: SprClip; to: string; t: number }; lt?: number; key: string; f: number; ev: string; evS: number; evT: number; spT?: number; clip: string; xf: number; fx: number; lean: number; st: number; px: number; py: number; dz?: boolean } }
interface Mark { m: THREE.Mesh; t: number; life: number; kind: 'ring' | 'fog' | 'wave' | 'smear' | 'crack' | 'pow' | 'slime' | 'drip'; s?: number }

export class RoadTrip {
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(36, 1, 0.1, 560);
  private hold = new THREE.Group();
  private bgCam = new THREE.PerspectiveCamera();
  private dad: CastHero | null = null;
  private cup = CUP2 ? makeCup2() : makeCup();
  private handle: THREE.Object3D;
  private sag = 0; private sagV = 0; private sagHold = 0;   // plunger b: how far the bell has drooped (0 straight on, 1 hanging)
  private gauge: THREE.Mesh; private gaugeMat: THREE.MeshBasicMaterial;
  private glass: THREE.Mesh; private dash: THREE.Mesh; private dashH = 1.5;
  private roadT: THREE.Texture; private world = new THREE.Group(); private props: THREE.Object3D[] = [];
  private wiper = new THREE.Group(); private fan: THREE.Mesh; private wp = { phase: 'rest' as 'rest' | 'warn' | 'sweep', t: 0, ang: 0.07, dir: 1, next: 8, len: 10, cue: false, back: false };
  private layer = new THREE.Group(); private ground!: THREE.Mesh; private wld = -1; private hemi!: THREE.HemisphereLight; private keyL!: THREE.DirectionalLight; private roadM!: THREE.MeshStandardMaterial; private hillsM!: THREE.MeshBasicMaterial; private skies: THREE.Texture[] = []; private hillT: THREE.Texture[] = []; private bolt: THREE.Mesh | null = null; private boltT = 4; private carV = 26; private stopSign: THREE.Object3D | null = null;
  private ghost = new THREE.Mesh(new THREE.RingGeometry(CUP * 0.7, CUP * 0.82, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false }));
  private bg = new THREE.Scene(); private bgHemi!: THREE.HemisphereLight; private bgKey!: THREE.DirectionalLight; private hood: THREE.Mesh | null = null; private blur!: THREE.Mesh; private soft: { rt: THREE.WebGLRenderTarget; quad: THREE.Mesh; scene: THREE.Scene; cam: THREE.OrthographicCamera; mid: THREE.Scene; on: boolean } | null = null; private dog: THREE.Mesh | null = null; private dogA = 0; private dogV = 0; private dogS = 0;   // the dashboard dog's head, on its spring   // the world behind the glass is drawn first, on its own
  private art: Street | null = null; private arts: (Street | undefined)[] = []; private artP: (Promise<void> | undefined)[] = []; private artOn = false; private odo = 0; private oldRoad!: THREE.Mesh; private hills!: THREE.Mesh; ready: Promise<void>;
  things: Thing[] = []; private marks: Mark[] = [];
  private wideT: THREE.Texture[] = []; private smallT: THREE.Texture[] = [];
  private fx!: Fx;   // every particle on the glass (vfx.ts): two draw calls for all of them
  private ringT = ringTex(); private fogT = fogTex();
  private el: HTMLElement; private ui: Record<string, HTMLElement> = {};
  private phase: Phase = 'out'; private t = 0; private acc = 0; private time = 0;
  private x = 0; private y = 0; private z = 0; private vy = 0; private vx = 0; private tilt = 0;
  private ax = 0; private ay = 0; private th = 0; private w = 0; private grip = 0;
  private jump = { t: 0, dur: 0.3, x0: 0, y0: 0, x1: 0, y1: 0, cx: 0, cy: 0, from: new THREE.Vector3(), fromQ: new THREE.Quaternion(), ok: true };
  private next: { pop: boolean; x: number; y: number } | null = null;
  private life = new DadLife(); private folk = new CarFolk(); private nearW = false;
  private sx!: RoadSfx; private mu!: RoadMusic;
  /** open or close the music slider (by the ♪ on the glass, or the ♪ on the map) */
  private musPanel(open = !this.ui.mvol.classList.contains('on')) {
    this.host.audio.unlock(); this.sx.init(); this.mu.init();
    (this.ui.mvol.querySelector('input') as HTMLInputElement).value = String(Math.round(this.mu.level * 100));
    this.ui.mvol.classList.toggle('m', this.onMap); this.ui.mvol.classList.toggle('on', open);
    if (open) { clearTimeout(this.musTm); this.musTm = window.setTimeout(() => this.ui.mvol.classList.remove('on'), 5000); }
  }
  private musTm = 0; private musOnMap: boolean | null = null;
  private musMark() { const no = this.mu.level <= 0; this.ui.mus.classList.toggle('no', no); this.ui.map.querySelector('.mm')?.classList.toggle('no', no); clearTimeout(this.musTm); this.musTm = window.setTimeout(() => this.ui.mvol.classList.remove('on'), 2500); }
  /** the theme for a stop: its own world's tune */
  private tune(): Track { return (['driveway', 'gas', 'highway', 'hail', 'hail'] as Track[])[Math.min(4, this.lv)]; }
  /** a foley sound, or the old synth one until the files are in */
  private snd(name: string, fb?: () => void, o?: import('./roadsfx').PlayOpts) { if (!this.sx.play(name, o) && fb) fb(); }
  private panX(x: number) { return THREE.MathUtils.clamp(x / (this.gw || 1), -1, 1) * 0.55; }
  private squash = 0; private squashV = 0; private peelSq = 0; private smooshT = -1;
  private spawnT = 0; private nNote = 0; private nIcon = 0; private lastSide = 0;
  private gw = 4; private gh = 8;      // half the screen, measured on the glass
  private camPunch = 0; private shake = 0; private hitStop = 0; private runBelly: { key: BellyKey; first: boolean }[] = [];
  private pw = 0; private pwr: { t: number; x0: number; y0: number; z0: number; x1: number; y1: number; cx: number; cy: number; tw: boolean } | null = null; private diveA = 0; private smQuiet = false; private pwSay = Math.floor(Math.random() * 3); private pq: { k: Thing; t: number }[] = []; private pwN = 0; private pwShown = false;
  private score = 0; private save = load(); private line = '';
  private wipeV = 0; private smearT = 0;
  private lv = 0; private lives = 3; private result: '' | 'win' | 'lose' = ''; private onMap = false; private toolOut = false; private signOut = false; private toolT: THREE.Texture | null = null;
  private joe = 0; private cupT: THREE.Texture | null = null;   // coffee: for a few seconds the cup never slips
  private press = 0;
  private hz = new Hazards(this, GZ, L); private noSave = false; private wiperOn() { return !!LEVELS[this.lv].wiper; } private keep() { store(this.save); }
  private slow = 0; private snap = ''; private snapAt = -1; private snapNow = false;
  private cause = ''; private moment: [string, string, string] | null = null; private notes = new Set<string>();
  private zapT = 0; private zapNext = 8; private zapCk = 0; private zapGot = 0; private goo: GooCover | null = null; private boomTick = 0; private porcNext = 6; private jackNext = 5; private cracks = 0; private mvN = 0; private quills: { m: THREE.Object3D; x: number; y: number; vx: number; vy: number; t: number; hit?: boolean }[] = [];
  private chain = 0; private got = 0; private gripMax = GRIP; private blind = false; private stopT = 0;
  private cur: Ov = {}; private target: Ov = HANG; private poseK = 12;
  active = false;

  constructor(private host: RoadHost) {
    this.sx = new RoadSfx(host.audio); this.mu = new RoadMusic(host.audio); this.sx.onHero = (at, k) => this.mu.duck(at, k); this.sx.onBig = (at, d, h) => this.mu.big(at, d, h);   // mix pass 2026-12-14
    ensureCss();
    this.scene.environment = host.env; this.scene.environmentIntensity = 0.55;
    this.bg.background = skyTex(); this.scene.fog = this.bg.fog = new THREE.Fog(0xe2ecdd, 70, 240); this.bg.environment = host.env; this.bg.environmentIntensity = 0.55;
    this.bgHemi = new THREE.HemisphereLight(0xf2f7ff, 0x7a7350, 1.35); this.bgKey = new THREE.DirectionalLight(0xfff1dc, 1.6); this.bgKey.position.set(-4, 8, 10); this.bg.add(this.bgHemi, this.bgKey, this.bgKey.target);
    this.hemi = new THREE.HemisphereLight(0xf2f7ff, 0x7a7350, 1.35); this.scene.add(this.hemi);
    const key = new THREE.DirectionalLight(0xfff1dc, 1.6); key.position.set(-4, 8, 10); this.scene.add(key, key.target); this.keyL = key;
    const fill = new THREE.DirectionalLight(0xbfd0ff, 0.5); fill.position.set(6, -2, 8); this.scene.add(fill, fill.target);
    this.cam.layers.enableAll();
    // the road ahead: we sit 3.2 up, in the right-hand lane; everything out there comes at us
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), mat(0xa8b070, 1)); ground.rotation.x = -Math.PI / 2; ground.position.set(0, GY, -352); this.world.add(ground); this.ground = ground;
    this.roadT = asphaltTex(); this.roadT.repeat.set(1, 30);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(20, 700), mat(0xffffff, 0.9, { map: this.roadT })); road.rotation.x = -Math.PI / 2; road.position.set(-4, GY + 0.02, -352); this.world.add(road); this.roadM = road.material as THREE.MeshStandardMaterial; this.oldRoad = road;
    const hT = hillsTex(); hT.repeat.set(3, 1);
    const hills = new THREE.Mesh(new THREE.PlaneGeometry(1100, 46), new THREE.MeshBasicMaterial({ map: hT, transparent: true, fog: false, toneMapped: false })); hills.position.set(0, GY + 22.5, -330); this.world.add(hills); this.hillsM = hills.material as THREE.MeshBasicMaterial; this.hills = hills;
    for (let i = 0; i < 16; i++) { const o = this.makeProp(i); o.position.z = -15 - i * 15; this.world.add(o); this.props.push(o); }
    this.bg.add(this.world);
    // the studio-look street (roadart.ts) loads beside the old one and takes over the Driveway when it is in
    const nose = loadNose(NOSEK.sub).then((n) => { const dm = this.dash.material as THREE.MeshBasicMaterial; dm.map = n.dashT; dm.needsUpdate = true; this.hood = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: n.hoodT, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); this.hood.renderOrder = 50; (this.soft ? this.soft.mid : this.bg).add(this.hood);
      { const g = new THREE.PlaneGeometry(DOG[2], DOG[3]); g.translate((0.5 - DOG[4]) * DOG[2], (0.5 - DOG[5]) * DOG[3], 0); this.dog = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: n.dogT, transparent: true, depthWrite: false, toneMapped: false })); this.dog.renderOrder = 9.1; this.scene.add(this.dog); } this.setWorld(Math.max(0, this.wld), true); }).catch((e) => { console.warn('nose art', e); });
    { const first = Math.max(0, LEVELS.findIndex((_, i) => !this.save.beaten.includes(i)));   // the stop the map will offer first: its world and its bugs
      this.ready = Promise.race([Promise.all([nose, this.loadArt(Math.min(WORLDS.length - 1, first)), this.loadStop(first)]).then(() => { }), new Promise<void>((r) => setTimeout(r, 9000))]); }
    // the wiper: parked along the bottom, it sweeps right across the glass (be off the glass when it does)
    const bar = (stops: [number, string][]) => { const t = canvasTex(8, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); for (const [o, c] of stops) gr.addColorStop(o, c); g.fillStyle = gr; g.fillRect(0, 0, 8, 64); }); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1, 0.34, 0.08), mat(0xffffff, 0.45, { map: bar([[0, '#3a3d44'], [0.1, '#1b1d22'], [0.3, '#2c2f36'], [0.36, '#6a707c'], [0.42, '#24262c'], [0.8, '#0c0d10'], [0.86, '#000000'], [1, '#17181c']]) })); blade.position.x = 0.5; this.wiper.add(blade);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1, 0.15, 0.06), mat(0xffffff, 0.3, { map: bar([[0, '#5d636e'], [0.22, '#e9edf2'], [0.34, '#ffffff'], [0.5, '#aab1bc'], [0.78, '#6c727d'], [1, '#30343b']]) })); arm.position.set(0.3, 0.02, 0.07); arm.scale.x = 0.6; this.wiper.add(arm);
    this.wiper.userData.blade = blade; this.wiper.userData.arm = arm; this.scene.add(this.wiper);
    { // the world behind the glass is drawn small and soft, with a wash of haze, so the eye stays on Dad and the bugs (Luke, 2026-12-12: "borrow from the backgrounds in Angry Birds").
      // It is drawn into its own picture at half size (cheaper than before), then laid over the screen through a blur. The car's hood goes on after, sharp.
      const rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.SRGBColorSpace });
      (rt as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true;   // so three paints it exactly as it paints the screen (same tone mapping, same colours)
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        uniforms: { tD: { value: rt.texture }, px: { value: new THREE.Vector2(1, 1) }, haze: { value: new THREE.Color(1, 1, 1) }, amt: { value: 0 }, blur: { value: 0 }, sat: { value: 1 } }, depthTest: false, depthWrite: false, toneMapped: false,
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `uniform sampler2D tD; uniform vec2 px; uniform vec3 haze; uniform float amt; uniform float blur; uniform float sat; varying vec2 vUv;
          void main() {
            float y = vUv.y, far = smoothstep(0.0, 0.4, y), sky = smoothstep(0.52, 0.72, y);
            float R = blur * mix(0.45, 1.0, far) * mix(1.0, 0.4, sky), lod = log2(max(R, 1.0)) * 0.75;
            vec3 c = texture2D(tD, vUv, lod).rgb * 0.2;
            for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854 + 0.39, r = (i - (i / 2) * 2 == 0) ? R : R * 0.55; c += texture2D(tD, vUv + vec2(cos(a), sin(a)) * r * px, lod).rgb * 0.1; }
            float g = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(g), c, mix(sat, 1.0, sky));
            float h = amt * (0.3 + 0.7 * smoothstep(0.1, 0.46, y)) * (1.0 - sky);
            gl_FragColor = vec4(mix(c, haze, h), 1.0);
          }`,
      }));
      quad.frustumCulled = false; const sc = new THREE.Scene(); sc.add(quad);
      this.soft = { rt, quad, scene: sc, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mid: new THREE.Scene(), on: false };
    }
    { // the blur it leaves as it goes: a thin fan of light behind the blade
      const N = 14, A = 0.5, pos: number[] = [], colr: number[] = [], idx: number[] = [];
      for (let i = 0; i <= N; i++) { const a = -A * i / N, f = (1 - i / N) ** 2; pos.push(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0, Math.cos(a), Math.sin(a), 0); colr.push(1, 1, 1, f * 0.5, 1, 1, 1, f); if (i < N) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 4)); g.setIndex(idx);
      this.blur = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xdcecff, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); this.blur.renderOrder = 3; this.blur.frustumCulled = false; this.scene.add(this.blur); }
    this.fan = new THREE.Mesh(new THREE.CircleGeometry(1, 40, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); this.fan.renderOrder = 3; this.scene.add(this.fan);
    this.dash = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dashTex(), transparent: true, depthWrite: false, toneMapped: false })); this.dash.renderOrder = 9; this.scene.add(this.dash);
    this.glass = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glassArt(), transparent: true, depthWrite: false, toneMapped: false })); this.glass.position.z = GZ; this.glass.renderOrder = 5; this.scene.add(this.glass); this.scene.add(this.folk.root);
    this.scene.add(this.layer); this.fx = new Fx(this.scene, GZ); this.ghost.renderOrder = 7; this.ghost.visible = false; this.scene.add(this.ghost);
    this.handle = CUP2 ? makeHandle2() : new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1, 12), mat(0xc4945c, 0.6));
    this.scene.add(this.cup, this.handle, this.hold);
    this.gaugeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
    this.gauge = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.7, 40), this.gaugeMat); this.gauge.renderOrder = 7; this.scene.add(this.gauge);

    const el = document.createElement('div'); el.id = 'rd'; el.className = 'off';
    el.innerHTML = `<div class="flash"></div><button class="quit" aria-label="Pause"><i></i><i></i></button><div class="rot"><div><svg viewBox="0 0 64 64" width="84" height="84"><rect x="20" y="6" width="24" height="44" rx="5" fill="none" stroke="#fff" stroke-width="4"/><circle cx="32" cy="43" r="2.6" fill="#fff"/><path d="M50 30 a18 18 0 0 1 -8 22" fill="none" stroke="#9cf05a" stroke-width="4" stroke-linecap="round"/><path d="M38 50 l4 3 l-1 -5" fill="#9cf05a" stroke="#9cf05a" stroke-width="3" stroke-linejoin="round"/></svg><b>TURN YOUR PHONE UPRIGHT</b><small>Dad needs the whole windshield.</small></div></div><div class="pz"><div class="pzc"><h3>PAUSED</h3><button class="pzsnd">SOUND ON</button><button class="pzbz">BUZZ ON</button><button class="pzmap">MAP</button></div></div>
      <div class="score">0</div><div class="hud"><div class="bar"><b class="bz"></b><i></i><s class="cr"></s><u></u></div><div class="row"><span class="lives"></span><span class="joe"><i></i><b></b></span><span class="sg"></span><span class="esc"></span><span class="jar"><span class="gl"></span><em></em></span></div></div><div class="goal"></div><div class="pts"></div><div class="pwo"><i></i><b>POWER<br>PLUNGE!</b></div><button class="mus" aria-label="Music">♪</button><div class="mvol"><b>♪ MUSIC</b><input type="range" min="0" max="100" step="1" aria-label="Music volume"></div><div class="stop"></div>
      <div class="ready"><span class="tag">PLUNGER GAME · TEST 4</span><div class="trip"></div><h2><span>ROAD TRIP</span></h2><div class="mom"><b>MOM</b> Why do you have the plunger?<br><b>DAD</b> I’m on the windshield.</div></div>
      <div class="hint"></div>
      <div class="wedge"></div><div class="cele"><i class="ry"></i><i class="gl"></i><div class="cf"></div></div>
      <div class="over"><div class="rp"><img alt=""><small>INSTANT REPLAY</small></div><div class="ft"></div><div class="k">BUGS PLUNGED</div><div class="n">0</div><div class="b">BEST 0</div><div class="q"><b>DAD</b><span></span></div><div class="t">TAP TO GO AGAIN</div></div>
      <div class="say"></div><div class="warn"></div><div class="fx"></div><div class="map"></div><div class="car"></div><div class="chain"></div><div class="tut"><i></i></div><div class="vig"></div><div class="fevg"></div><div class="zapg"></div><div class="joeg"></div><div class="zapb"><b>ZAPPER</b><u><i></i></u></div><div class="pops"></div><div class="tips"></div><div class="toast"></div><div class="guide"></div><button class="zpb" aria-label="Zapper"><span><svg viewBox="0 0 48 48"><path d="M28 2 L9 27 L22 27 L17 46 L39 18 L26 18 Z" fill="#e8fbff" stroke="#102a4a" stroke-width="3.5" stroke-linejoin="round"/></svg></span><b>ZAP</b></button><button class="sqb" aria-label="Squeegee"><span><svg viewBox="0 0 48 48"><g transform="rotate(-32 24 24)"><rect x="20.5" y="17" width="7" height="28" rx="3.5" fill="#ffd23c" stroke="#0e2350" stroke-width="3"/><rect x="5" y="9" width="38" height="11" rx="3" fill="#eaf6ff" stroke="#0e2350" stroke-width="3"/><rect x="4" y="4" width="40" height="6.5" rx="2.5" fill="#0e2350"/></g></svg></span><b>SWIPE</b></button><button class="pw" aria-label="Power plunge"><span>${svg('power')}</span><b>POWER</b></button>${LESSON_HTML}${HOWTO_HTML}<button class="gobig" aria-label="Go">${GO_HTML}</button>`;
    el.prepend(this.darkCv); document.documentElement.appendChild(el); this.el = el; if (BOOM) this.goo = new GooCover(el, el.querySelector('.quit')); if (SKM) el.classList.add('sk', 'sk' + SKM);
    for (const k of ['flash', 'quit', 'score', 'goal', 'stop', 'ready', 'hint', 'over', 'say', 'car', 'chain', 'hud', 'map', 'warn', 'fx', 'tut', 'pops', 'tips', 'vig', 'toast', 'guide', 'pw', 'cele', 'wedge', 'pts', 'pwo', 'mus', 'mvol', 'gobig', 'lsn']) this.ui[k] = el.querySelector('.' + k) as HTMLElement;
    this.mu.watchTalk([this.ui.car, this.ui.say]);   // the music steps back while a line is up (mix pass 2026-12-14)
    this.howto = new HowTo(el, { click: () => this.snd('click', () => this.host.audio.click()), closed: () => { this.save.taught.howto = 1; store(this.save); }, pages: () => this.manual(), bug: (ci) => { void this.loadKind(CRIT[ci]).then(() => this.bugCard.show(ci, this.bugList)); }, unbug: () => this.bugCard.hide() });
    this.bugCard = new BugCard(el, { bug: (ci) => this.cardBug(ci), info: (ci) => ({ key: CRIT[ci], name: WHO[ci] ?? '', sq: this.save.sq?.[ci] ?? 0, met: this.save.met?.[ci] !== undefined ? LEVELS[this.save.met[ci]]?.name : undefined }),
      poke: (ci) => this.cardPoke(ci), click: () => this.snd('click', () => this.host.audio.click()), glow: (on) => this.host.audio.tone('sine', on ? 300 : 700, on ? 900 : 250, 0.18, 0.25), toneMapping: this.host.renderer.toneMapping });
    this.ui.zap = el.querySelector('.zapb') as HTMLElement; this.ui.zpb = el.querySelector('.zpb') as HTMLElement;
    this.ui.zpb.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.host.audio.unlock(); this.sx.init(); this.mu.init(); this.zapFire(); });
    this.ui.sqb = el.querySelector('.sqb') as HTMLElement; this.ui.sqb.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.host.audio.unlock(); this.sx.init(); this.mu.init(); this.sqFire(); });
    this.ui.quit.addEventListener('pointerdown', (e) => e.stopPropagation());
    { // the ♪ button: a slider for the music (all the way left = off), kept on the phone
      const inp = this.ui.mvol.querySelector('input') as HTMLInputElement;
      this.ui.mus.addEventListener('pointerdown', (e) => e.stopPropagation());
      this.ui.mus.addEventListener('click', (e) => { e.stopPropagation(); this.musPanel(); });
      for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'click']) this.ui.mvol.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
      inp.addEventListener('input', () => { this.host.audio.unlock(); this.mu.init(); this.mu.setLevel(+inp.value / 100); this.musMark(); });
      this.musMark();
    }
    this.ui.gobig.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.host.audio.unlock(); this.sx.init(); this.mu.init(); const b = this.ui.gobig; if (b.classList.contains('press')) return; b.classList.add('press'); setTimeout(() => { this.goPress(); setTimeout(() => b.classList.remove('press'), 260); }, GO_PRESS_MS); });   // it squishes and splats first, then go
    this.ui.pw.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.host.audio.unlock(); this.sx.init(); this.mu.init(); this.power(); });
    this.ui.quit.addEventListener('click', (e) => { e.stopPropagation(); if (!this.active) return; if (this.onMap) this.finish(); else if (this.result) { store(this.save); this.showMap(); } else this.pauseOn(); });
    { // PAUSE (2026-12-14): a menu over the frozen run; leaving the app (a call, the home button, the lock button) pauses it and puts the sound to sleep
      const pz = el.querySelector('.pz') as HTMLElement; this.ui.pz = pz;
      for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove']) pz.addEventListener(ev, (e) => e.stopPropagation());
      const snd = pz.querySelector('.pzsnd') as HTMLElement, paintSnd = () => { snd.textContent = this.host.audio.muted ? 'SOUND OFF' : 'SOUND ON'; snd.classList.toggle('off', this.host.audio.muted); };
      try { if (localStorage.getItem('cw.road.mute') === '1') this.host.audio.setMuted(true); } catch { /* storage blocked */ }
      paintSnd();
      const bz = pz.querySelector('.pzbz') as HTMLElement, buzzOn = () => { try { return localStorage.getItem('cw.road.buzz') !== '0'; } catch { return true; } }, paintBz = () => { bz.textContent = buzzOn() ? 'BUZZ ON' : 'BUZZ OFF'; bz.classList.toggle('off', !buzzOn()); };
      if (!('vibrate' in navigator)) bz.style.display = 'none'; else paintBz();   // iPhones can't buzz from a web page: no switch there
      pz.addEventListener('click', (e) => { e.stopPropagation(); const t = e.target as HTMLElement;
        if (t.closest('.pzsnd')) { this.host.audio.unlock(); this.host.audio.setMuted(!this.host.audio.muted); try { localStorage.setItem('cw.road.mute', this.host.audio.muted ? '1' : '0'); } catch { /* blocked */ } paintSnd(); this.snd('click', () => this.host.audio.click()); }
        else if (t.closest('.pzbz')) { try { localStorage.setItem('cw.road.buzz', buzzOn() ? '0' : '1'); } catch { /* blocked */ } paintBz(); this.host.vibrate(40); this.snd('click', () => this.host.audio.click()); }
        else if (t.closest('.pzmap')) { this.pauseOff(false); store(this.save); this.showMap(); } else if (t === pz) this.pauseOff(); });
      const side = matchMedia('(orientation:landscape) and (max-height:500px) and (pointer:coarse)'); side.addEventListener?.('change', () => { if (side.matches) this.pauseOn(true); });   // turned on its side mid-run: pause under the turn-me card
      const away = () => { if (document.hidden) { this.pauseOn(true); this.host.audio.sleep(); this.host.audio.ctx?.suspend().catch(() => 0); } };
      document.addEventListener('visibilitychange', away); window.addEventListener('pagehide', () => { this.pauseOn(true); this.host.audio.sleep(); this.host.audio.ctx?.suspend().catch(() => 0); });
    }
    this.ui.map.addEventListener('click', (e) => { const t = e.target as HTMLElement, b = t.closest('.pin.go, .pin.ok') as HTMLElement | null; this.host.audio.unlock(); this.sx.init(); this.mu.init(); if (t.closest('.who')) { this.snd('click', () => this.host.audio.click()); whoPicker(this.el, () => this.snd('click', () => this.host.audio.click())); return; } if (t.closest('.gbx')) { this.snd('click', () => this.host.audio.click()); this.openGlovebox(); return; } if (t.closest('.mm')) { this.musPanel(); return; } if (b) { this.snd('click', () => this.host.audio.click()); this.startLevel(+b.dataset.i!); return; } const no = t.closest('.pin.no') as HTMLElement | null; if (no) { this.whyLocked(+no.dataset.i!, no); return; } if (t.closest('.ms')) { this.snd('click', () => this.host.audio.click()); this.showGuide(); } });
    this.ui.guide.addEventListener('pointerdown', (e) => e.stopPropagation()); this.ui.guide.addEventListener('click', () => { this.snd('click', () => this.host.audio.click()); this.ui.guide.classList.remove('on'); });
    this.ui.map.addEventListener('pointerdown', (e) => e.stopPropagation());
    // one thumb: a flick sends him that way (a longer flick = farther, up to MAXD), a plain tap pops him straight out of the glass and back
    el.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('button')) return; e.preventDefault(); this.host.audio.unlock(); this.sx.init(); this.mu.init(); this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, t0: performance.now() }; });
    el.addEventListener('pointermove', (e) => { const d = this.drag; if (!d || d.id !== e.pointerId) return; d.cx = e.clientX; d.cy = e.clientY; if (this.flickLen(d) >= MAXD / FLICK) this.release(); });
    const up = (e: PointerEvent) => { const d = this.drag; if (!d || d.id !== e.pointerId) return; d.cx = e.clientX; d.cy = e.clientY; this.release(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => { this.drag = null; });
    window.addEventListener('keydown', (e) => { if (this.active && e.code === 'Escape') this.finish(); }, true);
  }

  // ---------------------------------------------------------------- start and stop
  start(dad: CastHero) {
    this.dad = dad; this.active = true; rimAll(dad.root); this.life.reset();
    dad.root.position.set(0, 0, 0); dad.root.rotation.set(0, 0, 0); dad.root.scale.setScalar(1); dad.root.visible = true;
    dad.ov = null; dad.ovW = 1; dad.tip = 0; dad.flop = 0; dad.tuck = 0; dad.dangle = 0; dad.seat = ''; dad.spin = 0; dad.twirl = 0; dad.lean = 0;
    dad.airVy = null; dad.soft = false; dad.crouchOv = null; dad.idle = true; dad.eyeShut = null; dad.squashOv = null; dad.sip = 0; dad.hang = 0;
    dad.play('idle', 0);
    if (dad.can) dad.can.visible = false;
    this.hold.add(dad.root);
    this.el.classList.remove('off'); document.documentElement.classList.add('road');
    this.save = load();
    if (!this.wideT.length) { for (let i = 0; i < WIDE; i++) this.wideT.push(wideTex(i)); for (let i = 0; i < SMALL; i++) this.smallT.push(pic(BUGS[i])); for (const n of ['bee', 'spider', 'frog']) this.spT[n] = pic(n); this.toxV = [0, 1, 2].map((i) => pic('goo' + i)); this.toxT = this.toxV[0]; this.dripPic = pic('drip'); this.webT = webTex(); }
    this.measure();
    this.lv = Math.min(LEVELS.length - 1, this.save.beaten.length ? Math.max(...this.save.beaten) + 1 : 0);
    if (RATE) { this.save.taught.flick = 1; this.save.taught.howto = 1; this.lv = 0; this.reset(); this.rateBar(); setTimeout(() => { if (this.phase === 'ready') { this.begin(); this.act({ pop: true, x: 0, y: 0 }); } }, 700); } else if (STORM) { this.lv = 4; this.reset(); } else if (STORY || (!this.save.plays && !this.save.beaten.length)) { this.lv = STORY ? STORY - 1 : 0; this.reset(); } else { this.reset(); this.showMap(); }
  }
  private finish() {
    if (!this.active) return;
    this.active = false; this.phase = 'out'; this.goShow(false); this.mu.stop(0.8); this.mu.muffle(false);
    const dad = this.dad!; dad.ov = null; dad.ovW = 1; dad.eyeShut = null; dad.nodes.Head?.scale.setScalar(1); if (dad.can) dad.can.visible = true;
    this.el.classList.add('off'); document.documentElement.classList.remove('road');
    this.host.done();
  }
  private reset() { this.bugLine = false; this.hkSet(); this.hkO = null;
    for (const k of this.things) { this.bye(k); if (k.tongue) this.layer.remove(k.tongue); if (k.sh) this.layer.remove(k.sh); } this.things = [];
    for (const k of this.marks) this.layer.remove(k.m); this.marks = []; this.fx?.clear();
    this.ax = 0; this.ay = -0.5; this.th = -SWAY_A;   // the start (Luke 2026-12-13: "just have him swaying on the plunger in the middle of the screen to start")
    this.w = 0; this.grip = 0; this.z = 0; this.vy = 0; this.vx = 0; this.tilt = 0;
    this.wp.phase = 'rest'; this.wp.dir = 1; this.wp.ang = 0.07; this.wp.next = 8; this.wp.t = 0; this.wp.back = false;
    this.ui.warn?.classList.remove('on'); if (this.ui.fx) this.ui.fx.innerHTML = ''; this.barGot = 0; this.hush = 0; this.tipT = 0; this.pend = null; this.ui.vig?.classList.remove('on', 'hi'); this.ui.guide?.classList.remove('on'); this.ui.toast?.classList.remove('on');
    this.sw.phase = 'rest'; this.sw.next = LEVELS[this.lv].swg?.[0] ?? 13; this.sw.t = 0; this.stuckT = 0; this.lives = 1; this.result = ''; this.toolOut = false; this.signOut = false; this.onMap = false; this.ui.map.classList.remove('on');
    { const v = LEVELS[this.lv]; (this.ui.ready.querySelector('.tag') as HTMLElement).textContent = `STOP ${this.lv + 1} OF 10`; { let j = 0; const h = this.ui.ready.querySelector('h2') as HTMLElement; h.style.setProperty('--fs', `${Math.min(44, Math.round(400 / Math.max(...v.name.split(' ').map((w) => w.length + 1.5))))}px`); (h.querySelector('span') as HTMLElement).innerHTML = v.name.split(' ').map((w) => `<i class="wd">${[...w].map((c) => `<em style="--j:${j++}">${c}</em>`).join('')}</i>`).join(' '); } this.tripDraw(); (this.ui.ready.querySelector('.mom') as HTMLElement).innerHTML = this.talk(((t) => t[1] ? [t[0], t[1], ''] as [string, string, string] : t)((v.q || v.a) && !this.save.beaten.includes(this.lv) ? [v.who, v.q, v.a] as [string, string, string] : this.nextChat())); this.ui.hint.innerHTML = this.hintHTML(); }
    this.ui.hud.classList.remove('on'); this.ui.stop.classList.remove('on'); this.ui.goal?.classList.remove('on'); this.ui.quit.style.display = '';
    this.stormReset();
    this.zapT = 0; this.zapNext = 8 + Math.random() * 6; this.zapGot = 0; this.sqHave = false; this.ui.sqb?.classList.remove('on'); this.zip = null; this.jitT = 0; this.el.classList.remove('joe'); this.el.classList.remove('zap'); this.ui.zap?.classList.remove('on', 'end'); this.ui.zpb?.classList.remove('on', 'end'); if (this.zs) { for (const m of this.zs.xr) this.layer.remove(m); for (const k of this.zs.ks) k.m.visible = true; this.zs = null; } this.goo?.clear(); for (const q of this.quills) this.layer.remove(q.m); this.quills = []; this.porcNext = 6 + Math.random() * 10; this.jackNext = 5; this.cracks = 0; this.mvN = 0;
    this.hz.reset(); this.noSave = false; this.cause = ''; this.moment = null; this.halfSaid = false; this.quipT = -99; this.quipN = 0; this.quipQ = null; this.failLine = null; clearTimeout(this.failTm); this.notes.clear(); this.slow = 0; this.snapAt = -1; this.snapNow = false; this.fhEnd(); this.fhSaid = false;
    this.pts = 0; this.ptsShown = -1; this.fev = 0; this.el?.classList.remove('fever'); this.colN = 0; this.colC = -1; this.cq = []; this.chainWas = 0; this.chainKey = ''; this.ptsDraw(); this.ui.pts?.classList.remove('on');
    this.chain = 0; this.got = 0; this.gripMax = GRIP; this.blind = false; this.chatT = 7; this.ui.car?.classList.remove('on'); this.ui.chain?.classList.remove('on');
    this.score = 0; this.time = 0; this.wpEndT = -99; this.spawnT = 0.8; this.next = null; this.hitStop = 0; this.runBelly = []; this.shake = 0; this.smooshT = -1; this.squash = 0; this.squashV = 0;
    this.ui.score.textContent = '0'; this.ui.score.style.opacity = '0';
    this.ui.ready.classList.remove('hide'); this.ui.hint.classList.remove('hide');
    this.ui.over.classList.remove('on', 'win', 'lose', 'all'); clearInterval(this.rpTm); this.rp = null; this.ui.cele.classList.remove('on'); this.el?.querySelector('.rw')?.remove(); (this.ui.over.querySelector('.t') as HTMLElement).classList.remove('on');
    this.ui.say.classList.remove('on');
    if (this.dad) { this.dad.eyeShut = null; this.dad.nodes.Head?.scale.setScalar(1); }
    this.hold.rotation.set(0, 0, 0);
    this.target = HANG; this.cur = { ...HANG };
    this.swing(0);
    this.go('ready'); this.goShow(true, this.save.beaten.includes(this.lv) ? 'redo' : 'play');
    this.storyReset();
    this.hailClear(); this.hl.phase = 'calm'; this.hl.t = 0; this.hl.gap = 3.2; this.hl.wave = 0; this.hl.vol = 0; this.hl.fin = 0;
    this.el.classList.toggle('hail', !!LEVELS[this.lv].hail);
    this.wvReset();
    if (SKM) this.skReset();
    else {
      // the bugs already on the glass when a stop starts. If the stop's models are still coming (a stop picked straight off the
      // map on a slow phone), they go on as soon as the models are in, so none starts as a stand-in
      const cold = this.hkCold(), lv = this.lv, tok = ++this.firstTok, first = () => { if (LEVELS[lv].hail) { for (let i = 0; i < 2; i++) this.addBug(true); } else if (LEVELS[lv].story) { if (!cold) this.addBug(true, false, undefined, { at: { x: STORY_BUG_X, y: -0.3 } }); } else for (let i = 0; i < 3; i++) this.addBug(true); };
      if (RATE) { /* one bug at a time, rateStep brings it */ } else if (this.stopIn[lv]) first(); else void this.loadStop(lv).then(() => { if (tok === this.firstTok && this.lv === lv && !this.result && !this.onMap) first(); });
    }
    this.goalText();
    this.lesson = false; this.ui.lsn.classList.remove('on', 'nope');
    if (this.howto.open) this.howto.hide();
    if (this.hk() && this.lessonDue()) this.hkOpen();
  }
  // ---------------------------------------------------------------- the first-minute hook
  private hkO: { t: number; st: number; k?: Thing } | null = null; private hkSeen = false;
  /** the very first Driveway: everything gentle until it is beaten once */
  private hk() { return HOOK && !SKM && !TAP && !RATE && this.lv === 0 && !this.save.beaten.includes(0); }
  private hkCold() { return this.hk() && this.lessonDue() && !HOOK_A && !this.hkSeen; }
  private hkSet() { const on = this.hk(), v = LEVELS[0]; v.need = on ? HK_NEED : DRV0.need; v.boss!.hp = on ? 1 : DRV0.hp; v.puff = on ? undefined : DRV0.puff; this.el?.classList.toggle('hk1', on); }
  /** no card, no GO: straight to the glass. First time ever a fat bug hits it first (the cold open), after that the thumb at once */
  private hkOpen() {
    this.ui.ready.classList.add('hide'); this.ui.hint.classList.add('hide'); this.goShow(false); this.howto.ask(false);
    if (!this.hkCold()) { this.hkO = { t: 0, st: 9 }; return; }
    this.hkSeen = true; this.hkO = { t: 0, st: 0 }; this.ay = -this.gh - 3;
  }
  private hkStep(dt: number) {
    const o = this.hkO; if (!o) return;
    if (this.phase !== 'ready' || this.onMap || !this.active || this.result) { this.hkO = null; return; }
    if (o.st === 9) { if (this.lessonBug()) { this.hkO = null; this.lessonStart(); } return; }
    const low = -this.gh - 3;
    if (!this.stopIn[0]) { this.ay = low; return; }   // the bugs are still coming down the wire
    o.t += dt;
    if (o.st === 0) { this.ay = low; if (o.t > 0.5) { o.st = 1; o.k = this.addBug(false, false, undefined, { at: { x: 1.1, y: 0.7 }, sc: 1.3 }); if (!o.k) { this.hkO = { t: 0, st: 9 }; this.ay = -0.5; this.addBug(true, false, undefined, { at: { x: STORY_BUG_X, y: -0.3 } }); } } return; }
    if (o.st === 1) {   // it is in the air: SPLAT when it hits
      this.ay = low; const k = o.k!;
      if (k.born >= (k.fly || 0) || o.t > 3) { o.st = 2; o.t = 0; this.shake = 0.5; this.camPunch = 2; this.host.vibrate(60); this.pop(k.x, k.y + 1.9, 'SPLAT!', 'g'); this.carSay('KIDS', 'EWWW! DAD!', '', 2.4, true); }
      return;
    }
    const u = Math.min(1, Math.max(0, (o.t - 0.7) / 0.5)), e = 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);   // he swings up from the hood with a little overshoot
    this.ay = low + (-0.5 - low) * e;
    if (o.st === 2 && o.t > 0.75) { o.st = 3; this.snd('hop', () => this.host.audio.popOff(true)); this.say('I got it.', 1.5); }
    if (o.t > 1.75) { this.ay = -0.5; this.hkO = null; this.lessonStart(); }
  }
  /** the first squish ever is the biggest splat in the game */
  private hkBig(bug: Thing) {
    const c = bug.col ?? GOO[0];
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.4; this.leaveSplat(bug.x + Math.cos(a) * 1.3, bug.y + Math.sin(a) * 1.1, c); }
    this.guts(bug.x, bug.y, c, 46); this.hitStop = 0.3; this.shake = 0.6; this.camPunch = 2.6; this.host.vibrate(90); this.host.audio.squish(0.75);
    this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
    this.pop(bug.x, bug.y + 1.6, 'SQUISH!', 'g'); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283; this.stars(bug.x + Math.cos(a), bug.y + Math.sin(a)); }
    setTimeout(() => { if (this.active && !this.result) this.carSay('KIDS', 'DAD!! AGAIN!', '', 2.2, true); }, 450);
  }
  /** the stop starts: the card goes, the HUD comes on */
  private begin() {
    this.ui.ready.classList.add('hide'); this.ui.hint.classList.add('hide'); this.goShow(false); this.ui.score.style.opacity = '1'; this.ui.goal.classList.add('on'); this.ui.hud.classList.add('on'); this.ui.pts.classList.add('on'); this.hudDraw();
    this.save.plays++; store(this.save); this.time = 0;
  }
  /** the road trip as ten goo bubbles over the stop's name: done ones full, this one big and glowing with its number, the rest empty glass */
  private tripDraw() {
    const r = this.ui.ready; r.classList.remove('card-a', 'card-b'); void r.offsetWidth; r.classList.add('card-' + CARD);
    (r.querySelector('.trip') as HTMLElement).innerHTML = LEVELS.map((_, i) => `<i class="${i === this.lv ? 'now' : this.save.beaten.includes(i) ? 'done' : ''}" style="--i:${i}">${i === this.lv ? `<b>${i + 1}</b>` : ''}</i>`).join('');
  }
  /** the big green GO (Luke 2026-12-13): on the ready card, the end card and the map. Never waits on the lines */
  private mapAt = 0;
  private tinyK = 0;
  private goShow(on: boolean, ic?: GoIcon, stop = this.lv) { this.ui.gobig?.classList.toggle('on', on); if (on && this.ui.gobig) { goSkin(this.ui.gobig, stop); if (ic) goIcon(this.ui.gobig, ic); } this.el?.classList.toggle('go-up', on); }
  private goPress() {
    if (!this.active) return;
    if (this.paused) { this.pauseOff(); return; }
    this.snd('click', () => this.host.audio.click()); this.host.vibrate(20);
    if (this.onMap) { this.startLevel(this.mapAt); return; }
    if (this.phase === 'over') { this.overTap(true); return; }
    if (this.howto.open) this.howto.hide();
    if (this.phase === 'ready' && this.lesson) return;
    if (this.phase === 'ready' && this.lessonDue()) { this.lessonStart(); return; }
    if (this.phase === 'ready') { this.begin(); this.act({ pop: true, x: 0, y: 0 }); }
  }
  /** THE LESSON (Luke 2026-12-13, kids of 5 and 7 didn't know how to move): the first time ever on the Driveway, GO doesn't
   *  start the game yet. Everything holds still, the bug gets a ring, and a real hand flicks from the lower middle toward it,
   *  over and over, until the player flicks too. Any flick then goes for the bug. Off the play screen: nothing is running */
  private lesson = false; private howto!: HowTo; private bugCard!: BugCard; private bugList: number[] = [];
  /** THE OWNER'S MANUAL (Luke 2026-12-13: "a more in depth manual. The first page deals with just the thumb flick... the second
   *  what you are supposed to be doing... character page shows all characters you have discovered and empty slots... glow
   *  bellies... get it all in there and organized"). Every word and picture comes from the same HELP table as the cards */
  private manual(): string[] {
    const rows = (ks: string[]) => `<div class="rows">${ks.filter((k) => HELP[k]).map((k) => this.chip(k)).join('')}</div>`;
    const note = (t: string) => `<div class="note">${t}</div>`;
    const P = 'plunge/ui/howto/';
    // 1 the flick
    const p1 = `<h4>THE FLICK</h4><div class="ps one">${pol(PHOTOS[0].art, 'flick = fly', -3, 0)}${pol(`<div class="ha-scene"><img src="${P}scene.webp" alt="">${TH.replace('class="th"', 'class="th tap"')}</div>`, 'tap = hop off', 3, 1)}</div>`
      + note('Flick with your thumb. Dad flies that way.') + note('Longer flick = farther.') + note('Dad hangs on till you flick again.');
    // 2 the job
    const p2 = `<h4>THE JOB</h4><div class="ps one">${pol(PHOTOS[1].art, 'squish bugs', -2, 0)}${pol(`<div class="ha-road"><i></i><b></b></div>`, 'reach the stop', 2, 1)}</div>`
      + note('Land the plunger on a bug. Squish!') + `<div style="height:8px"></div>` + rows(['sweep', 'away', 'blind', 'spare']);
    // 3 watch out
    const p3 = `<h4>WATCH OUT</h4>` + rows(['red', 'wiper', 'swerve', 'spr', 'hail', 'splat']) + note('Potholes too. Mom’s doing her best.');
    // 4 goodies
    const p4 = `<h4>GOODIES</h4>` + rows(['gold', 'coffee', 'zap', 'sq', 'power', 'jar']);
    // 5 every bug Dad has met, and empty slots for the rest, in the order you meet them down the road
    const all: number[] = []; const add = (c?: number) => { if (c !== undefined && c >= 0 && c < CRIT.length && !all.includes(c)) all.push(c); };
    LEVELS.forEach((v) => { (v.crit ?? []).forEach(add); add(v.boss?.ci); if (v.puff) add(PUFF); });
    [HOT, PORC_CI, JACK_CI, ZAP_CI, STORM_CI].forEach(add);
    const seen = (c: number) => this.save.seen.includes(c) || (c === 2 && this.save.beaten.includes(0));
    const got = all.filter(seen).length; this.bugList = all.filter(seen); for (const c of this.bugList) void this.loadKind(CRIT[c]);   // their pictures and close-ups
    const p5 = `<h4>BUGS <small>${got} of ${all.length} found</small></h4><div class="grid">${all.map((c) => { const u = this.icons['c' + c]; return `<div class="bg${seen(c) ? '' : ' no'}"${seen(c) ? ` data-bug="${c}"` : ''}><i data-ic="c${c}"${u ? ` style="background-image:url(${u})"` : ''}></i><span${seen(c) && /\S{10,}/.test(WHO[c] ?? '') ? ' class="lg"' : ''}>${seen(c) ? WHO[c] ?? '' : '?'}</span></div>`; }).join('')}</div>`
      + note(got ? 'Tap one for a closer look.' : 'Dad knows them all by name.');
    // 6 the goo bellies
    const bl = this.save.belly ?? {}, bn = BELLIES.filter((b) => (bl[b.key] || 0) > 0).length;
    const p6 = `<h4>GOO BELLIES <small>${bn} of ${BELLIES.length}</small></h4><div class="shelf">${BELLIES.map((b) => { const h = (bl[b.key] || 0) > 0; return `<div class="${h ? '' : 'no'}">${bellySprite(b.key, 74, h ? '' : 'sil')}<b>${h ? b.name : '???'}</b><small>${h ? b.about : b.hint}</small></div>`; }).join('')}</div>`
      + note('Special bugs carry a glowing belly. Catch one and it’s yours.');
    return BELLY_ON ? [p1, p2, p3, p4, p5, p6] : [p1, p2, p3, p4, p5];
  }
  private lessonDue() { return this.lv === 0 && !!LEVELS[0].story && !this.save.beaten.includes(0) && !this.save.taught.flick && !SKM && !this.onMap; }
  private lessonBug() { return this.things.find((k) => k.kind === 'small' && this.live(k)); }
  private lessonStart() {
    this.lesson = true; this.ui.ready.classList.add('hide'); this.ui.hint.classList.add('hide'); this.goShow(false); this.howto.ask(false);
    if (TAP) { const l = this.ui.lsn; (l.querySelector('.wd') as HTMLElement).innerHTML = [...'TAP!'].map((c, j) => `<em style="--j:${j}">${c}</em>`).join(''); l.querySelector('.th')?.classList.add('tap'); l.classList.add('tapm'); }
    this.lessonPlace(); this.ui.lsn.classList.add('on');
  }
  private lessonPlace(bug?: Thing) {
    const k = bug ?? this.lessonBug(), L0 = this.ui.lsn, r = this.host.renderer.domElement.getBoundingClientRect(), W = r.width, H = r.height;
    const sc = (x: number, y: number) => ({ x: (x / this.gw + 1) / 2 * W, y: (1 - y / this.gh) / 2 * H });
    const c = sc(this.ax, this.ay), b = k ? sc(k.x, k.y) : { x: c.x + 120, y: c.y };
    let dx = b.x - c.x, dy = b.y - c.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const len = Math.min(140, W * 0.34), hx = W / 2, hy = H * 0.88;   // the thumb's base, lower middle
    const set = (n: string, v: string) => L0.style.setProperty(n, v);
    set('--sx', `${(c.x + b.x) / 2}px`); set('--sy', `${(c.y + b.y) / 2}px`); set('--bx', `${b.x}px`); set('--by', `${b.y}px`);
    set('--hx', `${hx}px`); set('--hy', `${hy}px`); set('--dx', `${dx * len}px`); set('--dy', `${dy * len}px`); set('--len', `${len}px`);
    set('--fx', dx < -0.2 ? '-1' : '1');   // the thumb flicks toward the bug's side
    if (TAP) { const tw = Math.min(W * 0.26, 112); set('--hx', `${b.x + tw * 0.32}px`); set('--hy', `${b.y + tw * 1.05}px`); set('--fx', '1'); }   // ?tap: the thumb sits on the bug and taps it
  }
  /** they flicked: off he goes at the bug, and the game starts for real */
  private lessonEnd(flicked: boolean) {
    if (!this.lesson) return; this.lesson = false; this.ui.lsn.classList.remove('on', 'nope');
    if (!flicked) return;
    this.save.taught.flick = 1; store(this.save);
    const k = this.lessonBug(); this.begin();
    if (k) { this.act({ pop: false, x: k.x, y: k.y }); const kx = k.x, ky = k.y; if (!this.hk()) setTimeout(() => { if (this.active && !this.result) this.pop(kx, ky + 1.3, 'NICE!', 'g'); }, 420); } else this.act({ pop: true, x: 0, y: 0 });
  }
  /** a tap anywhere on the end card is the same as GO (the kids tap everywhere to get back in); just a beat so the last flick doesn't skip it */
  private overTap(btn = false) {
    const win = this.result === 'win';
    if (this.t < (btn ? 0.2 : win ? 0.45 : 0.35)) return;
    if (!btn) this.snd('click', () => this.host.audio.click());
    if (win && STORY) { location.href = STORY === 1 ? 'story.html?at=gas' : 'story.html?at=town'; return; }   // STORY MODE: a won drive goes on to the next walk-around stop, not the map
    if (win) { this.showMap(this.lv); return; }
    this.reset(); if (!this.lessonDue()) { this.begin(); this.act({ pop: true, x: 0, y: 0 }); }   // straight into another run, no stop card in between (Luke 2026-12-13: "a bit too many steps")
  }
  private go(p: Phase) { this.phase = p; this.t = 0; if (p !== 'fall') this.noSave = false; if ((p === 'fall' || p === 'wiped') && this.active) { this.life.kick('fall'); this.folk.react('wince'); } if ((p === 'wiped' || p === 'fall') && !this.result && this.lives <= 1 && this.save.spare <= 0 && this.active) this.rp = { t: 0, i: 0, imgs: [] }; }
  /** INSTANT REPLAY: four little frames of Dad going, grabbed as it happens, shown flicking on the lose card */
  private rp: { t: number; i: number; imgs: string[] } | null = null; lastRp: string[] = []; private rpNow = false; private rpTm = 0;
  private rpStep(dt: number) { const r = this.rp; if (!r || r.i >= RP_AT.length) return; r.t += dt; if (r.t >= RP_AT[r.i]) { r.i++; this.rpNow = true; } }

  // ---------------------------------------------------------------- flicks and taps
  private drag: { id: number; x: number; y: number; cx: number; cy: number; t0?: number; br?: boolean } | null = null;
  /** the drag so far, measured on the glass */
  private flickVec(d: { x: number; y: number; cx: number; cy: number }) { const r = this.host.renderer.domElement.getBoundingClientRect(); return { x: (d.cx - d.x) / r.width * 2 * this.gw, y: -(d.cy - d.y) / r.height * 2 * this.gh }; }
  private flickLen(d: { x: number; y: number; cx: number; cy: number }) { const v = this.flickVec(d); return Math.hypot(v.x, v.y); }
  /** where a flick would put the cup: from where the cup is now, the way of the flick, farther for a longer one */
  private aim(v: { x: number; y: number }) {
    const len = Math.hypot(v.x, v.y), dist = Math.min(MAXD, Math.max(MIND, len * FLICK));
    const bx = this.phase === 'fall' || this.phase === 'jump' ? this.x : this.ax, by = this.phase === 'fall' || this.phase === 'jump' ? this.y + L : this.ay;
    return { x: bx + v.x / len * dist, y: by + v.y / len * dist };
  }
  private release() {
    const d = this.drag; this.drag = null; if (!d || !this.active) return;
    if (this.onMap || this.hkO) return;
    if (this.zip && this.phase !== 'over') return;   // the coffee has him: hands off till the run is done
    if (this.phase === 'over') { this.overTap(); return; }
    const v = this.flickVec(d), len = Math.hypot(v.x, v.y);
    let act = len < TAP_MAX ? { pop: true, x: 0, y: 0 } : { pop: false, ...this.aim(v) };
    if (TAP && len < TAP_MAX && !this.blind) { const k = this.tapPick(d.x, d.y); if (k) act = { pop: false, x: k.x, y: k.y }; }   // ?tap: a tap on a bug sends him to it
    if (FH && !TAP && !SKM && len < TAP_MAX && this.phase === 'hang' && this.wp.phase === 'rest' && (this.save.taught.fl || 0) < FH_N && !this.blind && !this.result && !this.lesson) { const k = this.tapPick(d.x, d.y); if (k) { this.flickHint(k); return; } }   // poked a bug: show the flick instead of hopping
    if (FH && !act.pop && (this.phase === 'hang' || this.phase === 'jump' || this.phase === 'fall') && (this.save.taught.fl || 0) < FH_N) { this.save.taught.fl = (this.save.taught.fl || 0) + 1; store(this.save); this.fhEnd(); }
    if (this.phase === 'ready') {
      if (this.lesson) { if (act.pop) { const l = this.ui.lsn; l.classList.remove('nope'); void l.offsetWidth; l.classList.add('nope'); this.snd('hop', () => this.host.audio.popOff(true), { rate: 1.4, vol: 0.5 }); } else this.lessonEnd(true); return; }   // a tap just wiggles the hand: it's a flick we want
      if (this.lessonDue()) { if (act.pop) this.lessonStart(); else { this.lesson = true; this.lessonEnd(true); } return; }   // flicked straight off the card: they've got it
      this.begin();
      this.act(act); return;
    }
    if (this.blind) return;
    if (d.br && this.flickLen(d) < TAP_MAX) return;   // that was a brace through a curve, not a tap: he stays on
    if (this.webStick > 0 && this.phase === 'hang') { this.webTug(); return; }   // Gail's web: nothing gets him off for 2 s
    if (this.stuckT > 0 && this.phase === 'hang') { this.shake = 0.12; this.snd('peel', () => this.host.audio.rubberSqueak(0.3), { rate: 0.8, vol: 1.6 }); this.stuckT -= 0.25; return; }   // caught in the web: every tap pulls him a bit freer
    if (TAP && !act.pop) this.beatCheck();
    if ((this.phase === 'hang' && this.t > 0.05) || (this.phase === 'fall' && !SKB && !this.noSave)) { this.act(act); return; }
    if (this.phase === 'hang' || this.phase === 'jump') this.next = act;   // a flick a moment early still counts
  }
  private act(a: { pop: boolean; x: number; y: number }) {
    if (a.pop) { if (this.phase === 'fall') this.jumpTo(this.x, this.y + L + 0.6); else this.jumpTo(this.ax, this.ay, POP); }
    else this.jumpTo(a.x, a.y);
  }
  /** screen point -> the spot on the glass */
  private toGlass(cx: number, cy: number) {
    const r = this.host.renderer.domElement.getBoundingClientRect();
    return { x: ((cx - r.left) / r.width * 2 - 1) * this.gw, y: -((cy - r.top) / r.height * 2 - 1) * this.gh };
  }
  private tapAt(cx: number, cy: number) {
    if (!this.active) return;
    this.host.audio.unlock(); this.sx.init(); this.mu.init();
    if (this.onMap || this.hkO) return;
    if (this.zip && this.phase !== 'over') return;
    if (this.phase === 'over') { this.overTap(); return; }
    const p = this.toGlass(cx, cy);
    if (this.phase === 'ready') {
      this.lessonEnd(false); this.begin();
      this.jumpTo(p.x, p.y); return;
    }
    if (this.webStick > 0 && this.phase === 'hang') { this.webTug(); return; }
    if ((this.phase === 'hang' && this.t > 0.05) || (this.phase === 'fall' && !SKB && !this.noSave)) { this.jumpTo(p.x, p.y); return; }
    if (this.phase === 'hang' || this.phase === 'jump') this.next = { pop: false, ...p };
  }
  /** shove off the glass, fly (off it), and bring the cup down on that spot */
  private jumpTo(tx: number, ty: number, dur = 0) {
    const j = this.jump;
    tx = THREE.MathUtils.clamp(tx, -this.gw + 0.6, this.gw - 0.6); ty = THREE.MathUtils.clamp(ty, -this.gh + L + 0.6 + this.dashH, this.gh - 1.4);
    this.popJ = dur > 0;
    if (!dur && SKC) this.sk.flicks++;
    if (!dur && !SKA) {   // a bug near where he is headed: the cup goes for it
      let bd = this.joe > 0 ? 2.1 : this.hk() ? (this.got < 5 ? 99 : 2.6) : 1.35; for   // the hook: the first flicks bend all the way to a bug
       (const k of this.things) if (k.kind !== 'wide' && k.sp !== 'spider' && !this.moving(k) && (k.kind !== 'tox' || this.sq()) && this.live(k)) { const d = Math.hypot(k.x - tx, k.y - ty); if (d < bd) { bd = d; tx = k.x; ty = k.y; } }
    }
    if (this.phase === 'hang' || this.phase === 'ready') { this.snd('hop', () => this.host.audio.popOff(true), { pan: this.panX(this.ax) }); this.addMark('ring', this.ax, this.ay); }
    if (!this.pwr) { this.life.kick('takeoff'); const fd = Math.hypot(tx - this.x, ty - this.y); this.sx.play('flick', { vol: THREE.MathUtils.clamp(fd / 6, 0.35, 1), rate: fd > 5 ? 0.9 : 1.1, pan: this.panX(tx) }); }
    j.t = 0; j.x0 = this.x; j.y0 = this.y; j.cx = tx; j.cy = ty; j.x1 = tx; j.y1 = ty - L;
    const d = Math.hypot(j.x1 - j.x0, j.y1 - j.y0);
    j.dur = dur || 0.26 + Math.min(0.2, d * 0.03);
    if (this.joe > 0 && !this.pwr) { if (!dur) j.dur *= JOE_FLY; else if (dur === POP) j.dur = POP + JOE_POP; }   // coffee: quicker across the glass, longer in the air on a tap
    j.from.copy(this.cup.position); j.fromQ.copy(this.cup.quaternion);
    this.target = PUSH; this.poseK = 30; this.smooshT = -1; this.next = null;
    this.go('jump');
  }
  private popJ = false;
  private land() {
    const j = this.jump;
    // the spot is taken: the cup bounces off whatever is there and he drops
    const hit = this.things.find((k) => k.kind === 'wide' && this.overlap(k, j.cx, j.cy, CUP * 0.5));
    this.x = j.x1; this.y = j.y1;
    if (hit) {
      this.snd('land_glass', () => this.host.audio.thonk(), { rate: 0.8 }); this.snd('oof'); this.host.vibrate(25); this.shake = 0.15; this.chain = 0; this.setChain();
      this.vy = 1.5; this.vx = (j.x1 - j.x0) * 0.6; this.target = FLY; this.poseK = 10; this.go('fall'); return;
    }
    this.ax = j.cx; this.ay = j.cy; this.cause = '';
    // he swings in under the cup the way he was going
    const dx = j.x1 - j.x0;
    this.th = THREE.MathUtils.clamp(-dx * 0.16, -0.75, 0.75); this.w = THREE.MathUtils.clamp(dx * 0.8, -5, 5);
    this.grip = 0; this.squash = 1; this.squashV = 0; this.camPunch = 1; this.shake = 0.07; this.peelSq = 0;
    this.addMark('wave', this.ax, this.ay);
    for (const k of this.things) if (k.body) { const d = Math.hypot(k.x - this.ax, k.y - this.ay); if (d < 3 && d > 0.8) k.jv = (k.jv || 0) + Math.sign(k.x - this.ax || 1) * (3 - d) * 4; if (d < 1.8 && d > 0.8 && k.kind === 'small' && k.boss === undefined && !k.mood) this.feel(k, 'gasp', 0.45, this.ax, this.ay); }
    if (this.mv()) this.scatter(j.cx, j.cy);
    let bug: Thing | undefined, bn = 1; for (const k of this.things) if (k.kind !== 'wide' && (k.kind !== 'tox' || (!this.popJ && !SKM && !k.stain && !this.hk())) && this.live(k)) { const n = Math.hypot(k.x - j.cx, k.y - j.cy) / (k.boss ? 1.5 : k.kind === 'tox' ? 0.7 : SKA ? A_HIT : k.gait === 'jack' ? 0.72 : this.moving(k) ? 0.95 : 0.8) + (k.boss ? 0.25 : 0); if (n < bn || (n < 1 && !bug)) { bn = Math.min(n, 1); bug = k; } }
    if (bug && bug.kind === 'tox' && !this.sq() && !this.popJ) {
      // goo: the cup will not hold on that. He slides off
      this.snd('slip', () => this.host.audio.smoosh(), { pan: this.panX(j.cx) }); this.host.vibrate(40); this.shake = 0.2; this.chain = 0; this.setChain();
      this.x = j.x1; this.y = j.y1; this.vy = 1; this.vx = (j.x1 - j.x0) * 0.4; this.target = FLY; this.poseK = 10; this.go('fall'); this.cause = bug.bird ? 'bird' : 'splat'; this.teach('splat', j.cx, j.cy); return;
    }
    { const sl = !bug && !this.popJ && !this.hk() ? this.hz.slick(j.cx, j.cy) : ''; if (sl) {   // frost, or glass the hail cracked: the cup will not hold on it
      this.snd('slip', () => this.host.audio.smoosh(), { pan: this.panX(j.cx), rate: 1.3 }); this.host.vibrate(40); this.shake = 0.2; this.chain = 0; this.setChain(); this.pop(j.cx, j.cy + 0.7, 'NO GRIP!', 'e r');
      this.x = j.x1; this.y = j.y1; this.vy = 1; this.vx = (j.x1 - j.x0) * 0.4; this.target = FLY; this.poseK = 10; this.go('fall'); this.cause = sl === 'crack' ? 'crackslip' : 'frost'; return;
    } }
    let grade = 0;
    if (SKA && bug && bug.kind === 'small' && !bug.boss) {
      const d = Math.hypot(bug.x - j.cx, bug.y - j.cy); grade = d < A_PERF ? 2 : d < A_GOOD ? 1 : 0;
      if (!grade) { this.skSlip(bug, j); return; }
    }
    if (bug) {
      // got one: the cup sucks it off the glass, the grip is fresh, and the chain goes up
      const bs = LEVELS[this.lv].boss, story = !!bs, bossOn = story && this.sy.bossPh !== 'none';
      if (!bug.boss && !this.jackStomp(bug)) bug.pop = 0; this.chain++; this.score++;
      if (BELLY_ON && bug.pop === 0 && !bug.boss) { const bk = this.bellyKey(bug); if (bk) this.bellyGet(bk, bug); }   // a special one: you keep his goo belly
      if (bug.kind === 'small' && !bug.boss) { if (!bossOn) this.got++; this.addBugCoin(bug.x, bug.y, bug.gr ? 2 : bug.gold ? 5 : 1); this.pwAdd(); }
      if (bug.gold && !bug.gr) { this.hz.gold(bug); this.sy.gold++; if (!bossOn) this.got++; this.starCheck(); this.snd('gold', () => this.host.audio.magic()); this.fx.pickup(bug.x, bug.y, 0xffd23c); this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on'); if (!this.el.querySelector('.gbm')) this.say(['Shiny.', 'That one’s a keeper.', ''][Math.min(2, this.sy.gold - 1)], 1.6); }
      if (bug.shiny !== undefined || bug.rb) this.shinyGet(bug);
      if (bs && !bossOn) this.got = Math.min(this.got, LEVELS[this.lv].need - bs.hp);
      if (bug.kind === 'small') { if (bug.gold || bug.boss) this.pop(bug.x, bug.y + 0.5, bug.gr ? '×2' : bug.gold ? (this.hk() ? 'JACKPOT!' : 'GOLD!') : 'OOF!', 'g'); this.combo(bug, !bug.gold && !bug.boss); }
      if (bug.kind === 'tox') { this.snd('squeegee', () => this.host.audio.rubberSqueak(1)); }
      if (bug.sp) { this.got += 2; if (bug.sp === 'frog') this.say('Frog legs.', 1.5); }
      this.gripMax = GRIP; this.hitStop = bug.gold ? 0.16 : 0.05; this.camPunch = 1.5; this.shake = 0.1 + Math.min(0.14, this.chain * 0.02);
      const c = Math.min(this.chain, 10);
      { const bp = this.panX(bug.x); if (bug.kind === 'small' && !bug.boss) { if (!this.sx.plunge((bug.id ?? ID0).pitch, c, bp, !!bug.gold || bug.swell !== undefined)) { this.host.audio.plungeOn(0.7); this.host.audio.squish(1 + c * 0.05); } } else if (!bug.boss) { this.snd('land_glass', () => this.host.audio.plungeOn(0.7), { pan: bp }); this.sx.play('hop', { at: 0.12, vol: 0.6, rate: 1.3 }); } else this.snd('land_glass', () => this.host.audio.plungeOn(0.7), { pan: bp }); }
      if (bug.boss) this.bossHit(bug); else if (bug.zb) this.zapGet(bug); else if (bug.kind === 'small' && bug.pop !== undefined) { if (!bug.gold) this.leaveSplat(bug.x, bug.y, bug.col); else this.guts(bug.x, bug.y, 0xffd23c, 16); } this.host.vibrate(20 + c * 3);
      if (this.got === 1 && this.hk() && bug.kind === 'small' && !bug.boss && !bug.gold && bug.pop !== undefined) this.hkBig(bug);
      if (bug.kind === 'small' && !bug.boss && !bug.gold && ++this.yumN >= this.yumAt) { this.yumN = 0; this.yumAt = 7 + Math.floor(Math.random() * 6); this.say(YUM[this.yumI++ % YUM.length], 1.5); }
      if (bug.mad && !bug.boss) { this.got++; this.pop(bug.x, bug.y + 1.3, 'HOTHEAD +2', 'c'); }
      if (bug.swell !== undefined) this.puffPop(bug); else if (bug.kind === 'small' && bug.boss === undefined) this.witness(bug.x, bug.y);
      this.addMark('wave', this.ax, this.ay);
      if (this.joe > 0 && bug.kind === 'small' && !bug.boss && !bug.gold) this.jolt(bug);
      if (this.zip && bug.kind === 'small' && !bug.boss) this.zipHit(bug);
      if (SKA && grade) this.skGrade(bug, grade);
      this.setChain();
      if (this.chain === 12) this.beat('chain');
      
      if (bug.kind === 'tool') this.pickTool(); else if (bug.kind === 'sign') this.pickSecret(); else if (bug.kind === 'cup') this.drink();
      this.goalText();
      if (this.got >= LEVELS[this.lv].need && LEVELS[this.lv].hail) {   // the storm has one more for him
        const h = this.hl; if (!h.fin) { h.fin = 1; if (h.phase === 'calm') { h.t = 0; h.gap = 0.9; } }
      } else if (this.got >= LEVELS[this.lv].need) { this.target = HANG; this.poseK = 10; this.swing(0); this.win(); return; }
    } else {
      this.snd('land_glass', () => this.host.audio.plungeOn(0.5), { pan: this.panX(j.cx) }); this.host.vibrate(12); if (!this.popJ) this.hoodDrop(j.cx, j.cy);
      const web = this.popJ ? undefined : this.things.find((k) => k.sp === 'spider' && this.live(k) && Math.hypot(k.x - j.cx, k.y - j.cy) < 1.6);
      if (web) { this.stuckT = 1.5; this.grip = 0; this.gripMax = GRIP * 1.9; this.chain = 0; this.setChain(); this.say('I’m in the web.', 1.4); this.snd('spider_web', () => this.host.audio.rubberSqueak(0.4)); this.host.vibrate(40); }
      else if (SKB && !this.popJ) { this.chain = 0; this.setChain(); this.x = j.x1; this.y = j.y1; this.vy = 0.5; this.vx = 0; this.target = FLY; this.poseK = 10; this.cause = 'grip'; this.pop(j.cx, j.cy + 0.6, 'NO BUG!', ''); this.snd('slip', () => this.host.audio.smoosh(), { pan: this.panX(j.cx) }); this.go('fall'); return; }
      else if (!this.popJ && (this.joe > 0 || this.fev > 0 || this.wvRest())) { /* coffee or FEVER: bare glass holds fine and the streak lives */ }
      else if (!this.popJ) { if (this.chain >= 6 && Math.random() < 0.3) this.say(['Meant to do that.', 'Still counts.', 'Nobody saw that.'][Math.floor(Math.random() * 3)], 1.3); this.chain = 0; this.setChain(); this.gripMax = GRIP * 0.55; }
   // bare glass: it barely holds
    }
    if (Math.random() < 0.14) this.smooshT = 0;
    this.life.kick('land', THREE.MathUtils.clamp(Math.hypot(j.x1 - j.x0, j.y1 - j.y0) / 6, 0.45, 1)); this.life.kick(bug ? 'gotbug' : 'bare');
    this.target = SLAM; this.poseK = 30;
    this.swing(0);
    this.go('hang');
  }
  private letGo() {
    this.snd('letgo', () => this.host.audio.popOff(false), { pan: this.panX(this.ax) }); this.addMark('ring', this.ax, this.ay);
    this.vx = L * this.w * Math.cos(this.th) * 0.5 + this.swG() * 7; this.vy = this.swG() ? 3 : 0; this.target = FLY; this.poseK = 10; this.smooshT = -1;
    this.say('Nope.', 0.6); this.cause = this.swG() ? 'swerve' : 'grip';
    this.go('fall');
  }

  // ---------------------------------------------------------------- the frame
  private measure() {
    const c = this.host.renderer.domElement, w = c.clientWidth || window.innerWidth, h = c.clientHeight || window.innerHeight, a = w / h;
    const vf = THREE.MathUtils.degToRad(this.cam.fov), dist = VIEW_H / 2 / Math.tan(vf / 2);
    this.cam.aspect = a; this.cam.updateProjectionMatrix();
    this.gh = (dist - GZ) * Math.tan(vf / 2); this.gw = this.gh * a;
    const sx = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0, sy = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const punch = this.camPunch * this.camPunch * 0.6;
    this.cam.position.set(sx, sy, dist - punch); this.cam.lookAt(sx, sy, 0); { const g = this.swG(); if (g) this.cam.rotateZ(g * 0.05); }
    const fit = (m: THREE.Mesh, z: number, k = 1.08) => { const hh = (dist - z) * Math.tan(vf / 2); m.scale.set(hh * a * 2 * k, hh * 2 * k, 1); };
    fit(this.glass, GZ, 1.0);
    // the world's own camera: in toy town (?tt, Luke 2026-12-15 "closer to that birds eye perspective while still being able to drive")
    // it rides higher and looks down on the street; Dad, the bugs, the glass and the hood keep the flat camera
    this.bgCam.copy(this.cam); const dioV = !!this.art?.sharp && this.artOn, lift = dioV ? DIOCAM[0] : TT && this.wld === 0 ? BIRD[0] : 0;   // the diorama too: from higher up you see row behind row
    if (lift || dioV) { this.bgCam.position.y += lift; this.bgCam.rotateX(-(dioV ? DIOCAM[1] : BIRD[1])); this.bgCam.updateMatrixWorld(); }
    if (this.art) { const z = -430, hh = (dist - z) * Math.tan(vf / 2), hs = Math.max(hh * 1.16, hh * a * 2.3 / (1376 / 768)); this.art.sky.scale.setScalar(hs); this.art.sky.position.set(Math.sin(this.time * 0.013) * hs * 0.1, lift - hh * (lift ? 0.11 : 0.055) + hs / 2, z); this.art.sky.rotation.z = this.world.rotation.z; }
    // the hood and dashboard along the bottom of the glass, and the wiper's pivot on it
    const dw = this.gw * 2 * 1.04;
    if (this.hood) {   // the painted nose: its bottom edge on the bottom of the screen (on a wide screen it sinks, so it never eats the view)
      const h = dw / NOSE, sink = Math.max(0, h - this.gh * 0.62), y = -this.gh + h / 2 - sink; this.dashH = Math.max(0.6, h * 0.46 - sink);
      this.dash.scale.set(dw, h, 1); this.dash.position.set(0, y, GZ + 0.06); this.hood.scale.set(dw, h, 1); this.hood.position.set(0, y, GZ + 0.06); this.hood.rotation.z = this.dash.rotation.z;
      if (this.dog) { const r = this.dash.rotation.z, c = Math.cos(r), s = Math.sin(r), lx = (DOG[0] - 0.5) * dw, ly = (0.5 - DOG[1]) * h; this.dog.scale.set(dw, h, 1); this.dog.position.set(lx * c - ly * s, y + lx * s + ly * c, GZ + 0.07); this.dog.rotation.z = r + this.dogA; }
    } else { this.dashH = dw * 0.25 * 0.62; this.dash.scale.set(dw, dw * 0.25, 1); this.dash.position.set(0, -this.gh + dw * 0.125 - 0.05, GZ + 0.06); }
    this.wp.len = Math.hypot(this.gw * 1.3, this.gh * 2) * 1.0;
    { const dp = Math.round(this.dashH / (2 * this.gh) * h); if (dp !== this.dashPx) { this.dashPx = dp; this.el.style.setProperty('--dash', dp + 'px'); } }
  }
  private dashPx = -1;
  private get sgs(): number[] { return STARS2 ? (this.save.sg2 ??= []) : this.save.sg; }   // ?stars2 keeps its own star marks
  paused = false; private pzGo = false; private qIc = 'p';
  /** pause the run (the button, or the app went to the background). On the map or an end card there is nothing to stop */
  pauseOn(away = false) {
    if (this.paused || !this.active || this.onMap || this.result || !this.ui.pz) return;
    this.paused = true; this.drag = null; this.ui.pz.classList.add('on'); this.ui.mvol.classList.remove('on');
    this.pzGo = !!this.ui.gobig?.classList.contains('on'); this.el.classList.add('pzon'); this.goShow(true, 'play');   // the stop's own bug button is the play button (Luke's rule: big buttons are a bug hugging the button)
    if (!away) this.snd('click', () => this.host.audio.click());
    try { this.host.audio.ctx?.suspend(); } catch { /* fine */ }
  }
  pauseOff(play = true) {
    if (!this.paused) return;
    this.paused = false; this.ui.pz.classList.remove('on'); this.drag = null; this.el.classList.remove('pzon'); if (!this.pzGo) this.goShow(false);
    this.host.audio.unlock();
    if (play) this.snd('click', () => this.host.audio.click());
  }
  render() {
    const r = this.host.renderer, s = this.soft; r.autoClear = true;
    if (RATE && !/[?&]world\b/.test(location.search)) { r.setClearColor(/[?&]dark\b/.test(location.search) ? 0x0b1121 : RATE_BG, 1); r.clear(); }   // bug test view: a plain backdrop so the bugs are easy to see (Luke 2026-12-18); ?world = the street
    else if (s && s.on) {   // the world, small and soft; then the car's hood over it, sharp
      const b = r.getDrawingBufferSize(V2), dv = CRISP || this.art?.sharp ? 1 : 2, w = Math.max(2, Math.ceil(b.x / dv)), h = Math.max(2, Math.ceil(b.y / dv));
      if (s.rt.width !== w || s.rt.height !== h) { s.rt.setSize(w, h); ((s.quad.material as THREE.ShaderMaterial).uniforms.px.value as THREE.Vector2).set(1 / w, 1 / h); }
      r.setRenderTarget(s.rt); r.render(this.bg, this.bgCam); r.setRenderTarget(null); r.render(s.scene, s.cam);
      r.autoClear = false; r.clearDepth(); r.render(s.mid, this.cam);
    } else { r.render(this.bg, this.bgCam); if (s) { r.autoClear = false; r.clearDepth(); r.render(s.mid, this.cam); } }
    r.autoClear = false; r.clearDepth(); r.render(this.scene, this.cam); r.autoClear = true;   // then the glass and all that is on it
    if (this.snapNow) { this.snapNow = false; this.takeSnap(); }
    if (this.rpNow) { this.rpNow = false; const u = this.shot(this.x, this.y + 0.4, 0.5); if (u && this.rp) this.rp.imgs.push(u); }
  }
  /** a holiday snap of the winning plunge, for the card (taken right after the frame is drawn, so the picture is there) */
  private takeSnap() { this.snap = this.shot(this.ax, this.ay - L * 0.45, 0.62); }
  private shot(x: number, y: number, size: number) {
    try {
      const c = this.host.renderer.domElement, r = c.getBoundingClientRect(), k = c.width / r.width, v = new THREE.Vector3(x, y, GZ), p = this.scr(v);
      const side = Math.min(c.width, c.height) * size, cx = THREE.MathUtils.clamp((p.x - r.left) * k, side / 2, c.width - side / 2), cy = THREE.MathUtils.clamp((p.y - r.top) * k, side / 2, c.height - side / 2);
      const o = document.createElement('canvas'); o.width = o.height = 240; o.getContext('2d')!.drawImage(c, cx - side / 2, cy - side / 2, side, side, 0, 0, 240, 240);
      return o.toDataURL('image/jpeg', 0.78);
    } catch { return ''; }
  }
  private scr(v: THREE.Vector3) { const r = this.host.renderer.domElement.getBoundingClientRect(), p = v.clone().project(this.cam); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height }; }

  update(dt: number) {
    if (!this.active || !this.dad || this.paused) return;
    { const q = this.result ? 'x' : 'p'; if (this.qIc !== q) { this.qIc = q; this.ui.quit.innerHTML = q === 'x' ? '✕' : '<i></i><i></i>'; this.ui.quit.setAttribute('aria-label', q === 'x' ? 'Map' : 'Pause'); } }   // pause in a run, back to the map from an end card
    this.ui.say.classList.toggle('hush', !this.result && (this.wp.phase === 'warn' || this.wp.phase === 'sweep' || this.sw.phase !== 'rest'));   // Dad's words never sit on top of a wiper or curve warning
    { // MUSIC: the map's waltz on the map, the stop's own theme while you play (a stinger takes over at the end card); the lift rides on top in fever, the power plunge and a boss
      if (this.onMap) this.mu.play('map'); else if (!this.result) this.mu.play(this.tune());
      if (this.musOnMap !== this.onMap) { this.musOnMap = this.onMap; this.ui.mus.style.display = this.onMap ? 'none' : ''; this.ui.mvol.classList.remove('on'); }
      this.mu.lift(!this.onMap && !this.result && (this.fev > 0 || !!this.pwr || this.sy.bossPh === 'shadow' || this.sy.bossPh === 'on' || this.sy.bossPh === 'leave' || this.hl.fin > 0));
    }
    this.shake = Math.max(0, this.shake - dt * 1.6); this.camPunch = Math.max(0, this.camPunch - dt * (this.slow > 0 ? 1.2 : 6));
    if (this.snapAt >= 0) { this.snapAt -= dt; if (this.snapAt < 0) this.snapNow = true; }
    this.rpStep(dt);
    { // the dashboard dog nods: the hum of the road, every thump on the glass, every swerve
      const k = this.shake - this.dogS; this.dogS = this.shake; if (k > 0.02) this.dogV += (this.dogA > 0 ? -1 : 1) * Math.min(2.4, 1.1 + k * 3);
      const e = Math.min(dt, 0.033); this.dogV += (-90 * this.dogA - 2.2 * this.dogV + Math.sin(this.t * 9.1) * 0.75 + Math.sin(this.t * 13.7) * 0.4 - this.swG() * 18) * e; this.dogA = THREE.MathUtils.clamp(this.dogA + this.dogV * e, -0.3, 0.3); }
    if (this.hz.rv) { if (this.hz.reviveStep(dt)) this.rejoin(true); else { this.place(0); return; } }   // the spare plunger's show: the game stands still for it
    if (this.slow > 0) { this.slow -= dt; dt *= 0.25; }   // the plunge that makes the stop plays in slow motion
    this.hush = 0;   // no slow motion on a first-time tag: Luke 2026-12-11 felt it as lag
    this.measure(); this.darkDraw();
    if (this.pwr && this.phase === 'jump') { this.powerFly(Math.min(dt, 0.05)); this.place(Math.min(dt, 0.05)); return; }   // the power plunge wind-up: time stops for everything but Dad
    if (this.zs) { this.zapShock(Math.min(dt, 0.05)); this.place(0); return; }   // ZAP: the whole glass freezes in the shock
    if (this.press > 0) this.press = Math.max(0, this.press - dt);
    if (this.hitStop > 0) { this.hitStop -= dt; this.place(0); return; }
    this.acc += Math.min(dt, 0.1);
    const zw = this.zip ? ZIP_W : 1;   // the coffee run: everything but Dad all but stops (his jumps are timed in this slow time), the sparks keep real time
    while (this.acc >= STEP) { this.acc -= STEP; this.step(STEP * zw); if (zw < 1) this.fx.step(STEP * (1 - zw)); }
    this.place(dt);
  }
  private speed() { return 6.5 + 7.5 * Math.min(1, this.time / 55); }
  private step(dt: number) {
    this.t += dt; this.dtNow = dt;
    this.squashV += (-this.squash * 420 - this.squashV * 16) * dt; this.squash += this.squashV * dt;
    if (CUP2) { const on = PLUNGER === 'b' && (this.phase === 'hang' || this.phase === 'ready' || this.phase === 'wiped'); if (!on) this.sagHold = 0.09; else if (this.sagHold > 0) this.sagHold -= dt; const to = on && this.sagHold <= 0 ? 1 : 0, k = on ? 150 : 520, c = on ? 11 : 40; this.sagV += ((to - this.sag) * k - this.sagV * c) * dt; this.sag += this.sagV * dt; }
    if (this.smooshT >= 0) this.smooshT += dt;
    const playing = this.phase === 'hang' || this.phase === 'jump' || this.phase === 'fall';
    if (playing) { this.time += dt; this.spawnStep(dt); this.chatStep(dt); this.beatStep(); if (!this.halfSaid && this.got >= LEVELS[this.lv].need / 2) { this.halfSaid = true; this.beat('half', 0.8); } if (this.joe > 0) { this.joe -= dt; this.joeDraw(); if (this.joe <= 0) { this.joe = 0; this.host.audio.tone('sine', 660, 330, 0.3, 0.12); this.say('Wearing off.', 1); } if (Math.floor(this.joe) !== Math.floor(this.joe + dt)) this.goalText(); } }
    this.wvStep(dt, playing);
    this.worldStep(dt); this.sqStep(dt); this.zipStep(dt); this.wiperStep(dt, playing); this.swerveStep(dt, playing); this.hailStep(dt, playing); this.sprStep(dt, playing); this.ballStep(dt, playing); this.hz.step(dt, playing);
    // everything on the glass slides down
    for (let i = this.things.length - 1; i >= 0; i--) {
      const k = this.things[i]; if (this.phase !== 'ready') k.y -= k.v * dt;
      k.born += dt; if (k.hoodD) this.hoodStep(k, dt);
      if (k.kind !== 'wide') {
        if (k.pop !== undefined) {   // sucked into the cup
          if (k.sh) { this.layer.remove(k.sh); k.sh = undefined; }
          k.pop += this.zip ? dt / ZIP_W : dt; const D = k.body ? 0.2 : 0.16, u = Math.min(1, k.pop / D); k.m.position.x = k.x;
          if (k.body && k.kind === 'small') {   // it swells up past bursting, shakes, and goes
            { const fm = k.body.getObjectByName('flat'); if (fm && !fm.visible) { fm.visible = true; const cm = k.body.getObjectByName('calm'), hm = k.body.getObjectByName('hit'); if (cm) cm.visible = false; if (hm) hm.visible = false; } }   // one of Luke's own: squashed under the cup
            if (k.spr) { const cd = k.body.getObjectByName('card') as THREE.Mesh | undefined, K = SPRS[k.spr.key]; if (cd && k.spr.f !== K.squash) { k.spr.f = K.squash; sprFrame(cd, K.squash, K); const c3 = k.body.getObjectByName('card3'); if (c3) c3.visible = false; const sd = k.body.getObjectByName('shade'); if (sd) sd.visible = false; } }
            const a = Math.min(1, u / 0.4), sw = u < 0.4 ? 1 + 0.5 * a * a : Math.max(0, 1.5 * (1 - (u - 0.4) / 0.6) ** 2);
            k.m.scale.set(sw * (1 + 0.08 * Math.sin(k.pop * 120)), sw * (1 - 0.08 * Math.sin(k.pop * 120)), sw); if (k.belly) { const bu = (k.belly.material as THREE.ShaderMaterial).uniforms; bu.uBeat.value = 1 + 3 * a; bu.uT.value += dt * 8; } if (k.face) { k.face.uBeat.value = 2.5 * a; k.face.uGlow.value = 2.5 * a; k.face.uBulge.value = 1.4; k.face.uJaw.value = 1.1; }
            if (k.seal) k.seal.scale.multiplyScalar(1 + dt * 6);
          } else { k.m.scale.setScalar((1 - u) * (1 + 0.5 * Math.sin(u * 3.14))); k.m.rotation.z += dt * 20; }
          if (u >= 1) { this.bye(k); if (k.tongue) this.layer.remove(k.tongue); if (k.tag) k.tag.remove(); this.things.splice(i, 1); continue; }
        } else if (k.fly && k.born < k.fly) {
          // out of the distance, straight at the glass. Its shadow on the glass shows where
          const u = k.born / k.fly, e = u * u * u; if (k.sh) { k.sh.scale.setScalar(0.35 + 0.65 * u); (k.sh.material as THREE.MeshBasicMaterial).opacity = 0.25 + 0.6 * u; for (const c of k.sh.children) ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.25 + 0.7 * u; } k.m.position.set(k.x * e, 0.4 + (k.y - 0.4) * e, -46 + (GZ - 0.02 + 46) * e); k.m.scale.setScalar(1); if (k.body) this.bodyStep(k, dt, true); continue;
        } else {
          if (k.sh) { this.layer.remove(k.sh); k.sh = undefined; }
          if (k.fly && k.born - dt < k.fly) { this.splat(k); if (k.boss && !k.body) this.bossSlam(k); if (!k.boss) this.bugHit(k); this.nameBug(k); { const key = k.swell !== undefined ? 'puff' : k.sp ? k.sp : k.gold ? 'gold' : ''; if (key && !this.teach(key, k.x, k.y) && (this.save.taught[key] || 0) < 2) this.pend = { key, k }; } if (k.nw !== undefined) { if (this.tipT < performance.now()) this.pop(k.x, k.y + 1.1, 'NEW BUG!', 'g'); k.nw = undefined; } if (k.gold) for (const o of this.bodies()) if (o !== k && Math.hypot(o.x - k.x, o.y - k.y) < 3.5) this.feel(o, 'ooh', 1.6, k.x, k.y); }
          if ((k.gold || k.shiny !== undefined || k.rb) && this.phase !== 'ready') { k.tm = (k.tm ?? 5) - dt; if (k.halo) { k.halo.scale.setScalar(1 + 0.18 * Math.sin(k.born * 9)); k.halo.rotation.z += dt * 1.5; } if (Math.floor(k.born * 5) !== Math.floor((k.born - dt) * 5)) this.twinkle(k.x + (Math.random() - 0.5) * 1.6, k.y + (Math.random() - 0.5) * 1.6); if (k.tm <= 0) { k.pop = 0; this.pop(k.x, k.y, 'GONE', ''); this.snd('fever_off', () => this.host.audio.tone('sine', 900, 300, 0.25, 0.2), { rate: 1.3 }); } }
          const u = Math.min(1, (k.born - (k.fly || 0)) / 0.16); k.m.position.x = k.x; k.m.position.z = GZ - 0.02; k.m.scale.setScalar(1 + 0.7 * (1 - u) * Math.cos(u * 4));
          if (k.body) { k.m.scale.setScalar(1); this.bodyStep(k, dt, false); }
          if (BOOM && k.kind === 'small' && k.pop === undefined && this.boomStep(k, dt)) continue;
          if (k.qf !== undefined && k.pop === undefined && this.porcStep(k, dt)) continue;
          if (k.zb && k.pop === undefined && this.zapBugStep(k, dt)) { this.bye(k); this.things.splice(i, 1); continue; }
          if (k.ss && k.pop === undefined) { if (this.stormBugStep(k, dt)) { this.bye(k); this.things.splice(i, 1); } continue; }
          if (k.gait && k.pop === undefined && this.moveStep(k, dt)) continue;
          if (k.kind === 'small' && k.pop === undefined) { this.scootStep(k, dt); if (k.swell !== undefined) this.puffStep(k, dt); if (k.mad && this.hotStep(k, dt)) { this.bye(k); this.things.splice(i, 1); continue; } }
          if (k.kind === 'cup') { k.m.scale.setScalar(1 + 0.12 * Math.sin(k.born * 8)); k.m.rotation.z = 0.2 * Math.sin(k.born * 4); if (Math.floor(k.born * 6) !== Math.floor((k.born - dt) * 6)) this.twinkle(k.x + (Math.random() - 0.5) * 1.4, k.y + (Math.random() - 0.5) * 1.4); }
          if (k.kind === 'tool' && u >= 1) { k.m.scale.setScalar(1 + 0.1 * Math.sin(k.born * 7)); k.m.rotation.z = 0.15 * Math.sin(k.born * 3); }
          if (k.kind === 'tox' && k.bird) { if (this.phase !== 'ready') { k.tm = (k.tm ?? 12) - dt; if (k.tm <= 0) k.pop = 0; (k.m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, k.tm / 1.2); } }   // the bird's gift stays slippery till it goes
          else if (k.kind === 'tox' && this.phase !== 'ready' && !OLDSPLAT && !SKM) { k.tm = (k.tm ?? SPL_LIFE) - dt; if (k.tm <= 0) k.pop = 0; const age = SPL_LIFE - k.tm; if (age > SPL_SAFE) k.stain = true; (k.m.material as THREE.MeshBasicMaterial).opacity = age < SPL_HOLD ? 1 : Math.max(0, 1 - (age - SPL_HOLD) / (SPL_LIFE - SPL_HOLD)) ** 0.8; }   // Luke 2026-12-15: too busy, splats start fading almost as soon as they hit; faint ones are safe to land on
          else if (k.kind === 'tox' && this.phase !== 'ready') { k.tm = (k.tm ?? 14) - dt; if (k.tm <= 0) k.pop = 0; const st = LEVELS[this.lv].stain, age = 14 - k.tm; if (st && age > st && !SKM) k.stain = true; (k.m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, k.tm / 1.5, st && !SKM ? Math.max(0.3, 1 - (age - st) * 0.8) : 1); }   // stain: an old splat fades to a faint stain you can land on (Luke 2026-12-14: the Highway got too busy to read)
          if (k.kind === 'tox') { const b = 1 + 0.9 * (1 - u) * Math.cos(u * 4), w = 0.11 * Math.sin(k.born * 6); k.m.scale.set(b * (1 + w), b * (1 - w) * (1 + 0.04 * Math.sin(k.born * 2.3)), 1); k.m.rotation.z = 0.08 * Math.sin(k.born * 3.1); }
          if (k.dr) this.dripStep(k);
          if (k.sp && this.creature(k, dt)) { this.bye(k); if (k.tongue) this.layer.remove(k.tongue); this.things.splice(i, 1); continue; }
          if (k.walk && this.phase !== 'ready') { k.x += k.walk * dt; if (Math.abs(k.x) > this.gw - 0.9) k.walk = -k.walk; k.m.rotation.z = Math.sin(k.born * 14) * 0.12; k.m.scale.x = Math.abs(k.m.scale.x) * (k.walk > 0 ? -1 : 1); }
        }
      }
      if (k.fling) { k.x += k.fling * dt; k.m.rotation.z += k.fling * 0.4 * dt; k.m.position.x = k.x; }   // the wiper got it
      k.m.position.y = k.y;
      if (k.y < -this.gh - 3 || Math.abs(k.x) > this.gw + 6) { this.bye(k); this.things.splice(i, 1); }
    }
    this.escStep(dt, playing);
    if (SKM) this.skStep(dt, playing);
    if (TAP) this.tapRingStep();
    if (this.fhT > 0) this.fhStep(dt);
    this.quillStep(dt); if (ZAP) this.zapStep(dt, playing); this.stormStep(dt, playing);
    this.hkStep(dt); this.bodyLate(); { const card = this.phase === 'ready' && !this.lesson && !this.hkO && !this.onMap && this.active && !this.result; this.howto.ask(card); if (card && !this.save.taught.howto && !this.howto.open && !SKM && !TAP && (!MAN_LATER || this.save.beaten.length > 0)) this.howto.show(); }   // HOW TO PLAY opens by itself once on the first stop card anyone sees, old saves too (Luke didn't get it on his) if (this.lesson) this.lessonPlace();
    this.bossStep(dt, playing); this.tutStep(); this.blastStep(dt); this.colStep(dt); if (playing) this.feverStep(dt); this.powerStep(dt); this.pwShow(playing && !this.result);
    if (this.auto && this.pw >= this.pwNeed() && this.bugs() >= 4) this.power();
    switch (this.phase) {
      case 'ready': this.th = -SWAY_A * Math.cos(this.t * SWAY_W); this.w = SWAY_A * SWAY_W * Math.sin(this.t * SWAY_W); this.x = this.ax + L * Math.sin(this.th); this.y = this.ay - L * Math.cos(this.th); break;   // a slow steady sway on the plunger till GO
      case 'hang': {
        this.swing(dt, 1); if (this.stuckT > 0) this.stuckT -= dt;
        if (this.joe > 0) this.grip = Math.min(this.grip, this.gripMax * 0.2); else if (!HOLD) this.grip += dt * (this.easy() ? 0.35 : 1) * (SKA ? 0.4 : SKC ? 0.5 : SKB ? 0 : 1) * (this.wvRest() ? 0 : 1); const u = this.grip / this.gripMax;
        if (this.webStick > 0) { this.grip = 0; this.next = null; }
        if (u > 0.5 && this.lv === 0 && this.t > 0.2 && !this.result && !this.pend && !this.things.some((k) => k.gold)) this.teach('grip', this.ax, this.ay);
        if (u > 0.45) { this.peelSq -= dt; if (this.peelSq <= 0) { this.snd('peel', () => this.host.audio.rubberSqueak(u), { rate: 0.85 + u * 0.4, vol: 0.6 + u * 0.6, pan: this.panX(this.ax) }); this.peelSq = THREE.MathUtils.lerp(0.3, 0.08, (u - 0.45) / 0.55); } }
        if (this.t > 0.14 && this.target === SLAM) { this.target = HANG; this.poseK = 10; }
        if (this.hitNow()) { this.wipe(); return; }
        if (!this.result && this.got >= LEVELS[this.lv].need && !LEVELS[this.lv].hail) { this.target = HANG; this.poseK = 10; this.win(); break; }
        if (this.next && this.t > 0.05) { const n = this.next; this.next = null; this.act(n); break; }
        if (u >= 1) this.letGo();
        break;
      }
      case 'jump': {
        if (this.pwr) { this.powerFly(dt); break; }
        const j = this.jump; j.t += dt; const u = Math.min(1, j.t / j.dur), e = u * u * (3 - 2 * u);
        this.x = j.x0 + (j.x1 - j.x0) * e; this.y = j.y0 + (j.y1 - j.y0) * e + Math.sin(Math.PI * u) * 0.5;
        this.z = -JUMP_Z * Math.sin(Math.PI * u);
        if (u > 0.3 && this.target === PUSH) { this.target = FLY; this.poseK = 14; }
        if (u > 0.68 && this.target !== STAB) { this.target = STAB; this.poseK = 40; }
        if (u >= 1) { this.z = 0; this.land(); }
        break;
      }
      case 'fall': {
        this.vy -= G * dt; this.y += this.vy * dt; this.x += this.vx * dt; this.vx *= 1 - dt * 2;
        this.z += (-1.3 - this.z) * Math.min(1, dt * 6);
        if (this.y < -this.gh - 2.5 || Math.abs(this.x) > this.gw + 2.6) { this.host.audio.fall?.(); this.lose(); }
        break;
      }
      case 'wiped': {
        // plastered on the glass, sliding down it face first
        this.wipeV += 26 * dt; this.y -= this.wipeV * dt; this.x += this.wipeX * dt; this.wipeX *= 1 - dt * 2; this.ax = this.x; this.ay = this.y + L;
        this.smearT -= dt; if (this.smearT <= 0) { this.smearT = 0.05; this.addMark('smear', this.x, this.y + 1.1); }
        if (this.t > 0.12 && this.t - dt <= 0.12) this.snd('brace', () => this.host.audio.smoosh(), { rate: 1.3 });
        if (this.y < -this.gh - 2.5) this.lose();
        break;
      }
      case 'over': if (this.result === 'win') this.swing(dt, 0.6); if (this.t > (this.result === 'win' ? 0.45 : LOSE_ALL)) (this.ui.over.querySelector('.t') as HTMLElement).classList.add('on'); break;
    }
    this.markStep(dt); this.starStep(dt);
    if (LEVELS[this.lv].hail && this.phase !== 'over') this.fx.weather(dt, this.gw, this.gh, -this.gh + this.dashH + 1, this.phase !== 'ready');
    this.fx.step(dt);
  }
  /** the curve (Luke 2026-12-12: it has to be an event with a consequence): a sign with the arrow and a horn, then the tyres squeal, the whole view swings
   *  and Dad is thrown sideways. PRESS AND HOLD to brace: the cup locks on (bigger, it stops sliding). Not holding: the cup slides and peels, and he is FLUNG. */
  private sw = { phase: 'rest' as 'rest' | 'warn' | 'go', t: 0, dir: 1, next: 13, held: 0, lock: 0, slid: false };
  private swG() { const s = this.sw; return s.phase === 'go' ? s.dir * Math.sin(Math.PI * Math.min(1, s.t / SW_GO)) : 0; }
  /** a thumb held down on the glass (not a flick) */
  /** a boss fight is its own set piece (balancing pass): no wiper and no curve on top of it, he has enough going on */
  private bossOn() { const b = this.sy.bossPh; return b !== 'none' && b !== 'dead'; }
  private bracing() { const d = this.drag; return !!d && this.phase === 'hang' && performance.now() - (d.t0 ?? 0) > 90 && this.flickLen(d) < TAP_MAX; }
  private swerveStep(dt: number, playing: boolean) {
    const s = this.sw; s.t += dt;
    const br = (s.phase !== 'rest') && (this.bracing() || (this.webStick > 0 && this.phase === 'hang')); if (br && this.drag) this.drag.br = true;
    s.lock += ((br ? 1 : 0) - s.lock) * Math.min(1, dt * 14);
    if (s.phase === 'rest') {
      if (playing && LEVELS[this.lv].swerve && this.time > s.next && this.wp.phase === 'rest' && (!LEVELS[this.lv].wiper || this.wp.next - this.time > 4.2) && !this.bossOn() && this.hl.phase === 'calm' && !this.hz.busy()) {
        s.phase = 'warn'; s.t = 0; s.dir = Math.random() < 0.5 ? -1 : 1; s.held = 0; s.slid = false;
        this.save.taught.swerve ??= 1; this.ui.warn.innerHTML = `<span><small>HOP OFF THE GLASS!</small>${s.dir > 0 ? 'CURVE ⮕' : '⬅ CURVE'}</span>`; this.ui.warn.classList.add('on', 'curve'); this.host.vibrate(40);
        this.snd('horn', () => { this.host.audio.tone('square', 392, 392, 0.16, 0.07); this.host.audio.tone('square', 466, 466, 0.16, 0.06); this.host.audio.tone('square', 392, 392, 0.3, 0.07, 0.24); this.host.audio.tone('square', 466, 466, 0.3, 0.06, 0.24); });   // the horn
        this.teach('swerve', this.ax, this.ay + 1.2, false);
      }
    } else if (s.phase === 'warn') {
      if (br && this.phase === 'hang') this.grip = Math.max(0, this.grip - dt * 1.6);   // braced early: it holds
      if (s.t > SW_WARN) { s.phase = 'go'; s.t = 0; this.ui.warn.classList.remove('on', 'curve'); if (!this.sx.play('tyres')) { this.host.audio.screech(SW_GO, false); this.host.audio.screech(SW_GO * 0.8, true); } this.shake = 0.35; this.host.vibrate(120); }
    } else {
      const g = this.swG();
      if (this.phase === 'hang') {
        if (br) { s.held += dt; this.grip = Math.max(0, this.grip - dt * 1.6); }
        else {   // the cup slides across the glass and peels
          this.grip += dt * 3.6 * Math.abs(g); this.ax = THREE.MathUtils.clamp(this.ax + g * 1.8 * dt, -this.gw + 0.6, this.gw - 0.6);
          if (!s.slid && Math.abs(g) > 0.4) { s.slid = true; this.snd('letgo', () => this.host.audio.rubberSqueak(1), { vol: 0.7, rate: 1.1 }); this.pop(this.ax, this.ay + 1, 'HOP OFF!', 'e r'); }
        }
      }
      if (this.phase === 'fall') this.vx += g * 30 * dt;
      for (const k of this.things) if (k.kind === 'small' && k.boss === undefined && this.live(k)) k.x = THREE.MathUtils.clamp(k.x + g * 0.8 * dt, -this.gw + 0.7, this.gw - 0.7);   // everything on the glass leans with it
      if (s.t > SW_GO) {
        s.phase = 'rest'; { const g = LEVELS[this.lv].swg; s.next = this.time + (g ? g[1] + Math.random() * g[2] : 11 + Math.random() * 6); }
        if (s.held > SW_GO * 0.5 && this.phase === 'hang' && !this.result) { const add = PTS * 5 * this.mult(); this.gain(add); this.pop(this.ax, this.ay + 1.3, 'HELD ON! +' + add, 'g'); this.snd('sparkle', () => this.host.audio.magic()); this.pwAdd(); this.beat('swerve', 0.6); }
      }
    }
    const g = this.swG(), wrn = s.phase === 'warn' ? Math.sin(s.t * 40) * 0.012 : 0;
    this.world.rotation.z = -g * 0.24 + wrn; this.world.position.x = -g * 13; this.dash.rotation.z = g * 0.05;
  }
  private swing(dt: number, k = 1) {
    this.w += -(G * 0.8 * k / L) * Math.sin(this.th) * dt; this.w += this.swG() * G * 1.5 / L * Math.cos(this.th) * dt; this.w *= 1 - dt * 0.3; this.th += this.w * dt;
    this.th = THREE.MathUtils.clamp(this.th, -1.35, 1.35);
    this.x = this.ax + L * Math.sin(this.th); this.y = this.ay - L * Math.cos(this.th);
  }

  // ---------------------------------------------------------------- things coming down the screen
  private addThing(kind: Thing['kind'], x: number, w: number, h: number, tex: THREE.Texture, dy = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
    const y = this.gh + h / 2 + 0.5 + dy; m.position.set(x, y, GZ - 0.02); m.renderOrder = 4; this.layer.add(m);
    // the picture has a soft edge and a shadow: the part that hits is a bit smaller
    this.things.push({ m, x, y, w: w * 0.92, h: h * 0.72, v: this.speed(), counted: false, kind, born: 0 });
  }
  /** NEAR MISS (Luke 2026-12-17: "if you get close to plunging a bug but just miss ... have them drop to the hood and sit on it before recovering.
   *  not every time but the odd time"): about one near miss in five, a sprite bug with a sitting clip faints off the glass, lands on the hood,
   *  sits there seeing stars, then flaps back up to where he was. He can be plunged while he is down. ?hood = every near miss (to test) */
  private hoodDrop(cx: number, cy: number) {
    let best: Thing | undefined, bd = 1.9;
    for (const k of this.things) if (k.kind === 'small' && k.spr && SPRS[k.spr.key].acts?.sit && !k.hoodD && k.boss === undefined && !k.gold && this.live(k)) { const d = Math.hypot(k.x - cx, k.y - cy); if (d < bd) { bd = d; best = k; } }
    if (!best || !(HOOD_ALL || Math.random() < 0.2)) return;
    best.hoodD = { ph: 'fall', t: 0, y0: best.y, v: -2.2 }; this.emote(best, '!'); this.snd('peel', () => this.host.audio.rubberSqueak(0.3), { vol: 0.5, rate: 0.8, pan: this.panX(best.x) });
  }
  private hoodStep(k: Thing, dt: number) {
    const h = k.hoodD!, hy = -this.gh + this.dashH + HOOD_Y; h.t += dt; if (this.phase !== 'ready') { k.y += k.v * dt; h.y0 -= k.v * dt; }   // off the glass he does not slide with it; his spot on it does
    if (h.ph === 'fall') { h.v += 26 * dt; k.y -= h.v * dt; if (k.y <= hy) { k.y = hy; h.ph = 'sit'; h.t = 0; if (SPRFX) this.fx.puff(k.x, k.y - 0.75); else this.stars(k.x, k.y + 0.5); this.shake = Math.max(this.shake, 0.06); this.sx.play('bug_tap', { pan: this.panX(k.x), vol: 0.6, rate: 0.7 }); k.jv = (k.jv || 0) + 6; } }
    else if (h.ph === 'sit') { k.y = hy; if (h.t > 2.8) { h.ph = 'up'; h.t = 0; } }
    else { const u = Math.min(1, h.t / 0.9), e = u * u * (3 - 2 * u), top = Math.max(h.y0, hy + 1.2); k.y = hy + (top - hy) * e; if (u >= 1) k.hoodD = undefined; }
  }
  private birdTx: THREE.Texture | null = null;
  /** the bird's gift (hazards.ts): a white splat that stays slippery till it fades or the wiper takes it */
  private birdSplat(x: number, y: number) {
    if (!this.birdTx) { this.birdTx = new THREE.TextureLoader().load('plunge/haz/birdsplat.webp'); this.birdTx.colorSpace = THREE.SRGBColorSpace; }
    this.addThing('tox', x, 2.5, 2.5 * 302 / 420, this.birdTx); const k = this.things[this.things.length - 1]; k.y = y; k.v = 0; k.born = 0; k.fly = 0; k.bird = true; k.tm = 12; k.m.position.set(x, y, GZ - 0.03);
  }
  private bugs() { let n = 0; for (const k of this.things) if (k.kind === 'small' && k.pop === undefined) n++; return n; }
  /** a bug that lands on him takes him off the glass. Off the glass (a tap) is safe */
  private bugHit(k: Thing) {
    if (k.kind !== 'small' || this.result || SKM) return;   // the one-skill tests: nothing lands on him
    if (this.phase !== 'hang' || this.t < 0.03) { if (k.aim && k.body) { this.feel(k, 'ooh', 1.4, this.x, this.y + 1); this.emote(k, '?'); } return; }   // he dodged it: where did he go
    const cx = this.ax + Math.sin(this.th) * L * 0.6, cy = this.ay - Math.cos(this.th) * L * 0.6;
    if (Math.hypot(k.x - this.ax, k.y - this.ay) > 0.95 && Math.hypot(k.x - cx, k.y - cy) > 0.85) { if (k.body && Math.hypot(k.x - this.ax, k.y - this.ay) < 2.3) { this.feel(k, 'ooh', 1.2, this.ax, this.ay); if (k.aim) this.emote(k, '?!'); } return; }   // just missed him
    this.hitStop = Math.max(this.hitStop, 0.1); this.stars(this.ax, this.ay - 0.6);
    this.knock(OUCH[Math.floor(Math.random() * OUCH.length)], Math.sign(this.ax - k.x || (Math.random() - 0.5)) * 5);
  }
  private live(k: Thing) { return k.pop === undefined && !k.dart && !k.off && k.born >= (k.fly || 0) && !(k.zb && k.zb.h >= 0) && !(k.ss && k.ss.ph === 'drop'); }
  /** he loses his hold and drops (a flick can still save him) */
  private knock(line: string, vx = 0, cause = 'bug') {
    if (this.pwr || this.hk()) return;   // nothing touches him in the middle of the power plunge, or in his first minute
    this.cause = cause; this.host.audio.yelp?.('dad'); this.host.vibrate(50); this.shake = 0.3; this.say(line, 1.2); this.chain = 0; this.setChain(); this.addMark('ring', this.ax, this.ay);
    this.vy = 2; this.vx = vx; this.target = FLY; this.poseK = 10; this.smooshT = -1; this.stuckT = 0; this.next = null; this.go('fall'); this.noSave = cause === 'hail';   // the hail is final: no flick saves him (Luke 2026-12-23)
    this.laugh();
  }
  /** the ones with attitude. Returns true when it is gone */
  private creature(k: Thing, dt: number): boolean {
    const playing = this.phase === 'hang' || this.phase === 'jump' || this.phase === 'fall'; if (!playing) return false;
    k.tm = (k.tm || 0) + dt; const t = k.tm, cx = this.ax + Math.sin(this.th) * L * 0.6, cy = this.ay - Math.cos(this.th) * L * 0.6;
    if (k.sp === 'bee') {
      if (k.dart) {   // it comes at him, stinger first
        k.x += k.dart.x * dt; k.y += k.dart.y * dt; k.m.position.x = k.x; k.m.rotation.z = Math.sin(t * 60) * 0.15;
        if (this.phase === 'hang' && (Math.hypot(k.x - cx, k.y - cy) < 0.75 || Math.hypot(k.x - this.ax, k.y - this.ay) < 0.6)) { this.knock('Right in the flannel.', k.dart.x * 0.3, 'bee'); return true; }
        if (Math.abs(k.x) > this.gw + 2 || Math.abs(k.y) > this.gh + 2) { this.beat('bee', 0.7); return true; }
        return false;
      }
      if (t > 1.8) { k.m.rotation.z = Math.sin(t * 50) * 0.22 * Math.min(1, (t - 1.8) / 0.6); k.m.scale.setScalar(1 + 0.12 * Math.min(1, (t - 1.8))); if (this.sx.has('bee_buzz')) { if (t - dt <= 1.8) this.sx.play('bee_buzz', { pan: this.panX(k.x) }); } else if (Math.floor(t * 9) !== Math.floor((t - dt) * 9)) this.host.audio.tone('sawtooth', 210, 230, 0.08, 0.05); }
      if (t > 3 && this.phase === 'hang') { const d = Math.hypot(cx - k.x, cy - k.y) || 1; k.dart = { x: (cx - k.x) / d * 10, y: (cy - k.y) / d * 10 }; this.snd('bee_dart', () => this.host.audio.tone('sawtooth', 240, 420, 0.3, 0.12), { pan: this.panX(k.x) }); }
    } else if (k.sp === 'frog') {
      const c = t % 3.6, side = k.side || 1, reach = this.gw * 2 - 1.6;
      if (!k.tongue) { k.tongue = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.3), new THREE.MeshBasicMaterial({ color: 0xff6f91, transparent: true, depthWrite: false, toneMapped: false })); k.tongue.renderOrder = 4; k.tongue.visible = false; this.layer.add(k.tongue); }
      if (c > 2.2 && c < 3) { k.m.scale.setScalar(1 + 0.16 * Math.abs(Math.sin((c - 2.2) * 12))); if (c - dt <= 2.2) this.snd('frog_croak', () => this.host.audio.tone('square', 110, 160, 0.3, 0.14), { pan: this.panX(k.x) }); }
      const out = c >= 3 && c < 3.5; k.tongue.visible = out;
      if (out) {
        const u = (c - 3) / 0.5, len = reach * Math.sin(Math.PI * Math.min(1, u * 1.15));
        if (c - dt < 3) this.snd('frog_tongue', () => this.host.audio.tone('sine', 300, 900, 0.14, 0.2), { pan: this.panX(k.x) });
        k.tongue.scale.x = Math.max(0.01, len); k.tongue.position.set(k.x - side * (0.5 + len / 2), k.y + 0.1, GZ - 0.015);
        const tipX = k.x - side * (0.5 + len), inX = (px: number) => side > 0 ? px > tipX - 0.3 && px < k.x : px < tipX + 0.3 && px > k.x;
        if (this.phase === 'hang' && this.t > 0.05 && ((Math.abs(this.ay - k.y) < 0.6 && inX(this.ax)) || (Math.abs(cy - k.y) < 0.5 && inX(cx)))) { this.knock('It licked me.', side * 7, 'frog'); }
      }
    }
    return false;
  }
  /** what is left of a plunged bug: a green splat. The cup will not hold on it. The wiper takes it off (no wiper at this stop: it dries up) */
  private gooT: Record<number, THREE.Texture> = {};
  /** the green goo picture, recoloured */
  private gooTex(col: number) {
    if (this.gooT[col]) return this.gooT[col];
    const gi = GOO.indexOf(col), src = this.toxV[(gi >= 0 ? gi : col) % 2 ? 2 : 0] ?? this.toxT;      // two fat splat shapes: each kind of bug always leaves its own (the starburst one is for goo that gets thrown)
    const t = this.gooTint(src, col); if (!t) return this.toxT!; return (this.gooT[col] = t);
  }
  /** a green goo picture in another bug's colour: same light, same white shine */
  private gooTint(src: THREE.Texture | null | undefined, col: number) {
    const im = src?.image as HTMLImageElement | undefined; if (!im || !im.width) return null;
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d')!; g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), p = d.data, R = (col >> 16) & 255, G = (col >> 8) & 255, B = col & 255;
    for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const mx = Math.max(p[i], p[i + 1], p[i + 2]), mn = Math.min(p[i], p[i + 1], p[i + 2]), l = mx / 255, w = mn / 255 * (mn > 150 ? 1 : 0.35); p[i] = Math.min(255, R * l * (1 - w) * 1.15 + 255 * w); p[i + 1] = Math.min(255, G * l * (1 - w) * 1.15 + 255 * w); p[i + 2] = Math.min(255, B * l * (1 - w) * 1.15 + 255 * w); }
    g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  /** what was inside comes out */
  private guts(x: number, y: number, col: number, n = 16) {
    this.fx.burst(x, y, col, THREE.MathUtils.clamp(0.55 + n / 32, 0.75, 1.9));   // vfx.ts: core, ring, thrown goo (some sticks and runs), mist
  }
  private dropT: Record<number, THREE.Texture> = {};
  /** one wet drop of what was inside: thick, shiny, a bright spot where the light hits it */
  private dropTex(col: number) {
    return this.dropT[col] ??= canvasTex(64, 64, (g) => {
      const c = new THREE.Color(col), hex = (k: THREE.Color) => '#' + k.getHexString(), lite = c.clone().lerp(new THREE.Color(0xffffff), 0.4), dark = c.clone().multiplyScalar(0.5);
      g.clearRect(0, 0, 64, 64); const gr = g.createRadialGradient(26, 24, 3, 32, 32, 29); gr.addColorStop(0, hex(lite)); gr.addColorStop(0.6, hex(c)); gr.addColorStop(0.92, hex(c.clone().lerp(dark, 0.5))); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 29, 0, 6.3); g.fill();
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(22, 20, 8, 5, -0.7, 0, 6.3); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(41, 44, 3, 0, 6.3); g.fill();
    });
  }
  private gutG: THREE.PlaneGeometry | null = null;
  private leaveSplat(x: number, y: number, col = GOO[0]) {
    this.guts(x, y, col);
    // a splat about the size of the bug that made it (Luke, 2026-12-12); how close is slippery has not changed
    const sz = LEVELS[this.lv].story ? 1.55 : 2.0; this.addThing('tox', x, sz, sz, col === GOO[0] ? this.toxT! : this.gooTex(col)); const k = this.things[this.things.length - 1]; k.y = y; k.v = 0; k.born = 0; k.fly = 0; k.m.position.set(x, y, GZ - 0.03); k.m.rotation.z = Math.random() * 6.28; if (Math.random() < 0.5) k.m.scale.x *= -1; if (SKM) k.tm = 2.5;   // Luke liked the old splats better (2026-12-12)
    this.splatDrips(k, col, sz);   // drips run out from under it and stay on the glass till the wiper (Luke's pick A, 2026-12-14)
    let n = 0; for (const t of this.things) if (t.kind === 'tox' && t.pop === undefined) n++;
    if (n > 9) { const o = this.things.find((t) => t.kind === 'tox' && t.pop === undefined); if (o) o.pop = 0; }
  }
  private dripT: Record<number, THREE.Texture> = {}; private dripG: THREE.PlaneGeometry | null = null; private lobeC = new Map<THREE.Texture, { x: number; y: number; w: number }[]>();
  /** the drip picture (public/plunge/drip.png: neck, run, fat bead, lit like the splats) in this goo's colour */
  private dripTex(col: number) {
    if (this.dripT[col]) return this.dripT[col];
    const t = col === GOO[0] ? this.dripPic : this.gooTint(this.dripPic, col); if (t) this.dripT[col] = t; return t;
  }
  /** where a splat picture's lobes hang lowest: drips come out of those (x, bottom y, lobe width, all in picture units -0.5..0.5) */
  private lobes(tex: THREE.Texture) {
    const got = this.lobeC.get(tex); if (got) return got;
    const im = tex.image as HTMLImageElement | undefined; if (!im || !im.width) return [];
    const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!; g.drawImage(im, 0, 0, N, N);
    const a = g.getImageData(0, 0, N, N).data, on = new Uint8Array(N * N), body = new Uint8Array(N * N);
    for (let i = 0; i < N * N; i++) on[i] = a[i * 4 + 3] > 140 ? 1 : 0;
    const st = [(N >> 1) * N + (N >> 1)]; body[st[0]] = 1;   // the main blob only, not the loose drops baked round it
    while (st.length) { const i = st.pop()!, x = i % N, y = (i / N) | 0; for (const j of [x > 0 ? i - 1 : -1, x < N - 1 ? i + 1 : -1, y > 0 ? i - N : -1, y < N - 1 ? i + N : -1]) if (j >= 0 && on[j] && !body[j]) { body[j] = 1; st.push(j); } }
    const bot = new Int16Array(N).fill(-1); for (let x = 0; x < N; x++) for (let y = N - 1; y >= 0; y--) if (body[y * N + x]) { bot[x] = y; break; }
    const out: { x: number; y: number; w: number }[] = [];
    const cand = [...Array(N).keys()].filter((x) => bot[x] > N * 0.66 && [-5, -3, -1, 1, 3, 5].every((k) => x + k < 0 || x + k >= N || bot[x + k] <= bot[x])).sort((p, q) => bot[q] - bot[p]);
    for (const x of cand) {
      if (out.some((o) => Math.abs((o.x + 0.5) * N - x) < 14)) continue;
      const r = bot[x] - 9; let l = x, rr = x; while (l > 0 && body[r * N + l - 1]) l--; while (rr < N - 1 && body[r * N + rr + 1]) rr++;
      out.push({ x: (x + 0.5) / N - 0.5, y: 0.5 - (bot[x] + 1) / N, w: (rr - l + 1) / N }); if (out.length >= 4) break;
    }
    this.lobeC.set(tex, out); return out;
  }
  /** two or three drips grow out of the splat's lowest lobes, one piece with it: same jelly, same light, the neck melts into the lobe, a fat bead at the tip. They stay till the splat goes */
  private splatDrips(k: Thing, col: number, sz: number) {
    const map = this.dripTex(col), lb = this.lobes((k.m.material as THREE.MeshBasicMaterial).map!); if (!map || !lb.length) return;
    const n = Math.min(lb.length, Math.random() < 0.45 ? 3 : 2), pick = lb.slice().sort(() => Math.random() - 0.5).slice(0, n);
    pick.forEach((o, i) => {
      const w = THREE.MathUtils.clamp(o.w * sz * 0.95, 0.14, 0.34), u = { uH: { value: 0.01 }, uN: { value: w * 0.875 }, uB: { value: w * 0.818 } };
      const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
      mat.onBeforeCompile = (sh) => {   // a stretchy middle: the neck and the bead keep their shape however long the run gets
        Object.assign(sh.uniforms, u);
        sh.fragmentShader = 'uniform float uH, uN, uB;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
          float dy = (1.0 - vMapUv.y) * uH, dk = min(1.0, uH / (uN + uB)), dn = uN * dk, db = uB * dk, dv;
          if (dy < dn) dv = dy / dn * 0.21875; else if (dy > uH - db) dv = 0.7955 + (dy - (uH - db)) / db * 0.2045; else dv = 0.21875 + (dy - dn) / max(1e-4, uH - dn - db) * (0.7955 - 0.21875);
          diffuseColor *= textureGrad(map, vec2(vMapUv.x, 1.0 - dv), dFdx(vMapUv), dFdy(vMapUv));   // the plain uv's slope picks the mip, so the squeezed middle doesn't blur to grey`);
      };
      const m = new THREE.Mesh(this.dripG ??= new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0), mat); m.name = 'drip'; m.renderOrder = 4;
      m.position.set(o.x * sz, (o.y + 0.075) * sz, 0.004); m.scale.set(w, 1, 1);
      const h0 = w * 1.1; (k.dr ??= []).push({ m, u: u as unknown as Record<string, { value: number }>, h0, H: w * 1.7 + 0.1 + Math.random() * 0.55 * (i === 0 ? 1.25 : 0.75), d: 0.05 + Math.random() * 0.2 }); k.m.add(m);
    });
  }
  private dripStep(k: Thing) {
    if (!k.dr) return; const t = k.born - (k.fly || 0), op = (k.m.material as THREE.MeshBasicMaterial).opacity;
    for (const d of k.dr) {
      const u = Math.max(0, t - d.d), H = d.h0 * Math.min(1, 0.35 + u * 4) + (d.H - d.h0) * (1 - Math.exp(-u / 0.6)) + Math.min(0.1, u * 0.01);   // swells out of the lobe, runs, then creeps
      d.m.scale.y = H; d.u.uH.value = H; (d.m.material as THREE.MeshBasicMaterial).opacity = op;
    }
  }
  /** a drop of goo on the glass that runs down slowly, then thins out */
  private drip(x: number, y: number, col: number, wait = 0, r = 0.2) {
    const m = new THREE.Mesh(this.gutG ??= new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: this.dropTex(col), transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    m.position.set(x, y, GZ - 0.02); m.scale.set(r, r * 1.15, 1); m.renderOrder = 4; this.layer.add(m);
    this.marks.push({ m, t: -wait, life: 2.6 + Math.random(), kind: 'drip', s: r });
  }
  private sq() { return this.save.tools.includes('SQUEEGEE'); }
  /** it hits the glass */
  private splat(k: Thing) {
    this.addMark('wave', k.x, k.y); this.fx.thump(k.x, k.y, k.col ?? (k.sp ? SPGOO[k.sp] : GOO[0]), k.kind === 'tox' ? 1.4 : k.boss !== undefined ? 2 : 0.9); this.shake = Math.max(this.shake, k.kind === 'tox' ? 0.12 : 0.06);
    if (k.kind === 'tox') this.snd('tox_splat', () => { this.host.audio.smoosh(); this.host.audio.tone('sawtooth', 120, 60, 0.18, 0.1); }, { pan: this.panX(k.x) }); else this.snd('bug_splat', () => { this.host.audio.tone('square', 190, 80, 0.05, 0.09); this.host.audio.tone('sine', 520, 160, 0.07, 0.1); }, { pan: this.panX(k.x), vol: 0.8 });
    this.host.vibrate(k.kind === 'tox' ? 20 : 8);
  }
  /** a bug hits the windshield and stays there */
  /** a creature as a real 3D model (life test: the grub with the snail-shell hat stands in for the ladybug) */
  private crit: { calm?: THREE.Object3D; hit?: THREE.Object3D; flat?: THREE.Object3D }[] = CRIT.map(() => ({}));
  /** the phone dropped the graphics and three.js brought them back: every picture uploads again by itself, but the room
   *  light (rendered, not loaded) is gone, so a fresh one goes everywhere the old one was */
  swapEnv(n: THREE.Texture) {
    const old = this.host.env; this.host.env = n;
    const roots: (THREE.Object3D | null | undefined)[] = [this.scene, this.bg, this.soft?.mid, this.icoSc, ...this.crit.flatMap((c) => [c.calm, c.hit]), ...Object.values(this.sp3).flatMap((c) => [c.calm, c.hit])];
    for (const r of roots) {
      if (!r) continue; if ((r as THREE.Scene).isScene && (r as THREE.Scene).environment === old) (r as THREE.Scene).environment = n;
      r.traverse((o) => { const ms = (o as THREE.Mesh).material; if (!ms) return; for (const m of Array.isArray(ms) ? ms : [ms]) { const mm = m as THREE.MeshStandardMaterial; if (mm.envMap && mm.envMap === old) { mm.envMap = n; mm.needsUpdate = true; } } });
    }
  }
  /** the manual's bug close-up: his own live copy (same body, skin, eyes and goo as on the glass), off the glass */
  private cardBug(ci: number): CardBug | null {
    const c = this.crit[ci]; if (!c?.calm) return null;
    const k = { m: new THREE.Mesh(), x: 0, y: 0, w: 1, h: 1, v: 0, counted: true, kind: 'small', born: 0, ci, col: GOO[ci] ?? GOO[0] } as unknown as Thing;
    if (!this.giveBody(k, c, 1, false) || !k.body) return null;
    k.m.traverse((o) => { const me = o as THREE.Mesh; if (me !== k.m && me.isMesh) { me.geometry.dispose(); (me.material as THREE.Material).dispose(); } });   // its shadows on the glass: no glass here
    k.m.remove(k.body); const hit = k.body.getObjectByName('hit'); if (hit && (k.eyes || c.calm.userData.bob)) k.body.remove(hit);   // real eyes keep their own face
    const mats: THREE.Material[] = []; k.body.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh && !me.userData.eye) for (const m of Array.isArray(me.material) ? me.material : [me.material]) if (!mats.includes(m) && m !== this.goldM) mats.push(m); });
    // up close he gets his sharp skin (2026-12-15, Luke: "the color is a bit blotchy"): a cleaned-up 1536 picture made from
    // Meshy's full-size one, only fetched when the card opens (the glass keeps the small one)
    if (HD_SKIN && c.calm.userData.bob) {
      const key = CRIT[ci], swap = (t: THREE.Texture) => { for (const m of mats) { const sm = m as THREE.MeshStandardMaterial; if (sm.map) { t.flipY = sm.map.flipY; t.colorSpace = sm.map.colorSpace; t.wrapS = sm.map.wrapS; t.wrapT = sm.map.wrapT; t.anisotropy = 4; sm.map = t; } } };
      const got = this.hdSkin.get(key); if (got) swap(got); else new THREE.TextureLoader().load(`plunge/${HD_DIR}/${key}.webp`, (t) => { this.hdSkin.set(key, t); swap(t); }, undefined, () => { /* no sharp one: the small one stays */ });
    }
    const id = k.id ?? ID0; return { body: k.body, face: k.face, eyes: k.eyes, glow: id.glow, beat: id.beat, col: k.col!, mats };
  }
  private hdSkin = new Map<string, THREE.Texture>();
  /** the first time Dad meets a kind he names it, out loud (Luke 2026-12-13, names option C): one line, never two close together.
   *  Kept apart from save.seen so a kind seen before names had a name still gets its line the next time one lands */
  private nameT = 0;
  private nameBug(k: Thing) {
    if (k.ci === undefined || k.gold || k.sp || k.boss !== undefined || this.lesson || this.time < this.nameT) return;
    const n = NAMES[CRIT[k.ci]], nd = (this.save.named2 ??= []);   // named2: the plain names (2026-12-14) get said once more, even to old saves if (!n || nd.includes(k.ci)) return;
    nd.push(k.ci); store(this.save); this.nameT = this.time + 7;
    setTimeout(() => { if (this.active && !this.result) this.say(n.meet, 2.8); }, 500);
  }
  /** poked in the manual: he says so in his own landing sound */
  private cardPoke(ci: number) {
    this.host.audio.unlock(); this.sx.init();
    const id = ID[CRIT[ci]] ?? ID0, nm = id.land === 'face' ? 'bug_splat' : 'bug_' + id.land, rate = Math.pow(id.pitch, 0.4);
    if (this.sx.has(nm)) this.sx.play(nm, { rate }); else if (this.sx.has('bug_tap')) this.sx.play('bug_tap', { rate }); else this.host.audio.smoosh();
    this.host.vibrate(25);
  }
  /** a bug leaves the glass: what was made just for it goes back to the phone (its shadows and its own copy of the skin;
   *  the shape and the picture are shared with every bug of its kind and stay) */
  private bye(k: Thing) {
    this.layer.remove(k.m);
    if (k.dr) { for (const d of k.dr) (d.m.material as THREE.Material).dispose(); k.dr = undefined; }
    for (const nm of ['contact', 'drop']) { const o = k.m.getObjectByName(nm) as THREE.Mesh | undefined; if (o) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }
    if (k.mats) { for (const m of k.mats) m.dispose(); k.mats = undefined; }
  }
  get grub() { return this.crit[0].calm ?? null; }
  private goldM = new THREE.MeshStandardMaterial({ color: 0xffc928, metalness: 1, roughness: 0.2, emissive: 0x8a5200, emissiveIntensity: 0.7 });
  private sp3: Record<string, { calm?: THREE.Object3D; hit?: THREE.Object3D }> = { bee: {}, spider: {}, frog: {} }; private shG: THREE.RingGeometry | null = null; private shD: THREE.CircleGeometry | null = null;
  /** the bugs come in by the stop (2026-12-14: every kind loading up front was 42 MB on a phone's first open): the kinds this
   *  stop can throw at you first, the next stop's while you play, the ones you've met when the manual opens. Until a kind is in,
   *  its flat picture stands in and turns into the live creature as soon as it lands (bodyLate) */
  private kindP = new Map<string, Promise<void>>();
  private loadKind(n: string): Promise<void> {
    let p = this.kindP.get(n); if (p) return p;
    const ci = CRIT.indexOf(n), slot = ci >= 0 ? this.crit[ci] : (this.sp3[n] ??= {}), file = ci >= 0 ? n : n + '3';
    p = Promise.all([this.loadModel(file, slot, false), this.loadModel(file + '-hit', slot, true), ...(RAW.has(file) ? [this.loadModel(file + '-flat', slot, false, true)] : [])]).then(() => { this.bodyLate(); });
    this.kindP.set(n, p); return p;
  }
  /** every kind a stop can put on the glass: its roster, its boss, its puffer, and the specials that turn up there */
  private rosterOf(lv: number): string[] {
    const v = LEVELS[lv]; if (!v) return [];
    const out = new Set<number>([0]), sp = new Set<string>();   // the grub stands in for any kind that isn't in yet
    (v.crit ?? [0, 1, 2, 3]).forEach((c) => out.add(c));
    if (v.boss?.ci !== undefined) out.add(v.boss.ci); if (v.boss?.sp) sp.add(v.boss.sp);
    if (v.puff) out.add(PUFF);
    if (ZAP && (ZAP_FORCE || lv >= ZAP_LV)) out.add(ZAP_CI);
    if (PORC && (PORC_FORCE || lv >= PORC_LV)) out.add(PORC_CI);
    if (MOVE || (!SKM && lv >= JACK_LV)) out.add(JACK_CI);
    if (STORM || v.dark) out.add(STORM_CI);
    if (lv >= 1) out.add(SHINY[(lv - 1) % 4]);
    if (lv >= 2) out.add(RAINBOW_CI);
    for (const c of ONLY) out.add(c);
    if (v.bee) sp.add('bee'); if (v.spider) sp.add('spider'); if (v.frog) sp.add('frog');
    return [...[...out].filter((c) => c >= 0 && c < CRIT.length).map((c) => CRIT[c]), ...sp];
  }
  /** this stop's bugs; once they are in, the next stop's start coming in the background */
  private stopP: Promise<void>[] = []; private stopIn: boolean[] = []; private firstTok = 0;
  loadStop(lv: number, ahead = true): Promise<void> {
    lv = Math.max(0, Math.min(LEVELS.length - 1, lv));
    const p = this.stopP[lv] ??= Promise.all(this.rosterOf(lv).map((n) => this.loadKind(n))).then(() => { this.stopIn[lv] = true; });
    if (ahead && lv + 1 < LEVELS.length) void p.then(() => this.loadStop(lv + 1, false));
    return p;
  }
  private loadModel(file: string, slot: { calm?: THREE.Object3D; hit?: THREE.Object3D; flat?: THREE.Object3D }, hit: boolean, flat = false): Promise<void> {
    if (SPRITE.has(file.replace(/-(hit|flat)$/, ''))) return hit || flat ? Promise.resolve() : this.loadSprite(file, slot);   // one sheet holds every pose
    const bob = !hit && BOB.has(file), raw = RAW.has(file.replace(/-(hit|flat)$/, ''));   // raw = one of Luke's own, shown as he imported it
    return new Promise<void>((done) => gltfLoader().load(raw ? `plunge/raw/${file}.glb` : bob ? `plunge/bob/${file}.glb` : `plunge/${file}.glb`, (g) => {
      const o = g.scene, b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), h = Math.max(b.max.y - b.min.y, (b.max.x - b.min.x) * 0.8);
      o.position.sub(c); const w = new THREE.Group(); w.add(o); w.scale.setScalar(raw ? RAW_SC / (b.max.x - b.min.x) : 1.75 / h * (file.startsWith('porc') ? 1.2 : file.startsWith('zap') ? 1.3 : file.startsWith('storm') ? 1.15 : NEWBUG[file.replace(/-(hit|flat)$/, '')]?.size ?? 1));   // the porcupine's quills make his box big: his body would come out tiny
      if (raw) { o.traverse((m) => { const mm = (m as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (mm) mm.side = THREE.DoubleSide; }); shrinkTextures(o, RAW_TEX); }   // his own skin and shine, nothing repainted
      else { o.traverse((m) => { const mm = (m as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (mm) { const shn = file.startsWith('gh'); if (bob) mm.color.setScalar(shn ? 1 : NEWBUG[file] ? NEWBUG[file].tone ?? 1 : 0.78); mm.metalness = 0; mm.roughness = shn ? 0.16 : bob ? 0.5 : 0.75; mm.metalnessMap = null; mm.roughnessMap = null; } }); shrinkTextures(o, BUG_TEX); rimAll(o); }
      const top = new THREE.Group(); top.add(w); if (flat) slot.flat = top; else if (hit) slot.hit = top; else { slot.calm = top; const fl = raw ? undefined : bob ? FACE_BOB[file] : FACE[file]; top.userData.face = raw ? undefined : fl ?? NOFACE; top.userData.bob = bob; top.userData.raw = raw; top.userData.key = file; top.userData.boils = raw ? [] : boilSpots(top, file); if (MARBLE && bob) top.userData.marble = findBelly(top, file); if (hasEyes(file) && fl) { addEyes(top, fl, file); top.userData.eyes = true; } const ci = CRIT.indexOf(file); this.shoot(ci >= 0 ? 'c' + ci : file.replace('3', ''), top); if (ci === 0) this.shoot('g0', top, true); this.paintIcons(); }
          done();
    }, undefined, () => { done(); /* no such model yet: the flat picture stands in */ }));
  }
  /** a sprite bug: one flat card showing a drawing from Luke's sheet. Each bug gets its own copy of the card so it can pick its own drawing */
  private loadSprite(file: string, slot: { calm?: THREE.Object3D }): Promise<void> {
    const K = SPRS[file];
    const one = (u: string) => new Promise<THREE.Texture | undefined>((ok) => new THREE.TextureLoader().load(u, (tx) => { tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.repeat.set(1 / K.cols, 1 / K.rows); ok(tx); }, undefined, () => ok(undefined)));
    return Promise.all(K.sheets ? Array.from({ length: K.sheets }, (_, i) => one(`plunge/raw/${file}-${i}.webp`)) : [one(`plunge/raw/${file}.webp`)]).then((txs) => {
      if (txs.some((x) => !x)) return; const all = txs as THREE.Texture[], tx = all[0]; (this.sprTx ??= {})[file] = all;
      const g = new THREE.PlaneGeometry(K.w, K.w), top = new THREE.Group();
      for (const nm of [...(SPR3D ? ['shade'] : []), ...(K.graph || K.acts ? ['card', 'card3', 'card2'] : ['card', 'card2'])]) {   // card3 = the next frame blended in; card2 = the frame we just left, fading out on top: clip changes crossfade instead of popping
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: nm === 'card' ? tx : tx.clone(), transparent: true, alphaTest: 0.03, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
        m.name = nm; m.renderOrder = nm === 'shade' ? 3 : nm === 'card' ? 4 : 5; if (nm === 'shade') { m.position.z = -0.004; (m.material as THREE.MeshBasicMaterial).opacity = 0.4; } else if (nm !== 'card') { m.visible = false; m.position.z = nm === 'card2' ? 0.003 : 0.0015; } top.add(m); sprFrame(m, K.idle[0], K);
      }
      if (K.acts) {   // his dizzy stars
        if (!STAR_G) { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.075 : 0.17; if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } STAR_G = new THREE.ShapeGeometry(sh); }
        const dz = new THREE.Group(); dz.name = 'dzs'; dz.visible = false;
        for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(STAR_G, new THREE.MeshBasicMaterial({ color: [0xffe14a, 0xfff3a8, 0xffc83a][i], transparent: true, depthWrite: false, toneMapped: false })); dz.add(st); }
        top.add(dz);
      }
      slot.calm = top; Object.assign(top.userData, { raw: true, sprite: true, key: file, boils: [] });
      const ci = CRIT.indexOf(file); this.shoot('c' + ci, top); this.paintIcons();
    });
  }
  private sprTx?: Record<string, THREE.Texture[]>;
  /** the first bugs of a fresh load came on before their 3D models had loaded and sat there as flat pictures that never moved
   *  (Luke 2026-12-13: "a couple of static bugs that don't animate for the first couple"). As soon as the model is in, the picture
   *  turns into the live creature; one still sitting on the glass lands again so it reads as arriving, not swapping */
  private bodyLate() {
    for (const k of this.things) {
      if (k.body || k.kind !== 'small' || k.sp || k.ci === undefined || k.pop !== undefined || k.boss !== undefined || !this.crit[k.ci]?.calm) continue;
      if (!this.giveBody(k, this.crit[k.ci], 1, !!k.gold)) continue;
      if (!k.fly || k.born > k.fly) { k.fly = 0; k.born = 0; }
    }
  }
  /** swap the flat picture for a live 3D creature */
  private giveBody(k: Thing, c: { calm?: THREE.Object3D; hit?: THREE.Object3D; flat?: THREE.Object3D } | undefined, sc = 1, gold = false) {
    if (!c || !c.calm) return false;
    (k.m.material as THREE.Material).visible = false; k.body = new THREE.Group(); k.sc = sc;
    const a = c.calm.clone(); a.name = 'calm'; k.body.add(a);
    if (a.userData.sprite) { for (const nm of ['shade', 'card', 'card2', 'card3']) { const cd = a.getObjectByName(nm) as THREE.Mesh | undefined; if (!cd) continue; const mm = (cd.material as THREE.MeshBasicMaterial).clone(); mm.map = mm.map!.clone(); cd.material = mm; if (SPR3D) spr3d(mm, SPRS[a.userData.key as string], nm === 'shade'); { const sh = this.sprTx?.[a.userData.key as string]; if (sh && sh.length > 1) SPR_MAPS.set(cd, sh.map((x) => x.clone())); } (k.mats ??= []).push(mm as unknown as THREE.MeshStandardMaterial); } k.spr = { key: a.userData.key as string, f: -1, ev: '', evS: 0, evT: 1, clip: '', xf: 0, fx: 1, lean: 0, st: 1, px: NaN, py: NaN }; }
    { const bx = new THREE.Box3().setFromObject(a), v = bx.getSize(new THREE.Vector3()); k.fp = [Math.min(1, v.x / 2), Math.min(1, v.y / 2)]; }   // how much of the glass it covers
    const lm = c.calm.userData.face as FaceLm | undefined; const idv = ID[c.calm.userData.key as string] ?? ID0; k.id = idv; k.beatP = Math.random(); k.press = 0;
    if (lm && !gold) {   // this one's own copy of the skin, with eyes and a mouth that move
      const eyed = !!c.calm.userData.eyes; if (eyed) k.eyes = newEyes(c.calm.userData.key as string);
      const u = { uE: { value: [0, 1, 2].map((i) => new THREE.Vector4(...(eyed ? [0, 0, 0, 0] : lm.eyes[i] || [0, 0, 0, 0]) as [number, number, number, number])) }, uM: { value: new THREE.Vector3(lm.mouth[0], lm.mouth[1], lm.mouth[2]) }, uMR: { value: new THREE.Vector2(lm.mouth[3], lm.mouth[4]) }, uBlink: { value: new THREE.Vector3() }, uBulge: { value: 0 }, uJaw: { value: 0 }, uCy: { value: cysts(Math.floor(Math.random() * 1e5)) }, uBeat: { value: 0 }, uLump: { value: idv.lump }, uLegT: { value: Math.random() * 9 }, uWalk: { value: 0 }, uLegY: { value: new THREE.Vector3(...(NEWBUG[c.calm.userData.key as string]?.legs ?? [99, 100, 9])) }, uWing: { value: new THREE.Vector3(...(NEWBUG[c.calm.userData.key as string]?.wing ?? [0, 0]), NEWBUG[c.calm.userData.key as string]?.wing ? 1 : 0) }, uEW: { value: [0, 1].map((i) => new THREE.Vector4(...((NEWBUG[a.userData.key as string] ? lm.eyes[i] : undefined) || [0, 0, 0, 0]) as [number, number, number, number])) }, uCases: { value: NEWBUG[a.userData.key as string]?.cases ? 1 : 0 }, uBodyT: { value: new THREE.Vector3(...(NEWBUG[c.calm.userData.key as string]?.body ?? [1, 1, 1])) }, uWingC: { value: new THREE.Color(NEWBUG[c.calm.userData.key as string]?.wingC ?? 0x888888) }, uSac: { value: NEWBUG[c.calm.userData.key as string]?.sac !== undefined ? 1 : 0 }, uSacZ: { value: new THREE.Vector2(...(NEWBUG[c.calm.userData.key as string]?.sacZ ?? [-99, -98])) }, uSacS: { value: SAC_NOW || (SAC_CYCLE.length && NEWBUG[c.calm.userData.key as string] ? SAC_CYCLE[sacN++ % SAC_CYCLE.length] : 0) || NEWBUG[c.calm.userData.key as string]?.look || 0 }, uSacC: { value: new THREE.Color(SAC_LOOKS[SAC_NOW]?.c ?? NEWBUG[c.calm.userData.key as string]?.sac ?? 0xffffff) }, uGR: { value: 1 }, uGT: { value: Math.random() * 9 }, uGoo: { value: new THREE.Color(k.col ?? GOO[0]) }, uGlow: { value: idv.glow }, uWet: { value: 1 }, uGT2: { value: Math.random() * 9 }, uSlosh: { value: 0 }, uLevel: { value: PAINTED.has(c.calm.userData.key) ? -0.12 : -0.02 }, uCrack: { value: PAINTED.has(c.calm.userData.key) ? 0 : 1 }, uMarble: { value: (c.calm.userData.marble as THREE.Color | null | undefined)?.clone() ?? new THREE.Color(0) }, uMarbleOn: { value: c.calm.userData.marble ? (MARBLE === 'mask' ? 2 : 1) : 0 } };
      a.traverse((m) => { const me = m as THREE.Mesh; if (!me.isMesh || me.userData.eye || me.name === 'sacCore') return; const mm = (me.material as THREE.Material).clone(); me.geometry.computeBoundingSphere(); const gr = me.geometry.boundingSphere?.radius || 1; const ob = (core: number) => (sh: Parameters<THREE.Material['onBeforeCompile']>[0]) => { Object.assign(sh.uniforms, u, { uGR: { value: gr }, uCore: { value: core } }); const mb = !!MARBLE; sh.vertexShader = 'uniform vec4 uE[3]; uniform vec3 uM; uniform vec2 uMR; uniform vec3 uBlink; uniform float uBulge; uniform float uJaw;\n' + GOO_UNI + (mb ? MARBLE_V_DECL : '') + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + FACE_GLSL + GOO_V + (mb ? MARBLE_V : '')); sh.fragmentShader = GOO_FU + (mb ? MARBLE_F_DECL : '') + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + GOO_COL + (mb ? MARBLE_COL : '')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (mb ? MARBLE_ROUGH : '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + GOO_EM + (mb ? MARBLE_EM : '')).replace('#include <opaque_fragment>', GOO_WET + (mb ? MARBLE_WET : '') + '#include <opaque_fragment>'); rimLit(sh); }; mm.onBeforeCompile = ob(0); mm.customProgramCacheKey = () => 'face-goo'; if ((u.uSacS.value as number) > 16.5) sacAttr(me, (mm as THREE.MeshStandardMaterial).map, gr, (u.uSacS.value as number) > 18.5, (u.uSacS.value as number) > 20.5 ? lm.eyes : undefined, a.userData.key as string); if ((u.uSacS.value as number) > 3.5 && (u.uSacS.value as number) < 16.5) { const tm = mm as THREE.MeshStandardMaterial; tm.transparent = true; tm.blending = THREE.CustomBlending; tm.blendSrc = THREE.SrcAlphaFactor; tm.blendDst = THREE.OneMinusSrcAlphaFactor; tm.blendSrcAlpha = THREE.ZeroFactor; tm.blendDstAlpha = THREE.OneFactor; /* see-through sac: blend the colour only, never punch holes in the canvas's own alpha (that let the white page through and washed it out) */ } me.material = mm; (k.mats ??= []).push(mm as THREE.MeshStandardMaterial);
        if ((u.uSacS.value as number) > 15.5) {   // two-layer sac (Luke 2026-12-21: "a core which is solid green then an outer more transparent layer"): the same sculpt again, its sac pulled in a little and glowing; the skin outside stays the size it was
          const cm = mm.clone() as THREE.MeshStandardMaterial; cm.transparent = false; cm.blending = THREE.NormalBlending; cm.onBeforeCompile = ob(1); cm.customProgramCacheKey = () => 'face-goo-core';
          const core = new THREE.Mesh(me.geometry, cm); core.name = 'sacCore'; me.add(core); k.mats.push(cm); }
        if ((u.uSacS.value as number) > 16.5 && !me.getObjectByName('sacHalo')) {   // the soft light the sac throws around itself in his first picture
          me.geometry.computeBoundingBox(); const bb = me.geometry.boundingBox!, sz = bb.getSize(new THREE.Vector3());
          const cv = document.createElement('canvas'); cv.width = cv.height = 64; const cx = cv.getContext('2d')!; const g = cx.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = g; cx.fillRect(0, 0, 64, 64);
          const hm = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: (u.uSacS.value as number) > 20.5 ? (u.uSacC.value as THREE.Color).clone().multiplyScalar(0.6) : (u.uSacS.value as number) > 18.5 ? 0xb01828 : 0x5f9a48, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.4 });
          const halo = new THREE.Sprite(hm); halo.name = 'sacHalo'; halo.position.set((bb.min.x + bb.max.x) / 2, bb.min.y + sz.y * 0.36, bb.min.z + sz.z * 0.3); halo.scale.setScalar(sz.y * 1.15); me.add(halo); } });
      k.face = u; k.blT = 0.6 + Math.random() * 2.5; k.talkT = 2 + Math.random() * 4;
    } if (c.hit) { const h = c.hit.clone(); h.name = 'hit'; h.visible = false; k.body.add(h); }
    if (c.flat) { const h = c.flat.clone(); h.name = 'flat'; h.visible = false; k.body.add(h); }
    const spots = c.calm.userData.boils as { p: THREE.Vector3; n: THREE.Vector3; r: number }[] | undefined;
    if (BELLY && spots?.[0] && !gold && k.col !== undefined && k.boss === undefined) { const q = spots[0], r = BELLY_R[c.calm.userData.key as string] ?? 0.34, m = new THREE.Mesh(this.boilG ??= new THREE.SphereGeometry(1, 18, 12), bellyMat(k.col)); m.position.copy(q.p).addScaledVector(q.n, -r * 0.42); m.scale.set(r, r * 0.88, r * 0.75); m.lookAt(m.position.clone().add(q.n)); m.renderOrder = 5; m.userData.r = r; k.body!.add(m); k.belly = m; }   // the see-through belly: goo swirling in there, ready to go
    if (spots && !gold && k.col !== undefined && BOILS) { const mt = this.boilMat(k.col); k.boils = spots.map((q) => { const m = new THREE.Mesh(this.boilG ??= new THREE.SphereGeometry(1, 18, 12), mt); m.position.copy(q.p).addScaledVector(q.n, -q.r * 0.3); m.scale.setScalar(q.r); m.userData.r = q.r; m.userData.n = q.n; k.body!.add(m); return m; }); }   // goo blisters, fit to burst
    { const ct = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ map: this.fogT, color: 0x0c1022, transparent: true, opacity: 0.46, depthWrite: false, toneMapped: false })); ct.name = 'contact'; ct.visible = false; (ct.material as THREE.MeshBasicMaterial).opacity = 0.34; ct.position.z = 0.02; ct.renderOrder = 3; k.m.add(ct); }
    { const dp = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ map: this.fogT, color: 0x0a0c1c, transparent: true, opacity: DROP, depthWrite: false, toneMapped: false })); dp.name = 'drop'; dp.visible = false; dp.position.z = 0.015; dp.renderOrder = 3; k.m.add(dp); }   // a soft shadow cast on the glass behind it, down and right: lifts it off the world without a line   // where it touches the glass: a soft dark print, so it sits on it
    if (gold) { k.body.traverse((m) => { if ((m as THREE.Mesh).isMesh && !m.userData.eye) { if (m.name === 'card') ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set(0xffd23a); else (m as THREE.Mesh).material = this.goldM; } }); goldEyes(k.body); if (c.calm.userData.eyes) k.eyes = newEyes(c.calm.userData.key as string); }   // gold all over, eyes too, and they still look about
    k.m.add(k.body); k.m.rotation.z = 0; return true;
  }
  /** the big 3D eyes (?eyes): follow Dad, smug half-lids, a glare when he's close, wide when the cup comes, dizzy after the hit */
  private eyeStep(k: Thing, dt: number, flying: boolean) {
    const t = k.born - (k.fly || 0), LD = LAND[(k.id ?? ID0).land], dx = this.x - k.x, dy = this.y + 1 - k.y, j = this.jump;
    const cup = this.phase === 'jump' && !this.popJ && Math.hypot(j.cx - k.x, j.cy - k.y) < 1.4, dz0 = LD.feet, dz1 = dz0 + 1.8;
    const dizzy = !flying && t > dz0 && t < dz1 ? 1 - Math.max(0, (t - dz1 + 0.6) / 0.6) : 0;
    const glr = driveEyes(k.body!, k.eyes!, { dt, flying, dizzy, cup, near: Math.hypot(dx, dy) < 2.8, dx, dy, dv: k.jv || 0 });
    if (glr) k.glr = (k.glr ?? 0) + dt;
    if ((k.glr ?? 0) > 2.6 && !this.bugLine && this.phase !== 'jump') { this.bugLine = true; this.say('This one’s bugging me.', 2); }
  }
  /** soft-body life for a 3D creature: tumbles in, squashes on the glass, jiggles, breathes, watches Dad, leans in a swerve */
  private bodyStep(k: Thing, dt: number, flying: boolean) {
    const b = k.body!, calm = b.getObjectByName('calm')!, hit = b.getObjectByName('hit');
    const raw = !!calm.userData.raw, flatM = raw ? b.getObjectByName('flat') : undefined;
    const pose = (p: 'calm' | 'hit' | 'flat') => { const fl = p === 'flat' && !!flatM, hi = p === 'hit' && !!hit; if (flatM) flatM.visible = fl; if (hit) hit.visible = hi; calm.visible = !fl && !hi; };   // Luke's own bugs: one whole model per pose
    const face = (h: boolean) => { if (raw) return; if (hit && !k.eyes && !calm.userData.bob) { hit.visible = h; calm.visible = !h; } };   // bugs with real eyes keep their own face and go dizzy with it
    if (k.eyes) this.eyeStep(k, dt, flying);
    const sc = k.sc || 1;
    if (k.face) {
      const f = k.face, t0 = k.born - (k.fly || 0), near = this.phase === 'jump' && !this.popJ && Math.hypot(this.jump.cx - k.x, this.jump.cy - k.y) < 1.1;
      const hailOn = this.hl.phase === 'warn' && this.hl.dots.some((d) => Math.hypot(d.x - k.x, d.y - k.y) < d.r + 0.4), fright = near || hailOn || (k.sp === 'bee' && (k.tm || 0) > 1.8);
      // eyes: a blink every few seconds, crossed winks while dizzy, wide when scared
      k.blT = (k.blT ?? 2) - dt; let bl = 0; if (k.blT < 0.14) bl = Math.sin(Math.max(0, k.blT) / 0.14 * Math.PI); if (k.blT <= 0) k.blT = (Math.random() < 0.25 ? 0.32 : 1.6 + Math.random() * 3.4);
      const lid = k.id ?? ID0, dzz = LAND[lid.land].dizzy, hitE = !flying && t0 > 0 && t0 < 1.3 ? lid.land : '';
      if (!flying && dzz > 0 && t0 > Math.max(0.3, lid.hitT) && t0 < Math.max(0.3, lid.hitT) + dzz * 0.8) f.uBlink.value.set(Math.max(0, Math.sin(t0 * 11)), Math.max(0, -Math.sin(t0 * 11)), Math.max(0, Math.sin(t0 * 7)));
      else if (k.sp === 'frog' || k.sp === 'bee') f.uBlink.value.setScalar(Math.max(bl, fright ? 0 : 0.25));   // heavy lids
      else f.uBlink.value.setScalar(fright || flying ? 0 : bl);
      f.uBulge.value += ((flying ? 0.9 : fright ? 1 : 0.06 * Math.sin(k.born * 2.3)) - f.uBulge.value) * Math.min(1, dt * 14);
      // mouth: screams on the way in, chatters when the cup is coming, mutters now and then
      k.talkT = (k.talkT ?? 3) - dt; if (k.talkT < -0.9) k.talkT = 2.5 + Math.random() * 5;
      const jaw = flying ? 0.85 + 0.25 * Math.sin(k.born * 30) : fright ? 0.3 + 0.9 * Math.abs(Math.sin(k.born * 26)) : k.tongue?.visible ? 1.2 : Math.min(1, Math.abs(k.jv || 0) * 0.12) + (k.talkT < 0 ? 0.75 * Math.abs(Math.sin(k.born * 15)) : 0.12 + 0.1 * Math.sin(k.born * 3.1));
      f.uJaw.value += (jaw - f.uJaw.value) * Math.min(1, dt * 22);
      // how each one takes the hit, on its face
      if (hitE === 'tap') { f.uBulge.value = 1.3; f.uJaw.value = 0.95; f.uBlink.value.setScalar(0); }                      // "oh!"
      else if (hitE === 'thunk' && t0 > lid.hitT) { f.uBlink.value.setScalar(0.55); f.uJaw.value = 0.02; f.uBulge.value = 0; }   // unimpressed
      else if (hitE === 'stab') { f.uBulge.value = 1.35; f.uJaw.value = 0.06 + 0.1 * Math.abs(Math.sin(k.born * 44)); f.uBlink.value.setScalar(0); }   // teeth gritted, eyes out on stalks
      else if (hitE === 'boing' && t0 > lid.hitT) { f.uJaw.value = 0.9; f.uBulge.value = 0.9; }
    }
    if (flying) { k.sto = undefined; if (this.plain(k)) this.wingFx(k, b, 1, dt);
      b.rotation.set(-0.85 + Math.sin(k.born * 19) * 0.07, 0, Math.sin(k.born * 13) * 0.12); b.scale.set(sc * 0.92, sc * 1.12, sc); face(false); if (raw) { pose('calm'); b.rotation.set(-0.2 + Math.sin(k.born * 19) * 0.06, Math.sin(k.born * 7) * 0.15, Math.sin(k.born * 13) * 0.12); b.scale.setScalar(sc); } if (k.spr) this.sprStepB(k, b, calm, dt, true, 0); return; }   // feet first, legs out in front (his own flying pose comes straight at you)
    const t = k.born - (k.fly || 0), id = k.id ?? ID0, LD = LAND[id.land];
    if (k.ioff) { b.rotation.x -= k.ioff[0]; b.rotation.y -= k.ioff[1]; k.ioff = undefined; }   // last frame's idle turn comes off before anything else moves it
    if (k.mvo) { b.rotation.x -= k.mvo[0]; b.rotation.y -= k.mvo[1]; k.mvo = undefined; }   // and last frame's walking turn (?move)
    if (k.sto !== undefined) { b.rotation.x -= k.sto; k.sto = undefined; }   // and the tip back onto its feet (STICK)
    if (t - dt <= 0) {
      // WHAM. Everything stops for a beat, the glass rings, stars fly. How hard depends on who it is
      k.thud = false; k.jx = 0; k.jv = (Math.random() - 0.5) * 10 * LD.jig; this.hitStop = Math.max(this.hitStop, id.land === 'thunk' ? 0.11 : 0.07); this.shake = Math.max(this.shake, 0.22 * LD.hit); this.camPunch = Math.max(this.camPunch, 0.8 * LD.hit);
      if (this.sx.has('bug_thunk')) { const bp = this.panX(k.x), lnd = id.land === 'face' ? 'bug_splat' : 'bug_' + id.land; this.sx.play(lnd, { pan: bp, rate: Math.pow(id.pitch, 0.35) }); if (!this.glassHit(k, id, bp)) { if (id.land === 'thunk' || LD.hit > 1.1) this.sx.play('bug_thunk', { pan: bp, vol: 0.6 * LD.hit }); else this.sx.play('bug_tap', { pan: bp, vol: 0.5, rate: Math.pow(id.pitch, 0.3) }); } } else { this.host.audio.tone('sine', 150 * id.pitch, 48 * id.pitch, 0.16, 0.6); this.host.audio.thonk(); } this.host.vibrate(Math.round(30 * LD.hit)); if (LD.stars) this.stars(k.x, k.y);
      if (this.sx.has('bug_thunk')) { /* the foley above covers it */ } else if (id.land === 'splat' || id.land === 'boing') this.host.audio.smoosh(); else if (id.land === 'tap') this.host.audio.tone('square', 900, 1300, 0.04, 0.05); else if (id.land === 'stab') this.host.audio.tone('square', 1500, 700, 0.06, 0.06);
      for (let i = 0; i < 2; i++) this.addMark('wave', k.x, k.y);
      if (k.boss) this.bossSlam(k);
    }
    // flat against the glass, then it comes back its own way: gloops, bounces, shrugs it off, spins...
    const feet = t < LD.feet, flat = t < LD.flat, tt = t - LD.flat, s = feet ? 0 : flat ? LD.deep : LD.amp * Math.exp(-tt * LD.damp) * Math.cos(tt * LD.wob), br = 1 + 0.035 * Math.sin(k.born * 3.1);
    face(!feet && t < (k.boss !== undefined ? 0.95 : id.hitT));
    if (!feet && !k.thud) { k.thud = true; this.shake = Math.max(this.shake, 0.12 * LD.hit); this.snd('bug_splat', () => this.host.audio.tone('sine', 220 * id.pitch, 70 * id.pitch, 0.1, 0.4), { pan: this.panX(k.x), vol: 0.7, rate: Math.pow(id.pitch, 0.4) }); this.addMark('wave', k.x, k.y); }   // feet, then face
    const grow = id.land === 'boing' && !flat ? 1 + 0.12 * Math.exp(-tt * 3) * Math.sin(tt * 11) : 1;
    b.scale.set((1 + 0.5 * s) * br * sc * grow, (1 + 0.5 * s) / br * sc * grow, Math.max(0.22, 1 - 0.78 * s) * sc * 0.86); if (k.off || (k.daze ?? 0) > 0) face(true);   // always a bit pressed into the glass
    if (LD.slide && t > LD.flat - 0.07 && t < LD.flat + LD.slide && !k.sp) { const u = (t - LD.flat + 0.07) / (LD.slide + 0.07); k.y -= dt * (id.land === 'splat' ? 0.55 : 0.9) * (1 - u); if (id.land !== 'splat' && Math.floor(t * 14) !== Math.floor((t - dt) * 14) && t < LD.flat + LD.slide * 0.7) this.snd('peel', () => this.host.audio.rubberSqueak(0.25), { vol: 0.45, rate: 1.25, pan: this.panX(k.x) }); }   // squeaks (or oozes) down the glass
    k.jv = (k.jv || 0) + (-(k.jx || 0) * 90 - (k.jv || 0) * 7 - this.swG() * 60) * dt; k.jx = (k.jx || 0) + k.jv * dt;
    const j = this.jump, scared = this.phase === 'jump' && !this.popJ && Math.hypot(j.cx - k.x, j.cy - k.y) < 1.1; if (scared && id.hitT > 0) face(true);
    const dz = LD.dizzy, dizzy = t < dz ? Math.sin(t * 9) * 0.25 * (1 - t / dz) : 0;
    const settle = Math.max(0.6, id.hitT);
    const lx = t < settle ? 0 : THREE.MathUtils.clamp((this.x - k.x) * 0.16, -0.45, 0.45) + dizzy, ly = t < settle ? 0 : THREE.MathUtils.clamp(-(this.y + 1 - k.y) * 0.09, -0.26, 0.26), e = Math.min(1, dt * 5);
    b.rotation.y += (lx - b.rotation.y) * e; b.rotation.x += (ly - b.rotation.x) * e;
    b.rotation.z = (k.jx || 0) * 0.6 + Math.sin(k.born * 1.7) * 0.05 + dizzy * 0.5 + (scared ? Math.sin(k.born * 70) * (raw ? 0.05 : 0.22) : 0);
    if (id.land === 'roll') b.rotation.z += 6.283 * (1 - Math.exp(-Math.max(0, t - LD.feet) * 4.5));   // lands rolling and spins round on the glass
    b.position.set((k.jx || 0) * 0.22, -Math.abs(k.jx || 0) * 0.05 + (scared ? 0.08 : 0), k.boss !== undefined ? -3.4 : 0.28);
    if (id.land === 'tap' && !flat) b.position.z += 0.32 * Math.abs(Math.sin(tt * Math.PI / 0.17)) * Math.exp(-tt * 6);   // tap-tap: two little bounces and it grips
    if (feet) { const u = t / LD.feet, q = Math.sin(u * Math.PI); b.scale.set(sc * (1 + 0.38 * q), sc * (1 - 0.42 * q), sc); b.rotation.set(-0.85 * (1 - u) + 0.3 * u, 0, 0); b.position.y -= 0.36 * q * sc; }   // the legs take it first   // the big one sits behind Dad, so Dad is seen on his face
    // the goo inside: a heartbeat that gets faster and harder the longer it sits there. A ticking time bomb, begging to be popped
    if (k.boss === undefined && !k.gold) {
      k.press = k.qf !== undefined ? 0.15 + 0.85 * (1 - k.qf / PORC_T) : BOOM && k.bt !== undefined ? 0.15 + 0.85 * (1 - k.bt / k.bt0!) : 0.5; const p = k.press, fr = scared ? 2.2 : 1;   // the same from the moment it lands (Luke: not a build-up)
      k.beatP = (k.beatP ?? 0) + dt * id.beat * (1 + 1.4 * p) * fr; const hb = heart(k.beatP) * (0.55 + 0.7 * p) * (scared ? 1.5 : 1);
      { const sw = (0.09 + 0.16 * p) * hb * (raw ? 0.1 : 1), fat = raw ? 1 : 1 + 0.1 * p; b.scale.x *= fat * (1 + sw * 1.15); b.scale.y *= fat * (1 + sw * 0.8); b.scale.z *= fat * (1 + sw); }   // the whole body swells on every beat, fatter and harder the longer it sits
      if (p > 0.4 && !k.off && !raw) { const q = (p - 0.4) / 0.6; b.position.x += Math.sin(k.born * 71) * 0.03 * q; b.position.y += Math.sin(k.born * 83) * 0.022 * q; b.rotation.z += Math.sin(k.born * 59) * 0.04 * q; }   // so full it shakes
      if (k.belly) { const u = (k.belly.material as THREE.ShaderMaterial).uniforms, r = k.belly.userData.r as number; u.uT.value += dt * (scared ? 2.5 : 1); u.uBeat.value = Math.min(1.5, hb); k.belly.scale.set(r * (1 + 0.12 * hb), r * 0.88 * (1 + 0.1 * hb), r * 0.75 * (1 + 0.15 * hb)); }
      if (k.boils) k.boils.forEach((m, i) => { const r = m.userData.r as number, q = heart(k.beatP! - i * 0.11) * (0.6 + 0.8 * p), w = 0.08 * Math.sin(k.born * (1.7 + i * 0.6) + i * 2); m.scale.set(r * (0.62 + 0.4 * p + 0.28 * q + w), r * (0.62 + 0.4 * p + 0.28 * q - w), r * (0.6 + 0.4 * p + 0.32 * q)); (m.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.2 + 0.3 * Math.max(p, q * 0.7); });
      if (k.face) { const tg = -(k.jx || 0) * 1.6 - this.swG() * 0.7 + b.rotation.z * 0.9; k.slv = ((k.slv ?? 0) + ((tg - (k.sl ?? 0)) * 70 - (k.slv ?? 0) * 3.5) * dt); k.sl = THREE.MathUtils.clamp((k.sl ?? 0) + k.slv * dt, -0.9, 0.9); k.face.uSlosh.value = k.sl; k.face.uGT2.value += dt * (scared ? 2.2 : 1); }   // the goo inside sloshes about
      if (k.face) { const f = k.face; f.uBeat.value = hb; if (f.uLegT) f.uLegT.value += dt * (scared ? 1.8 : 1) * (1 + 1.6 * (f.uWalk?.value ?? 0)); f.uGT.value += dt * (1 + p * 1.5); f.uGlow.value = id.glow * (0.4 + 0.5 * p); f.uLump.value = 0.4 + 0.9 * p; }
    }
    if (raw) {   // hits the glass squashed, sees stars for a bit, then he is himself again
      const sq = Math.max(LD.flat, 0.2) + 0.4, dzT = sq + Math.max(1.1, LD.dizzy * 0.7);
      const p = t < sq ? 'flat' : t < dzT || k.off || (k.daze ?? 0) > 0 ? 'hit' : 'calm'; pose(p);
      if (p === 'flat') { const g = 1 + 0.1 * Math.exp(-t * 7) * Math.cos(t * 22); b.scale.set(sc * 1.06 * g, sc * 1.06 / g, sc); b.rotation.set(0, 0, (k.jx || 0) * 0.3); b.position.z = 0.12; }   // his squashed model is flat already: no second squash
    }
    this.lifeStep(k, dt, t);
    if (k.sp === 'frog') { b.rotation.y *= 0.3; b.rotation.x *= 0.3; }   // flat on the glass: he only turns his head a little
    this.sealStep(k, b, sc, dt, t);
    if (k.gait) this.movePose(k, b, sc, t);
    if (!raw && this.stuck(k)) this.stickPose(k, b, sc, dt, t, LD.feet);
    else if (!raw && this.plain(k)) { this.wingFx(k, b, k.hop || k.gone !== undefined ? 1 : 0, dt); if (this.gripOn(k)) this.gripStep(k, b, sc, dt, t); }
    if (k.spr) this.sprStepB(k, b, calm, dt, false, t);
  }
  /** ?bug=dougsprite: which of Luke's drawings this one shows right now. The card always faces you flat; turns, squashes and
   *  wobbles still come through as the drawing swapping, leaning and squishing */
  private sprStepB(k: Thing, b: THREE.Object3D, calm: THREE.Object3D, dt: number, flying: boolean, t: number) {
    const s = k.spr!, K = SPRS[s.key], card = calm.getObjectByName('card') as THREE.Mesh, card2 = calm.getObjectByName('card2') as THREE.Mesh, T = k.born;
    const fr = (r: SprClip, at: number) => r[0] + (Math.floor(at * K.fps) % r[1]), once = (r: SprClip, at: number) => r[0] + Math.min(r[1] - 1, Math.floor(at * K.fps));
    let f: number, clip: string;
    if (K.acts) { [f, clip] = this.sprActs(k, s, K, K.acts, flying, t); } else
    if (K.graph) { [f, clip] = this.sprGraph(k, s, K, K.graph, dt, flying, t); } else
    if (k.gone !== undefined && K.bye && K.off) {   // got away: waves bye, then off he goes
      const g = k.gone, wv = K.bye[1] / K.fps; if (g < wv) { f = once(K.bye, g); clip = 'bye'; } else { f = once(K.off, g - wv); clip = 'off'; }
    } else if (flying) { f = K.fly[0] + Math.min(K.fly[1] - 1, Math.floor((k.fly ? k.born / k.fly : 0) * K.fly[1])); clip = 'fly'; }   // his fly-in, stretched to the flight
    else {
      const j = this.jump, cupD = this.phase === 'jump' && !this.popJ ? Math.hypot(j.cx - k.x, j.cy - k.y) : 9, landT = K.land[1] / K.fps, dzT = K.dizzy ? K.dizzy[1] / K.fps : 0;
      if (t < landT) { f = once(K.land, t); clip = 'land'; }                                  // WHAM, the splat, peels off
      else if (K.dizzy && t < landT + dzT && cupD > 1.4) { f = once(K.dizzy, t - landT); clip = 'dizzy'; }   // seeing stars
      else if (K.spin && (k.flat ?? 0) > 0 && s.ev !== 'spin') { s.ev = 'spin'; s.evS = T; f = K.spin[0]; clip = 'spin'; }   // the wiper went over him: spun right round
      else if (K.spin && s.ev === 'spin' && T - s.evS < K.spin[1] / K.fps) { f = once(K.spin, T - s.evS); clip = 'spin'; }
      else if ((k.flat ?? 0) > 0) { f = K.squash; clip = 'squash'; }
      else if ((k.off || (k.daze ?? 0) > 0) && K.recover) { f = fr(K.recover, T); clip = 'recover'; }
      else if (cupD < 0.7) { f = fr(K.brace, T); clip = 'brace'; }                           // here it comes: curls up
      else if (cupD < 1.4 || k.mood === 'gasp' || k.mood === 'cower') { f = fr(K.panic, T); clip = 'panic'; }
      else if (k.mood === 'laugh' && K.tongue) { f = fr(K.tongue, T); clip = 'tongue'; }
      else {   // the idle loop, and (if he has one) the spin now and then, started where the loop comes round so it joins up
        if (s.ev !== 'idle') { s.ev = 'idle'; s.evS = T; s.spT = T + 6 + Math.random() * 6; }
        const e = T - s.evS, loop = K.idle[1] / K.fps;
        if (K.spin && T >= (s.spT ?? 1e9) && e % loop < 0.09) { s.ev = 'spin'; s.evS = T; f = K.spin[0]; clip = 'spin'; } else { f = fr(K.idle, e); clip = 'idle'; }
      }
      const dx = this.x - k.x; if (Math.abs(dx) > 0.4) s.evT = dx > 0 ? 1 : -1;   // he faces Dad
    }
    // a clip change crossfades: the frame we were on fades out over the new one
    if (clip !== s.clip) { if (s.clip && s.f >= 0 && !K.graph && !(K.acts && (SPR_JOIN.has(s.clip + '>' + clip) || clip === 'land' || clip === 'takeoff' || s.clip === 'takeoff' || (s.clip === 'land' && clip === 'sit')))) { sprFrame(card2, s.f, K); card2.visible = true; s.xf = XF; } s.clip = clip; }   // the graph bug's own in-between clips do the joining
    const card3 = calm.getObjectByName('card3') as THREE.Mesh | undefined;
    if (card3) { const bl = clip !== 'mv' ? s.bl : undefined; card3.visible = !!bl && bl[1] > 0.04; if (bl && card3.visible) { sprFrame(card3, bl[0], K); (card3.material as THREE.MeshBasicMaterial).opacity = bl[1]; } s.bl = undefined; }
    if (s.xf > 0) { s.xf -= dt; const o = Math.max(0, s.xf / XF); (card2.material as THREE.MeshBasicMaterial).opacity = o * o; if (s.xf <= 0) card2.visible = false; }
    if (f !== s.f) { s.f = f; sprFrame(card, f, K); }
    // turning round squashes through thin and out the other side, rather than snapping
    s.fx += ((s.evT < 0 ? -1 : 1) - s.fx) * Math.min(1, dt * 16);
    // lean into where he's going, stretch along it when he's quick, settle back when he stops
    const wp = k.m.position, vx = Number.isNaN(s.px) || dt <= 0 ? 0 : (wp.x - s.px) / dt, vy = Number.isNaN(s.py) || dt <= 0 ? 0 : (wp.y - s.py) / dt; s.px = wp.x; s.py = wp.y;
    const sp = Math.min(1, Math.hypot(vx, vy) / 14), e = Math.min(1, dt * 10);
    s.lean += (THREE.MathUtils.clamp(-vx * 0.045, -0.35, 0.35) - s.lean) * e; s.st += (1 + 0.14 * sp - s.st) * e;
    const shade = calm.getObjectByName('shade') as THREE.Mesh | undefined;
    for (const c of [card, card2, calm.getObjectByName('card3'), shade]) if (c) { c.scale.set(s.fx / Math.sqrt(s.st), s.st, 1); }
    if (K.acts && clip === 'hit') { const q = Math.exp(-t * 7) * Math.cos(t * 24); for (const c of [card, shade]) if (c) { c.scale.x *= 1.1 + 0.34 * q; c.scale.y *= 0.92 - 0.3 * q; } }   // flat against the glass, and the wobble back
    const dzs = calm.getObjectByName('dzs');
    if (dzs) {   // seeing stars: three of them going round his head, in front then behind
      const on = SPRFX && !flying && k.pop === undefined && k.gone === undefined && (T < (s.dzT ?? 0) || clip === 'dizzy' || k.hoodD?.ph === 'sit'), g = (s.dzg = (s.dzg ?? 0) + ((on ? 1 : 0) - (s.dzg ?? 0)) * Math.min(1, dt * 6));
      dzs.visible = g > 0.03; if (dzs.visible) dzs.children.forEach((m, i) => { const a = T * 4.6 + i * 2.094, z = Math.sin(a); m.position.set(Math.cos(a) * K.w * 0.2, K.w * 0.27 + z * -0.07, z > 0 ? 0.01 : -0.006); m.scale.setScalar(g * (0.85 + 0.3 * z)); m.rotation.z = T * 3 + i; m.renderOrder = z > 0 ? 6 : 3; });
    }
    if (SPR3D) {
      const th = b.rotation.z * 0.5 + s.lean + b.rotation.y * 0.6, cs = Math.cos(th), sn = Math.sin(th), lx = (-0.55 * cs + 0.8 * sn) * (s.fx < 0 ? -1 : 1), ly = 0.55 * sn + 0.8 * cs;   // the light stays put in the world, so it swings round him as he leans and turns
      const far = flying && k.fly ? Math.max(0, 1 - k.born / k.fly) : 0, kc = this.bgKey.color, mx = Math.max(kc.r, kc.g, kc.b, 1e-3), gl = 0.9 + 0.75 * Math.sin(T * 0.55 + k.x * 0.9);
      for (const c of [card, card2, calm.getObjectByName('card3') as THREE.Mesh | undefined]) if (c) { const m = c.material as THREE.MeshBasicMaterial, u = m.userData.u; if (!u) continue; u.uL.value.set(lx, ly); u.uGl.value = gl; u.uSoft.value = 2.4 * far; u.uHaze.value = 0.42 * far * Math.sqrt(far); u.uFog.value.copy(this.bgHemi.color); if (!k.gold) m.color.setRGB(1 + (kc.r / mx - 1) * 0.3, 1 + (kc.g / mx - 1) * 0.3, 1 + (kc.b / mx - 1) * 0.3); }
      if (shade) {   // his shadow on the glass: none while he is still out there (the landing ring does that), tight when he is pressed on, further off when he hovers
        const want = flying || k.gone !== undefined ? 0 : clip === 'splat' || clip === 'hit' || clip === 'land' || clip === 'squash' ? 0.035 : clip === 'sit' || clip === 'idle' ? 0.085 : 0.16; s.sd = (s.sd ?? want) + (want - (s.sd ?? want)) * Math.min(1, dt * 7);
        shade.visible = want > 0; shade.position.set(s.sd * 0.75 * (s.fx < 0 ? -1 : 1) / Math.max(0.2, Math.abs(s.fx)) * Math.abs(s.fx), -s.sd, -0.004); if (shade.visible) { sprFrame(shade, f, K); (shade.material as THREE.MeshBasicMaterial).opacity = 0.3 - 0.8 * s.sd; }
      }
    }
    // the card stays square to you: undo the 3D turn the body got, keep a little of its lean, add the travel lean
    calm.quaternion.copy(b.quaternion).invert(); calm.rotateZ(b.rotation.z * 0.5 + s.lean);
  }
  /** ?bug=doug2: Luke's made-to-order set. He CHARGES IN flapping, braces and curls up just before the glass, the splat frame lands on the
   *  very moment of the thunk and plays ONCE, he stays stuck flat, peels himself off, and then sits on the glass. From there every other
   *  clip is a one-off that starts and ends on his flying pose: fidgets, the scare when the plunger comes, the wiper, the laugh, flying away */
  private sprActs(k: Thing, s: NonNullable<Thing['spr']>, K: SprKind, A: NonNullable<SprKind['acts']>, flying: boolean, t: number): [number, string] {
    const T = k.born, j = this.jump, cupD = this.phase === 'jump' && !this.popJ ? Math.hypot(j.cx - k.x, j.cy - k.y) : 9;
    /** the cell of clip `n` at `at` seconds in (rate 1 = his own speed); loops come round, one-offs stop on their last frame. Sets the in-between blend */
    const cell = (n: string, at: number, loop: boolean, rate = 1): number => {
      const [f0, c, st] = A[n], x = Math.max(0, at) * 24 / st * rate, i = loop ? Math.floor(x) % c : Math.min(c - 1, Math.floor(x)), nx = loop ? (i + 1) % c : Math.min(c - 1, i + 1);
      if (st > 1 && nx !== i) s.bl = [f0 + nx, x - Math.floor(x)]; return f0 + i;
    };
    const len = (n: string, rate = 1) => A[n][1] * A[n][2] / 24 / rate, go = (n: string) => { s.act = n; s.a0 = T; };
    if (k.gone !== undefined) return [cell('away', k.gone, false), 'away'];
    if (flying) {   // flapping all the way in, then he sees the glass and braces: the curl finishes as he meets it
      const fl = k.fly ?? 1, r = fl - k.born, BR = Math.min(0.8, fl * 0.5); s.act = undefined;
      if (r < BR) return [cell('brace', (1 - r / BR) * len('brace'), false), 'brace'];
      return [cell('flutter', T, true), 'flutter'];
    }
    if (t < 0.5) {   // THUNK: no clip for this (fal could not draw it): his braced pose, squashed flat and sprung back by the card itself, and his goo splashes
      if (s.act !== 'hitd') { s.act = 'hitd'; s.dzT = T + 3; if (SPRFX) this.fx.gooSplash(k.x, k.y - 0.2, k.col ?? GOO[CRIT.indexOf(s.key)] ?? GOO[0]); }
      return [A.brace[0] + A.brace[1] - 1, 'hit'];
    }
    if (s.act === 'hitd' || s.act === undefined) go('sit');
    if (k.hoodD) { s.act = k.hoodD.ph === 'up' ? 'land' : 'sit'; s.a0 = T; s.st8 = undefined; s.nx = undefined; if (k.hoodD.ph === 'sit') s.dzT = T + 0.3; return k.hoodD.ph === 'fall' ? [A.scared[0] + 16, 'scared'] : k.hoodD.ph === 'sit' ? [cell('sit', k.hoodD.t, true), 'sit'] : [cell('flutter', T, true), 'flutter']; }   // fainted off the glass onto the hood
    const e = T - (s.a0 ?? T), wiped = (k.flat ?? 0) > 0, daze = !!k.off || (k.daze ?? 0) > 0, RT = 1.5;   // RT: his land and take-off play a bit quicker than he drew them
    if (wiped && s.act !== 'wiped') { go('wiped'); s.nx = undefined; return [cell('wiped', 0, false), 'wiped']; }   // the wiper bowls him over
    if (s.act === 'sit') {   // on the glass, calm. Things that get him up (a fright is at once; anything else he takes off for properly)
      if (daze) go('dizzy'); else if (cupD < 1.5) go('scared');
      else if (k.mood === 'laugh') { go('takeoff'); s.nx = 'laugh'; }
      else if (T > (s.fg ?? (s.fg = T + 4 + Math.random() * 5))) { go('takeoff'); s.nx = ['tongue', 'wink', 'cheeks', 'spin', 'scoot'][Math.floor(Math.random() * 5)]; s.fg = undefined; }
      else return [cell('sit', e, true), 'sit'];
      return [cell(s.act, 0, false), s.act];
    }
    if (s.act === 'scared') {   // in, then he stays cowering (the middle of his clip, back and forth) for as long as the plunger is near, then out
      const IN = 13, HOLD = 13, c = A.scared, x = e * 12;
      if (x < IN) return [c[0] + Math.floor(x), 'scared'];
      if (cupD < 1.8 && !s.st8) { const h = (x - IN) % (2 * HOLD), q = h < HOLD ? h : 2 * HOLD - h; return [c[0] + IN + Math.min(HOLD - 1, Math.floor(q)), 'scared']; }
      if (!s.st8) { s.st8 = 'out'; s.a0 = T - (IN + HOLD) / 12; return [c[0] + IN + HOLD, 'scared']; }
      if (x < c[1]) return [c[0] + Math.floor(x), 'scared'];
      s.st8 = undefined; go('land'); return [cell('land', 0, false, RT), 'land'];
    }
    if (s.act === 'dizzy' && daze) return [cell('dizzy', e, true), 'dizzy'];
    const n = s.act!, rt = n === 'land' || n === 'takeoff' ? RT : 1; if (e < len(n, rt)) return [cell(n, e, false, rt), n];
    if (n === 'land') { go('sit'); return [cell('sit', 0, true), 'sit']; }
    const nx = s.nx ?? 'land'; s.nx = undefined; go(nx); return [cell(nx, 0, false, nx === 'land' ? RT : 1), nx];   // every other clip ends on his flying pose: on to what he took off for, or back down
  }
  /** a sprite bug with a move graph (the honey beetle): it is always IN a state (a loop, or a held pose) or MOVING between two
   *  along one of Luke's in-between clips, so nothing ever jumps. What it wants comes from the game; it gets there through FLY */
  private sprGraph(k: Thing, s: NonNullable<Thing['spr']>, K: SprKind, G: SprGraph, dt: number, flying: boolean, t: number): [number, string] {
    const j = this.jump, cupD = this.phase === 'jump' && !this.popJ ? Math.hypot(j.cx - k.x, j.cy - k.y) : 9, T = k.born;
    const HUB = G.hub ?? 'fly', FID = G.fidget ?? 'flutter', REST = G.rest ?? 'sit';
    s.st8 ??= HUB;
    // what he wants to be doing
    let want = REST;
    if (flying) { const left = (k.fly ?? 0) - k.born; want = left < 0.55 ? 'brace' : HUB; }   // braces just in time for the glass
    else if (k.gone !== undefined) want = FID;
    else if (t < 0.35 || cupD < 1.6 || (k.flat ?? 0) > 0) want = 'brace';               // smack, or the plunger's coming: arms over his face
    else if (k.mood === 'gasp' || k.mood === 'cower') want = HUB;
    else if (t < 3.1) want = 'dizzy';                                                    // then he sees stars a while
    else if (k.mood === 'laugh') want = FID;
    else { s.lt ??= T + 8 + Math.random() * 6; if (T > s.lt) { want = FID; if (T > s.lt + 3) s.lt = T + 8 + Math.random() * 6; } }   // a fidget now and then, then back to resting
    if (want === FID && s.st8 === HUB) s.st8 = FID;   // the fidget loop and the hub are the same pose at the seam
    if (want === HUB && s.st8 === FID) s.st8 = HUB;
    // moving between two states
    if (s.mv) { s.mv.t += dt; const i = Math.floor(s.mv.t * 24); if (i < s.mv.c[1]) return [s.mv.c[0] + i, 'mv']; s.st8 = s.mv.to; s.mv = undefined; s.evS = T; }
    const cur = s.st8 === FID ? HUB : s.st8, to = want === FID ? HUB : want;
    if (cur !== to) { const step = cur === HUB ? to : HUB, c = G.moves[cur + '>' + step]; if (c) { s.mv = { c, to: step === HUB && want === FID ? FID : step, t: 0 }; return [c[0], 'mv']; } s.st8 = step; }
    // in a state: hold it, or loop it (12 fps, the next frame blended in so it reads like 24)
    if (G.hold[s.st8] !== undefined) return [G.hold[s.st8], s.st8];
    const L = G.loops[s.st8] ?? G.loops[HUB], ph = (T - s.evS) * K.fps, n = Math.floor(ph) % L[1];
    s.bl = [L[0] + ((n + 1) % L[1]), ph - Math.floor(ph)];
    return [L[0] + n, s.st8];
  }
  /** where it touches the glass: a tight soft print right under it, and the slick of its own goo it is stuck in. A trail when it moves */
  private sealStep(k: Thing, b: THREE.Object3D, sc: number, dt: number, t: number) {
    const ct = k.m.getObjectByName('contact'); const fx = k.sp === 'frog' ? 1.25 : 1, fy = k.sp === 'frog' ? 0.9 : 1;
    const fw = k.fp?.[0] ?? 0.8, fh = k.fp?.[1] ?? 0.8;
    { const dp = k.m.getObjectByName('drop'); if (dp) { dp.visible = !k.off; dp.scale.set(fw * 1.25 * fx * b.scale.x, fh * 1.2 * fy * b.scale.y, 1); dp.position.x = b.position.x + 0.1 * sc; dp.position.y = b.position.y - 0.16 * sc; } }
    if (ct) { ct.visible = !k.off; ct.scale.set(fw * 0.8 * fx * b.scale.x, fh * 0.72 * fy * b.scale.y, 1); ct.position.x = b.position.x + 0.03 * sc; ct.position.y = b.position.y - 0.05 * sc; }
    if (k.boss !== undefined || k.gold) return;
    if (!k.seal && t > 0) {
      const m = new THREE.Mesh(this.sealG ??= new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: splatTex(k.col ?? GOO[0], (k.ci ?? 3) + 11, true), transparent: true, depthWrite: false, toneMapped: false }));
      m.renderOrder = 3; m.position.z = 0.01; m.name = 'seal'; k.m.add(m); k.seal = m;
    }
    if (k.seal) {
      const grow = Math.min(1, t / 0.12), sp = t < 0.6 ? 1 + 0.35 * Math.exp(-t * 6) : 1;   // it spreads out where it hit
      k.seal.visible = !k.off; k.seal.scale.set(fw * 1.05 * fx * sp * grow * (0.75 + 0.25 * b.scale.x / sc) * sc, fh * 0.95 * fy * sp * grow * (0.75 + 0.25 * b.scale.y / sc) * sc, 1);
      k.seal.position.set(b.position.x * 0.8, b.position.y * 0.8 - 0.06 * sc, 0.01);
    }
    // a slime trail where it has been
    if (Math.hypot(k.scx || 0, k.scy || 0) > 0.6 || (t > LAND[(k.id ?? ID0).land].flat && t < 1.4 && (k.id ?? ID0).land === 'splat')) { k.trailT = (k.trailT ?? 0) - dt; if (k.trailT <= 0) { k.trailT = 0.07; this.slime(k.x, k.y - 0.15 * sc, k.col ?? GOO[0]); } }
  }
  private sealG: THREE.PlaneGeometry | null = null; private boilG: THREE.SphereGeometry | null = null; 
  /** a blister: tight shiny skin with the goo showing through, lit from inside */
  private boilMat(col: number) {
    const c = new THREE.Color(col), m = new THREE.MeshStandardMaterial({ color: c.clone().multiplyScalar(0.9), roughness: 0.3, metalness: 0, emissive: c, emissiveIntensity: 0.25, transparent: true, opacity: 0.94 });
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 bN = normalize(normal); vec3 bV = normalize(vViewPosition); float bF = pow(max(0.0, 1.0 - abs(bN.z)), 2.0);
      outgoingLight *= mix(1.05, 0.55, bF);   // deeper colour round the edge, like looking through more goo
      vec3 bH = normalize(normalize(vec3(-0.45, 0.75, 0.55)) + bV); outgoingLight += vec3(1.0) * (pow(max(dot(bN, bH), 0.0), 26.0) * 1.5 + pow(max(dot(bN, normalize(vec3(0.5, -0.4, 0.75) + bV)), 0.0), 80.0) * 0.35); }
      #include <opaque_fragment>`); rimLit(sh); }; m.customProgramCacheKey = () => 'boil'; return m;
  }
  /** a dab of slime left on the glass, fades out */
  private slime(x: number, y: number, col: number) {
    const m = new THREE.Mesh(this.sealG ??= new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: splatTex(col, 21, true), transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }));
    m.position.set(x, y, GZ - 0.025); m.scale.setScalar(0.32 + Math.random() * 0.12); m.rotation.z = Math.random() * 6.28; m.renderOrder = 2; this.layer.add(m);
    this.marks.push({ m, t: 0, life: 1.6, kind: 'slime' });
  }
  // ---- the bugs are alive: they see what happens around them and take it personally ----
  private bodies() { return this.things.filter((k) => k.body && k.kind === 'small' && this.live(k) && k.boss === undefined); }
  private feel(k: Thing, mood: Mood, secs: number, lx?: number, ly?: number) {
    if (k.mad && mood !== 'mad') return;   // a hothead stays hot
    k.mood = mood; k.moodT = secs; k.lx = lx; k.ly = ly;
  }
  /** a little symbol over its head, comic-strip style */
  private emote(k: Thing, txt: string) { if ((k.emo ?? -9) > this.time || this.emoT > this.time) return; k.emo = this.time + 2.5; this.emoT = this.time + 0.35; this.pop(k.x, k.y + 1.15, txt, txt === '#@!' ? 'e r' : 'e'); }
  private emoT = 0;
  /** one of them just got plunged: everybody near it saw */
  private witness(x: number, y: number) {
    let said = false;
    for (const k of this.bodies()) {
      const d = Math.hypot(k.x - x, k.y - y); if (d > 3 || d < 0.05) continue;
      const p = PERS[k.ci ?? 0];
      if (p === 'hot') { if (d < 2.7) this.anger(k, x, y); continue; }
      if (p === 'puffer') { this.feel(k, 'gasp', 0.8, x, y); continue; }
      this.feel(k, 'gasp', 0.9 + Math.random() * 0.4, x, y);
      if (!said && Math.random() < 0.55) { this.emote(k, '!'); said = true; }
      const a = Math.atan2(k.y - y, k.x - x);
      if (p === 'flit' && d < 2.4) { k.scx = Math.cos(a) * 11; k.scy = Math.sin(a) * 8; }   // flutters off to a new spot
      else if (p !== 'tough') { k.scx = Math.cos(a) * 3.2; k.scy = Math.sin(a) * 2; }        // scoots away from the mess
    }
  }
  private anger(k: Thing, x: number, y: number) {
    if (k.mad) return; k.mad = true; k.fuse = 1.6; k.mood = 'mad'; k.moodT = 99; k.lx = x; k.ly = y; if (!this.teach('hot', k.x, k.y)) this.emote(k, '#@!');
    this.snd('fuse', () => { this.host.audio.tone('sawtooth', 110, 190, 0.4, 0.13); this.host.audio.tone('square', 70, 60, 0.3, 0.08); }, { pan: this.panX(k.x) }); this.sx.play('chain_break', { rate: 1.6, vol: 0.8 });
    if (!this.sy.hotSaid) { this.sy.hotSaid = true; this.say('Took it personally.', 1.8); }
  }
  /** Dad came off the glass: funniest thing they have ever seen */
  private laugh() {
    let n = 0;
    for (const k of this.bodies()) { if (k.mad) continue; this.feel(k, 'laugh', 1.2 + Math.random() * 0.6, this.x, this.y); if (n++ === 0) this.emote(k, 'HA!'); }
    if (n) for (let i = 0; i < 5; i++) this.host.audio.tone('square', 760 + (i % 2) * 140, 820 + (i % 2) * 160, 0.05, 0.035, 0.15 + i * 0.09);
  }
  /** a bug that got a fright moves off */
  private scootStep(k: Thing, dt: number) {
    if (!k.scx && !k.scy) return;
    const yLo = -this.gh + L + 0.9 + this.dashH, yHi = this.gh - 1.9;
    k.x = THREE.MathUtils.clamp(k.x + (k.scx || 0) * dt, -this.gw + 0.9, this.gw - 0.9); k.y = THREE.MathUtils.clamp(k.y + (k.scy || 0) * dt, yLo, yHi);
    const f = Math.exp(-dt * 4.5); k.scx = (k.scx || 0) * f; k.scy = (k.scy || 0) * f;
    if (Math.hypot(k.scx, k.scy) < 0.08) { k.scx = 0; k.scy = 0; }
  }
  /** moods, looks, chatting with the one next door, the puffer swelling, the hothead going red */
  private lifeStep(k: Thing, dt: number, t: number) {
    const b = k.body!, f = k.face, sc = k.sc || 1;
    if (k.moodT !== undefined) { k.moodT -= dt; if (k.moodT <= 0) { k.mood = undefined; k.moodT = undefined; } }
    if (t < 0.95 || k.off) return;
    const s = this.sy, T = k.born; let m = k.mood, lx = k.lx, ly = k.ly;
    if (!m && s.bossPh === 'shadow' && k.boss === undefined) { m = 'cower'; lx = s.tx; ly = s.ty; }   // everybody watches the big shadow
    let pal: Thing | undefined;
    if (!m && k.boss === undefined) { let bd = 2.4; for (const o of this.things) if (o !== k && o.body && o.kind === 'small' && o.boss === undefined && this.live(o) && !o.mood) { const d = Math.hypot(o.x - k.x, o.y - k.y); if (d < bd) { bd = d; pal = o; } } }
    const slip = !m && this.phase === 'hang' && this.grip / this.gripMax > 0.68 && Math.hypot(this.ax - k.x, this.ay - k.y) < 3.8;   // Dad is peeling off: they lean in to watch
    if (m && lx !== undefined && ly !== undefined) this.lookAt(b, k, lx, ly, dt); else if (slip) this.lookAt(b, k, this.x, this.y + 1.2, dt); else if (pal) this.lookAt(b, k, pal.x, pal.y, dt);
    if (Math.hypot(k.scx || 0, k.scy || 0) > 0.3) { b.rotation.z += Math.sin(T * 34) * 0.2; b.position.y += Math.abs(Math.sin(T * 34)) * 0.14 * sc; }   // little legs going
    let jaw = -1, bulge = -1, blink = -1;
    if (!m && !slip && k.boss === undefined && t > 1.2) [jaw, blink, bulge] = this.idle(k, b, T, dt, sc);   // its own way of passing the time
    if (m === 'gasp') { jaw = 1.15; bulge = 1.15; blink = 0; b.rotation.z += Math.sin(T * 60) * 0.07; b.scale.y *= 1.08; }
    else if (m === 'cower') { bulge = 1; blink = 0; jaw = 0.25 + 0.4 * Math.abs(Math.sin(T * 30)); b.scale.y *= 0.84; b.scale.x *= 1.07; b.rotation.z += Math.sin(T * 55) * 0.05; }
    else if (m === 'laugh') { jaw = 0.3 + 0.95 * Math.abs(Math.sin(T * 17)); blink = 0.8; b.position.y += Math.abs(Math.sin(T * 17)) * 0.18 * sc; b.rotation.z += Math.sin(T * 8.5) * 0.18; b.scale.y *= 1 + 0.07 * Math.sin(T * 34); }
    else if (m === 'ooh') { bulge = 0.85; jaw = 0.6; blink = 0; }
    else if (m === 'slimed') { blink = 0.65; jaw = 0.2; b.rotation.z += Math.sin(T * 3) * 0.1; b.scale.y *= 0.95; }
    else if (m === 'mad') { bulge = 0.15; blink = 0.5; jaw = 0.05 + 0.18 * Math.abs(Math.sin(T * 40)); b.rotation.z += Math.sin(T * 70) * 0.07 * (1 + 2 * (1.6 - Math.max(0, k.fuse ?? 0))); b.scale.multiplyScalar(1 + 0.06 * Math.sin(T * 22)); if (k.dart) b.rotation.z = T * 24; }
    else if (slip) { jaw = 0.7; bulge = 0.6; blink = 0; }
    else if (pal) { const me = (Math.floor(T / 1.3) + (k.ci ?? 0) + Math.round(k.x)) % 2 === 0; if (me) jaw = 0.2 + 0.6 * Math.abs(Math.sin(T * 13)); if (me) b.rotation.z += Math.sin(T * 6) * 0.06; }
    if (k.swell !== undefined) {   // the puffer: swells up, goes red, shakes before it goes
      const w = k.swell; b.scale.multiplyScalar(1 + 0.8 * w * w); if (w > 0.7) { const q = (w - 0.7) / 0.3; b.rotation.z += Math.sin(T * 50) * 0.14 * q; b.position.x += Math.sin(T * 63) * 0.06 * q; }
      bulge = Math.max(bulge, w); if (w > 0.75) jaw = Math.max(jaw, 0.85);
    }
    if ((k.flat ?? 0) > 0) { k.flat! -= dt; const u = Math.max(0, 1 - k.flat! / 0.5); b.scale.y *= 0.22 + 0.78 * Math.min(1, u * u); b.scale.x *= 1 + 0.5 * (1 - u); blink = 1; jaw = 0; }   // the wiper went over: flat, then pops back
    const red = k.mad ? 0.4 + 0.35 * Math.abs(Math.sin(T * 9)) : k.swell !== undefined && k.swell > 0.5 ? (k.swell - 0.5) * 1.5 * (0.6 + 0.4 * Math.abs(Math.sin(T * 12))) : 0;
    if (k.mats) for (const mm of k.mats) { if (!mm.emissive) continue; if (red > 0.01) mm.emissive.setRGB(red, red * 0.06, red * 0.03); else if (mm.emissive.r > 0) mm.emissive.setRGB(0, 0, 0); }
    if (f) { if (jaw >= 0) f.uJaw.value += (jaw - f.uJaw.value) * Math.min(1, dt * 24); if (bulge >= 0) f.uBulge.value += (bulge - f.uBulge.value) * Math.min(1, dt * 16); if (blink >= 0) f.uBlink.value.setScalar(blink); }
  }
  /** what each one does with itself while nothing is happening. Returns jaw, blink, bulge (-1 = leave it) */
  private idle(k: Thing, b: THREE.Object3D, T: number, dt: number, sc: number): [number, number, number] {
    const id = k.id ?? ID0; let jaw = -1, blink = -1, bulge = -1; const rx = b.rotation.x, ry = b.rotation.y;
    // its next little moment: a hiccup, a flex, a flutter...
    if (k.evT === undefined) k.evT = T + 1 + Math.random() * 2.5;
    if (T >= k.evT) { k.evS = T; k.evT = T + ({ ooze: 3.5, flutter: 2.6, groove: 5, flex: 4.5, hold: 3.2, buzz: 1.8, hiccup: 2.2, hover: 3, creep: 3.2, throat: 2.8, drift: 4 }[id.idle]) * (0.7 + Math.random() * 0.7); if (id.idle === 'hiccup') { this.host.audio.tone('square', 520, 760, 0.05, 0.035); } }
    const e = T - (k.evS ?? -9);
    const near = Math.hypot(this.ax - k.x, this.ay - k.y) < 2.6;
    switch (id.idle) {
      case 'ooze': {   // Doug: shy. A slow wave runs up him; when Dad's close he shrinks down and peeks
        const w = Math.sin(T * 2.2); b.scale.y *= 1 + 0.06 * w; b.scale.x *= 1 - 0.04 * Math.sin(T * 2.2 - 1.2);
        if (near) { b.scale.y *= 0.86; b.scale.x *= 1.05; blink = 0.45; b.rotation.y += 0.25 * Math.sign(k.x - this.ax || 1); }
        else if (e < 0.5) { b.rotation.y += Math.sin(e / 0.5 * Math.PI) * 0.4; blink = 0.3; }   // a nervous look away
        break; }
      case 'flutter': {   // Linda: little bursts of flapping, and her head snaps about like a bird's
        if (e < 0.45) { b.rotation.z += Math.sin(T * 48) * 0.13; b.position.z += Math.abs(Math.sin(T * 48)) * 0.08; b.scale.x *= 1 + 0.06 * Math.sin(T * 48); }
        const look = Math.floor(T / 0.9 + (k.ci ?? 0)); b.rotation.y += ((look * 7919) % 5 - 2) * 0.12; bulge = 0.35;
        break; }
      case 'groove': {   // Gary: grooving to something only he can hear, mouth hanging open
        const q = T * 4.4; b.rotation.z += Math.sin(q) * 0.15; b.position.y += Math.abs(Math.sin(q)) * 0.07 * sc; b.scale.y *= 1 - 0.05 * Math.abs(Math.cos(q));
        jaw = 0.4 + 0.12 * Math.sin(q * 2); blink = 0.35 + 0.1 * Math.sin(T * 0.7);
        if (e < 1.1) { b.rotation.z += Math.sin(e * 20) * 0.08; jaw = 0.3 + 0.7 * Math.abs(Math.sin(e * 15)); blink = 0.8; }   // cracks himself up
        break; }
      case 'flex': {   // Stan: barely moves. Big slow breaths, side-eye, a flex now and then
        b.scale.x *= 1 + 0.04 * Math.sin(T * 1.1); blink = 0.5; jaw = 0.02;
        if (e < 0.8) { const q = Math.sin(Math.min(1, e / 0.8) * Math.PI); b.scale.x *= 1 + 0.16 * q; b.scale.y *= 1 - 0.06 * q; bulge = 0; jaw = 0; b.rotation.z += Math.sin(e * 60) * 0.02 * q; }
        break; }
      case 'hold': {   // Pam: holds her breath (puffs up, cheeks out) and lets it go with a pfff
        const c = e < 2.2 ? Math.min(1, e / 1.6) : Math.max(0, 1 - (e - 2.2) / 0.25);
        b.scale.multiplyScalar(1 + 0.1 * c); bulge = 0.25 + 0.5 * c; jaw = e > 2.2 && e < 2.6 ? 0.85 : 0.02; if (e > 2.2 && e < 2.6) b.rotation.z += Math.sin(e * 50) * 0.06;
        break; }
      case 'buzz': {   // Rick: never stops vibrating, grinds his teeth, stamps
        b.rotation.z += Math.sin(T * 58) * 0.04; b.position.x += Math.sin(T * 47) * 0.02; jaw = 0.1 + 0.14 * Math.abs(Math.sin(T * 31)); blink = 0.35;
        if (e < 0.25) { b.position.y += Math.sin(e / 0.25 * Math.PI) * 0.14 * sc; b.scale.y *= 1 + 0.12 * Math.sin(e / 0.25 * Math.PI); }
        break; }
      case 'hiccup': {   // Walt: nodding off, and the hiccups wake him up every time
        const nod = Math.min(1, Math.max(0, (e - 0.6) / 1.5)); blink = 0.25 + 0.65 * nod; b.rotation.x += 0.25 * nod; b.rotation.z += Math.sin(T * 0.8) * 0.05 * nod;
        if (e < 0.18) { const q = Math.sin(e / 0.18 * Math.PI); b.position.y += 0.18 * q * sc; b.scale.y *= 1 + 0.2 * q; b.scale.x *= 1 - 0.08 * q; bulge = 1.1; jaw = 0.6; blink = 0; }
        break; }
      case 'drift': {   // Luke's own bugs (RAW): a slow, easy bob. No buzz, no twitch (Luke 2026-12-16: "why does he seem so shakey")
        b.position.y += Math.sin(T * 2.1) * 0.035 * sc; b.rotation.z += Math.sin(T * 1.3) * 0.025; break; }
      case 'hover': {   // the bee: a constant fine buzz
        b.rotation.z += Math.sin(T * 70) * 0.035; b.position.y += Math.sin(T * 9) * 0.03; break; }
      case 'creep': {   // the spider: slow sway, then a sudden twitch
        b.rotation.z += Math.sin(T * 1.1) * 0.08; b.position.y += Math.sin(T * 0.8) * 0.05; if (e < 0.12) { b.rotation.z += 0.22 * Math.sin(e / 0.12 * Math.PI); b.position.x += 0.08 * Math.sin(e / 0.12 * Math.PI); } blink = 0.15; break; }
      case 'throat': {   // the frog: throat going, a slow blink
        const q = Math.max(0, Math.sin(T * 7.5)); b.scale.x *= 1 + 0.05 * q; jaw = 0.1 + 0.12 * q; if (e < 0.35) blink = Math.sin(e / 0.35 * Math.PI); break; }
    }
    if (NEWBUG[CRIT[k.ci ?? -1]]?.shift) { b.rotation.y += 0.2 + 0.8 * Math.sin(T * 0.45); b.rotation.x += 0.14 * Math.sin(T * 0.31 + 1); }   // he shifts about on the glass, so you see him from the front, both sides and a little from above (Luke 2026-12-21)
    else if (RATE && this.rt.k === k && RATE_LIST[this.rt.i]?.includes(':')) b.rotation.y += 0.7 + 0.3 * Math.sin(T * 0.7);   // trying sac looks: he turns side on, slowly, so the sac shows
    k.ioff = [b.rotation.x - rx, b.rotation.y - ry];
    return [jaw, blink, bulge];
  }
  private lookAt(b: THREE.Object3D, k: Thing, x: number, y: number, dt: number) {
    const lx = THREE.MathUtils.clamp((x - k.x) * 0.2, -0.5, 0.5), ly = THREE.MathUtils.clamp(-(y - k.y) * 0.11, -0.28, 0.28), e = Math.min(1, dt * 10);
    b.rotation.y += (lx - b.rotation.y) * e; b.rotation.x += (ly - b.rotation.x) * e;
  }
  // ---- the puffer: it swells. Plunge it and it pops everything inside its ring. Wait too long and it pops by itself ----
  private puffT: THREE.Texture | null = null; private puffNext = 0;
  // ---------------------------------------------------------------- ?zap: Rod the zapper bug, and the zapper he leaves you
  private zapHaloT: THREE.Texture | null = null;
  /** Rod turns up once a stop: not while the zapper is on, not in a boss fight */
  private zapSpawn() {
    if ((!ZAP_FORCE && this.lv < FIRST.zap) || !this.crit[ZAP_CI]?.calm || !this.puOk() || this.zapT > 0 || this.time < this.zapNext || this.sy.bossPh !== 'none' || this.result || this.things.some((k) => k.zb)) return;
    this.zapNext = 1e9;   // once a stop, caught or not (Luke 2026-12-13: special bugs come once a round)
    const k = this.addBug(false, false, undefined, { ci: ZAP_CI }); if (!k) { this.zapNext = this.time + 0.4; return; }
    k.zb = { n: 0.6, h: -1, d: 0.4, x0: 0, y0: 0, x1: 0, y1: 0, ck: 0, dg: 0 }; k.tm = 11;   // Luke 2026-12-13: catch him about half the time (was 9 s, 60% dodge every time). Luke 2026-12-13 8 PM PT: a little easier (was 8 s)
    this.zapHaloT ??= canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(210,250,255,.9)'); gr.addColorStop(0.45, 'rgba(80,210,255,.42)'); gr.addColorStop(1, 'rgba(110,90,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
    const h = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: this.zapHaloT, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); h.position.z = -0.4; h.renderOrder = 3; k.m.add(h); k.halo = h;
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.35), h.material); bg.position.set(0, -0.38, 0.75); bg.renderOrder = 6; k.m.add(bg); k.m.userData.zg = bg;   // his battery belly, lit up
    this.snd('zap_crackle', () => this.host.audio.tone('square', 1800, 900, 0.1, 0.05), { vol: 0.9 });
  }
  /** where the cup is right now (the zaps come out of it) */
  private cupAt() { return this.phase === 'hang' || this.phase === 'ready' ? { x: this.ax, y: this.ay } : { x: this.x, y: this.y + L }; }
  private zapHop(k: Thing, x1: number, y1: number, d: number) {
    const z = k.zb!; z.x0 = k.x; z.y0 = k.y; z.x1 = x1; z.y1 = y1; z.h = 0; z.d = d;
    this.snd('zap_hop', () => this.host.audio.tone('sine', 330, 1000, 0.2, 0.12), { pan: this.panX(k.x), vol: 0.8 }); this.fx.arcs(k.x, k.y, 1, 2);
  }
  /** Rod: crackles, sits a beat, springs somewhere else. Sees Dad coming and is off before the cup lands (most of the time). Gone after a while */
  private zapBugStep(k: Thing, dt: number) {
    const z = k.zb!; if (this.phase === 'ready') return false;
    z.ck -= dt; if (z.ck <= 0) { z.ck = 0.08 + Math.random() * 0.12; this.fx.arcs(k.x, k.y, 0.95, Math.random() < 0.35 ? 2 : 1); }
    if (Math.random() < dt * 1.3) this.snd('zap_crackle', undefined, { vol: 0.35, pan: this.panX(k.x) });
    if (k.halo) { k.halo.scale.setScalar(1 + 0.12 * Math.sin(k.born * 11) + 0.1 * Math.random()); (k.halo.material as THREE.MeshBasicMaterial).opacity = 0.75 + 0.25 * Math.random(); const bg = k.m.userData.zg as THREE.Mesh | undefined; if (bg) bg.scale.setScalar(0.85 + 0.25 * Math.random()); }
    if (z.h >= 0) {   // in the air: out toward the camera and back down somewhere else
      z.h += dt; const u = Math.min(1, z.h / z.d), e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2, up = Math.sin(Math.PI * u);
      k.x = THREE.MathUtils.lerp(z.x0, z.x1, e); k.y = THREE.MathUtils.lerp(z.y0, z.y1, e); k.m.position.x = k.x; k.m.position.z = GZ - 0.02 + up * 2.4;
      k.m.rotation.z = THREE.MathUtils.clamp((z.x1 - z.x0) * -0.12, -0.6, 0.6) * up; k.m.scale.set(1 - 0.12 * up, 1 + 0.22 * up, 1);
      if (u >= 1) { z.h = -1; if (z.out) return true; k.m.rotation.z = 0; k.m.scale.setScalar(1); this.fx.thump(k.x, k.y, GOO[ZAP_CI], 0.6); this.fx.arcs(k.x, k.y, 1.3, 3); this.snd('bug_boing', undefined, { pan: this.panX(k.x), vol: 0.5, rate: 1.3 }); z.n = 0.9 + Math.random() * 0.5; }   // sits a little longer (was 0.65-1.1 s)
      return false;
    }
    k.tm = (k.tm ?? 9) - dt; z.n -= dt;
    const j = this.jump, key = j.cx * 1000 + j.cy;
    if (this.phase === 'jump' && !this.pwr && z.dj !== key && Math.hypot(j.cx - k.x, j.cy - k.y) < 1.7) { z.dj = key; if ((z.dg ?? 0) < 3 && Math.random() < 0.35) { z.dg = (z.dg ?? 0) + 1; z.n = Math.min(z.n, 0.1 + Math.random() * 0.12); } }   // he sees Dad coming (a couple of times, then he gets cocky)
    if (k.tm <= 0) { z.out = true; const sd = k.x > 0 ? 1 : -1; this.pop(k.x, k.y + 1.1, 'GONE', ''); this.zapHop(k, sd * (this.gw + 7), k.y + 2.5, 0.55); return false; }
    if (z.n <= 0) {
      const yLo = -this.gh + L + 1.2 + this.dashH, yHi = this.gh - 2, xm = this.gw - 0.9; let bx = k.x, by = k.y;
      for (let n = 0; n < 12; n++) { const a = Math.random() * 6.283, d = 1.7 + Math.random() * 1.3, x = THREE.MathUtils.clamp(k.x + Math.cos(a) * d, -xm, xm), y = THREE.MathUtils.clamp(k.y + Math.sin(a) * d, yLo, yHi); bx = x; by = y; if (Math.hypot(x - this.ax, y - this.ay) > 1.8 && Math.hypot(x - k.x, y - k.y) > 1.5) break; }
      this.zapHop(k, bx, by, 0.36 + Math.random() * 0.1);
    }
    return false;
  }
  /** plunged him: a small pickup (Luke 2026-12-13: the big moment belongs to the button). The blue ZAP button is yours until you use it */
  private zapGet(k: Thing) {
    this.zapT = 1; this.zapGot++; k.m.visible = false;
    this.hitStop = 0.08; this.camPunch = 1.4;
    this.fx.pickup(k.x, k.y, 0x5fe8ff); this.fx.arcs(k.x, k.y, 1.2, 3); this.fx.step(0.02);
    this.ui.zpb.classList.add('on');
    this.pop(k.x, k.y + 1, 'ZAPPER!', 'g');
    this.snd('zap_get', () => this.host.audio.magic()); this.snd('zap_crackle', undefined, { vol: 0.7 }); this.host.vibrate(40);   // the start cue: the power comes on, the button lights
    this.say(['This voids the warranty.', 'I’m the power company.', 'Nobody touch Dad.'][(this.zapGot - 1) % 3], 1.8);
  }
  private zapStep(dt: number, playing: boolean) {
    if (playing) this.zapSpawn();
    if (this.zapT <= 0) return;
    if (this.result || !this.active) { this.zapOff(); return; }
    const c = this.cupAt(); this.zapCk -= dt; if (this.zapCk <= 0) { this.zapCk = 0.12 + Math.random() * 0.15; this.fx.arcs(c.x, c.y, 0.6, 1); }   // a little crackle on the cup: it is charged
  }
  private zapOff() { this.zapT = 0; this.el.classList.remove('zap'); this.ui.zap.classList.remove('on', 'end'); this.ui.zpb.classList.remove('on', 'end'); }
  /** the button (Luke 2026-12-13): every bug on the glass gets a bolt at the same moment, one huge thunderclap, the world freezes in the shock
   *  while they flash between lit up and x-ray skeletons (the cartoon electrocution), then they all go off like stars together */
  private zs: { t: number; ks: Thing[]; xr: THREE.Mesh[]; bt: number; on: boolean } | null = null; private zapN = 0;
  zapFire() {
    if (this.zapT <= 0 || this.result || !this.active || this.onMap || this.pwr || this.zs) return;
    this.zapT = 0; this.notes.add('zap'); this.ui.zap.classList.remove('on', 'end'); this.ui.zpb.classList.remove('on', 'end');
    const ks = this.things.filter((k) => k.kind === 'small' && this.live(k) && !this.bq.some((q) => q.k === k) && !this.pq.some((q) => q.k === k));
    const xr: THREE.Mesh[] = [];   // skeleton flash dropped (Luke 12:36 PM PT: "they're all the same, we just need gooey splats")
    this.zs = { t: 0, ks, xr, bt: 0, on: false };
    this.el.classList.add('zap'); this.mu.muffle(true);
    this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
    this.el.classList.remove('bam'); void this.el.offsetWidth; this.el.classList.add('bam');
    this.shake = 1.6; this.camPunch = 3.4; if (LEVELS[this.lv].dark) this.dk.flash = 3;
    this.shout('ZAP!', '#e8fbff', 'zp'); this.folk.react('gasp'); this.life.kick('tier', 1.3);
    // the press (Luke 2026-12-14: "front and center and loud"): a power surge (Luke's pick 2026-12-13): a whine, then KA-ZAP and a fat buzz through the whole shock, mid-range so a phone speaker
    // plays it (the old thunder was mostly under 250 Hz, which an iPhone speaker can't make)
    this.snd('zap_press', () => { this.host.audio.tone('square', 120, 110, 0.75, 0.5); this.host.audio.tone('sawtooth', 2400, 900, 0.75, 0.25); }); this.host.vibrate(220);
    this.zapBolts();
  }
  /** a bolt from the cup to every one of them, all at once (redrawn a few times a second so it flickers) */
  private zapBolts() {
    const z = this.zs!, c = this.cupAt();
    for (const k of z.ks) this.fx.bolt(c.x, c.y, k.x, k.y, 0x6fe6ff, 1.1, 9, 1);
    this.fx.arcs(c.x, c.y, 1, 3); this.fx.step(0.016);
  }
  private zapShock(dt: number) {
    const z = this.zs!, SHOCK = 0.75; z.t += dt; z.bt -= dt;
    if (z.bt <= 0) { z.bt = 0.07; this.zapBolts(); }
    this.fx.step(dt * 0.6);
    z.ks.forEach((k) => { k.m.position.x = k.x + (Math.random() - 0.5) * 0.14; k.m.position.y = k.y + (Math.random() - 0.5) * 0.1; });   // they buzz in the current
    this.shake = Math.max(this.shake, 0.35);
    if (z.t < SHOCK) return;
    // ...and they all go off together
    this.zs = null; this.mu.muffle(false); setTimeout(() => this.el.classList.remove('zap'), 500);
    for (const m of z.xr) { this.layer.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
    this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
    this.el.classList.remove('bam'); void this.el.offsetWidth; this.el.classList.add('bam'); this.shake = 1.3; this.camPunch = 3;
    this.zapN = 0;
    for (const k of z.ks) {
      k.m.position.x = k.x; k.m.position.y = k.y; if (!this.live(k)) continue;
      const col = k.col ?? (k.sp ? SPGOO[k.sp] : GOO[k.ci ?? 0]), boss = k.boss !== undefined;
      this.fx.arcs(k.x, k.y, 0.9, 2);
      this.zapN++; this.blastHit(k, false, true); if (!boss && k.pop !== undefined) { this.leaveSplat(k.x, k.y, col); }   // they all go splat
    }
    this.fx.step(0.02); this.hitStop = 0.1;
    this.snd('zap', undefined, { rate: 0.9 }); this.snd('zap_crackle', undefined, { vol: 1 }); this.sx.play('zap_end', { at: 0.5 }); this.host.vibrate(120);   // they pop, then the power winds down: the end cue
    if (this.zapN >= 2) this.pop(0, this.ay + 1.5, `ZAP x${this.zapN}`, 'c');
    this.goalText(); this.hudDraw();
  }
  // ---------------------------------------------------------------- Gail the storm spider (the tunnel's special, Luke 2026-12-13)
  private webStick = 0; private stormNext = 9; private storm: Thing | null = null; private silk: THREE.Group | null = null; private shots: Shot[] = []; private webM: THREE.Mesh | null = null; private webIn = 0; private stormN = 0; private silkFall: { g: THREE.Group; a: number } | null = null;
  private stormOn() { return STORM || !!LEVELS[this.lv].dark; }
  private stormReset() {
    this.webStick = 0; if (this.webM) this.layer.remove(this.webM); for (const st of this.wsStr) this.layer.remove(st.m); this.wsStr = []; this.wsGone = -1; this.stormNext = STORM ? 3 : 8 + Math.random() * 5; this.storm = null;
    for (const s of this.shots) { this.layer.remove(s.m); this.layer.remove(s.strand); } this.shots = [];
    if (this.silk) { this.layer.remove(this.silk); this.silk = null; } if (this.silkFall) { this.layer.remove(this.silkFall.g); this.silkFall = null; }
  }
  private silkMat() { return new THREE.MeshBasicMaterial({ color: 0xeaf8ff, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }); }
  /** she comes down once a stop, somewhere off to Dad's side so the web has to cross the glass */
  private stormSpawn() {
    if (!this.crit[STORM_CI]?.calm || this.time < this.stormNext || this.sy.bossPh !== 'none' || this.result || this.phase !== 'hang') return;
    this.stormNext = 1e9;   // once a stop, plunged or not (Luke's rule for special bugs)
    const xm = this.gw - 1.7, side = this.ax > 0 ? -1 : 1, x = THREE.MathUtils.clamp(this.ax + side * (2.3 + Math.random() * 1.2), -xm, xm), y1 = THREE.MathUtils.clamp(this.ay + 1.6 + Math.random() * 1.2, -this.gh + L + 2 + this.dashH, this.gh - 2.3);
    const k = this.addBug(true, false, undefined, { ci: STORM_CI, at: { x, y: y1 }, sc: 0.95 }); if (!k) { this.stormNext = this.time + 0.4; return; }
    k.ci = STORM_CI; k.col = GOO[STORM_CI]; k.y = this.gh + 1.6; k.m.position.set(x, k.y, GZ - 0.02); k.born = 1;
    k.ss = { ph: 'drop', t: 0, y1, shots: 0, tx: 0, ty: 0, life: 14 }; this.storm = k;
    this.zapHaloT ??= canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(210,250,255,.9)'); gr.addColorStop(0.45, 'rgba(80,210,255,.42)'); gr.addColorStop(1, 'rgba(110,90,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
    const h = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), new THREE.MeshBasicMaterial({ map: this.zapHaloT, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, opacity: 0.55 })); h.position.z = -0.4; h.renderOrder = 3; k.m.add(h); k.halo = h;
    // the silk: a bright thread and a soft glow round it, from the top of the glass down to her
    const sk = new THREE.Group(), th = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.silkMat()), gl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.zapHaloT, color: 0x9fe4ff, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
    th.scale.x = 0.055; gl.scale.x = 0.5; th.renderOrder = 4; gl.renderOrder = 3; sk.add(gl, th); this.layer.add(sk); this.silk = sk;
    this.snd('zap_hop', () => this.host.audio.tone('sine', 1400, 260, 0.55, 0.1), { pan: this.panX(x), rate: 0.6, vol: 0.9 });
    this.say(['There’s always a spider.', 'Oh good. Spider.', 'Nobody move.'][this.stormN++ % 3], 1.5);
  }
  private silkDraw(k: Thing | null, x: number, yb: number, a = 1) {
    const sk = this.silk; if (!sk) return; const top = this.gh + 2, len = Math.max(0.01, top - yb);
    sk.position.set(x, (top + yb) / 2, GZ - 0.03); for (const c of sk.children) (c as THREE.Mesh).scale.y = len;
    ((sk.children[1] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.9 * a; ((sk.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (0.28 + 0.12 * Math.sin(this.t * 13)) * a;
    if (k) sk.rotation.z = -k.m.rotation.z * 0.15;
  }
  /** Gail on her line. Returns true when she has climbed back out */
  private stormBugStep(k: Thing, dt: number): boolean {
    const s = k.ss!, live = this.phase !== 'ready' && !this.result; k.m.position.x = k.x;
    if (live) { s.t += dt; s.life -= dt; }
    if (k.halo) { k.halo.scale.setScalar(1 + 0.1 * Math.sin(this.t * 9) + 0.08 * Math.random()); }
    if (Math.random() < dt * 5) this.fx.arcs(k.x, k.y - 0.15, 0.85, 1);
    const sway = Math.sin(this.t * 2.1) * 0.1;
    if (s.ph === 'drop') {   // zips down and bounces on the end of the line
      const u = Math.min(1, s.t / 0.75), e = 1 - Math.pow(1 - u, 3) * Math.cos(u * 9) ;
      k.y = THREE.MathUtils.lerp(this.gh + 1.6, s.y1, Math.min(1.08, e)); k.m.rotation.z = sway; k.m.scale.set(1 - 0.1 * (1 - u), 1 + 0.18 * (1 - u), 1);
      if (u >= 1) { s.ph = 'hang'; s.t = 0; k.m.scale.setScalar(1); this.fx.arcs(k.x, k.y, 1.3, 3); this.teach('storm', 0, this.gh - 2.9, false, true); }
    } else if (s.ph === 'hang') {
      k.y = s.y1 + Math.sin(this.t * 1.7) * 0.08; k.m.rotation.z = sway;
      if (s.t > (s.shots ? 1.3 : 0.12) && this.phase === 'hang' && this.webStick <= 0 && this.wp.phase !== 'sweep') { s.ph = 'aim'; s.t = 0; this.stormAim(k); }
      if (s.shots >= STORM_SHOTS || s.life <= 0) { s.ph = 'up'; s.t = 0; this.snd('zap_hop', () => this.host.audio.tone('sine', 300, 1300, 0.5, 0.08), { pan: this.panX(k.x), rate: 0.7, vol: 0.7 }); }
    } else if (s.ph === 'aim') {   // she turns to him, her belly charges, the ring follows him and then locks
      const u = Math.min(1, s.t / STORM_AIM); k.y = s.y1; k.m.rotation.z = THREE.MathUtils.lerp(k.m.rotation.z, THREE.MathUtils.clamp((this.ax - k.x) * 0.09, -0.45, 0.45), Math.min(1, dt * 8)) + Math.sin(this.t * 60) * 0.03 * u;
      if (s.t < STORM_LOCK) { s.tx = this.ax; s.ty = this.ay; }
      const r = s.ring!; r.position.set(s.tx, s.ty, GZ + 0.005); r.scale.setScalar(s.t < STORM_LOCK ? 1.6 - 0.5 * s.t / STORM_LOCK : 1.1 + 0.08 * Math.sin(this.t * 40)); (r.material as THREE.MeshBasicMaterial).opacity = s.t < STORM_LOCK ? 0.45 : 0.9;
      if (s.t >= STORM_LOCK && s.t - dt < STORM_LOCK) this.snd('tick', () => this.host.audio.tone('square', 1600, 1600, 0.05, 0.06), { rate: 1.6 });
      if (k.halo) k.halo.scale.multiplyScalar(1 + 0.6 * u);
      if (Math.random() < dt * 16 * u) this.fx.arcs(k.x, k.y - 0.2, 0.7 + 0.5 * u, 1, 0xbff4ff);
      k.m.scale.set(1 + 0.08 * u, 1 - 0.06 * u, 1);
      if (u >= 1) { this.stormFire(k); s.ph = 'hang'; s.t = 0; s.shots++; }
    } else {   // back up the line and gone
      const u = Math.min(1, s.t / 0.9); k.y = THREE.MathUtils.lerp(s.y1, this.gh + 2.2, u * u); k.m.rotation.z = sway * 2;
      if (u >= 1) { if (this.silk) { this.layer.remove(this.silk); this.silk = null; } this.storm = null; return true; }
    }
    if (s.ph !== 'aim' && s.ring) { this.layer.remove(s.ring); s.ring = undefined; }
    k.m.position.y = k.y; this.silkDraw(k, k.x, k.y + 0.55);
    return false;
  }
  private stormAim(k: Thing) {
    const s = k.ss!; s.tx = this.ax; s.ty = this.ay;
    const r = new THREE.Mesh(this.shG ??= new THREE.RingGeometry(0.66, 0.92, 36), new THREE.MeshBasicMaterial({ color: 0x8fe8ff, transparent: true, opacity: 0.45, depthWrite: false, depthTest: false, toneMapped: false })); r.renderOrder = 7; this.layer.add(r); s.ring = r;
    this.snd('zap_crackle', () => this.host.audio.tone('sawtooth', 220, 900, STORM_AIM, 0.06), { vol: 0.9, pan: this.panX(k.x) });
    if (k.face) this.feel(k, 'mad', STORM_AIM + 0.3);
  }
  /** the web flies at where the ring locked. Still there when it lands = stuck */
  private stormFire(k: Thing) {
    const s = k.ss!; if (s.ring) { this.layer.remove(s.ring); s.ring = undefined; }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: this.webT, color: 0xd8f6ff, transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = 7;
    const st = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.silkMat()); st.renderOrder = 6;
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), new THREE.MeshBasicMaterial({ map: this.zapHaloT, color: 0xbff4ff, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); gl.position.z = -0.01; m.add(gl);   // a glowing ball of web, easy to see coming
    const y0 = k.y - 0.5; m.position.set(k.x, y0, GZ + 0.01); this.layer.add(m, st);
    this.shots.push({ m, strand: st, x0: k.x, y0, x1: s.tx, y1: s.ty, t: 0, mark: false });
    k.m.scale.set(0.86, 1.14, 1); this.fx.arcs(k.x, y0, 0.9, 3, 0xbff4ff); this.shake = Math.max(this.shake, 0.15);
    this.snd('spider_web', () => { this.host.audio.tone('sine', 900, 200, 0.25, 0.12); this.host.audio.rubberSqueak(0.4); }, { pan: this.panX(k.x), rate: 1.15 });
  }
  private stormStep(dt: number, playing: boolean) {
    if (!this.stormOn()) return;
    if (playing) this.stormSpawn();
    if (this.storm && !this.things.includes(this.storm)) {   // plunged off her line: the silk drops
      const k = this.storm; this.storm = null; this.fx.star(k.x, k.y, GOO[STORM_CI], 1.2); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + Math.random() * 0.5, d = 3 + Math.random() * 2; this.fx.bolt(k.x, k.y, k.x + Math.cos(a) * d, k.y + Math.sin(a) * d, 0x6fe6ff, 0.8, 7, 1); }
      if (this.silk) { this.silkFall = { g: this.silk, a: 1 }; this.silk = null; }
      { const add = PTS * 5 * this.mult(); this.gain(add); this.pop(k.x, k.y + 1.4, 'STORM SPIDER! +' + add, 'g'); this.pwAdd(); this.shake = Math.max(this.shake, 0.5); this.host.vibrate(60); }
      this.say(['Up my arm.', 'Static cling.', 'Bye, spider.'][Math.floor(Math.random() * 3)], 1.4);
    }
    if (this.silkFall) { const f = this.silkFall; f.a -= dt * 1.8; f.g.position.y -= dt * 7; for (const c of f.g.children) ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity *= Math.max(0, f.a) ** 0.2; if (f.a <= 0) { this.layer.remove(f.g); this.silkFall = null; } }
    const run = this.phase !== 'ready' && !this.result;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i]; if (run) s.t += dt;
      if (!s.mark) {
        const u = Math.min(1, s.t / STORM_FLY), x = THREE.MathUtils.lerp(s.x0, s.x1, u), y = THREE.MathUtils.lerp(s.y0, s.y1, u) + Math.sin(Math.PI * u) * 0.6;
        s.m.position.set(x, y, GZ + 0.01); s.m.rotation.z += dt * 9; s.m.scale.setScalar(0.9 + 0.6 * u);
        const dx = x - s.x0, dy = y - s.y0, len = Math.hypot(dx, dy); s.strand.position.set((x + s.x0) / 2, (y + s.y0) / 2, GZ + 0.008); s.strand.rotation.z = Math.atan2(dy, dx); s.strand.scale.set(Math.max(0.01, len), 0.07, 1);
        if (u >= 1) {
          s.mark = true; s.t = 0; this.layer.remove(s.strand);
          if (this.phase === 'hang' && Math.hypot(this.ax - s.x1, this.ay - s.y1) < STORM_R && !this.pwr) { this.layer.remove(s.m); this.shots.splice(i, 1); this.webbed(); continue; }
          s.m.clear(); s.m.scale.setScalar(1.6); this.snd('bug_tap', undefined, { pan: this.panX(s.x1), vol: 0.5 });
          if (this.phase === 'hang' || this.phase === 'jump') this.say(['Missed.', 'Not today, spider.', 'Ha. Missed me.'][Math.floor(Math.random() * 3)], 0.9);
        }
      } else {   // a miss: the web sticks to the glass where he was and fades
        const a = Math.max(0, 1 - s.t / 2.2); (s.m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, a * 1.5); s.m.position.y -= dt * 0.15;
        if (a <= 0) { this.layer.remove(s.m); this.shots.splice(i, 1); }
      }
    }
    if (this.webStick > 0) {
      if (run) this.webStick -= dt;
      if (this.webStick < 0.5 && Math.random() < dt * 10) this.fx.arcs(this.ax, this.ay - 0.6, 0.9, 1, 0xd8f6ff);
      if (this.webStick <= 0 || this.phase !== 'hang') { this.webStick = 0; this.webOff(this.phase !== 'hang'); }
    }
    this.webDraw(dt);
  }
  /** the web he is stuck in: a jelly spring (lands big and wobbles in, jiggles when he kicks, sags), held to the glass by silk strands that stretch as he swings */
  private wsS = 1; private wsV = 0; private wsQ = 0; private wsQV = 0; private wsGone = -1; private wsT = 0;
  private wsStr: { m: THREE.Mesh; a: number; x: number; y: number }[] = [];
  private webDraw(dt: number) {
    const w = this.webM; if (!w || !w.parent) return;
    const cx = this.ax + (this.x - this.ax) * 0.55, cy = this.ay + (this.y - this.ay) * 0.55; this.wsT += dt;
    // springs: size (lands at 1.7 and wobbles down to 1) and a squash that runs across it
    this.wsV += (-(this.wsS - 1) * 160 - this.wsV * 9) * dt; this.wsS += this.wsV * dt;
    this.wsQV += (-this.wsQ * 220 - this.wsQV * 7) * dt; this.wsQ += this.wsQV * dt;
    const g = this.wsGone >= 0 ? (this.wsGone += dt) / 0.32 : 0, fade = Math.max(0, 1 - g), sag = Math.min(0.12, this.wsT * 0.05);
    w.position.set(cx, cy - sag * 0.8, GZ + 0.03); w.rotation.z = 0.06 * Math.sin(this.wsT * 3.1) + (this.x - this.ax) * 0.08;
    const S = this.wsS * (1 + g * 0.5); w.scale.set(S * (1 + this.wsQ), S * (1 - this.wsQ + sag), 1);
    (w.material as THREE.MeshBasicMaterial).opacity = 0.78 * fade;
    const R = 2.1 * S;
    for (const st of this.wsStr) {   // edge of the web -> its spot on the glass
      const ex = cx + Math.cos(st.a + w.rotation.z) * R * (1 + this.wsQ * Math.cos(st.a) ** 2), ey = cy + Math.sin(st.a + w.rotation.z) * R * (1 - this.wsQ * Math.sin(st.a) ** 2);
      const tx = g > 0 ? THREE.MathUtils.lerp(st.x, ex, Math.min(1, g * 1.6)) : st.x, ty = g > 0 ? THREE.MathUtils.lerp(st.y, ey, Math.min(1, g * 1.6)) : st.y;   // when it lets go the strands snap back
      const dx = tx - ex, dy = ty - ey, len = Math.hypot(dx, dy), thin = THREE.MathUtils.clamp(0.09 - len * 0.012, 0.035, 0.09);
      st.m.position.set((ex + tx) / 2, (ey + ty) / 2, GZ + 0.028); st.m.rotation.z = Math.atan2(dy, dx); st.m.scale.set(Math.max(0.01, len), thin, 1); (st.m.material as THREE.MeshBasicMaterial).opacity = 0.7 * fade;
    }
    if (g >= 1) { this.layer.remove(w); for (const st of this.wsStr) this.layer.remove(st.m); this.wsStr = []; this.wsGone = -1; }
  }
  private webbed() {
    this.webStick = STORM_WEB; this.webIn = 0; this.grip = 0; this.next = null;
    if (!this.webM) { this.webM = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: this.webT2(), transparent: true, depthWrite: false, toneMapped: false })); this.webM.renderOrder = 8; }
    for (const st of this.wsStr) this.layer.remove(st.m); this.wsStr = []; this.wsGone = -1;
    this.layer.add(this.webM); this.wsS = 1.7; this.wsV = 0; this.wsQ = 0.25; this.wsQV = 0; this.wsT = 0;
    const cx = this.ax + (this.x - this.ax) * 0.55, cy = this.ay + (this.y - this.ay) * 0.55;
    for (let i = 0; i < 7; i++) {   // seven strands out to the glass round him
      const a = i / 7 * 6.283 + (Math.random() - 0.5) * 0.5, d = 3.0 + Math.random() * 0.9;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.silkMat()); m.renderOrder = 8; this.layer.add(m);
      this.wsStr.push({ m, a, x: THREE.MathUtils.clamp(cx + Math.cos(a) * d, -this.gw + 0.1, this.gw - 0.1), y: cy + Math.sin(a) * d });
    }
    this.shake = 0.45; this.hitStop = Math.max(this.hitStop, 0.06); this.host.vibrate(60);
    this.pop(this.ax, this.ay + 1.2, 'WEBBED!', 'e r'); this.fx.arcs(this.ax, this.ay - 0.6, 1.4, 4, 0xd8f6ff);
    this.snd('spider_web', () => this.host.audio.rubberSqueak(0.5), { vol: 1.4 });
    this.say(['I live here now.', 'Webbed. Great.', 'Spider’s committed.'][(this.stormN + 1) % 3], 1.6);
  }
  /** a tap while he is webbed: he kicks, the web stretches and boings back, and holds */
  private webTug() {
    this.shake = 0.14; this.host.vibrate(15); this.snd('peel', () => this.host.audio.rubberSqueak(0.3), { rate: 0.8, vol: 1.2 });
    this.wsV += 2.4; this.wsQV += (Math.random() < 0.5 ? -1 : 1) * 3;
    this.pop(this.ax + (Math.random() - 0.5) * 0.8, this.ay + 1.2, 'STUCK!', 'e');
  }
  private webOff(quiet = false) {
    const w = this.webM; if (!w || !w.parent || this.wsGone >= 0) return; this.wsGone = 0;
    if (!quiet) { this.fx.arcs(w.position.x, w.position.y, 1.6, 4, 0xd8f6ff); this.snd('letgo', () => this.host.audio.popOff(false), { rate: 1.2, vol: 0.6 }); this.pop(this.ax, this.ay + 1.2, 'FREE!', 'g'); }
  }
  /** the web he is stuck in: thicker and more tangled than the one on her line, and lit blue */
  private webTex2: THREE.Texture | null = null;
  private webT2() {
    return this.webTex2 ??= canvasTex(256, 256, (g) => {
      g.clearRect(0, 0, 256, 256); g.lineCap = 'round';
      for (const [col, lw] of [['rgba(120,220,255,.35)', 9], ['rgba(245,252,255,.95)', 3.2]] as [string, number][]) {
        g.strokeStyle = col; g.lineWidth = lw; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + rnd() * 0.2; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 122, 128 + Math.sin(a) * 122); g.stroke(); }
        for (let r = 18; r < 122; r += 15) { g.beginPath(); for (let i = 0; i <= 12; i++) { const a = i / 12 * 6.283, a2 = (i - 0.5) / 12 * 6.283, rr = r * (0.92 + rnd() * 0.16); if (!i) g.moveTo(128 + rr, 128); else g.quadraticCurveTo(128 + Math.cos(a2) * rr * 0.8, 128 + Math.sin(a2) * rr * 0.8, 128 + Math.cos(a) * rr, 128 + Math.sin(a) * rr); } g.stroke(); }
        for (let i = 0; i < 9; i++) { g.beginPath(); const a = rnd() * 6.283, b = a + 1 + rnd() * 2, r1 = 30 + rnd() * 80, r2 = 30 + rnd() * 80; g.moveTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1); g.quadraticCurveTo(128, 128, 128 + Math.cos(b) * r2, 128 + Math.sin(b) * r2); g.stroke(); }
      }
    });
  }
  // ---------------------------------------------------------------- ?move: bugs that move, and Bert the jackhammer weevil
  /** a crawler, hopper or Bert on the go: no aim snap onto it, you lead the flick */
  /** moving bugs on this stop (stop 2 on), and Bert (stop 3 on) */
  private mv() { return MOVE || (!SKM && this.lv >= MOVE_LV); }
  /** Luke 2026-12-13 12:03 PM PT: moving bugs on every stop, "tempered to the progression": the driveway gentle (slow crawls, little hops, lots of turning round
   *  so you see the whole bug), runners from the Gas Station, short zooming flights from the Hailstorm, everything a touch quicker each stop */
  private mvK() { return MOVE && this.lv === 0 ? 0.8 : [0.5, 0.75, 0.9, 1.0][this.lv] ?? 1 + 0.04 * (this.lv - 3); }
  private gaitPick(): 'crawl' | 'hop' | 'flee' | 'zoom' {
    const pool: ('crawl' | 'hop' | 'flee' | 'zoom')[] = this.lv === 0 && !MOVE ? ['crawl', 'hop', 'crawl'] : this.lv < 3 ? ['crawl', 'hop', 'flee'] : ['crawl', 'hop', 'flee', 'zoom'];
    return pool[this.mvN++ % pool.length];
  }
  private jackOn() { return MOVE || (!SKM && this.lv >= FIRST.jack); }
  private moving(k: Thing) { return this.mv() && (k.gait === 'crawl' || k.gait === 'hop' || k.gait === 'zoom' || k.gait === 'jack'); }
  /** Dad just landed: the runners near him scuttle off the other way */
  private scatter(x: number, y: number) {
    for (const k of this.things) {
      if (k.gait !== 'flee' || !this.live(k) || k.born - (k.fly || 0) < 1) continue;
      const dx = k.x - x, dy = k.y - y, d = Math.hypot(dx, dy); if (d < 0.8 || d > 2.9) continue;
      const a = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.6, v = 6.5 + Math.random() * 2; k.scx = Math.cos(a) * v; k.scy = Math.sin(a) * v; k.hd = a; k.gPh = 1;
      this.feel(k, 'gasp', 0.7, x, y); this.emote(k, '!'); this.snd('peel', () => this.host.audio.rubberSqueak(0.6), { vol: 0.5, rate: 1.6, pan: this.panX(k.x) });
    }
  }
  /** crawl, hop, run, or (Bert) walk, rear up and hammer. True when the glass broke and the run is over */
  private moveStep(k: Thing, dt: number): boolean {
    k.walk = undefined;
    const t = k.born - (k.fly || 0), play = this.phase !== 'ready' && this.phase !== 'over' && !this.result && !this.pwr;
    if (!this.live(k) || t < (k.gait === 'jack' ? 0.5 : 1.0) || !play) return false;
    if ((k.daze ?? 0) > 0) { k.daze! -= dt; return false; }   // Bert, seeing stars after a stomp
    if ((k.kb ?? 0) > 0) { k.kb! -= dt; if (k.kbf) { const f = k.kbf, u = THREE.MathUtils.smoothstep(1 - Math.max(0, k.kb!) / JACK_KB, 0, 1); k.x = THREE.MathUtils.lerp(f.x0, f.x1, u); k.y = THREE.MathUtils.lerp(f.y0, f.y1, u); k.m.position.x = k.x; }
      if (k.kb! <= 0) { k.kb = 0; k.kbf = undefined; this.addMark('wave', k.x, k.y); this.snd('bug_thunk', () => this.host.audio.thonk(), { pan: this.panX(k.x), rate: 1.1, vol: 0.7 }); } return false; }   // knocked back off the glass, coming down on the same spot
    const x0 = this.gw - 0.9, yLo = -this.gh + L + 0.9 + this.dashH, yHi = this.gh - 1.9;
    const steer = () => { if (Math.abs(k.x) > x0 - 0.4 && Math.cos(k.hd!) * k.x > 0) k.hd = Math.PI - k.hd!; if ((k.y < yLo + 0.4 && Math.sin(k.hd!) < 0) || (k.y > yHi - 0.4 && Math.sin(k.hd!) > 0)) k.hd = -k.hd!; };
    const walk = (v: number) => { k.hd! += Math.sin(k.born * 0.9 + (k.ci ?? 0)) * dt * 1.4; steer(); k.x = THREE.MathUtils.clamp(k.x + Math.cos(k.hd!) * v * dt, -x0, x0); k.y = THREE.MathUtils.clamp(k.y + Math.sin(k.hd!) * v * dt, yLo, yHi); };
    // the odd full turn, so every side of him gets seen
    if (k.spin === undefined && !k.hop && !(k.jk && k.jk.ph !== 'walk')) { k.spT! -= dt; if (k.spT! <= 0) { k.spin = 0; k.spT = (this.lv === 0 ? 3 : 4.5) + Math.random() * 4; } }
    if (k.spin !== undefined) { k.spin += dt / 1.3; if (k.spin >= 1) k.spin = undefined; }
    k.gT! -= dt;
    if (k.gait === 'crawl') { if (k.gPh) walk(0.75 * this.mvK()); if (k.gT! <= 0) { k.gPh = k.gPh ? 0 : 1; k.gT = k.gPh ? 2 + Math.random() * 2.2 : (STICK ? 1.1 : 0.6) + Math.random() * (STICK ? 1.4 : 0.9); } }
    else if (k.gait === 'flee') { if (k.gPh && !k.scx && !k.scy) k.gPh = 0; if (!k.gPh) walk(0.22); }
    else if (k.gait === 'hop' || k.gait === 'zoom') {
      const h = k.hop, zm = k.gait === 'zoom', K = this.mvK();
      if (h) {
        h.t += dt / (h.zoom ? 0.75 : 0.46); const u = Math.min(1, h.t), e = u * (2 - u); k.x = h.x0 + (h.x1 - h.x0) * e; k.y = h.y0 + (h.y1 - h.y0) * e;
        if (u >= 1) { k.hop = undefined; k.gT = (zm ? 1.6 : 1.1) + Math.random() * 1.1 + (1 - K) * 1.2; k.jv = (k.jv || 0) + (Math.random() - 0.5) * 6; this.addMark('wave', k.x, k.y); this.snd('bug_tap', () => this.host.audio.tone('sine', 300, 120, 0.06, 0.25), { pan: this.panX(k.x), vol: 0.5, rate: 1.2 }); }
      } else if (k.gT! <= 0) {
        const a = k.hd! + (Math.random() - 0.5) * 2.2, d = (zm ? 2.6 + Math.random() * 1.4 : 1.5 + Math.random() * 0.9) * (0.6 + 0.4 * K); const x1 = THREE.MathUtils.clamp(k.x + Math.cos(a) * d, -x0, x0), y1 = THREE.MathUtils.clamp(k.y + Math.sin(a) * d, yLo, yHi);
        k.hd = Math.atan2(y1 - k.y, x1 - k.x); k.hop = { x0: k.x, y0: k.y, x1, y1, t: 0, spin: Math.random() < (this.lv === 0 ? 0.5 : 0.3), zoom: zm }; if (zm) this.snd('hop', () => this.host.audio.tone('sawtooth', 180, 260, 0.6, 0.05), { pan: this.panX(k.x), vol: 0.4, rate: 0.7 }); else this.snd('hop', () => this.host.audio.tone('sine', 400, 900, 0.08, 0.15), { pan: this.panX(k.x), vol: 0.45, rate: 1.4 });
      }
    }
    else if (k.gait === 'jack') return this.jackStep(k, dt, walk);
    return false;
  }
  /** the walking, hopping and turning, on top of whatever bodyStep did this frame (taken off again at the start of the next) */
  private movePose(k: Thing, b: THREE.Object3D, sc: number, t: number) {
    if (t < (k.gait === 'jack' ? 0.5 : 1.0) || k.pop !== undefined || k.off) return;
    if ((k.kb ?? 0) > 0) {   // Luke 2026-12-15: he flips over backwards off the glass (out into the air, behind the cup) and lands clear of the cup
      const u = 1 - k.kb! / JACK_KB, up = Math.sin(Math.PI * u), fl = THREE.MathUtils.smoothstep(u, 0.05, 0.9);
      b.position.z -= 2.6 * up * sc; b.position.y += 0.9 * up * sc; b.rotation.x -= Math.PI * 2 * fl; b.rotation.z += Math.sin(k.born * 26) * 0.12 * up; k.mvo = [0, 0]; return; }   // Luke 2026-12-14: he jumps back when you hit him, then lands on the same spot
    if ((k.daze ?? 0) > 0) { const q = k.daze! / 0.5; b.scale.y *= 1 - 0.35 * q; b.scale.x *= 1 + 0.2 * q; b.rotation.z += Math.sin(k.born * 30) * 0.15 * q; k.mvo = [0, 0]; return; }   // flattened by the stomp, wobbling back up
    const fast = k.gait === 'flee' && !!k.gPh, going = (k.gait === 'crawl' && !!k.gPh) || k.gait === 'flee' || (k.gait === 'jack' && k.jk?.ph === 'walk') || !!k.hop;
    const hx = Math.cos(k.hd ?? 0), hy = Math.sin(k.hd ?? 0);
    // face the way it is going: a turn to the side, a tip up or down
    const st = this.stuck(k), ty = going && !st ? hx * (fast ? 1.25 : 0.95) : 0, tx = going && !st ? -hy * 0.55 : 0, e = Math.min(1, this.dtNow * (fast ? 12 : 5));
    k.mvy = (k.mvy ?? 0) + (ty - (k.mvy ?? 0)) * e; k.mvx = (k.mvx ?? 0) + (tx - (k.mvx ?? 0)) * e;
    let ry = k.mvy, rx = k.mvx;
    if (k.spin !== undefined) { const u = k.spin, s = u * u * (3 - 2 * u); ry += s * 6.283; b.position.z += 0.35 * Math.sin(u * Math.PI); }
    if (k.hop) { const u = Math.min(1, k.hop.t); b.position.z += (k.hop.zoom ? 1.3 : 0.7) * Math.sin(u * Math.PI) * sc; if (k.hop.zoom) { b.rotation.z += Math.sin(k.born * 60) * 0.06; b.position.y += 0.25 * Math.sin(u * Math.PI * 2) * sc; } b.scale.y *= 1 + 0.18 * Math.sin(u * Math.PI); if (k.hop.spin) ry += 6.283 * u; rx -= 0.5 * Math.sin(u * Math.PI); }
    else if ((k.gait === 'hop' || k.gait === 'zoom') && (k.gT ?? 1) < 0.22) { const q = 1 - Math.max(0, k.gT!) / 0.22; b.scale.y *= 1 - 0.22 * q; b.scale.x *= 1 + 0.12 * q; }   // crouch before the hop
    if (going && !k.hop && (k.gait !== 'flee' || fast)) { const f = fast ? 34 : 15; b.rotation.z += Math.sin(k.born * f) * (fast ? 0.14 : 0.09) * (st ? 0.6 : 1); if (!st) b.position.y += Math.abs(Math.sin(k.born * f)) * 0.05 * sc; }   // the little legs going
    if (k.jk) {
      const j = k.jk;
      if (j.ph === 'rear') { const u = Math.min(1, 1 - j.t / JACK_REAR); rx -= 0.6 * u; b.position.y += 0.25 * u * sc; ry *= 1 - u; }   // rears back, snout up
      else if (j.ph === 'drill') { rx += 0.7; ry = 0; b.position.x += Math.sin(k.born * 140) * 0.06; b.position.y += Math.sin(k.born * 97) * 0.07 - 0.1; b.scale.y *= 1 + 0.07 * Math.sin(k.born * 120); b.rotation.z += Math.sin(k.born * 77) * 0.08; }   // snout down, hammering
    }
    b.rotation.x += rx; b.rotation.y += ry; k.mvo = [rx, ry];
  }
  /** which bugs get planted on the glass: the ordinary 3D ones. Not the specials with their own acts, the boss, Luke's own models or the drawn ones */
  private stuck(k: Thing) { return STICK && this.plain(k); }
  private gripOn(k: Thing) { return !GRIP_OFF && !STICK && (GRIP_ALL || GRIP_CI.includes(k.ci ?? -1)) && this.plain(k); }
  private plain(k: Thing) { return STICK_OLD && k.kind === 'small' && !k.sp && k.boss === undefined && !k.spr && !k.zb && !k.ss && k.qf === undefined && k.ci !== PUFF && k.ci !== PORC_CI && k.ci !== ZAP_CI && k.swell === undefined; }
  /** Luke 2026-12-23: "they cant just hover. they either crawl around on the glass with their legs or they need to fly with wings".
   *  We look out through the glass, so a bug on it is tipped back with its feet and belly to us: nearly flat while it walks (head leading,
   *  legs going), head lifted to look in at us when it stops. Off the glass (a hop, flying off) it faces us again, wings beating if it has any */
  private stickPose(k: Thing, b: THREE.Object3D, sc: number, dt: number, t: number, feet: number) {
    const air = !!k.hop || k.gone !== undefined || (k.kb ?? 0) > 0, wing = WINGED.has(CRIT[k.ci ?? -1]);
    const going = !air && ((k.gait === 'crawl' && !!k.gPh) || (k.gait === 'flee' && (!k.gPh || !!k.scx || !!k.scy)) || (k.gait === 'jack' && k.jk?.ph === 'walk')) && k.pop === undefined && !k.off && !(k.daze ?? 0);
    if (t < feet) { k.stp = 0.35; this.wingFx(k, b, wing ? 1 : 0, dt); return; }
    const want = air ? 0.2 : going ? 1 : k.off || (k.daze ?? 0) > 0 ? 0.45 : 0.72;
    k.stp = (k.stp ?? 0.35) + (want - (k.stp ?? 0.35)) * Math.min(1, dt * (air ? 9 : 6));
    // head leads the way; standing still it turns head-up (or near enough) so its face is the right way up
    let hz = k.stz ?? 0; const wz = going || (air && k.hop) ? (k.hd ?? Math.PI / 2) - Math.PI / 2 : THREE.MathUtils.clamp(Math.atan2(Math.sin(hz), Math.cos(hz)), -0.7, 0.7);
    hz += Math.atan2(Math.sin(wz - hz), Math.cos(wz - hz)) * Math.min(1, dt * (going ? 7 : 3.5)); k.stz = hz;
    const q = k.stp, th = -1.25 * q;
    b.rotation.order = 'ZXY'; b.rotation.x += th; k.sto = th; b.rotation.z += hz * Math.min(1, q * 1.6);
    { const sy = b.scale.y, sz = b.scale.z, u = Math.min(1, q * 1.25); b.scale.y = sy + (sz - sy) * u; b.scale.z = sz + (sy - sz) * u; }   // pressed to the glass belly first now, not face first
    b.position.z += 0.5 * q * sc;
    if (k.face?.uWalk) k.face.uWalk.value += ((going ? 1 : 0) - k.face.uWalk.value) * Math.min(1, dt * 8);
    // wings: flat out in the air, a quick buzz now and then on the glass
    const buzz = !air && wing && Math.sin(k.born * 0.9 + (k.ci ?? 0) * 2.1 + k.x) > 0.965 ? 0.7 : 0;
    this.wingFx(k, b, wing && air ? 1 : buzz, dt);
  }
  /** GRIP (Luke 2026-12-23): the bug faces you, and the glass proves it is stuck on: it squashes flat on every landing, its grip gives now and
   *  then and it slips down the glass, squeaking, and scrambles back up, it skids sideways in a curve, and its shadow sits tight under it */
  private gripStep(k: Thing, b: THREE.Object3D, sc: number, dt: number, t: number) {
    const g = (k.gs ??= { ph: 'hold', t: 2 + Math.random() * 2, d: 0, v: 0, sq: 0, hop: false });
    const busy = !!k.hop || (k.kb ?? 0) > 0 || (k.daze ?? 0) > 0 || k.pop !== undefined || !!k.off || k.gone !== undefined || t < 1.2;
    const play = this.phase !== 'ready' && this.phase !== 'over' && !this.result && !this.pwr;
    if (g.hop && !k.hop) g.sq = 1; g.hop = !!k.hop;   // every hop ends in a splat against the glass
    if (g.sq > 0) { const q = g.sq * g.sq; b.scale.z *= 1 - 0.55 * q; b.scale.x *= 1 + 0.26 * q; b.scale.y *= 1 + 0.2 * q; g.sq = Math.max(0, g.sq - dt * 3.2); }
    const yLo = -this.gh + L + 0.9 + this.dashH;
    if (busy || !play) { if (g.ph !== 'hold') { g.ph = 'hold'; g.t = 1.5 + Math.random() * 2; g.d = 0; g.v = 0; } }
    else if (g.ph === 'hold') { g.t -= dt; if (g.t <= 0 && k.y > yLo + 0.8) { g.ph = 'slip'; g.t = 0.75 + Math.random() * 0.45; g.v = 0; this.feel(k, 'gasp', 0.6, k.x, k.y - 2); this.snd('peel', () => this.host.audio.rubberSqueak(0.1), { vol: 0.5, rate: 0.8, pan: this.panX(k.x) }); } }
    else if (g.ph === 'slip') {   // the grip gives: down it goes, stretched long, leaving a wet streak
      g.t -= dt; g.v = Math.min(1.5, g.v + dt * 3.2); const dy = Math.min(g.v * dt, Math.max(0, k.y - yLo)); k.y -= dy; g.d += dy;
      const q = Math.min(1, g.v / 1.2); b.scale.y *= 1 + 0.16 * q; b.scale.x *= 1 - 0.08 * q; b.position.y += 0.1 * q * sc; b.rotation.z += Math.sin(k.born * 38) * 0.05 * q;
      k.trailT = (k.trailT ?? 0) - dt; if (k.trailT <= 0) { k.trailT = 0.09; this.slime(k.x, k.y + 0.3 * sc, k.col ?? GOO[0]); }
      if (Math.floor(k.born * 9) !== Math.floor((k.born - dt) * 9)) this.snd('peel', () => this.host.audio.rubberSqueak(0.3), { vol: 0.35, rate: 1.1 + 0.3 * q, pan: this.panX(k.x) });
      if (g.t <= 0 || dy <= 0) { g.ph = 'climb'; g.t = 0; g.sq = 0.7; }
    } else {   // caught itself: scrambles back up, legs going
      g.t += dt; const dy = Math.min(g.d, 1.7 * dt * (0.5 + 0.5 * Math.abs(Math.sin(g.t * 16)))); k.y += dy; g.d -= dy;
      b.rotation.z += Math.sin(g.t * 32) * 0.16; b.position.y += Math.abs(Math.sin(g.t * 32)) * 0.07 * sc; b.scale.y *= 1 - 0.06 * Math.abs(Math.cos(g.t * 32));
      if (g.d <= 0.001) { g.ph = 'hold'; g.t = 2.2 + Math.random() * 3; g.d = 0; }
    }
    if (k.face?.uWalk) k.face.uWalk.value += ((g.ph === 'climb' ? 1 : 0) - k.face.uWalk.value) * Math.min(1, dt * 10);
    // a curve throws it sideways across the glass, leaning into it
    const sw = this.swG(); if (sw && !busy && play) { const x0 = this.gw - 0.9; k.x = THREE.MathUtils.clamp(k.x - sw * 1.1 * dt, -x0, x0); b.rotation.z += sw * 0.22; b.scale.x *= 1 + 0.08 * Math.abs(sw); }
    k.m.position.x = k.x; k.m.position.y = k.y;
    // its shadow sits tight under it and touches it: a gap there is what reads as floating
    const dp = k.m.getObjectByName('drop'), ct = k.m.getObjectByName('contact');
    if (dp) { dp.position.x = b.position.x + 0.02 * sc; dp.position.y = b.position.y - 0.05 * sc; dp.scale.multiplyScalar(0.86); }
    if (ct) { ct.scale.multiplyScalar(1.12); ((ct as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.5; }
  }
  private wingT: THREE.CanvasTexture | null = null;

  /** the blur of beating wings behind a bug (two soft fans), faded in and out */
  private wingFx(k: Thing, b: THREE.Object3D, want: number, dt: number) {
    if (!WINGED.has(CRIT[k.ci ?? -1])) return;
    k.wga = (k.wga ?? 0) + (want - (k.wga ?? 0)) * Math.min(1, dt * 12);
    if (!k.wfx) {
      if (k.wga < 0.02) return;
      if (!this.wingT) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
        for (let i = 0; i < 9; i++) { const a = -0.95 + i * 0.24; g.save(); g.translate(8, 64); g.rotate(a); const gr = g.createLinearGradient(0, 0, 116, 0); gr.addColorStop(0, 'rgba(255,255,255,0.8)'); gr.addColorStop(0.75, 'rgba(240,248,255,0.55)'); gr.addColorStop(1, 'rgba(240,248,255,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(58, 0, 58, 17, 0, 0, 6.283); g.fill(); if (i % 2 === 0) { g.strokeStyle = 'rgba(60,80,110,0.28)'; g.lineWidth = 1.5; g.stroke(); } g.restore(); }
        this.wingT = new THREE.CanvasTexture(c); this.wingT.colorSpace = THREE.SRGBColorSpace; }
      const grp = new THREE.Group(); grp.name = 'wfx';
      for (const sd of [-1, 1]) { const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0.5, 0, 0); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this.wingT, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, opacity: 0 })); m.userData.sd = sd; m.renderOrder = 4; grp.add(m); }
      b.add(grp); k.wfx = grp;
    }
    k.wfx.visible = k.wga > 0.02; if (!k.wfx.visible) return;
    const T = k.born;
    for (const m of k.wfx.children as THREE.Mesh[]) { const sd = m.userData.sd as number; m.position.set(sd * 0.22, 0.42, -0.06); m.scale.set(sd * 1.55, 1.35 + 0.12 * Math.sin(T * 61 + sd), 1); m.rotation.set(0.25, sd * -0.35, sd * (0.5 + 0.1 * Math.sin(T * 83))); (m.material as THREE.MeshBasicMaterial).opacity = k.wga * (0.85 + 0.15 * Math.sin(T * 97 + sd * 2)); }
  }
  private dtNow = 0.016;
  /** Bert: walks to a spot, rears up, hammers the glass for a second and a half. Each go leaves a crack. The third go breaks the windshield */
  private jackStep(k: Thing, dt: number, walk: (v: number) => void): boolean {
    const j = k.jk!; j.t -= dt;
    const t = k.born - (k.fly || 0); if (t - dt < 1.0 && !this.teach('jack', k.x, k.y) && (this.save.taught.jack || 0) < 2 && !this.pend) this.pend = { key: 'jack', k };
    if (j.ph === 'walk') {
      walk(0.6);
      if (j.t <= 0) { j.ph = 'rear'; j.t = JACK_REAR; this.emote(k, '!'); this.snd('puff_tick', () => this.host.audio.tone('sawtooth', 120, 260, 0.5, 0.08), { pan: this.panX(k.x), rate: 0.7 }); for (const o of this.bodies()) if (o !== k && Math.hypot(o.x - k.x, o.y - k.y) < 2.6) this.feel(o, 'cower', 1.6, k.x, k.y); }
    } else if (j.ph === 'rear') { if (j.t <= 0) { j.ph = 'drill'; j.t = JACK_DRILL; j.tick = 0; this.pop(k.x, k.y + 1.2, 'RAT-A-TAT!', ''); } }
    else {
      j.tick -= dt; if (j.tick <= 0) { j.tick = 0.07; this.host.audio.tone('square', 95 + Math.random() * 30, 60, 0.045, 0.2); this.host.audio.tone('sawtooth', 700 + Math.random() * 200, 420, 0.03, 0.09); /* Luke 2026-12-14: you must hear him drilling */ this.shake = Math.max(this.shake, 0.05); if (Math.random() < 0.5) this.twinkle(k.x + (Math.random() - 0.5) * 0.5, k.y - 0.5 + (Math.random() - 0.5) * 0.3); this.host.vibrate(8); }
      if (j.t <= 0) {
        this.cracks++; j.ph = 'walk'; j.t = JACK_WALK + Math.random() * 0.2; k.hd = Math.random() * 6.283;
        this.crackAt(k.x, k.y - 0.45, 3.2 + this.cracks * 1.2);
        this.snd('land_glass', () => { this.host.audio.thonk(); this.host.audio.tone('square', 1800, 600, 0.12, 0.08); }, { rate: 0.6, vol: 1.4 }); this.sx.play('glass_big', { pan: this.panX(k.x), rate: 0.8, vol: 1.5 }); this.host.audio.tone('sawtooth', 2600, 500, 0.35, 0.16); /* the crack has to land: a big glass ring */ this.shake = 0.3; this.camPunch = 1.2; this.hitStop = 0.08; this.host.vibrate(70);
        if (this.cracks >= 3) { this.shatter(k); return true; }
        this.pop(k.x, k.y + 1.3, `CRACK ${this.cracks} OF 3`, 'e r');
        this.say(this.cracks === 1 ? 'That’s a crack.' : 'That’s two cracks.', 1.6);
      }
    }
    return false;
  }
  private glassT: THREE.Texture[] = [];
  /** Dad lands on Bert: it takes three. The first two flatten him, stop his drilling and send him skidding; true while he is still going */
  // ---------------------------------------------------------------- goo bellies (Luke 2026-12-13): catch a special bug, keep his belly; they live in the glovebox
  private bellyKey(k: Thing): BellyKey | undefined { return k.gold ? 'gold' : k.gait === 'jack' ? 'jack' : k.qf !== undefined ? 'porc' : k.zb ? 'zap' : undefined; }
  private bellyGet(key: BellyKey, k: Thing) {
    const s = this.save, got = (s.belly ??= {}), first = !got[key]; got[key] = (got[key] || 0) + 1; s.bellyNew = true; store(s);
    const from = this.scr(new THREE.Vector3(k.x, k.y, GZ)), r = this.el.getBoundingClientRect(), to = { x: r.left + r.width * 0.7, y: r.bottom - Math.max(30, this.dashPx * 0.45) };   // down to the glovebox, passenger side of the dash
    this.runBelly.push({ key, first });
    // Luke 2026-12-13: no hold, the game goes on. A little burst, the belly spins and flies down into the glovebox; the end card shows it big
    this.fx.pickup(k.x, k.y, BELLY_BY[key].col); this.pop(k.x, k.y + 1.2, first ? 'GOO BELLY!' : BELLY_BY[key].tag + '!', 'g');
    bellyZip(this.el, key, from, to, () => bellyChip(this.el, key, first ? 'NEW!' : `×${got[key]}`));
    this.snd('gold', () => [1568, 2093, 2637].forEach((f, i) => this.host.audio.tone('triangle', f, f, 0.12, 0.16, i * 0.06)), { vol: 0.7 }); this.host.vibrate(first ? 45 : 25);
  }
  /** the end card: any belly you got this run, big and glowing */
  private bellyRow() {
    if (!this.runBelly.length) return '';
    const ks = [...new Set(this.runBelly.map((b) => b.key))], nw = this.runBelly.some((b) => b.first), d = BELLY_BY[ks[0]];
    return `<div class="gbr">${ks.map((k) => bellySprite(k, 74)).join('')}<span><small>${nw ? 'NEW GOO BELLY' : 'GOO BELLY'}</small><b>${ks.length > 1 ? `${ks.length} BELLIES` : d.name}</b><i>IN THE GLOVEBOX</i></span></div>`;
  }
  private gbxHtml() { if (!BELLY_ON) return ''; const got = this.save.belly ?? {}, n = BELLY_KEYS.filter((b) => got[b]).length; return `<span class="gbx${this.save.bellyNew ? ' nw' : ''}">${n ? `<b>${n}</b>` : ''}</span>`; }
  private openGlovebox() { this.save.bellyNew = false; store(this.save); this.ui.map.querySelector('.gbx')?.classList.remove('nw'); glovebox(this.el, this.save.belly ?? {}, () => {}, () => this.snd('click', () => this.host.audio.click())); }
  /** where Bert lands after a hit: up the glass and to one side, clear of Dad's cup */
  private flipTo(k: Thing) {
    const x0 = this.gw - 0.9, yLo = -this.gh + L + 0.9 + this.dashH, yHi = this.gh - 1.9, side = k.x > 0 ? -1 : 1;
    for (const a of [Math.PI / 2 - side * 0.7, Math.PI / 2 + side * 0.7, side > 0 ? 0 : Math.PI, side > 0 ? Math.PI : 0, -Math.PI / 2]) {
      const x1 = k.x + Math.cos(a) * FLIP_D, y1 = k.y + Math.sin(a) * FLIP_D;
      if (Math.abs(x1) <= x0 && y1 >= yLo && y1 <= yHi) return { x0: k.x, y0: k.y, x1, y1 };
    }
    return { x0: k.x, y0: k.y, x1: THREE.MathUtils.clamp(k.x + side * FLIP_D, -x0, x0), y1: THREE.MathUtils.clamp(k.y + 0.6, yLo, yHi) };
  }
  private jackStomp(k: Thing): boolean {
    if (k.gait !== 'jack') return false;
    k.jhp = (k.jhp ?? JACK_HP) - 1; if (k.jhp <= 0) return false;
    // Luke 2026-12-14: make the hit read in the chaos. He is knocked back off the glass, then comes down on the same spot and starts again (no skid)
    k.daze = 0; k.kb = JACK_KB; k.kbf = this.flipTo(k); this.press = PRESS_T; k.jk = { ph: 'rear', t: JACK_REAR + 0.25, tick: 0 }; k.spin = undefined; k.hop = undefined; k.scx = 0; k.scy = 0; k.jx = 0; k.jv = 0;
    this.pop(k.x, k.y + 1.6, k.jhp === 2 ? 'HIT! 2 MORE' : 'HIT! 1 MORE', 'g'); for (let i = 0; i < 3; i++) this.stars(k.x + (i - 1) * 0.6, k.y + 0.3); this.guts(k.x, k.y, k.col ?? GOO[JACK_CI], 10); this.addMark('wave', k.x, k.y);
    this.hitStop = Math.max(this.hitStop, 0.12); this.shake = Math.max(this.shake, 0.3); this.camPunch = 1.6; this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
    this.snd('plunge_l', () => this.host.audio.squish(1.4)); this.snd('bug_thunk', () => this.host.audio.thonk(), { pan: this.panX(k.x), rate: 0.8, vol: 1.2 }); this.host.vibrate(60);
    this.pipsDraw(k);
    return true;
  }
  /** Bert's hits left, as pips over his head (Luke 2026-12-14: "not clear you hit him the first time") */
  private pipsDraw(k: Thing) {
    const left = Math.max(0, k.jhp ?? JACK_HP);
    const tex = canvasTex(192, 64, (g) => { g.clearRect(0, 0, 192, 64); for (let i = 0; i < JACK_HP; i++) { const x = 32 + i * 64; g.beginPath(); g.arc(x, 32, 22, 0, 6.283); g.fillStyle = i < left ? '#ff3b2a' : 'rgba(255,255,255,.35)'; g.fill(); g.lineWidth = 7; g.strokeStyle = '#14122a'; g.stroke(); if (i < left) { g.beginPath(); g.arc(x - 7, 25, 6, 0, 6.283); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill(); } } });
    if (!k.pips) { k.pips = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.45), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); k.pips.position.set(0, 1.25, 0.9); k.pips.renderOrder = 9; k.m.add(k.pips); }
    else { const mt = k.pips.material as THREE.MeshBasicMaterial; mt.map?.dispose(); mt.map = tex; mt.needsUpdate = true; }
  }
  private crackAt(x: number, y: number, size: number) {
    if (this.glassT.length < 4) this.glassT.push(glassCrackTex());
    const cm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.glassT[Math.floor(Math.random() * this.glassT.length)], transparent: true, depthWrite: false, toneMapped: false })); cm.scale.setScalar(size); cm.rotation.z = Math.random() * 6.28; cm.position.set(x, y, GZ + 0.012); cm.renderOrder = 6; this.layer.add(cm); this.marks.push({ m: cm, t: 0, life: 1e9, kind: 'crack' });
  }
  /** the third go: the whole windshield goes white with cracks, and Dad goes with it */
  private shatter(k: Thing) {
    this.crackAt(k.x, k.y - 0.4, 13); for (let i = 0; i < 3; i++) this.crackAt((Math.random() - 0.5) * this.gw * 1.4, (Math.random() - 0.5) * this.gh * 1.4, 8 + Math.random() * 3);
    this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
    this.snd('puff_pop', () => { this.host.audio.tone('sawtooth', 2400, 300, 0.5, 0.15); this.host.audio.thonk(); }, { rate: 0.5, vol: 0.9 }); this.host.vibrate(160); this.shake = 0.5; this.camPunch = 1.8; this.hitStop = 0.12;
    this.pop(k.x, k.y + 1.3, 'CRACK!', 'e r'); for (const o of this.bodies()) this.feel(o, 'gasp', 3, k.x, k.y);
    this.lives = 1; this.cause = 'crack'; this.next = null; this.ui.warn.classList.remove('on');
    this.snd('oof', () => this.host.audio.oof()); this.sx.play('fall', { at: 0.05 });
    this.vx = 0; this.vy = 2; this.target = FLY; this.poseK = 10; this.go('fall');
  }

  // ---------------------------------------------------------------- ?porc: Gus the porcupine bug
  /** his fuse: the heartbeat speeds up and he swells (bodyStep reads k.qf), his quills bristle out, the red glow throbs and he ticks. True when he fired */
  private porcStep(k: Thing, dt: number): boolean {
    if (!this.live(k)) return false;
    const t = k.born - (k.fly || 0);
    if (t > 0 && t - dt <= 0 && !this.teach('porc', k.x, k.y) && (this.save.taught.porc || 0) < 2 && !this.pend) this.pend = { key: 'porc', k };
    const play = (this.phase === 'hang' || this.phase === 'jump' || this.phase === 'fall') && !this.result && !this.pwr;
    if (play) k.qf! -= dt;
    const q = Math.max(0, Math.min(1, 1 - k.qf! / PORC_T));
    if (k.body) { const s = 1 + 0.22 * q * q; k.body.scale.x *= s; k.body.scale.y *= s; }   // puffs up, quills out
    if (q > 0.5) {
      if (!k.bglow) {
        this.boomGlowT ??= canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); const gr = g.createRadialGradient(64, 64, 8, 64, 64, 62); gr.addColorStop(0, 'rgba(255,70,40,.95)'); gr.addColorStop(0.45, 'rgba(255,40,20,.5)'); gr.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: this.boomGlowT, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); m.renderOrder = 2; m.position.z = -0.04; k.m.add(m); k.bglow = m;
      }
      const u = (q - 0.5) / 0.5, fl = 0.5 + 0.5 * Math.sin(k.born * (1.5 + 7 * u * u) * 6.283);
      (k.bglow.material as THREE.MeshBasicMaterial).opacity = (0.3 + 0.7 * fl) * Math.min(1, u * 2); k.bglow.scale.setScalar(1.3 + 0.5 * u);
      if (play) { const per = 0.5 - 0.38 * u; if (Math.floor(k.qf! / per) !== Math.floor((k.qf! + dt) / per)) this.snd('puff_tick', () => this.host.audio.tone('square', 700 + 700 * u, 700 + 700 * u, 0.04, 0.05), { rate: 0.9 + 0.6 * u, pan: this.panX(k.x) }); }
      if (u > 0.4) for (const o of this.bodies()) if (o !== k && !o.mood && Math.hypot(o.x - k.x, o.y - k.y) < 2.4) this.feel(o, 'cower', 0.3, k.x, k.y);
    }
    if (play && k.qf! <= 0) { this.porcFire(k); return true; }
    return false;
  }
  private quillG: THREE.BufferGeometry | null = null; private quillTip: THREE.BufferGeometry | null = null; private quillM: THREE.Material[] = [];
  /** FWOOMP: every quill goes, out in a ring. He is spent and pops */
  private porcFire(k: Thing) {
    k.qf = undefined; k.pop = 0; if (k.bglow) k.bglow.visible = false;
    this.guts(k.x, k.y, k.col ?? GOO[PORC_CI], 20); this.shake = Math.max(this.shake, 0.3); this.camPunch = Math.max(this.camPunch, 1.2);
    this.snd('puff_pop', () => { this.host.audio.tone('sine', 160, 50, 0.35, 0.6); this.host.audio.pop(); }, { rate: 1.3, pan: this.panX(k.x) }); this.host.audio.tone('sawtooth', 900, 300, 0.25, 0.06); this.host.vibrate(40);
    this.quillG ??= new THREE.CylinderGeometry(0.03, 0.05, 0.5, 6).rotateZ(-Math.PI / 2); this.quillTip ??= new THREE.ConeGeometry(0.05, 0.2, 6).rotateZ(-Math.PI / 2).translate(0.35, 0, 0);
    if (!this.quillM.length) this.quillM = [new THREE.MeshStandardMaterial({ color: 0xece0c4, roughness: 0.45 }), new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.35 })];
    const N = 14, a0 = Math.random() * 6.283;
    for (let i = 0; i < N; i++) {
      const a = a0 + i / N * 6.283, g = new THREE.Group(); g.add(new THREE.Mesh(this.quillG, this.quillM[0]), new THREE.Mesh(this.quillTip, this.quillM[1])); g.rotation.z = a; g.scale.setScalar(1.6);
      g.position.set(k.x, k.y, GZ + 0.06); g.renderOrder = 6; this.layer.add(g);
      this.quills.push({ m: g, x: k.x + Math.cos(a) * 0.4, y: k.y + Math.sin(a) * 0.4, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, t: 0 });
    }
    this.pop(k.x, k.y + 0.9, 'FWOOMP!', '');
  }
  /** the quills fly: one that crosses Dad knocks him off (he is on the glass or mid-flick); the rest fly off the glass */
  private quillStep(dt: number) {
    const cx = this.ax + Math.sin(this.th) * L * 0.6, cy = this.ay - Math.cos(this.th) * L * 0.6;
    for (let i = this.quills.length - 1; i >= 0; i--) {
      const q = this.quills[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.m.position.set(q.x, q.y, GZ + 0.06);
      if (!q.hit && !this.result && !this.pwr && (this.phase === 'hang' || this.phase === 'jump')) {
        const dx = this.phase === 'jump' ? this.x : cx, dy = this.phase === 'jump' ? this.y : cy;
        if (Math.hypot(q.x - this.ax, q.y - this.ay) < 0.45 || Math.hypot(q.x - dx, q.y - dy) < 0.55) { q.hit = true; q.vx *= 0.1; q.vy *= 0.1; this.knock(['Ow.', 'That’s in there.', 'Ow. Okay. Ow.'][Math.floor(Math.random() * 3)], Math.sign(q.vx || 1) * 5, 'quill'); }
      }
      if (q.t > 1.4 || Math.abs(q.x) > this.gw + 2 || Math.abs(q.y) > this.gh + 2) { this.layer.remove(q.m); this.quills.splice(i, 1); }
    }
  }
  // ---------------------------------------------------------------- ?boom: every bug a time bomb
  private boomOk(k: Thing) { return k.boss === undefined && !k.gold && k.swell === undefined && !k.sp && this.live(k); }
  private boomGlowT: THREE.Texture | null = null;
  /** the fuse on one bug: its heartbeat speeds up and it swells (bodyStep reads k.press), then a red glow throbs under it and it ticks. True if it blew */
  private boomStep(k: Thing, dt: number): boolean {
    if (!this.boomOk(k)) return false;
    if (k.bt === undefined) { k.bt0 = BOOM_S || (BOOM_T[this.lv] ?? 10) * (LEVELS[this.lv].story ? 1.15 : 1); k.bt = k.bt0; }
    const play = (this.phase === 'hang' || this.phase === 'jump' || this.phase === 'fall') && !this.result && !this.pwr && !this.blind;
    if (play) k.bt -= dt;
    const u = 1 - Math.max(0, k.bt) / k.bt0!, q = Math.max(0, (u - 0.55) / 0.45);
    if (q > 0) {
      if (!k.bglow) {
        this.boomGlowT ??= canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); const gr = g.createRadialGradient(64, 64, 8, 64, 64, 62); gr.addColorStop(0, 'rgba(255,70,40,.95)'); gr.addColorStop(0.45, 'rgba(255,40,20,.5)'); gr.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: this.boomGlowT, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
        m.renderOrder = 2; m.position.z = -0.04; k.m.add(m); k.bglow = m;
      }
      const hz = 1.5 + 6 * q * q, fl = 0.5 + 0.5 * Math.sin(k.born * hz * 6.283);
      (k.bglow.material as THREE.MeshBasicMaterial).opacity = (0.25 + 0.75 * fl) * Math.min(1, q * 2.2);
      k.bglow.scale.setScalar(1.25 + 0.45 * q + 0.15 * fl * q);
      if (play) { const per = 0.55 - 0.42 * q; if (Math.floor(k.bt / per) !== Math.floor((k.bt + dt) / per) && this.time > this.boomTick) { this.boomTick = this.time + 0.09; this.snd('puff_tick', () => this.host.audio.tone('square', 700 + 700 * q, 700 + 700 * q, 0.04, 0.05), { rate: 0.9 + 0.6 * q, pan: this.panX(k.x), vol: 0.5 + 0.4 * q }); } }
      if (k.body && q > 0.5) for (const o of this.bodies()) if (o !== k && !o.mood && Math.hypot(o.x - k.x, o.y - k.y) < 2.2) this.feel(o, 'cower', 0.3, k.x, k.y);   // the ones next to it know
    }
    if (play && k.bt <= 0) { this.boomBlow(k); return true; }
    return false;
  }
  /** it blew: goo over the whole windshield, Dad can't see a thing and lets go. Game over, start the stop again */
  private boomBlow(k: Thing) {
    const col = k.col ?? GOO[0]; k.pop = 0; if (k.bglow) k.bglow.visible = false;
    this.guts(k.x, k.y, col, 34); this.shake = 0.45; this.camPunch = 1.6; this.hitStop = 0.1;
    this.snd('puff_pop', () => { this.host.audio.tone('sine', 90, 28, 0.8, 0.95); this.host.audio.smoosh(); this.host.audio.pop(); }, { rate: 0.8, vol: 0.85 }); this.host.vibrate(120);
    const p = this.scr(new THREE.Vector3(k.x, k.y, GZ)), r = this.el.getBoundingClientRect(); this.goo?.blow(p.x - r.left, p.y - r.top, col);
    for (const o of this.bodies()) this.feel(o, 'slimed', 3);
    this.lives = 1; this.blind = true; this.cause = 'boom'; this.next = null; this.ui.warn.classList.remove('on');
    this.snd('oof', () => this.host.audio.oof()); this.sx.play('fall', { at: 0.05 });
    this.vx = 0; this.vy = 2; this.target = FLY; this.poseK = 10; this.go('fall');
  }
  private makePuffer(k: Thing) {
    k.swell = 0;
    this.puffT ??= canvasTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); const gr = g.createRadialGradient(128, 128, 60, 128, 128, 124); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.22)'); g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 122, 0, 6.283); g.fill(); g.setLineDash([22, 14]); g.lineWidth = 12; g.strokeStyle = 'rgba(20,18,42,.7)'; g.beginPath(); g.arc(128, 128, 118, 0, 6.283); g.stroke(); g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); });
    const r = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: this.puffT, transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false }));
    r.renderOrder = 3; r.position.z = -0.01; r.visible = false; k.m.add(r); k.ring = r;
  }
  private puffStep(k: Thing, dt: number) {
    const ring = k.ring!, t = k.born - (k.fly || 0), play = this.phase === 'hang' || this.phase === 'jump' || this.phase === 'fall';
    if (!this.live(k) || t < 0.5) { ring.visible = false; this.puffTag(k, false); return; }
    if (play && !this.result) k.swell = Math.min(1, k.swell! + dt / (LEVELS[this.lv].story ? PUFFT + 1.5 : PUFFT));
    const w = k.swell!, r = puffR(w); ring.visible = true; ring.scale.setScalar(r * (1 + 0.025 * Math.sin(k.born * (w > 0.8 ? 30 : 8)))); ring.rotation.z += dt * (0.5 + w);
    const mt = ring.material as THREE.MeshBasicMaterial; mt.opacity = Math.min(1, (t - 0.5) * 3) * (0.7 + 0.3 * w); if (w > 0.8 && Math.sin(k.born * 26) > 0) mt.color.setRGB(1, 0.2, 0.14); else mt.color.setRGB(1, 0.6, 0.86);   // red = about to blow
    this.puffTag(k, true);
    for (const o of this.bodies()) if (o !== k && !o.mood && Math.hypot(o.x - k.x, o.y - k.y) < r) this.feel(o, 'cower', 0.3, k.x, k.y);   // the ones inside know
    if (w > 0.66 && play) { const per = w > 0.9 ? 0.16 : 0.34; if (Math.floor(k.born / per) !== Math.floor((k.born - dt) / per)) this.snd('puff_tick', () => this.host.audio.tone('square', 800 + 600 * w, 800 + 600 * w, 0.04, 0.06), { rate: 1 + 0.5 * w, pan: this.panX(k.x) }); }   // tick tick tick
    if (w >= 1 && play && !this.result) this.puffBlow(k);
  }
  /** the number riding on a puffer: how big the pop would be right now (gold once it is big enough for the star) */
  private puffTag(k: Thing, on: boolean) {
    const n = on ? this.crowd(k) + 1 : 0;
    if (n < 2) { if (k.tag) { k.tag.remove(); k.tag = undefined; } return; }
    if (!k.tag) { k.tag = document.createElement('span'); k.tag.className = 'pn'; this.ui.pops.appendChild(k.tag); }
    const p = this.scr(new THREE.Vector3(k.x, k.y + 1.25 + 0.5 * (k.swell ?? 0), GZ)), r = this.el.getBoundingClientRect(), big = n >= (LEVELS[this.lv].pop ?? 5), tx = (big ? '★ ' : '') + 'x' + n;
    if (k.tag.textContent !== tx) { k.tag.textContent = tx; k.tag.classList.toggle('big', big); k.tag.classList.remove('bump'); void k.tag.offsetWidth; k.tag.classList.add('bump'); }
    k.tag.style.left = `${p.x - r.left}px`; k.tag.style.top = `${p.y - r.top}px`;
  }
  /** how many are inside its ring right now */
  private crowd(k: Thing) { const r = puffR(k.swell ?? 0); let n = 0; for (const o of this.things) if (o !== k && o.kind === 'small' && this.live(o) && Math.hypot(o.x - k.x, o.y - k.y) < r) n++; return n; }
  private bq: { k: Thing; t: number }[] = []; private popN = 0; private popX = 0; private popY = 0;
  /** plunged: it pops, and everything in its ring goes with it, nearest first */
  private puffPop(k: Thing) {
    const r = puffR(k.swell ?? 0); k.swell = undefined; if (k.ring) k.ring.visible = false; this.puffTag(k, false); this.puffNext = this.time + 3.5 + Math.random() * 3;
    if (!this.popN) { this.popX = k.x; this.popY = k.y; } this.popN++;
    const vs = this.things.filter((o) => o !== k && o.kind === 'small' && this.live(o) && !this.bq.some((q) => q.k === o) && Math.hypot(o.x - k.x, o.y - k.y) < r + 0.25).sort((a, b) => Math.hypot(a.x - k.x, a.y - k.y) - Math.hypot(b.x - k.x, b.y - k.y));
    vs.forEach((o, i) => this.bq.push({ k: o, t: 0.09 + i * 0.075 }));
    this.guts(k.x, k.y, k.col ?? GOO[PUFF], 26); this.shake = Math.max(this.shake, 0.5); this.camPunch = Math.max(this.camPunch, 2); this.hitStop = Math.max(this.hitStop, 0.09);
    this.snd('puff_pop', () => { this.host.audio.tone('sine', 130, 38, 0.55, 0.85); this.host.audio.pop(); }, { pan: this.panX(k.x) }); this.host.vibrate(60);
    for (let i = 0; i < 3; i++) this.addMark('wave', k.x + (i - 1) * 0.4, k.y);
    this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
  }
  // ---------------------------------------------------------------- the power plunge
  private pwNeed() { return PW_NEED[this.lv] ?? 18; }
  private pwAdd() { if (SKM || this.pwr || this.result) return; const n = this.pwNeed(), was = this.pw; this.pw = Math.min(n, this.pw + 1); if (this.pw !== was) this.pwDraw(); if (was < n && this.pw >= n) { this.snd('power_ready', () => { this.host.audio.magic(); this.host.audio.tone('square', 523, 523, 0.08, 0.07); this.host.audio.tone('square', 784, 784, 0.08, 0.07, 0.09); this.host.audio.tone('square', 1046, 1046, 0.22, 0.08, 0.18); }); this.host.vibrate(40); this.teach('power', this.gw - 1.1, -this.gh + this.dashH + 2.3); } }
  private pwDraw() { const b = this.ui.pw, f = this.pw / this.pwNeed(), was = b.classList.contains('full'); b.style.setProperty('--p', `${Math.round(f * 360)}deg`); b.classList.toggle('near', f >= 0.7 && f < 1); b.classList.toggle('full', f >= 1); if (f >= 1 && !was) { b.classList.remove('rdy'); void b.offsetWidth; b.classList.add('rdy'); } }
  private pwShow(on: boolean) { if (on === this.pwShown) return; this.pwShown = on; this.ui.pw.classList.toggle('on', on); }
  /** the button: he lets go, shoots far out from the glass, turns, and comes back head first with the plunger out in front */
  power() {
    if (this.pw < this.pwNeed() || this.pwr || this.result || this.blind || !this.active || this.onMap || !(this.phase === 'hang' || this.phase === 'fall' || this.phase === 'jump')) return;
    this.pw = 0; this.pwDraw(); this.stuckT = 0;
    if (this.phase === 'hang') { this.addMark('ring', this.ax, this.ay); this.host.audio.popOff(true); }
    // he does not go anywhere far (Luke 2026-12-12): a superhero wind-up right where he is, a little toward the middle of the bugs
    let mx = 0, my = 0, mn = 0; for (const k of this.things) if (k.kind === 'small' && this.live(k)) { mx += k.x; my += k.y; mn++; }
    const hx = this.phase === 'hang' ? this.ax : this.x, hy = this.phase === 'hang' ? this.ay : this.y + L;
    const cx = THREE.MathUtils.clamp(mn ? hx + (mx / mn - hx) * 0.35 : hx, -this.gw + 1, this.gw - 1), cy = THREE.MathUtils.clamp(mn ? hy + (my / mn - hy) * 0.35 : hy, -this.gh + L + 0.9 + this.dashH, this.gh - 2);
    this.pwr = { t: 0, x0: this.x, y0: this.y, z0: this.z, x1: cx, y1: cy - L, cx, cy, tw: false };
    const j = this.jump; j.x0 = j.x1 = this.x; j.cx = cx; j.cy = cy; j.t = 0; j.dur = 99;
    this.popJ = true; this.next = null; this.smooshT = -1; this.target = SUPER; this.poseK = 18; this.chain = Math.max(this.chain, 1);
    this.snd('power_wind', () => this.host.audio.tone('sine', 220, 660, 0.2, 0.25)); this.host.vibrate(20);
    this.go('jump');
  }
  /** the wind-up: he pulls back off the glass, the world stops dead (nothing moves but him), he coils, then whips the plunger in. update() runs only this while it lasts */
  private powerFly(dt: number) {
    const p = this.pwr!, was = p.t / PW_T; p.t += dt; const u = Math.min(1, p.t / PW_T), mix = THREE.MathUtils.lerp, wy = p.y1 + 0.9, wz = -4.2;
    if (u < PW_A) { const e = 1 - (1 - u / PW_A) ** 2.6; this.x = mix(p.x0, p.x1, e); this.y = mix(p.y0, wy, e); this.z = mix(p.z0, wz, e); this.diveA = mix(0, -0.85, e); }
    else if (u < PW_B) {   // time stops: he coils, shaking with it
      const k = (u - PW_A) / (PW_B - PW_A), sh = 0.02 + 0.07 * k;
      this.x = p.x1 + (Math.random() - 0.5) * sh; this.y = wy + 0.25 * k + (Math.random() - 0.5) * sh; this.z = wz - 0.9 * k; this.diveA = -0.85 - 0.35 * k * k;
      this.camPunch = Math.max(this.camPunch, 0.55 + 0.25 * k);
      if (was < PW_A) {
        this.el.classList.add('pwo'); this.ui.pwo.classList.remove('on'); void this.ui.pwo.offsetWidth; this.ui.pwo.classList.add('on');
        this.mu.muffle(true); this.snd('power_freeze', () => { this.host.audio.tone('sine', 420, 70, 0.3, 0.3); this.host.audio.tone('sawtooth', 90, 520, (PW_B - PW_A) * PW_T, 0.06, 0.05); this.host.audio.tone('square', 180, 1040, (PW_B - PW_A) * PW_T, 0.03, 0.05); }); this.host.vibrate(30);
      }
    } else {   // BAM
      const e = ((u - PW_B) / (1 - PW_B)) ** 2; this.x = p.x1; this.y = mix(wy + 0.25, p.y1, e); this.z = mix(wz - 0.9, 0, e); this.diveA = mix(-1.2, 0.85, Math.min(1, e * 1.4));
      if (was < PW_B) { this.ui.pwo.classList.add('go'); this.snd('power_go', () => this.host.audio.tone('sawtooth', 1400, 160, 0.16, 0.12)); }
    }
    if (u >= 1) { this.el.classList.remove('pwo'); this.ui.pwo.classList.remove('on', 'go'); this.powerHit(); }
  }
  /** BAM: head first into the glass, the whole screen shakes, and everything on the glass goes, nearest first */
  private powerHit() {
    if (LEVELS[this.lv].dark) this.dk.flash = 3;   // BAM lights up the whole tunnel
    this.folk.react('gasp');
    const p = this.pwr!; this.pwr = null; this.popJ = false; this.z = 0; this.mu.muffle(false);   // diveA settles on its own: his body swings down under the cup
    this.x = p.x1; this.y = p.y1; this.ax = p.cx; this.ay = p.cy; this.cause = ''; this.th = 0; this.w = 0;
    this.grip = 0; this.gripMax = GRIP * 1.6; this.squash = 1; this.squashV = 0; this.peelSq = 0;
    this.camPunch = 3; this.shake = 1.4; this.hitStop = 0.11; this.smooshT = 0; this.smQuiet = true;
    this.target = HANG; this.poseK = 24; this.go('hang');
    this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
    this.el.classList.remove('bam'); void this.el.offsetWidth; this.el.classList.add('bam');
    this.snd('power_bam', () => { this.host.audio.tone('sine', 150, 26, 1.0, 1); this.host.audio.tone('square', 95, 38, 0.22, 0.35); this.host.audio.pop(); this.host.audio.plungeOn(1); this.host.audio.thonk(); }); this.sx.play('plunge_l', { at: 0.03, vol: 0.7, rate: 0.85 }); this.host.vibrate(160);
    this.fx.blast(p.cx, p.cy); for (let i = 0; i < 5; i++) this.addMark('wave', p.cx + (i - 2) * 0.5, p.cy + (i % 2 ? 0.4 : -0.3));
    this.pwN = 0;
    for (const k of this.things) { if (k.kind !== 'small' && k.kind !== 'tox') continue; if (k.pop !== undefined || !this.live(k) || this.bq.some((q) => q.k === k)) continue; this.pq.push({ k, t: 0.05 + Math.hypot(k.x - p.cx, k.y - p.cy) * 0.045 }); }
    this.pop(0, p.cy + 2.6, 'BAM!', 'g');
  }
  private powerStep(dt: number) {
    if (!this.pq.length) return;
    for (let i = this.pq.length - 1; i >= 0; i--) { const q = this.pq[i]; q.t -= dt; if (q.t <= 0) { this.pq.splice(i, 1); this.blastHit(q.k, true); } }
    if (!this.pq.length) { if (this.pwN >= 2) this.pop(0, this.ay + 1.5, `x${this.pwN}`, 'c'); this.pwN = 0; this.goalText(); this.hudDraw(); }
  }
  private blastStep(dt: number) {
    for (let i = this.bq.length - 1; i >= 0; i--) { const q = this.bq[i]; q.t -= dt; if (q.t <= 0) { this.bq.splice(i, 1); this.blastHit(q.k); } }
    if (!this.bq.length && this.popN) {
      const n = this.popN; this.popN = 0; this.sy.big = Math.max(this.sy.big, n); this.starCheck();
      if (n >= 3) { this.pop(0, this.popY + 1.6, `BIG POP x${n}!`, 'g'); this.snd('sparkle', () => this.host.audio.magic()); if (n >= 4) this.notes.add('pop'); if (n >= 3 && !this.sy.popSaid) { this.sy.popSaid = true; if (!this.beat('pop')) this.say(['Physics.', 'Group rate.', 'Everybody out.'][Math.floor(Math.random() * 3)], 1.6); } }
      this.goalText();
    }
  }
  private blastHit(o: Thing, pw = false, cb = false, zp = false) {
    if (this.result || o.pop !== undefined) return;
    if (o.kind === 'tox') { o.pop = 0; return; }
    if (o.boss !== undefined) { if (this.live(o)) { if (!pw) this.popN++; this.bossHit(o); } return; }   // the puffer next to the boss counts as a hit on him
    if (!this.live(o)) return;
    const v = LEVELS[this.lv], bossOn = !!v.boss && this.sy.bossPh !== 'none';
    o.pop = 0; this.score++; if (o.ci !== undefined && !o.sp && o.kind === 'small') { const q = (this.save.sq ??= {}); q[o.ci] = (q[o.ci] ?? 0) + 1; }   // how many of each kind Dad has squished (the bug close-up in the manual)
    if (cb) { /* the colour blast pays its own way */ } else if (pw) this.pwN++; else { this.popN++; this.pwAdd(); } this.addBugCoin(o.x, o.y, o.gold ? 5 : 1); if (!bossOn) this.got++;
    { const add = PTS * this.mult() * (o.gold ? 5 : 1); this.gain(add); if (pw || cb) this.pop(o.x, o.y + 0.5, '+' + add, `pt t${tier(this.chain)}`); }
    if (o.sp) this.got += 2;
    if (o.mad) this.got++;
    if (o.gold && !o.gr) { this.sy.gold++; this.starCheck(); this.pop(o.x, o.y + 1.2, 'GOLD!', 'g'); }
    if (v.boss && !bossOn) this.got = Math.min(this.got, v.need - v.boss.hp);
    if (pw || cb) {   // the power plunge (and a colour blast) leaves the glass clean: a burst, no splat, and a puffer just goes
      if (o.swell !== undefined) { o.swell = undefined; if (o.ring) o.ring.visible = false; this.puffTag(o, false); this.puffNext = this.time + 4 + Math.random() * 3; }
      if (!zp) this.guts(o.x, o.y, o.col ?? GOO[0], 14); if (!zp) this.snd('squish', () => this.host.audio.squish(1 + Math.min(10, cb ? 4 : this.pwN) * 0.1), { rate: 1 + Math.min(10, cb ? 4 : this.pwN) * 0.03, pan: this.panX(o.x) }); this.host.vibrate(12);
    } else {
    if (o.swell !== undefined) this.puffPop(o);   // another puffer in the ring goes too
    else this.leaveSplat(o.x, o.y, o.col);
    this.snd('squish', () => this.host.audio.squish(1 + Math.min(10, this.popN) * 0.1), { rate: 1 + Math.min(10, this.popN) * 0.03 }); this.host.vibrate(15);
    this.pop(o.x, o.y + 0.5, `x${this.popN}`, 'c');
    this.witness(o.x, o.y);
    }
    if (v.hail && this.got >= v.need) { const h = this.hl; if (!h.fin) { h.fin = 1; if (h.phase === 'calm') { h.t = 0; h.gap = 0.9; } } }
  }
  /** nobody plunged it in time: it blows on its own. Goo everywhere, no points, and if he is inside the ring he goes too */
  private puffBlow(k: Thing) {
    const r = puffR(1); k.swell = undefined; if (k.ring) k.ring.visible = false; this.puffTag(k, false); k.pop = 0; this.puffNext = this.time + 4 + Math.random() * 3;
    this.guts(k.x, k.y, k.col ?? GOO[PUFF], 34); this.shake = 0.5; this.camPunch = 1.6; this.snd('puff_pop', () => { this.host.audio.tone('sine', 110, 34, 0.6, 0.85); this.host.audio.smoosh(); this.host.audio.pop(); }, { rate: 0.85 }); this.host.vibrate(70);
    this.leaveSplat(k.x, k.y, k.col); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + Math.random(); this.leaveSplat(THREE.MathUtils.clamp(k.x + Math.cos(a) * r * 0.55, -this.gw + 0.8, this.gw - 0.8), k.y + Math.sin(a) * r * 0.5, k.col); }
    for (const o of this.bodies()) if (Math.hypot(o.x - k.x, o.y - k.y) < r) { if (PERS[o.ci ?? 0] === 'hot') this.anger(o, k.x, k.y); else this.feel(o, 'slimed', 2.2); }
    this.pop(k.x, k.y + 0.8, 'TOO LATE!', '');
    const cx = this.ax + Math.sin(this.th) * L * 0.6, cy = this.ay - Math.cos(this.th) * L * 0.6;
    if (this.phase === 'hang' && (Math.hypot(this.ax - k.x, this.ay - k.y) < r || Math.hypot(cx - k.x, cy - k.y) < r)) this.knock('I’m covered in something.', Math.sign(this.ax - k.x || 1) * 6, 'puff');
    else if (!this.sy.blewSaid) { this.sy.blewSaid = true; this.carSay('MOM', 'What was that.', 'Pressure.', 2.6); }
  }
  /** a hothead you made mad: it shakes, goes red, then comes straight at him */
  private hotStep(k: Thing, dt: number): boolean {
    const play = this.phase === 'hang' || this.phase === 'jump' || this.phase === 'fall'; if (!play || this.result) return false;
    const cx = this.ax + Math.sin(this.th) * L * 0.6, cy = this.ay - Math.cos(this.th) * L * 0.6;
    if (k.dart) {
      k.x += k.dart.x * dt; k.y += k.dart.y * dt;
      if (this.phase === 'hang' && this.t > 0.03 && (Math.hypot(k.x - cx, k.y - cy) < 0.8 || Math.hypot(k.x - this.ax, k.y - this.ay) < 0.7)) { this.knock('Right in the flannel.', Math.sign(k.dart.x || 1) * 5, 'hot'); k.dart.y = -9; }
      return Math.abs(k.x) > this.gw + 2.5 || Math.abs(k.y) > this.gh + 2.5;
    }
    k.fuse = (k.fuse ?? 1.6) - dt; k.lx = this.phase === 'hang' ? this.ax : this.x; k.ly = this.phase === 'hang' ? this.ay : this.y + L;
    if (Math.floor(k.fuse * 6) !== Math.floor((k.fuse + dt) * 6)) this.snd('puff_tick', () => this.host.audio.tone('sawtooth', 150, 170, 0.06, 0.05), { vol: 0.5, rate: 1.4 });
    if (k.fuse <= 0) {
      const tx = this.phase === 'hang' ? cx : this.x, ty = this.phase === 'hang' ? cy : this.y + 1, d = Math.hypot(tx - k.x, ty - k.y) || 1;
      k.dart = { x: (tx - k.x) / d * 11, y: (ty - k.y) / d * 11 }; this.snd('power_go', () => { this.host.audio.tone('sawtooth', 200, 520, 0.3, 0.14); this.host.audio.whoosh(); }, { vol: 0.7, rate: 1.2, pan: this.panX(k.x) });
    }
    return false;
  }
  /** little stars knocked out of it */
  private starT: THREE.Texture | null = null; private starsL: { m: THREE.Mesh; vx: number; vy: number; t: number; drop?: number }[] = [];
  private stars(x: number, y: number) {
    this.fx.twinkles(x, y);   // soft sparkles, no outlined cartoon stars
  }
  private starStep(dt: number) {
    for (let i = this.starsL.length - 1; i >= 0; i--) { const s = this.starsL[i]; s.t += dt; s.vy -= 14 * dt; s.m.position.x += s.vx * dt; s.m.position.y += s.vy * dt; if (s.drop) { const v = Math.hypot(s.vx, s.vy); s.m.rotation.z = Math.atan2(s.vy, s.vx); s.m.scale.set(s.drop * (1 + v * 0.07), s.drop * (1 - Math.min(0.35, v * 0.025)), 1); (s.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, Math.min(1, (0.6 - s.t) / 0.2)); } else { s.m.rotation.z += dt * 9; (s.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - s.t / 0.6); } if (s.t > 0.6) { this.layer.remove(s.m); this.starsL.splice(i, 1); } }
  }
  private toxT: THREE.Texture | null = null; private dripPic: THREE.Texture | null = null; private toxV: THREE.Texture[] = []; private spT: Record<string, THREE.Texture> = {}; private webT: THREE.Texture | null = null; private stuckT = 0;
  /** a bug (or a blob of goo) comes out of the distance and hits the windshield, and stays there */
  private addBug(quiet = false, tox = false, sp: Thing['sp'] = undefined, o: { at?: { x: number; y: number }; ci?: number; sc?: number; gold?: boolean; aim?: boolean; slot?: { calm?: THREE.Object3D; hit?: THREE.Object3D }; col?: number } = {}): Thing | undefined {
    if (o.aim && this.sw.phase !== 'rest') o.aim = false;   // fair (balancing pass): nothing comes for him while he has to hold on through a curve
    if (o.aim && !o.at && this.phase === 'hang') o.at = { x: THREE.MathUtils.clamp(this.ax + (Math.random() - 0.5) * 0.5, -this.gw + 0.9, this.gw - 0.9), y: this.ay - 0.35 };   // this one is coming for him
    const x0 = this.gw - 0.9, yLo = -this.gh + L + 0.9 + this.dashH, yHi = this.gh - 1.9;
    const pf = !o.at && !sp && !tox && o.ci === undefined ? this.things.find((k) => k.swell !== undefined && this.live(k)) : undefined, near = !!pf && Math.random() < 0.55;
    for (let n = 0; n < 16; n++) {
      let x = o.at ? o.at.x : (Math.random() * 2 - 1) * x0, y = o.at ? o.at.y : yLo + Math.random() * (yHi - yLo);
      if (near && pf) { const a = Math.random() * 6.283, d = 1.25 + Math.random() * (puffR(Math.max(0.3, pf.swell ?? 0)) - 1.4); x = THREE.MathUtils.clamp(pf.x + Math.cos(a) * d, -x0, x0); y = THREE.MathUtils.clamp(pf.y + Math.sin(a) * d, yLo, yHi); }
      if (!o.at && (Math.hypot(x - this.ax, y - this.ay) < 1.6 || Math.hypot(x - this.x, y - this.y) < 1.2)) continue;
      if (!o.at && this.things.some((k) => (k.kind === 'small' || k.kind === 'tox') && Math.hypot(k.x - x, k.y - y) < (k.kind === 'tox' ? 1.1 : near ? 1.15 : 1.8))) continue;
      const pic = this.nIcon++ % SMALL;
      if (sp === 'frog') { const side = Math.random() < 0.5 ? -1 : 1; this.addThing('small', side * (this.gw - 1.3), 1.9, 1.9, this.spT.frog); const f = this.things[this.things.length - 1]; f.side = side; f.x = side * (this.gw - 1.3); }
      else if (tox) this.addThing('tox', x, 1.9, 1.9, this.toxV[1] ?? this.toxT!); else this.addThing('small', x, sp ? 1.85 : 1.7, sp ? 1.85 : 1.7, sp ? this.spT[sp] : this.smallT[pic]);
      const k = this.things[this.things.length - 1]; k.y = y; k.v = 0; k.m.position.y = y; if (!tox && !sp) k.m.rotation.z = (Math.random() - 0.5) * 0.7; k.sp = sp; k.tm = 0;
      if (sp === 'spider') { const w = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 3.5), new THREE.MeshBasicMaterial({ map: this.webT, transparent: true, depthWrite: false, toneMapped: false })); w.position.z = -0.01; w.renderOrder = 3; k.m.add(w); }
      if (quiet) k.born = 1; else {
        k.fly = o.aim ? FLYT + 0.3 : FLYT; k.aim = o.aim; k.m.position.set(0, 0.4, -46);
        const sh = o.aim ? new THREE.Mesh(this.shG ??= new THREE.RingGeometry(0.66, 0.92, 36), new THREE.MeshBasicMaterial({ color: 0xff3b2a, transparent: true, opacity: 0.3, depthWrite: false, depthTest: false, toneMapped: false })) : new THREE.Mesh(this.shD ??= new THREE.CircleGeometry(0.95, 28), new THREE.MeshBasicMaterial({ map: this.fogT, color: 0x14122a, transparent: true, opacity: 0.3, depthWrite: false, depthTest: false, toneMapped: false })); sh.position.set(x, y, GZ + 0.004); sh.renderOrder = 3; this.layer.add(sh); k.sh = sh;
        if (o.aim) {   // colour-blind safe (2026-12-14 polish): the red ring gets a dark edge and a white inner line, so its shape reads without the red, and it sits over the bugs
          const edge = (a: number, b: number, c: number) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 36), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.3, depthWrite: false, depthTest: false, toneMapped: false })); m.renderOrder = 7; sh.add(m); };
          edge(0.92, 1.04, 0x14122a); edge(0.58, 0.66, 0xffffff); sh.renderOrder = 7;
        }
        if (o.aim && !this.teach('red', x, y + 0.5) && (this.save.taught.red || 0) < 2 && !this.pend) this.pend = { key: 'red', k };
      }
      if (!tox && !sp && o.slot) { k.col = o.col; this.giveBody(k, o.slot, o.sc ?? 1); }
      else if (!tox && !sp) {
        const ros = LEVELS[this.lv].crit ?? [0, 1, 2, 3], c0 = o.ci ?? (ONLY.length ? ONLY[Math.floor(Math.random() * ONLY.length)] : this.rosPick(ros)), ci = this.crit[c0].calm ? c0 : 0; k.col = GOO[ci]; k.ci = ci;
        if (ci === PUFF && !o.gold && o.sc === undefined) this.makePuffer(k);
        if (ci === PORC_CI && !o.gold && o.sc === undefined) k.qf = PORC_T;
        if (this.mv() && !this.hk() && !(this.lv === 0 && !MOVE && this.got < 3) && !o.gold && o.sc === undefined && ci !== PUFF && ci !== PORC_CI) { k.gait = ci === JACK_CI ? 'jack' : this.gaitPick(); k.hd = Math.random() * 6.283; k.gT = 0.6 + Math.random(); k.gPh = 0; k.spT = 3 + Math.random() * 5; if (k.gait === 'jack') { k.jk = { ph: 'walk', t: 0.2, tick: 0 }; k.jhp = JACK_HP; this.pipsDraw(k); } }
        if (!this.giveBody(k, this.crit[ci], o.sc ?? 1, o.gold)) { k.gold = o.gold; if (o.gold) (k.m.material as THREE.MeshBasicMaterial).color.set(0xffd23c); }   // its model isn't in yet: the picture stands in until it is (bodyLate)
        if (!quiet && !o.gold && o.sc === undefined && !this.save.seen.includes(ci)) { this.save.seen.push(ci); (this.save.met ??= {})[ci] = this.lv; store(this.save); k.nw = ci; }   // first time this kind has ever shown up
      }
      else if (sp) { k.col = SPGOO[sp]; if (this.sp3[sp]) this.giveBody(k, this.sp3[sp], sp === 'frog' ? 1.0 : 1.05); }
      return k;
    }
    return undefined;
  }
  private goalText() {
    const n = this.bugs(), g = this.ui.goal;
    if (LEVELS[this.lv].boss && this.sy.bossPh !== 'none') { const bs = LEVELS[this.lv].boss!; this.ui.vig.classList.remove('on', 'hi'); g.classList.remove('bad'); g.classList.add('near'); g.textContent = this.sy.bossHp > 0 ? `${bs.name}: ${this.sy.bossHp} TO GO` : bs.bye; this.hudDraw(); return; }
    if (this.joe > 0) { g.classList.remove('bad'); g.classList.add('near'); g.textContent = 'COFFEE!'; this.hudDraw(); return; }
    g.classList.toggle('bad', n >= MAXB - 3);
    const left = LEVELS[this.lv].need - this.got - (LEVELS[this.lv].boss?.hp ?? 0); g.classList.toggle('near', left <= 5 && left > 0 && n < MAXB - 3);
    g.textContent = n >= MAXB - 3 ? `${n} / ${MAXB} BUGS!` : left <= 5 && left > 0 ? `${left} TO GO!` : '';
    this.ui.vig.classList.toggle('on', n >= MAXB - 3 && !this.result); this.ui.vig.classList.toggle('hi', n >= MAXB - 1); if (n >= MAXB - 3 && !this.result && this.phase !== 'ready') this.teach('blind', 0, this.gh - 2.9, false, true);
    this.hudDraw();
  }
  /** enough bugs off the glass: they pull in somewhere, the glass is clean for a second, then it is faster */
  private hudDraw() {
    this.joeDraw();
    const bar = this.ui.hud.querySelector('.bar') as HTMLElement, pr = this.got / LEVELS[this.lv].need;
    if (this.got !== this.barGot) { this.barGot = this.got; bar.classList.remove('bump'); void bar.offsetWidth; bar.classList.add('bump'); }
    bar.classList.toggle('hot', pr >= 0.7);
    const v = LEVELS[this.lv], pc = Math.min(100, this.got / v.need * 100); (this.ui.hud.querySelector('i') as HTMLElement).style.width = `calc(${pc}% - 4px)`;
    (this.ui.hud.querySelector('.cr') as HTMLElement).style.left = `${pc}%`; { const bz = this.ui.hud.querySelector('.bz') as HTMLElement; bz.style.width = v.boss ? `${v.boss.hp / v.need * 100}%` : '0'; bz.classList.toggle('on', this.sy.bossPh !== 'none'); }
    this.sgDraw();
    { const seen = Math.min(this.save.spSeen ?? this.save.spare, this.save.spare), sh = Math.min(3, this.save.spare);
      (this.ui.hud.querySelector('.lives') as HTMLElement).innerHTML = `<span class="pl${this.lives > 0 ? '' : ' gone'}">${svg('spare')}</span>` + Array.from({ length: sh }, (_, i) => `<span class="pl sp${i >= seen ? ' in' : ''}" style="--d:${Math.max(0, i - seen) * 0.35 + 0.5}s">${svg('spare')}</span>`).join('') + this.hz.usedHtml(svg('spare')) + (this.save.spare > 3 ? `<i class="pm">+${this.save.spare - 3}</i>` : '');
      if (seen < this.save.spare && this.ui.hud.classList.contains('on')) { this.save.spSeen = this.save.spare; store(this.save); for (let i = seen; i < sh; i++) this.snd('spare', () => this.host.audio.tone('triangle', 880, 1320, 0.14, 0.1, 0.5 + (i - seen) * 0.35), { at: 0.5 + (i - seen) * 0.35 }); } }
    { const jar = this.ui.hud.querySelector('.jar') as HTMLElement, lo = Math.floor(this.save.bugs / 100) * 100, f = (this.save.bugs - lo) / 100, a = Math.min(1 - f, this.run / 100);
      const key = `${Math.round(f * 200)}/${Math.round(a * 200)}`; if (key !== this.jarKey) { this.jarKey = key; (jar.querySelector('.gl') as HTMLElement).innerHTML = jarArt(f, a); }
      (jar.querySelector('em') as HTMLElement).textContent = this.run ? `+${this.run}` : ''; }
  }
  /** the coffee timer: a cup with a ring that runs down, right there in the top bar, shaking in the last two seconds */
  private joeDraw() {
    const e = this.ui.hud.querySelector('.joe') as HTMLElement | null; if (!e) return; const on = this.joe > 0;
    if (on && !e.classList.contains('on')) { const i = e.querySelector('i') as HTMLElement; try { i.style.backgroundImage = `url(${(this.cupTex().image as HTMLCanvasElement).toDataURL()})`; } catch { /* no picture */ } }
    e.classList.toggle('on', on); if (!on) return;
    e.style.setProperty('--f', `${Math.round(this.joe / JOE * 360)}deg`); (e.querySelector('b') as HTMLElement).textContent = `${Math.ceil(this.joe)}`; e.classList.toggle('low', this.joe < 2);
  }
  private jarKey = ''; private barGot = 0; private yumN = 0; private bugLine = false; private yumAt = 4; private yumI = Math.floor(Math.random() * 9);
  private banner(small: string, big: string, secs = 1.6) { this.ui.stop.innerHTML = `<small>${small}</small>${big}`; this.ui.stop.classList.add('on'); this.stopT = secs; }
  /** every bug is a coin: a hundred of them buys a spare plunger */
  /** the next kind off the stop's list, skipping kinds already on the glass while another loaded kind is free
   *  (Luke 2026-12-14: the Highway opened with two of the same brown bug; the opening bugs should all be different) */
  private rosPick(ros: number[]) {
    const on = new Set(this.things.filter((k) => k.kind === 'small' && k.pop === undefined && k.ci !== undefined).map((k) => k.ci));
    for (let i = 0; i < ros.length; i++) { const c = ros[(this.nIcon - 1 + i) % ros.length]; if (this.crit[c]?.calm && !on.has(c)) { this.nIcon += i; return c; } }
    return ros[(this.nIcon - 1) % ros.length];
  }
  private addBugCoin(x?: number, y?: number, n = 1) { this.run += n; if (x !== undefined && y !== undefined) this.toJar(x, y, n); }
  /** little blobs fly from the bug to the jar in the corner, so you can see where the bugs go */
  private toJar(x: number, y: number, n: number) {
    const jar = this.ui.hud.querySelector('.jar') as HTMLElement | null; if (!jar) return;
    const p = this.scr(new THREE.Vector3(x, y, GZ)), r = this.el.getBoundingClientRect(), jr = jar.getBoundingClientRect();
    for (let i = 0; i < Math.min(n, 6); i++) {
      const e = document.createElement('i'); e.className = 'jb'; e.style.left = `${p.x - r.left}px`; e.style.top = `${p.y - r.top}px`;
      e.style.setProperty('--dx', `${jr.left + jr.width / 2 - p.x + (Math.random() - 0.5) * 8}px`); e.style.setProperty('--dy', `${jr.top + jr.height * 0.6 - p.y}px`); e.style.animationDelay = `${i * 0.06}s`;
      this.ui.pops.appendChild(e); setTimeout(() => { e.remove(); if (i === 0) { jar.classList.remove('gulp'); void jar.offsetWidth; jar.classList.add('gulp'); } }, 560 + i * 60);
    }
  }
  /** the jar in a card: how full it is on the way to the next spare plunger */
  private jarHTML(bugs: number, add: number, spilled = false) {
    const lo = Math.floor(bugs / 100) * 100, f = (bugs - lo) / 100, a = spilled ? 0 : Math.min(f, add / 100);
    return `<div class="bigjar${spilled ? ' spill' : ''}"><div class="gl">${spilled ? jarArt(0, 0, true) + '<b class="pud"></b>' : jarArt(f - a, a)}</div><div class="tx"><b>${spilled ? `${add} BUG${add === 1 ? '' : 'S'} SPILLED` : add ? `+${add} IN THE JAR` : 'THE BUG JAR'}</b><small>${spilled ? 'FINISH THE STOP TO KEEP THEM' : `${bugs - lo} OF 100 FOR A SPARE`}</small></div>${spilled ? '' : `<i class="pz">${svg('spare')}</i>`}</div>`;
  }
  private run = 0; private runSp = 0; private escN = 0;
  /** first stop made today: the Daily Drive bugs go in the jar (and a spare plunger if they fill it) */
  private daily() {
    this.sy.dly = 0; if (!DAILY) return; const s = this.save, d = dayNow(s); if (d.done) return;
    s.dd = dayKey(); s.dn = d.n; const g = dayGift(d.n), b0 = Math.floor(s.bugs / 100); s.bugs += g; const sp = Math.floor(s.bugs / 100) - b0; s.spare += sp; this.runSp += sp; this.sy.dly = g; this.sy.dlyN = d.n;
  }
  /** made it: the bugs from this run go in the jar. Every hundred buys a spare plunger */
  private bank() { const b0 = Math.floor(this.save.bugs / 100); this.save.bugs += this.run; this.runSp = Math.floor(this.save.bugs / 100) - b0; this.save.spare += this.runSp; }
  private puffCan(v: Level, boss = false) { return v.puff !== undefined && this.got >= v.puff && this.time > this.puffNext && this.bugs() < MAXB - 2 && !this.things.some((k) => k.swell !== undefined) && (!boss || Math.random() < 0.5); }
  private addPuff() {
    const k = this.addBug(false, false, undefined, { ci: PUFF }); if (!k) return; this.puffNext = this.time + 6;
    if (!this.sy.puffSaid) { this.sy.puffSaid = true; if (this.lv === 0 || k.nw !== undefined) { this.beat('swell'); } }
  }
  // ---- coffee: Mom slides it out under the wiper once a stop. Plunge it and for 6 seconds he is wired (JOE) ----
  /** Luke 2026-12-14: a power-up never turns up on an empty glass just after a wipe (or just before one): it waits till a few bugs are on */
  private wpEndT = -99;
  private puOk() { const w = this.wp; return this.bugs() >= 3 && w.phase === 'rest' && this.time - this.wpEndT > 2.5 && (!LEVELS[this.lv].wiper || this.time < w.next - 1.5); }
  private cupCan(v: Level) { if (SKM || !this.puOk() || this.hk()) return false; const cap = v.need - (v.boss?.hp ?? 0); return this.lv >= FIRST.coffee && !this.sy.cupOut && this.got >= cap * (v.story ? 0.62 : 0.4) && this.sy.bossPh === 'none' && !this.joe && !this.zip; }
  private cupTex() {
    return this.cupT ??= canvasTex(256, 256, (g) => {
      const gr = g.createRadialGradient(128, 140, 10, 128, 140, 124); gr.addColorStop(0, 'rgba(255,236,170,.9)'); gr.addColorStop(0.5, 'rgba(255,190,70,.45)'); gr.addColorStop(1, 'rgba(255,170,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      g.lineJoin = 'round'; g.lineCap = 'round';
      const body = () => { g.beginPath(); g.moveTo(74, 92); g.lineTo(182, 92); g.lineTo(168, 214); g.quadraticCurveTo(128, 226, 88, 214); g.closePath(); };
      body(); const bg = g.createLinearGradient(74, 0, 182, 0); bg.addColorStop(0, '#d9cdb8'); bg.addColorStop(0.25, '#fffaf0'); bg.addColorStop(0.6, '#f1e8d6'); bg.addColorStop(1, '#b9ab92'); g.fillStyle = bg; g.fill();
      g.save(); body(); g.clip();   // the sleeve, ribbed cardboard, with a little bean on it
      const sg = g.createLinearGradient(74, 0, 182, 0); sg.addColorStop(0, '#7a3e1c'); sg.addColorStop(0.3, '#c0703a'); sg.addColorStop(0.65, '#a85a2a'); sg.addColorStop(1, '#5e2c12'); g.fillStyle = sg; g.fillRect(60, 130, 140, 50);
      g.strokeStyle = 'rgba(60,24,8,.35)'; g.lineWidth = 2; for (let x = 70; x < 190; x += 7) { g.beginPath(); g.moveTo(x, 132); g.lineTo(x - 1, 178); g.stroke(); }
      g.fillStyle = '#3b1d0c'; g.beginPath(); g.ellipse(128, 155, 12, 16, 0.4, 0, 6.3); g.fill(); g.strokeStyle = '#c0703a'; g.lineWidth = 3; g.beginPath(); g.moveTo(122, 143); g.quadraticCurveTo(132, 155, 124, 167); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(88, 96, 9, 112); g.restore();
      body(); g.lineWidth = 7; g.strokeStyle = '#14122a'; g.stroke();
      g.beginPath(); g.moveTo(66, 92); g.quadraticCurveTo(66, 74, 84, 72); g.lineTo(172, 72); g.quadraticCurveTo(190, 74, 190, 92); g.closePath();   // the lid
      const lg = g.createLinearGradient(66, 0, 190, 0); lg.addColorStop(0, '#2a2420'); lg.addColorStop(0.3, '#5a4c44'); lg.addColorStop(1, '#1c1714'); g.fillStyle = lg; g.fill(); g.stroke();
      g.beginPath(); g.ellipse(128, 70, 40, 9, 0, 0, 6.3); g.fillStyle = '#3a312c'; g.fill(); g.stroke(); g.fillStyle = '#14122a'; g.beginPath(); g.ellipse(146, 68, 8, 3.2, 0, 0, 6.3); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(80, 84); g.lineTo(110, 78); g.stroke();
      g.lineWidth = 9; g.strokeStyle = 'rgba(255,255,255,.95)'; for (const [x, k] of [[106, 1], [130, -1], [154, 1]] as [number, number][]) { g.beginPath(); g.moveTo(x, 56); g.bezierCurveTo(x - 14 * k, 42, x + 14 * k, 30, x, 12); g.stroke(); }   // steam
      g.strokeStyle = 'rgba(20,18,42,.0)';
    });
  }
  private addCup() {
    this.sy.cupOut = true;
    this.cupTex();
    const x = (Math.random() < 0.5 ? -1 : 1) * (this.gw * 0.45);
    this.addThing('cup', x, 2.1, 2.1, this.cupT!); const k = this.things[this.things.length - 1]; k.v = 1.25; k.w = 1.6; k.h = 1.6;
    this.snd('sparkle', () => this.host.audio.magic()); if (!this.teach('coffee', x, this.gh - 2.2, false)) this.pop(x, this.gh - 1.6, 'COFFEE!', 'g');
  }
  /** on coffee he hits the glass so hard the nearest bug beside it goes too */
  private jolt(bug: Thing) {
    let o: Thing | undefined, bd = JOE_JOLT; for (const k of this.things) if (k !== bug && k.kind === 'small' && k.boss === undefined && !k.gold && this.live(k)) { const d = Math.hypot(k.x - bug.x, k.y - bug.y); if (d < bd) { bd = d; o = k; } }
    this.shake = Math.max(this.shake, 0.28); this.hitStop = Math.max(this.hitStop, 0.08); this.addMark('wave', bug.x, bug.y);
    if (!o) return; this.blastHit(o, false, true); this.pop((bug.x + o.x) / 2, Math.max(bug.y, o.y) + 1.3, 'JOLT!', 'g'); this.goalText();
  }
  /** coffee (Luke 2026-12-14: "consequential and right away"): SLURP, then Dad is a blur. He zips to the 2 nearest bugs
   *  on his own and plunges both (3 if he was already on a streak), speed lines behind him, ZING!, then his hands shake */
  private drink() {
    // the big moment (Luke 2026-12-14: "it came and went without much fuss"): everything stops, the cup fills the screen and
    // goes down in one, the screen edge glows hot and buzzes, music muffles, Dad starts to shake, THEN he goes
    this.fx.pickup(this.ax, this.ay, 0xd9934a); this.fx.twinkles(this.ax, this.ay, 10, 0xffb62a); this.fx.step(0.02); this.notes.add('coffee'); this.grip = 0; this.gripMax = GRIP;
    this.snd('slurp', () => { this.host.audio.slurp(1.2); this.host.audio.magic(); }); this.sx.play('sparkle', { at: 0.5, vol: 0.8 }); this.host.audio.tone('sawtooth', 180, 900, 0.7, 0.07, 0.15);   // the gulp, then a rising buzz
    this.host.vibrate(200); this.hitStop = 0.75; this.camPunch = 3; this.shake = 0.5; this.jitT = 0.9;
    this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
    this.el.classList.remove('bam'); void this.el.offsetWidth; this.el.classList.add('bam'); this.el.classList.add('joe'); this.mu.muffle(true);
    { const c = document.createElement('div'); c.className = 'joecup'; try { c.style.backgroundImage = `url(${(this.cupTex().image as HTMLCanvasElement).toDataURL()})`; } catch { /* no picture */ } this.el.appendChild(c); setTimeout(() => c.remove(), 800); }
    this.shout('SLURP!', '#fff3d6', 'cf sm'); this.folk.react('gasp'); this.life.kick('tier', 1.2);
    this.zip = { n: 3, i: 0, t: 0.05, px: this.ax, py: this.ay }; this.goalText();
  }
  /** the next bug for the coffee run: the nearest one he can land on */
  private zipNext(): Thing | undefined {
    let o: Thing | undefined, bd = 1e9; for (const k of this.things) if (k.kind === 'small' && k.boss === undefined && !k.zb && this.live(k)) { const d = Math.hypot(k.x - this.ax, k.y - this.ay); if (d < bd && d > 0.3) { bd = d; o = k; } }
    return o;
  }
  /** the coffee run (Luke 2026-12-14 9:30 AM PT): always three in a row, and you have to SEE it. The world all but stops (ZIP_W),
   *  Dad does not: fast across the glass on a glowing beam, then a slow beat on the plunge, fast, slow, fast, slow.
   *  z.t, ZIP_GO and ZIP_HOLD are real seconds; the step he runs in is slowed, so they are scaled back here */
  private zip: { n: number; i: number; t: number; px: number; py: number } | null = null; private jitT = 0;
  private zipStep(dt: number) {
    const r = this.zip ? dt / ZIP_W : dt;   // real seconds
    if (this.jitT > 0) this.jitT -= r;
    const z = this.zip; if (!z) return;
    if (this.result || !this.active || (this.phase !== 'hang' && this.phase !== 'jump')) { this.zipEnd(false); return; }
    if (this.phase === 'jump') {   // the beam: a solid line of glow from where he left to where he is, sparks peeling off it
      const cx = this.x, cy = this.y + L * 0.7, d = Math.hypot(cx - z.px, cy - z.py), n = Math.max(1, Math.ceil(d / 0.12));
      for (let i = 1; i <= n; i++) { const u = i / n, x = z.px + (cx - z.px) * u, y = z.py + (cy - z.py) * u;
        this.fx.spawn({ x, y, cell: C.GLOW, add: true, col: 0xffe2a8, col2: 0xff7a1a, life: 0.55, s0: 0.95, s1: 0.2, a0: 0.75 });
        if (Math.random() < 0.35) { const a = Math.random() * 6.283, v = 1 + Math.random() * 2.5; this.fx.spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2, cell: C.SPARK, add: true, col: 0xffffff, col2: 0xffb62a, life: 0.4 + Math.random() * 0.3, s0: 0.3, s1: 0.05, vr: 8 }); } }
      z.px = cx; z.py = cy; return;
    }
    z.t -= r; if (z.t > 0) return;
    const k = z.i < z.n ? this.zipNext() : undefined;
    if (!k) { this.zipEnd(z.i > 0); return; }
    z.i++; z.px = this.ax; z.py = this.ay; this.jumpTo(k.x, k.y); this.jump.dur = ZIP_GO * ZIP_W;
    this.fx.spawn({ x: this.ax, y: this.ay, cell: C.RING, add: true, col: 0xffd9a0, life: 0.35, s0: 0.5, s1: 3, a0: 0.9 });
    this.sx.play('flick', { vol: 1, rate: 1.3 + z.i * 0.12, pan: this.panX(k.x) }); this.host.audio.tone('sawtooth', 300 + z.i * 150, 1400 + z.i * 200, ZIP_GO, 0.06);   // a zing up as he goes
  }
  /** each bug on the coffee run lands like a punch, then the slow beat to see it */
  private zipHit(bug: Thing) {
    const z = this.zip, n = z ? z.i : 1; if (z) z.t = ZIP_HOLD;
    this.camPunch = 3; this.shake = Math.max(this.shake, 0.5); this.host.vibrate(80);
    this.fx.star(bug.x, bug.y, 0xffb62a, 1.2); this.fx.burst(bug.x, bug.y, 0xffb62a, 0.8);
    this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
    this.pop(bug.x, bug.y + 1.2, ['ONE!', 'TWO!', 'THREE!'][Math.min(2, n - 1)], 'g');
    this.host.audio.tone('square', 260 + n * 130, 110, 0.14, 0.09);
  }
  private zipEnd(won: boolean) {
    this.zip = null;
    if (!won) { this.el.classList.remove('joe'); this.mu.muffle(false); return; }
    setTimeout(() => { this.el.classList.remove('joe'); this.mu.muffle(false); }, 900);
    this.shout('WIRED!', '#fff3d6', 'cf'); this.jitT = 1.5; this.shake = Math.max(this.shake, 0.7); this.camPunch = 3; this.hitStop = 0.15;
    this.el.classList.remove('bam'); void this.el.offsetWidth; this.el.classList.add('bam'); this.fx.confetti(this.ax, this.ay, 14, 9); this.fx.twinkles(this.ax, this.ay, 10, 0xffb62a);
    this.host.audio.tone('square', 90, 70, 0.6, 0.06); this.sx.play('sparkle', { vol: 0.8, rate: 1.3 }); this.host.vibrate(160);
    if (!this.beat('coffee')) this.say(['I can hear colours.', 'I’m vibrating.', 'Let’s rotate tires.'][Math.floor(Math.random() * 3)], 1.6);
  }
  /** the squeegee (Luke 2026-12-14): picking it up is a small pickup and a SWIPE button in the power slot, his till he taps it.
   *  The first one ever also unlocks the tool for good (splats hold under the cup after that) */
  private pickTool() {
    const first = !this.save.tools.includes('SQUEEGEE'); if (first) { this.save.tools.push('SQUEEGEE'); store(this.save); }
    this.sqHave = true; this.ui.sqb.classList.add('on');
    this.fx.pickup(this.ax, this.ay, 0x5aa8ff); this.fx.twinkles(this.ax, this.ay, 8, 0xbfe2ff); this.hitStop = 0.08; this.camPunch = 1.4; this.host.vibrate(40);
    this.snd('tool', () => this.host.audio.magic());
    if (first) this.banner('NEW TOOL · SQUEEGEE', 'TAP SWIPE', 2.2); else this.pop(this.ax, this.ay + 1, 'SQUEEGEE!', 'g');
    this.say(['Squeegee time.', 'Now we’re detailing.', 'Professional grade.'][this.sqN++ % 3], 1.6);
  }
  private sqHave = false; private sqN = 0; private sqKill = 0;
  /** the SWIPE button: the world stops, a blade the width of the glass comes down top to bottom, every splat squeaks off
   *  and every bug it passes is wiped off for good (they count) */
  sqFire() {
    if (!this.sqHave || this.result || !this.active || this.onMap || this.pwr || this.zs || this.sqSwipe >= 0) return;
    this.sqHave = false; this.notes.add('swipe'); this.ui.sqb.classList.remove('on'); this.sqSwipe = 0; this.sqKill = 0; this.ui.stop.classList.remove('on'); this.stopT = 0;
    this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
    this.el.classList.remove('bam'); void this.el.offsetWidth; this.el.classList.add('bam');
    this.hitStop = 0.22; this.shake = 0.6; this.camPunch = 2.6; this.shout('SWIPE!', '#fff', 'sw'); this.folk.react('gasp'); this.life.kick('tier', 1.2);
    this.snd('wiper_squash', () => this.host.audio.rubberSqueak(1.2), { rate: 0.8 }); this.snd('squeegee', () => this.host.audio.rubberSqueak(1), { at: 0.2 }); this.host.vibrate(120);
  }
  private sqSwipe = -1; private sqM: THREE.Mesh | null = null;
  /** the squeegee's first job: a blade the width of the glass sweeps top to bottom, and every splat it passes squeaks off */
  private sqStep(dt: number) {
    if (this.sqSwipe < 0) { if (this.sqM) this.sqM.visible = false; return; }
    const T = 0.75; this.sqSwipe += dt; const u = Math.min(1, this.sqSwipe / T), e = u * u * (3 - 2 * u), top = this.gh + 1, bot = -this.gh + this.dashH - 0.5, y = top + (bot - top) * e;
    if (!this.sqM) { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d')!; const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#2a2745'); gr.addColorStop(0.45, '#4a4870'); gr.addColorStop(0.55, '#14122a'); gr.addColorStop(1, '#14122a'); g.fillStyle = '#14122a'; g.fillRect(0, 6, 512, 34); g.fillStyle = gr; g.fillRect(4, 9, 504, 28); g.fillStyle = '#ffd23c'; g.fillRect(0, 40, 512, 18); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(14, 14, 484, 5); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      this.sqM = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); this.sqM.renderOrder = 8; this.scene.add(this.sqM); }
    const m = this.sqM; m.visible = true; m.scale.set(this.gw * 2.1, this.gw * 2.1 / 8, 1); m.position.set(0, y, GZ + 0.1); m.rotation.z = Math.sin(u * 6) * 0.03;
    for (const k of this.things) if (k.kind === 'tox' && this.live(k) && k.y > y - 0.2) { k.pop = 0; this.snd('wiper_squash', () => this.host.audio.rubberSqueak(0.5 + Math.random() * 0.4), { pan: this.panX(k.x) }); this.addMark('smear', k.x, y); }
    for (const k of this.things) if (k.kind === 'small' && k.boss === undefined && !k.zb && k.y > y - 0.3 && this.live(k) && !this.bq.some((q) => q.k === k) && !this.pq.some((q) => q.k === k)) {   // the bugs go with it
      this.blastHit(k, false, true); this.sqKill++; this.fx.twinkles(k.x, y, 5, 0xbfe2ff); this.hitStop = Math.max(this.hitStop, 0.04);
      this.snd('wiper_squash', () => this.host.audio.rubberSqueak(0.7), { pan: this.panX(k.x), rate: 1 + Math.min(8, this.sqKill) * 0.05 });
    }
    if (Math.floor(this.sqSwipe * 14) !== Math.floor((this.sqSwipe - dt) * 14)) this.addMark('smear', (Math.random() - 0.5) * this.gw * 1.6, y + 0.2);
    if (u >= 1) { this.sqSwipe = -1; m.visible = false; this.snd('squeegee', () => this.host.audio.tone('triangle', 660, 990, 0.2, 0.12));
      if (this.sqKill >= 1) { this.pop(0, this.ay + 1.5, `SWIPED x${this.sqKill}`, 'c'); this.shake = Math.max(this.shake, 0.5); }
      this.say(this.sqKill >= 4 ? ['Streak free.', 'Clean windshield.'][this.sqN % 2] : this.sqKill ? 'Squeaky.' : 'Nice and clean.', 1.4); this.goalText(); this.hudDraw(); }
  }
  private pickSecret() {
    const name = LEVELS[this.lv].secret!; if (!this.save.secrets.includes(name)) this.save.secrets.push(name); store(this.save);
    this.fx.pickup(this.ax, this.ay, 0x9fe870); this.banner('SECRET DETOUR', name, 2.2); this.snd('sparkle', () => this.host.audio.magic()); this.sx.play('horn', { at: 0.25, vol: 0.4, rate: 1.25 }); this.host.vibrate(80); this.hitStop = 0.2;
  }
  private addSpecial(kind: 'tool' | 'sign') {
    const v = LEVELS[this.lv];
    if (kind === 'tool') {
      this.toolT ??= toolTex();
      const x = (Math.random() < 0.5 ? -1 : 1) * (this.gw - 1.4), y = this.gh * 0.25;
      this.addThing('tool', x, 1.9, 1.9, this.toolT); const k = this.things[this.things.length - 1]; k.y = y; k.v = 0; k.m.position.y = y; this.toolOut = true; this.teach('sq', x, y);
      this.host.audio.magic();
    } else {
      this.addThing('sign', -(this.gw - 1.5), 2.6, 1.6, signTex(v.secret!)); this.things[this.things.length - 1].v = 2.4; this.signOut = true;
    }
  }
  private win() {
    void this.loadArt(Math.min(this.lv + 1, WORLDS.length - 1));   // the next stop's world starts loading while the card is up
    if (this.result === 'win') return;
    this.life.kick('win'); this.folk.react('cheer'); this.result = 'win'; if (!this.save.beaten.includes(this.lv)) this.save.beaten.push(this.lv); this.bank(); this.daily();
    { const c = this.save.clean ??= []; this.sy.wasClean = c.includes(this.lv); if (!this.escN && !c.includes(this.lv)) c.push(this.lv); const e = this.save.escB ??= []; e[this.lv] = Math.min(e[this.lv] ?? 99, this.escN); }
    this.joe = 0; this.slow = 1.25; this.snap = '';   // no holiday snap on the win card any more (Luke 2026-12-15: it pushed the card under GO)
    this.camPunch = 2.6; this.hitStop = 0;
    { let m = this.sgs[this.lv] || 0; this.sy.had = m; this.starList().forEach((q, i) => { if (q[0]) m |= 1 << i; }); this.sgs[this.lv] = m; const n = (m & 1) + (m >> 1 & 1) + (m >> 2 & 1); this.sy.stars = n; this.save.stars[this.lv] = n; this.save.chains[this.lv] = Math.max(this.save.chains[this.lv] || 0, this.sy.best); this.arrive(); }
    store(this.save);
    for (const k of this.things) if (k.kind !== 'wide' && k.pop === undefined) k.pop = 0;
    this.host.audio.magic(); this.host.vibrate(60);
    this.fx.confetti(this.ax, this.ay, 40, 11); this.fx.confetti(-this.gw, -this.gh + this.dashH + 1.2, 36, 22, 1, -1); this.fx.confetti(this.gw, -this.gh + this.dashH + 1.2, 36, 22, 1, 1); this.fx.pickup(this.ax, this.ay, 0xffd23c);
    if (0) { let h = ''; const cs = ['#c8352f', '#ffd23c', '#2f8a4f', '#fbf8f0', '#3f8fd9']; for (let i = 0; i < 36; i++) { const a = Math.random() * 6.28, d = 160 + Math.random() * 260; h += `<i style="background:${cs[i % 5]};--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d + 260}px;--r:${Math.random() * 900 - 450}deg;animation-delay:${Math.random() * 0.15}s"></i>`; } this.ui.fx.innerHTML = h; }
    this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on'); this.shake = 0.4; this.ui.warn.classList.remove('on');
    this.wp.phase = 'rest'; this.wp.back = false; this.gripMax = 1e9;
    { const lv = this.lv; setTimeout(() => { if (this.active && this.result === 'win' && this.lv === lv && this.phase !== 'over') this.end(); }, 1500); }   // the slow-motion plunge lands, then the card
  }
  /** the three stars of a stop (Luke 2026-12-12: every one must be reachable EVERY run with skill, never waiting on something to turn up):
   *  1 make the stop, 2 a streak of N anywhere in the run, 3 enough points (streaks, colour blasts and FEVER multiply them) */
  private starList(): [boolean, string][] {
    const v = LEVELS[this.lv], won = this.result === 'win', sn = STREAK_STAR[this.lv] ?? 10, pt = ptsStar(v.need);
    return [[won, ''], STARS2 ? [won && !this.escN, this.escN ? `(${this.escN} GOT AWAY)` : ''] : [this.sy.best >= sn, `(BEST x${this.sy.best})`], [this.pts >= pt, `(${this.pts.toLocaleString('en-US')})`]];
  }
  /** the same three, as a picture and a few words (the stop card on a replay, the win card) */
  private starGoals(): [string, string][] {
    const v = LEVELS[this.lv], sn = STREAK_STAR[this.lv] ?? 10;
    return [v.boss ? [v.boss.sp ?? 'c' + (v.boss.ci ?? 2), 'BEAT ' + v.boss.name] : ['flick', 'MAKE THE STOP'], STARS2 ? ['jar', 'GET EVERY BUG'] : ['streak', `A x${sn} STREAK`], ['points', `${ptsStar(v.need).toLocaleString('en-US')} POINTS`]];
  }
  /** a star earned in the middle of a run lights up in the corner right then */
  private starCheck() {
    const l = this.starList(); let m = 0; l.forEach((q, i) => { if (q[0]) m |= 1 << i; });
    const nu = m & ~this.sy.lit & ~(this.sgs[this.lv] || 0); this.sy.lit |= m;
    if (nu && this.result !== 'win') { this.snd('star', () => this.host.audio.magic(), { take: 2 }); this.pop(0, this.gh - 2.6, '★ ' + this.starGoals()[nu & 2 ? 1 : 2][1] + '!', 'g'); }
    this.sgDraw(nu);
  }
  private sgDraw(nu = 0) {
    const e = this.ui.hud.querySelector('.sg') as HTMLElement, have = (this.sgs[this.lv] || 0) | this.sy.lit, key = have + ':' + nu; if (e.dataset.k === key && !nu) return; e.dataset.k = key;
    e.innerHTML = [0, 1, 2].map((i) => `<b class="${have >> i & 1 ? 'y' : ''}${nu >> i & 1 ? ' nu' : ''}">★</b>`).join('');
  }
  /** a spare saves him: it leaves the top bar and flies down to where he climbs back on, so you see what it was for */
  private flySpare() {
    const src = Array.from(this.ui.hud.querySelectorAll('.pl.sp')).pop() as HTMLElement | undefined, r = this.el.getBoundingClientRect(); if (!src) return;
    const a = src.getBoundingClientRect(), e = document.createElement('i'); e.className = 'flysp'; e.innerHTML = svg('spare');
    e.style.left = `${a.left - r.left + a.width / 2}px`; e.style.top = `${a.top - r.top + a.height / 2}px`; this.el.appendChild(e);
    const p = this.scr(new THREE.Vector3(this.ax, this.ay, GZ)); void e.offsetWidth;
    e.style.left = `${p.x - r.left}px`; e.style.top = `${p.y - r.top}px`; e.classList.add('go');
    this.snd('power_go', () => this.host.audio.tone('sine', 520, 1040, 0.4, 0.14), { vol: 0.45, rate: 1.4 }); setTimeout(() => { e.classList.add('pop'); this.snd('spare', () => this.host.audio.magic()); }, 650); setTimeout(() => e.remove(), 1100);
  }
  /** he fell off or got wiped: that is one plunger gone. Any left and he climbs back on */
  private failLine: [string, string, string] | null = null; private failTm = 0;
  private lose() {
    if (RATE) { this.x = 0; this.y = -0.5 - L; this.ax = 0; this.ay = -0.5; this.th = 0; this.w = 0; this.vx = 0; this.vy = 0; this.grip = 0; this.target = HANG; this.poseK = 10; this.swing(0); this.go('hang'); return; }   // rating bugs: he just pops back on the glass
    if (this.result === 'win') { this.end(); return; }
    if (this.result === 'lose') return;   // already going: the beat before the card
    if (this.hz.rv) return;   // the spare plunger's show is on
    this.lives--; this.sy.lost = true;
    if (this.lives <= 0 && this.save.spare > 0 && this.cause !== 'boom' && this.cause !== 'crack') {   // a spare saves him, and it makes a show of it so you know you fell and what it cost (Luke 2026-12-23)
      this.hz.revive(FAIL_TITLE[this.cause] ?? 'LET GO!', svg('spare')); this.save.spare--; this.save.spSeen = this.save.spare; this.lives = 1; store(this.save); this.ui.say.classList.remove('on'); return;
    }
    if (this.lives <= 0) {   // the glass goes quiet, somebody in the car says the obvious thing, then the card (Luke: "Should we stop the car?")
      // SELL THE FAILURE (Luke 2026-12-12): one card that plays in order: the big title slams in with the instant replay, a beat, the family's line, Dad's answer, then what got you and the try again
      this.result = 'lose'; store(this.save); this.failLine = next('a.' + (this.cause || 'grip'), AFTER[this.cause] ?? AFTER.grip);
      this.ui.warn.classList.remove('on'); this.ui.say.classList.remove('on'); this.ui.car.classList.remove('on'); this.fev = 0; this.el.classList.remove('fever');
      this.mu.sting('lose', 1.0); this.snd('lose', () => { this.host.audio.tone('sawtooth', 300, 70, 0.7, 0.12); this.host.audio.tone('square', 196, 196, 0.16, 0.06, 0.05); this.host.audio.tone('square', 185, 185, 0.16, 0.06, 0.22); this.host.audio.tone('square', 174, 160, 0.5, 0.06, 0.39); });   // the wah-wah
      const lv = this.lv; this.failTm = window.setTimeout(() => { if (this.active && this.result === 'lose' && this.lv === lv && this.phase !== 'over') this.end(); }, 250); return;
    }
    this.rejoin();
  }
  /** back on the glass after a fall (the spare plunger's beam has just hit) */
  private rejoin(lifted = false) {
    if (LEVELS[this.lv].hail && !this.hl.fin) { this.hailClear(); this.hl.phase = 'calm'; this.hl.t = 0; this.hl.gap = Math.max(this.hl.gap, 2.6); }   // a breath before the next ice
    this.blind = false; this.chain = 0; this.setChain(); this.next = null; this.ui.warn.classList.remove('on');
    if (this.dad) { this.dad.eyeShut = null; this.dad.nodes.Head?.scale.setScalar(1); }
    let n = this.bugs(); for (const k of this.things) if (k.kind === 'small' && k.pop === undefined && n > 5) { k.pop = 0; n--; }
    this.hold.rotation.set(0, 0, 0); this.x = 0; this.y = lifted ? 0.5 - L - 0.7 : -this.gh - 1; this.z = 0; this.vx = 0; this.vy = 0; this.phase = 'fall';
    if (this.wp.phase !== 'rest') { this.wp.phase = 'rest'; this.wp.dir = -this.wp.dir; } this.wp.back = false; this.wp.next = this.time + 5; this.sw.phase = 'rest'; this.sw.next = Math.max(this.sw.next, this.time + 7);
    this.gripMax = GRIP * 1.6; this.jumpTo(0, 0.5, lifted ? 0.16 : 0.45);   // the spare's light has already lifted him: he is slammed on from right there
    this.beat('back');
    this.ui.score.style.opacity = '1'; this.hudDraw();
  }
  /** the road trip as a real map: a road winding from home to Grandma's, a pin per stop, the family car where you are */
  showMap(from = -1) {
    this.paused = false; this.ui.pz?.classList.remove('on'); this.el?.classList.remove('pzon');
    this.reset(); this.onMap = true; this.ui.ready.classList.add('hide'); this.ui.hint.classList.add('hide'); this.ui.over.classList.remove('on', 'win'); this.ui.cele.classList.remove('on');
    const s = this.save, tot = s.stars.reduce((a, b) => a + (b || 0), 0), all = /[?&]all\b/.test(location.search), starsOk = (i: number) => (s.clean ?? []).includes(i - 1), open = (i: number) => i < LEVELS.length && (i === 0 || all || s.beaten.includes(i) || (s.beaten.includes(i - 1) && starsOk(i)));   // the next stop opens on a CLEAN SWEEP of this one (Luke 2026-12-13; was a star count)   // in order, one stop after the other
    const names = [...LEVELS.map((v) => v.name), ...LATER], N = names.length, W = 360, H = 640;
    const P: [number, number][] = ONELOOK ? [[97, 548], [180, 430], [238, 345], [128, 268], [250, 222], [300, 180], [228, 160], [150, 160], [168, 128], [223, 122]] : [[97, 548], [180, 444], [240, 344], [128, 268], [245, 232], [295, 208], [223, 189], [151, 173], [166, 144], [211, 128]];   // on the painted map (plunge/ui/map.webp): suburb, town, wheat, the pines under the cloud, then up into the mountains to Grandma's
    // a smooth road through the pins (Catmull-Rom as curves)
    let d = `M${P[0][0] + 6},${P[0][1] + 62} L${P[0][0]},${P[0][1]}`;
    for (let i = 0; i < N - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(N - 1, i + 2)]; d += ` C${p1[0] + (p2[0] - p0[0]) / 5},${p1[1] + (p2[1] - p0[1]) / 5} ${p2[0] - (p3[0] - p1[0]) / 5},${p2[1] - (p3[1] - p1[1]) / 5} ${p2[0]},${p2[1]}`; }
    const veil = (P[LEVELS.length][1] + P[LEVELS.length - 1][1]) / 2;   // past here the trip is still to come: the map fades
    const deco = `<defs><linearGradient id="mpv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4ecd6" stop-opacity=".62"/><stop offset=".8" stop-color="#f4ecd6" stop-opacity=".5"/><stop offset="1" stop-color="#f4ecd6" stop-opacity="0"/></linearGradient></defs><image href="plunge/ui/${ONELOOK ? 'map-one' : 'map'}.webp" width="${W}" height="${H}" preserveAspectRatio="none"/>`;
    let pins = '';
    names.forEach((nm, i) => {
      const [x, y] = P[i], lv = LEVELS[i], ok = s.beaten.includes(i), op = open(i), soon = i >= LEVELS.length, st = s.stars[i] || 0, left = x > W / 2 || i === 3;   // the hailstorm's label goes left: the tunnel's sits on its right
      const gated = !soon && !op && s.beaten.includes(i - 1);
      const sub = soon ? '' : ok ? `<span class="sr">${'★'.repeat(st)}<i>${'★'.repeat(3 - st)}</i></span>` : op ? '<span class="gob">GO ▸</span>' : gated ? `<span class="need">NEEDS A CLEAN SWEEP</span>` : '';
      pins += `<${op ? 'button' : 'div'} class="pin ${soon ? (i === N - 1 ? 'soon end' : 'soon') : ok ? 'ok' : op ? 'go' : 'no'}${left ? ' l' : ''}" data-i="${i}" style="left:${x / W * 100}%;top:${y / H * 100}%"><em>${soon ? '' : op ? i + 1 : svg('lock')}</em><span><b>${nm}</b>${sub ? `<small>${sub}</small>` : ''}</span></${op ? 'button' : 'div'}>`;
    });
    // clouds over the stops not reached yet (the Angry Birds way: what is ahead stays a mystery). The pins stay on top so a tap still says why
    { let cl = ''; const C: [number, number, number][] = [[-34, -6, 1], [30, 10, 0.85], [-6, 22, 0.75], [38, -22, 0.7]];
      for (let i = 1; i < LEVELS.length; i++) if (!open(i)) C.forEach(([dx, dy, k], j) => { const x = P[i][0] + dx, y = P[i][1] + dy; cl += `<i class="cld" style="left:${x / W * 100}%;top:${y / H * 100}%;--k:${k};animation-delay:${-(i * 1.7 + j * 2.3).toFixed(1)}s"></i>`; });
      pins = cl + pins; }
    if (LATER.length) pins += `<div class="more" style="top:6.4%">MORE STOPS COMING</div>`;
    let at = LEVELS.findIndex((_, i) => open(i) && !s.beaten.includes(i)); if (at < 0) at = s.beaten.length ? Math.max(...s.beaten) : 0;   // the car waits at the next stop to play
    const jf = (s.bugs % 100) / 100;
    const h = `<div class="mh"><h2>THE ROAD TRIP</h2><div class="ms"><span class="sb">${svg('star')}<b>${tot}</b></span>`
      + (s.bugs || s.beaten.length ? `<span class="mj">${jarSvg(jf)}<b>${s.bugs % 100}<i>/100</i></b><u>▸</u>${svg('spare')}</span>` : '')
      + (s.spare ? `<span class="sp">${svg('spare')}<b>×${s.spare}</b></span>` : '') + (s.tools.includes('SQUEEGEE') ? `<span class="tl">${this.ic('sq')}</span>` : '') + this.dayBadge() + this.gbxHtml() + `<span class="mm${this.mu.level > 0 ? '' : ' no'}">♪</span><span class="q">?</span></div></div>`
      + `<div class="mb"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${deco}<path d="${d}" fill="none" stroke="#2a2118" stroke-opacity=".28" stroke-width="19" stroke-linecap="round" transform="translate(0,3)"/><path d="${d}" fill="none" stroke="#f6ecd2" stroke-width="16" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#4d4f5a" stroke-width="12" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#6b6e7a" stroke-width="12" stroke-linecap="round" stroke-dasharray="1 7" opacity=".35"/><path class="rd" d="${d}" fill="none" stroke="#ffd23c" stroke-width="2" stroke-dasharray="7 8"/>${LATER.length ? `<rect width="${W}" height="${veil + 22}" fill="url(#mpv)"/>` : ''}</svg>${pins}<div class="auto"><b></b></div>${DADBOB ? whoButton() : ''}</div>`;
    this.ui.map.innerHTML = h; this.ui.map.classList.add('on'); this.ui.quit.style.display = 'none'; this.paintIcons();
    this.mapAt = at; void this.loadStop(at); this.goShow(true, s.beaten.includes(at) ? 'redo' : 'play', at);
    // the car: parked at the stop you are on, or driving there from the one you just made
    const car = this.ui.map.querySelector('.auto') as HTMLElement, path = this.ui.map.querySelector('path.rd') as SVGPathElement, Lp = path.getTotalLength();
    const lenAt = (i: number) => { let best = 0, bd = 1e9; for (let l = 0; l <= Lp; l += 2) { const q = path.getPointAtLength(l), dd = (q.x - P[i][0]) ** 2 + (q.y - P[i][1]) ** 2; if (dd < bd) { bd = dd; best = l; } } return best; };
    const put = (l: number) => { const q = path.getPointAtLength(l), q2 = path.getPointAtLength(Math.min(Lp, l + 3)); car.style.left = `${q.x / W * 100}%`; car.style.top = `${q.y / H * 100}%`; car.style.setProperty('--r', `${Math.atan2(q2.y - q.y, q2.x - q.x) * 180 / Math.PI + 90}deg`); };
    const l1 = lenAt(at);
    if (from >= 0 && from !== at) { const l0 = lenAt(from), t0 = performance.now(), go = (now: number) => { const u = Math.min(1, (now - t0) / 1600), e = u * u * (3 - 2 * u); put(l0 + (l1 - l0) * e); if (u < 1 && this.onMap) requestAnimationFrame(go); else car.classList.add('park'); }; put(l0); setTimeout(() => requestAnimationFrame(go), 350); this.host.audio.tone('square', 220, 330, 0.25, 0.05, 0.35); }
    else { put(l1); car.classList.add('park'); }
    car.style.setProperty('--ox', '0px');   // it stays on the pin it drove to (Luke 2026-12-12: the hop to the side looked bad)
    const mb = this.ui.map.querySelector('.mb') as HTMLElement; setTimeout(() => { const r = mb.getBoundingClientRect(), y = r.top + r.height * P[at][1] / H; this.ui.map.scrollTop += y - window.innerHeight * 0.55; }, 30);
  }
  /** the map's Daily Drive badge: today's streak, or what making a stop today drops in the jar (only once you have made a stop) */
  private dayBadge() {
    if (!DAILY || !this.save.beaten.length) return ''; const d = dayNow(this.save);
    return d.done ? `<span class="dy">DAY ${d.n}<small>DONE ✓</small></span>` : `<span class="dy">${d.n > 1 ? `DAY ${d.n}` : 'DAILY'}<small>+${dayGift(d.n)} TODAY</small></span>`;
  }
  startLevel(i: number) { this.paused = false; this.ui.pz?.classList.remove('on'); this.el?.classList.remove('pzon'); this.lv = Math.max(0, Math.min(LEVELS.length - 1, i)); this.reset(); }
  private rt = { i: 0, k: undefined as Thing | undefined, t: 0, beat: 0, busy: false, gone: 0, sc: {} as Record<string, number>, el: undefined as HTMLElement | undefined, sum: false };
  private rateName(k: string) { const [b, n] = k.split(':'); return (NAMES[b]?.name ?? b) + (SAC_LOOKS[+n] ? `, ${SAC_LOOKS[+n].name} sac` : ''); }
  private rateLoad() { try { const o = JSON.parse(localStorage.getItem(RATE_KEY) || '{}'); this.rt.sc = o.sc ?? {}; this.rt.i = Math.min(RATE_LIST.length, o.i ?? 0); } catch { /* blocked */ } }
  private rateSave() { try { localStorage.setItem(RATE_KEY, JSON.stringify({ i: this.rt.i, sc: this.rt.sc })); } catch { /* blocked */ } }
  /** the bar along the bottom: which bug, 1-10, back / again */
  private rateBar() {
    const r = this.rt;
    if (!r.el) {
      this.rateLoad();
      const st = document.createElement('style'); st.textContent = `
.rtb{position:fixed;left:0;right:0;bottom:0;z-index:60;padding:10px 10px calc(10px + env(safe-area-inset-bottom));background:rgba(255,248,232,.96);border-top:3px solid #2a2340;font:700 15px system-ui,sans-serif;color:#2a2340;touch-action:none}
.rtb .h{display:flex;align-items:baseline;gap:8px;margin:0 2px 8px}.rtb .h b{font-size:20px}.rtb .h i{font-style:normal;opacity:.55;font-size:13px}.rtb .h span{margin-left:auto;opacity:.7}
.rtb .n{display:grid;grid-template-columns:repeat(10,1fr);gap:4px}.rtb button{font:800 18px system-ui,sans-serif;min-height:46px;border-radius:10px;border:2px solid #2a2340;background:#fff;color:#2a2340;padding:0}
.rtb .n button.on{background:#ffd23c}.rtb .x{display:flex;gap:6px;margin-top:6px}.rtb .x button{flex:1;font-size:15px;min-height:40px}
.rtb.sum{top:0;overflow:auto}.rtb.sum ol{margin:6px 0 10px;padding-left:6px;list-style:none;font-weight:600;line-height:1.5}.rtb.sum textarea{width:100%;height:90px;font:12px monospace}.rtb .go{background:#3fbf5a;color:#fff;font-size:18px}`;
      document.head.appendChild(st);
      r.el = document.createElement('div'); r.el.className = 'rtb'; this.el.appendChild(r.el);
      for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchend', 'mousedown']) r.el.addEventListener(ev, (e) => e.stopPropagation());
      r.el.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (!b) return; this.host.audio.unlock(); this.rateTap(b.dataset.a ?? ''); });
    }
    const el = r.el;
    if (r.i >= RATE_LIST.length) {
      el.classList.add('sum');
      const rows = RATE_LIST.map((k) => [k, r.sc[k] ?? 0] as [string, number]).sort((a, b) => b[1] - a[1]);
      const txt = 'BUG RATINGS (1-10)\n' + rows.map(([k, v]) => `${v || '-'}  ${NAMES[k]?.name ?? k} (${k})`).join('\n');
      el.innerHTML = `<div class="h"><b>All rated!</b><span>${RATE_LIST.length} bugs</span></div><button class="go" data-a="copy" style="width:100%">Copy my scores for Claude</button><div style="margin:6px 2px;font-weight:600;opacity:.7">Then paste them in the chat with Claude.</div><ol>${rows.map(([k, v]) => `<li>${v || '-'} &nbsp; ${this.rateName(k)}</li>`).join('')}</ol><textarea readonly>${txt}</textarea><div class="x"><button data-a="back">Back one</button><button data-a="restart">Start over</button></div>`;
      return;
    }
    el.classList.remove('sum');
    const key = RATE_LIST[r.i], now = r.sc[key] ?? 0;
    el.innerHTML = `<div class="h"><b>${this.rateName(key)}</b><i>${key}</i><span>${r.i + 1} of ${RATE_LIST.length}</span></div><div class="n">${Array.from({ length: 10 }, (_, j) => `<button data-a="${j + 1}" class="${now === j + 1 ? 'on' : ''}">${j + 1}</button>`).join('')}</div><div class="x"><button data-a="back">◀ Back</button><button data-a="again">↻ Again</button><button data-a="skip">Skip ▶</button><button data-a="list">Scores</button></div>`;
  }
  private rateTap(a: string) {
    const r = this.rt;
    if (a === 'copy') { const ta = r.el?.querySelector('textarea') as HTMLTextAreaElement | null; const t = ta?.value ?? ''; void navigator.clipboard?.writeText(t).catch(() => { ta?.select(); document.execCommand('copy'); }); const b = r.el?.querySelector('.go'); if (b) b.textContent = 'Copied! Paste it to Claude'; return; }
    if (a === 'list') { r.i = RATE_LIST.length; this.rateClear(); this.rateSave(); this.rateBar(); return; }
    if (a === 'restart') { r.i = 0; this.rateClear(); this.rateSave(); this.rateBar(); return; }
    if (a === 'again') { this.rateClear(); return; }
    if (a === 'back') { r.i = Math.max(0, r.i - 1); this.rateClear(); this.rateSave(); this.rateBar(); return; }
    if (a === 'skip') { r.i++; this.rateClear(); this.rateSave(); this.rateBar(); return; }
    const n = +a; if (!(n >= 1 && n <= 10)) return;
    r.sc[RATE_LIST[r.i]] = n; this.host.vibrate(15); this.snd('click', () => this.host.audio.click());
    r.i++; this.rateClear(); this.rateSave(); setTimeout(() => this.rateBar(), 120);
    if (r.el) for (const b of Array.from(r.el.querySelectorAll('.n button'))) b.classList.toggle('on', (b as HTMLElement).dataset.a === a);
  }
  /** the bug on the glass goes (the next one, or the same one again, comes in) */
  private rateClear() { const k = this.rt.k; this.rt.k = undefined; this.rt.gone = 0; if (k && this.things.includes(k) && k.pop === undefined) k.pop = 0; for (const t of this.things) if (t.kind === 'tox') t.pop = 0; }
  private rateStep(dt: number) {
    const r = this.rt; this.got = 0;
    if (r.busy || r.i >= RATE_LIST.length) return;
    if (!r.k) {
      r.gone += dt; if (r.gone < 0.9) return;
      r.busy = true; const key = RATE_LIST[r.i], base = key.split(':')[0];
      void this.loadKind(base).then(() => { r.busy = false; if (r.k || RATE_LIST[r.i] !== key) return; SAC_NOW = +key.split(':')[1] || 0; r.k = this.addBug(false, false, undefined, { ci: CRIT.indexOf(base), sc: 1, at: { x: 0, y: 1.6 } }); SAC_NOW = 0; r.t = 0; r.beat = 0; r.gone = 0; }, () => { r.busy = false; });
      return;
    }
    const k = r.k;
    if (!this.things.includes(k)) { r.k = undefined; r.gone = -0.6; return; }   // plunged (by Dad or by Luke): it comes back for another look
    if (k.pop !== undefined || (k.fly && k.born < k.fly)) return;
    r.t += dt;
    while (r.beat < RATE_BEATS.length && r.t >= RATE_BEATS[r.beat][0]) {
      const b = RATE_BEATS[r.beat++][1];
      if (b === 'near') { if (this.phase === 'hang') this.jumpTo(k.x + (k.x > 0 ? -1.6 : 1.6), k.y - 0.2); }
      else if (b === 'plunge') { if (this.phase === 'hang') this.jumpTo(k.x, k.y); }
      else { this.feel(k, b as Mood, 1.6, this.x, this.y); if (b === 'laugh') this.emote(k, 'HA!'); if (b === 'mad') this.emote(k, '#@!'); }
    }
  }
  private spawnStep(dt: number) {
    if (this.stopT > 0) { this.stopT -= dt; if (this.stopT <= 0) this.ui.stop.classList.remove('on'); }
    if (this.pend) { const q = this.pend; if (!this.things.includes(q.k) || (q.key === 'red' && q.k.born > (q.k.fly || 0) - 0.3)) this.pend = null; else if (this.teach(q.key, q.k.x, q.k.y + (q.key === 'red' ? 0.5 : 0))) this.pend = null; }
    if (SKB || SKC) return;
    if (RATE) { this.rateStep(dt); return; }
    if (!this.stopIn[this.lv] && this.time < 6) return;   // the stop's bugs are still coming down the wire: hold the first ones (6 s at most) so none come on as a stand-in
    if (LEVELS[this.lv].story) { this.storySpawn(dt); return; }
    const v = LEVELS[this.lv], cap = v.need - (v.boss?.hp ?? 0), d = Math.min(1, this.got / cap);
    if (v.boss && this.sy.bossPh === 'none' && this.got >= cap) this.bossStart();
    if (this.wv.on && this.wvHold(dt)) return;
    this.spawnT -= dt * this.fevK(); if (this.spawnT > 0) return;
    this.spawnT = THREE.MathUtils.lerp(v.sp[0], v.sp[1], d) * (0.8 + Math.random() * 0.4) * (this.wv.on && this.sy.bossPh === 'none' ? (this.wv.st === 'swarm' ? WV_SP[this.wv.i] / (v.soft ? 0.8 : 1) : WV_FLOW) : 1);
    if (this.sy.bossPh !== 'none') { this.spawnT = 2.4; if (this.puffCan(v, true)) { this.addPuff(); return; } if (this.bugs() < 3) this.addBug(false, false, undefined, { aim: !SKM && Math.random() < 0.3 }); return; }
    if (this.puffCan(v)) { this.addPuff(); return; }
    if (v.gold && this.sy.goldOut < 1 && this.got >= cap * [0.42, 0.42, 0.72][this.sy.goldOut] && !this.things.some((k) => k.gold)) { this.addGold(); return; }
    if (v.dark && this.dk.black && !this.things.some((k) => k.gold)) { this.addGold(); return; }
    if (this.lv >= FIRST.shiny && !this.sy.shOut && this.got >= cap * 0.3 && this.crit[SHINY[(this.lv - 1) % 4]]?.calm) { this.addShiny(false); return; }
    if (this.lv >= FIRST.rainbow && !this.sy.rbOut && this.got >= cap * 0.58 && this.crit[RAINBOW_CI]?.calm && !this.things.some((k) => k.gold)) { this.addShiny(true); return; }   // the blackout: golden bugs light the way out
    if (this.cupCan(v)) { this.addCup(); return; }
    if ((v.tool || (v.tox ?? 0) > 0) && this.lv >= FIRST.sq && !SKM && !this.toolOut && !this.sqHave && this.got >= 7 && this.puOk()) { this.addSpecial('tool'); return; }   // the squeegee: once a stop wherever there are splats (Luke 2026-12-14)
    if (SECRETS && v.secret && !this.signOut && !this.save.secrets.includes(v.secret) && this.got >= 13) { this.addSpecial('sign'); return; }
    let nt = 0; for (const k of this.things) if (k.kind === 'tox') nt++;
    const cnt = (sp: string) => this.things.filter((k) => k.sp === sp).length, r = Math.random();
    if (this.jackOn() && this.crit[JACK_CI]?.calm && !this.things.some((k) => k.gait === 'jack' && k.pop === undefined) && this.time > this.jackNext && r < 0.4) { this.jackNext = MOVE ? this.time + 8 : Infinity; this.addBug(false, false, undefined, { ci: JACK_CI }); }   // Bert is a special: once a stop in the normal game (Luke's rule), ?move keeps him coming
    else if (PORC && (PORC_FORCE || this.lv >= PORC_LV) && this.crit[PORC_CI]?.calm && !this.things.some((k) => k.qf !== undefined && k.pop === undefined) && this.time > this.porcNext && r < 0.35) { this.porcNext = Infinity; this.addBug(false, false, undefined, { ci: PORC_CI }); }   // once a stop (Luke: a special one can't keep coming back)
    else if (v.frog && !cnt('frog') && this.got >= 5 && r < 0.3) this.addBug(false, false, 'frog');
    else if (v.spider && !cnt('spider') && this.time > 5 && r < v.spider) this.addBug(false, false, 'spider');
    else if (v.bee && cnt('bee') < 2 && this.time > 5 && Math.random() < v.bee) this.addBug(false, false, 'bee');
    else this.addBug(false, false, undefined, { aim: this.time > 4 && Math.random() < (v.aim ?? 0.35) });
    this.goalText();
    if (this.bugs() >= MAXB && (this.phase === 'hang' || this.phase === 'jump')) {
      // the whole windshield is bugs
      this.blind = true; this.snd('oof', () => this.host.audio.oof()); this.sx.play('fall', { at: 0.05 }); this.cause = 'blind'; this.next = null;
      this.vx = 0; this.vy = 2; this.target = FLY; this.poseK = 10; this.go('fall');
    }
  }
  // ---- the road and what stands beside it
  /** our own street for the driveway level: houses, mailboxes, bins, fences */
  private skyC: THREE.Color | null = null;
  /** the studio-look world for a stop (roadart.ts) loads the first time the stop comes up, and takes over from the plain one when it is in */
  private loadArt(w: number) {
    if (w === TUN_W) return Promise.resolve();   // the tunnel is built in code
    return this.artP[w] ??= loadStreet(this.host.renderer, GY, w).then((a) => { this.arts[w] = a; a.group.visible = false; a.sky.visible = false; this.world.add(a.group); this.bg.add(a.sky); a.groundT.repeat.set(700 / a.gu, 700 / a.gu); if (this.wld === w) this.setWorld(w, true); }).catch((e) => { console.warn('world art', w, e); });
  }
  private setWorld(w: number, again = false) {
    w = Math.min(w, WORLDS.length - 1); if (w === this.wld && !again && (this.props.length || this.artOn)) return; this.wld = w; const W = WORLDS[w];
    void this.loadArt(w);
    const art = this.arts[w] ?? null; if (this.art && this.art !== art) { this.art.group.visible = false; this.art.sky.visible = false; this.art.sleep(); } this.art = art; this.artOn = !!art;
    if (art) { art.group.visible = true; art.sky.visible = true; } this.oldRoad.visible = !art; this.hills.visible = !art;
    for (const o of this.props) this.world.remove(o); this.props = [];
    if (!art) for (let i = 0; i < 16; i++) { const o = w === 0 ? this.makeStreet(i) : w === 1 ? this.makeTown(i) : w === 2 ? this.makeFarm(i) : this.makeProp(i, true); o.position.z = -15 - i * 15; this.world.add(o); this.props.push(o); }
    { const gm = this.ground.material as THREE.MeshStandardMaterial; gm.map = art ? art.groundT : null; gm.color.set(art ? 0xffffff : W.gnd); gm.needsUpdate = true; } this.roadM.color.set(W.road);
    this.bg.background = art ? (this.skyC ??= new THREE.Color()).set(art.bgc) : this.skies[w] || (this.skies[w] = skyTex(w));
    const f = this.scene.fog as THREE.Fog, fg = art ? art.fog : W.fog; f.color.set(fg[0]); f.near = fg[1]; f.far = fg[2];
    if (this.soft) { const u = (this.soft.quad.material as THREE.ShaderMaterial).uniforms; this.soft.on = !!art && !/[?&]sharp\b/.test(location.search); if (art) { (u.haze.value as THREE.Color).set(art.veil[0]).convertLinearToSRGB(); u.amt.value = art.veil[1]; u.blur.value = CRISP || art.sharp ? 0 : art.soft?.[0] ?? SOFT[0]; u.sat.value = art.soft?.[1] ?? SOFT[1]; } }
    this.hemi.color.set(BUG_LIGHT.hemi[0]); this.hemi.groundColor.set(BUG_LIGHT.hemi[1]); this.hemi.intensity = BUG_LIGHT.hemi[2]; this.keyL.color.set(BUG_LIGHT.key[0]); this.keyL.intensity = BUG_LIGHT.key[1];   // the bugs (and Dad) get the same bright white light on every stop so they pop (Luke 2026-12-13); the world behind keeps its own
    this.bgHemi.color.set(W.hemi[0]); this.bgHemi.groundColor.set(W.hemi[1]); this.bgHemi.intensity = W.hemi[2]; this.bgKey.color.set(W.key[0]); this.bgKey.intensity = W.key[1]; this.bgKey.position.set(-4, 8, 10);
    if (art) { this.bgKey.position.set(art.key[2], art.key[3], art.key[4]); this.bgKey.color.set(art.key[0]); this.bgKey.intensity = art.key[1]; this.bgHemi.color.set(art.hemi[0]); this.bgHemi.groundColor.set(art.hemi[1]); this.bgHemi.intensity = art.hemi[2]; }   // morning sun from the left, the way the painted shadows fall
    { // toy town: real sun shadows from the houses, trees and curbs onto the street (Luke 2026-12-15: "the shadows really make it pop")
      const on = TT && w === 0 && !!art, r = this.host.renderer, k = this.bgKey; r.shadowMap.enabled = on; r.shadowMap.type = THREE.PCFSoftShadowMap; k.castShadow = on;
      if (on) { const d = k.position.clone().normalize(); k.target.position.set(0, GY, -70); k.position.copy(k.target.position).addScaledVector(d, 160); k.shadow.mapSize.set(2048, 2048); k.shadow.bias = -0.0006; k.shadow.normalBias = 0.04; k.shadow.radius = 3;
        const c = k.shadow.camera; c.left = -120; c.right = 120; c.top = 120; c.bottom = -120; c.near = 10; c.far = 360; c.updateProjectionMatrix(); k.target.updateMatrixWorld(); }
    }
    { const c = [0xffffff, /[?&]gas=city\b/.test(location.search) ? 0xffc7a2 : 0xffffff, 0xffffff, 0x8794a6][w]; (this.dash.material as THREE.MeshBasicMaterial).color.set(c); if (this.hood) (this.hood.material as THREE.MeshBasicMaterial).color.set(c); if (this.dog) (this.dog.material as THREE.MeshBasicMaterial).color.set(c); }   // the car's nose takes the light of the place
    { const k = RIMS[w]; RIM.c.value.set(k[0]).multiplyScalar(k[1]); RIM.d.value.set(k[2], 0.75, -0.15).normalize(); }
    if (ONELOOK && art?.sharp) { RIM.d.value.set(0.6, 0.75, -0.15).normalize(); this.keyL.position.set(5, 8, 10); } else this.keyL.position.set(-4, 8, 10);   // ONE LOOK: the painted sun hangs top right, so the toys on the glass are lit from there too
    if (!this.hillT[w]) { this.hillT[w] = hillsTex(w); this.hillT[w].repeat.set(3, 1); } this.hillsM.map = this.hillT[w]; this.hillsM.needsUpdate = true;
    if (this.bolt) this.bolt.visible = false;
    this.tunnel(w === TUN_W);
  }
  /** a big roadside board with a few words on it */
  private board(lines: string[], bg: string, fg: string, w = 8, h = 4) {
    const g = new THREE.Group();
    for (const x of [-w * 0.32, w * 0.32]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.4, 6), mat(0x6a5a4a, 0.7)); t.position.set(x, 2.2, -0.1); g.add(t); }
    const b = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, h + 0.3, 0.16), mat(0x3a3f46, 0.7)); b.position.y = 4.2 + h / 2; g.add(b);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(256, 128, (c) => { c.fillStyle = bg; c.fillRect(0, 0, 256, 128); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; const big = lines.length === 1 ? 54 : 34; lines.forEach((l, j) => { c.font = `900 ${j ? Math.round(big * 0.72) : big}px sans-serif`; let fw = c.measureText(l).width; if (fw > 236) c.font = `900 ${Math.floor((j ? big * 0.72 : big) * 236 / fw)}px sans-serif`; c.fillText(l, 128, lines.length === 1 ? 66 : 42 + j * 46); }); }), toneMapped: false }));
    f.position.set(0, 4.2 + h / 2, 0.1); g.add(f); return g;
  }
  /** stop 2, the edge of town at sunset: shops with their lights on, street lamps, billboards */
  private makeTown(i: number) {
    const kind = ['shop', 'lamp', 'bill', 'shop', 'pole', 'shop', 'lamp', 'bill'][i % 8], side = ((i % 2) ^ ((i >> 3) & 1)) ? 1 : -1; let g = new THREE.Group();
    const box = (w: number, h: number, d: number, c: number, x: number, y: number, z: number, r = 0.85) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, r)); m.position.set(x, y, z); g.add(m); return m; };
    const glow = (w: number, h: number, x: number, y: number, z: number, c = 0xffe9a0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); m.position.set(x, y, z); g.add(m); };
    let x = side < 0 ? -16 : 8;
    if (kind === 'shop') {
      const wall = [0xd9a074, 0x9fb8c4, 0xe0c890, 0xc88a7a, 0xb0a8c8][i % 5], aw = [0xc8352f, 0x2f7a6a, 0xe0902a, 0x3a5a9a][i % 4];
      box(11, 5.2, 7, wall, 0, 2.6, 0); box(11.4, 0.5, 7.4, 0x5a4a44, 0, 5.4, 0);
      const a = box(8, 0.16, 2, aw, 0, 3.5, 4.2, 0.6); a.rotation.x = 0.35;
      glow(5.6, 2.2, -1.6, 1.7, 3.52); box(1.3, 2.5, 0.1, 0x4a3a34, 3.4, 1.25, 3.52); glow(0.8, 0.9, 3.4, 1.8, 3.58);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6), new THREE.MeshBasicMaterial({ map: canvasTex(256, 64, (c) => { c.fillStyle = '#1c1830'; c.fillRect(0, 0, 256, 64); c.fillStyle = ['#ff6a8a', '#7af0d0', '#ffd23c', '#ff9a4a', '#9ad0ff'][i % 5]; c.font = '900 44px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(['DINER', 'BAIT', 'TIRES', 'VIDEO', 'DONUTS', 'MOTEL'][i % 6], 128, 34); }), toneMapped: false })); sg.position.set(0, 6.5, 3.4); g.add(sg); box(6.8, 2, 0.2, 0x1c1830, 0, 6.5, 3.25);
      g.scale.setScalar(1.25); x = side < 0 ? -31 - (i * 7 % 5) : 22 + (i * 5 % 5);
    } else if (kind === 'lamp') {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 8, 6), mat(0x4a4f58, 0.5)); p.position.y = 4; g.add(p);
      box(2.4, 0.14, 0.14, 0x4a4f58, -side * 1.2, 7.9, 0); const h = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff2b0, toneMapped: false })); h.position.set(-side * 2.3, 7.7, 0); g.add(h);
      const hl = new THREE.Mesh(new THREE.CircleGeometry(1.5, 20), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false })); hl.position.copy(h.position); g.add(hl);
      g.scale.setScalar(1.4); x = side < 0 ? -15.6 : 7.6;
    } else if (kind === 'bill') {
      const T: [string[], string, string][] = [[['WORLD’S BIGGEST FORK', 'NEXT EXIT'], '#f4ead0', '#b0302a'], [['LAST GAS', 'WE MEAN IT'], '#ffd23c', '#14122a'], [['YOU ARE', 'NOT THERE YET'], '#fbf8f0', '#14122a']];
      const b = T[(i >> 1) % T.length]; g = this.board(b[0], b[1], b[2]); g.rotation.y = -0.3 * side; g.scale.setScalar(1.5); x = side < 0 ? -24 : 15.5;
    } else {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 9, 6), mat(0x5a4636)); t.position.y = 4.5; g.add(t); box(2.6, 0.18, 0.18, 0x5a4636, 0, 8.2, 0);
      g.scale.setScalar(1.5); x = side < 0 ? -18 : 9.5;
    }
    g.userData.side = side; g.position.set(x, GY, 0); return g;
  }
  /** stop 3, the highway through wheat country: barns, silos, bales, cows, wind turbines */
  private makeFarm(i: number) {
    const kind = ['barn', 'bales', 'turbine', 'cow', 'bill', 'silo', 'fence', 'cow'][i % 8], side = ((i % 2) ^ ((i >> 3) & 1)) ? 1 : -1; let g = new THREE.Group();
    const box = (w: number, h: number, d: number, c: number, x: number, y: number, z: number, r = 0.85) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, r)); m.position.set(x, y, z); g.add(m); return m; };
    let x = side < 0 ? -18 : 10;
    if (kind === 'barn') {
      box(10, 5, 8, 0xb0302a, 0, 2.5, 0); const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 5.9, 3.4, 4, 1), mat(0x4a4f58, 0.8)); roof.rotation.y = Math.PI / 4; roof.scale.z = 1; roof.position.y = 6.7; g.add(roof);
      box(3.2, 3.4, 0.12, 0xfbf8f0, 0, 1.7, 4.02); box(2.8, 3, 0.14, 0xb0302a, 0, 1.7, 4.03); const a = box(0.22, 4.1, 0.16, 0xfbf8f0, 0, 1.7, 4.06); a.rotation.z = 0.75; const b = box(0.22, 4.1, 0.16, 0xfbf8f0, 0, 1.7, 4.06); b.rotation.z = -0.75;
      const si = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 8.5, 14), mat(0xd9dde0, 0.5)); si.position.set(-side * 7.4, 4.25, -1); g.add(si); const dm = new THREE.Mesh(new THREE.SphereGeometry(1.7, 14, 8, 0, 6.3, 0, 1.57), mat(0xb8bec4, 0.4)); dm.position.set(-side * 7.4, 8.5, -1); g.add(dm);
      g.scale.setScalar(1.3); x = side < 0 ? -36 - (i * 7 % 6) : 27 + (i * 5 % 6);
    } else if (kind === 'silo') {
      for (let j = 0; j < 3; j++) { const si = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 6 + j, 12), mat(0xcfd6da, 0.45)); si.position.set(j * 3.3, 3 + j / 2, 0); g.add(si); const c = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.2, 12), mat(0xaab2b8, 0.45)); c.position.set(j * 3.3, 6.6 + j, 0); g.add(c); }
      g.scale.setScalar(1.4); x = side < 0 ? -34 : 22;
    } else if (kind === 'bales') {
      for (let j = 0; j < 4; j++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.5, 14), mat(0xe6c45a, 1)); b.rotation.z = Math.PI / 2; b.rotation.y = j * 0.7; b.position.set((j % 2) * 3.2 + side * j * 1.6, 1, -j * 4.5); g.add(b); }
      g.scale.setScalar(1.3); x = side < 0 ? -20 - (i % 3) * 3 : 12 + (i % 3) * 3;
    } else if (kind === 'turbine') {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 17, 8), mat(0xf4f6f8, 0.5)); p.position.y = 8.5; g.add(p); box(0.8, 0.7, 1.6, 0xf4f6f8, 0, 17.1, 0.2, 0.5);
      const sp = new THREE.Group(); for (let j = 0; j < 3; j++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7, 0.1), mat(0xffffff, 0.5)); bl.geometry.translate(0, 3.5, 0); bl.rotation.z = j * 2.094; sp.add(bl); } sp.position.set(0, 17.1, 1.1); g.add(sp); g.userData.spin = sp;
      g.scale.setScalar(1.7); x = side < 0 ? -44 - (i % 3) * 6 : 34 + (i % 3) * 6;
    } else if (kind === 'cow') {
      for (let j = 0; j < 2; j++) { const ox = j * 3.4, oz = -j * 2.6, br = (i + j) % 3 === 0;
        box(2.2, 1.15, 0.95, br ? 0x8a5a3a : 0xfbf8f0, ox, 1.45, oz); box(0.75, 0.7, 0.7, br ? 0x8a5a3a : 0xfbf8f0, ox - side * 1.35, 1.75 - j * 0.8, oz); box(0.4, 0.34, 0.72, 0xf0b0a8, ox - side * 1.72, 1.6 - j * 0.8, oz);
        if (!br) { box(0.9, 0.7, 0.99, 0x1c1c22, ox + 0.3, 1.6, oz); box(0.5, 0.5, 0.99, 0x1c1c22, ox - 0.7, 1.3, oz); }
        for (const [lx, lz] of [[-0.8, -0.3], [-0.8, 0.3], [0.8, -0.3], [0.8, 0.3]]) box(0.22, 0.9, 0.22, br ? 0x6a4028 : 0xe8e4d8, ox + lx, 0.45, oz + lz); }
      g.scale.setScalar(1.35); x = side < 0 ? -19 - (i % 4) * 2.5 : 11 + (i % 4) * 2.5;
    } else if (kind === 'bill') {
      const T: [string[], string, string][] = [[['CORN MAZE', '12 MILES. GOOD LUCK'], '#f4ead0', '#2f6a3a'], [['FRESH EGGS', 'OLD EGGS TOO'], '#fbf8f0', '#b0302a'], [['HAY'], '#ffd23c', '#14122a'], [['SEE THE FORK', 'YOU PASSED IT'], '#2a2f5a', '#ffd23c']];
      const b = T[(i >> 2) % T.length]; g = this.board(b[0], b[1], b[2]); g.rotation.y = -0.3 * side; g.scale.setScalar(1.5); x = side < 0 ? -24 : 15.5;
    } else {
      for (let j = 0; j < 6; j++) box(0.22, 1.5, 0.22, 0x8a6a48, 0, 0.75, -6 + j * 2.4); box(0.1, 0.18, 12.4, 0x9a7a54, 0, 1.2, 0); box(0.1, 0.18, 12.4, 0x9a7a54, 0, 0.65, 0);
      g.scale.setScalar(1.3); x = side < 0 ? -16.5 : 8.6;
    }
    g.userData.side = side; g.position.set(x, GY, 0); return g;
  }
  private makeStreet(i: number) {
    const g = new THREE.Group(), kind = ['house', 'tree', 'mail', 'house', 'cans', 'house', 'fence', 'tree'][i % 8], side = ((i % 2) ^ ((i >> 3) & 1)) ? 1 : -1;
    const box = (w: number, h: number, d: number, c: number, x: number, y: number, z: number, r = 0.85) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, r)); m.position.set(x, y, z); g.add(m); return m; };
    let x = side < 0 ? -16 : 8;
    if (kind === 'house') {
      const wall = [0xe8d9b5, 0xb9d3e0, 0xe6b8a2, 0xcfe0b8, 0xf0e6d2, 0xd8c4e0][i % 6], roofC = [0x7a4a3a, 0x555c66, 0x8a5a44][i % 3];
      box(9, 4.6, 7, wall, 0, 2.3, 0);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(7.4, 3.2, 4), mat(roofC, 0.9)); roof.rotation.y = Math.PI / 4; roof.position.y = 6.2; g.add(roof);
      box(1.2, 2.3, 0.12, [0xc8352f, 0x2f5f8a, 0x3f7a44][i % 3], -1, 1.15, 3.52); box(1.5, 1.3, 0.12, 0xfff3b0, 2.2, 2.9, 3.52, 0.3); box(1.5, 1.3, 0.12, 0xfff3b0, -3.2, 2.9, 3.52, 0.3);
      box(4.4, 3.2, 5.5, wall, -side * 6.6, 1.6, 0.4); box(3.4, 2.4, 0.12, 0xf4f1e6, -side * 6.6, 1.25, 3.2);
      box(3.6, 0.06, 9, 0xb9b4a8, -side * 6.6, 0.04, 8);   // a driveway
      g.scale.setScalar(1.25); x = side < 0 ? -30 - (i * 7 % 5) : 21 + (i * 5 % 5);
    } else if (kind === 'tree') {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 3, 6), mat(0x6b4a32)); t.position.y = 1.5; g.add(t);
      const c = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), mat([0x5b9844, 0x6aa84a, 0xd98a3a][i % 3], 0.95)); c.position.y = 5; g.add(c);
      g.scale.setScalar(1.4); x = side < 0 ? -19 : 10.5;
    } else if (kind === 'mail') {
      box(0.2, 1.5, 0.2, 0x6b4a32, 0, 0.75, 0); box(0.55, 0.45, 1, [0x3a4a6a, 0x8a2f2f, 0x2f6a4a][i % 3], 0, 1.6, 0, 0.5); box(0.07, 0.5, 0.28, 0xe0392f, 0.32, 1.9, 0.2);
      g.scale.setScalar(1.5);
    } else if (kind === 'cans') {
      [0x3f7a44, 0x3f6fae].forEach((c, j) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.5, 1.6, 10), mat(c, 0.6)); b.position.set(j * 1.4, 0.8, 0); g.add(b); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.14, 10), mat(0x2a2f36, 0.6)); l.position.set(j * 1.4, 1.67, 0); g.add(l); });
      g.scale.setScalar(1.3); x = side < 0 ? -16.5 : 8;
    } else {
      box(0.12, 0.2, 9, 0xfbf8f0, 0, 1.0, 0); box(0.12, 0.2, 9, 0xfbf8f0, 0, 0.45, 0); for (let j = 0; j < 12; j++) box(0.1, 1.4, 0.45, 0xfbf8f0, 0.04, 0.7, -4.2 + j * 0.76);
      g.scale.setScalar(1.3); x = side < 0 ? -18 : 9.5;
    }
    g.userData.side = side; g.position.set(x, GY, 0);
    return g;
  }
  /** every stop ends somewhere: the car pulls up to it */
  private arrive() {
    if (LEVELS[this.lv].dark) { this.dk.out = 0.001; return; }   // out of the tunnel into the light: darkStep swaps the world and puts the sign up
    if (this.artOn) { const g = this.art!.arrival(); this.world.add(g); this.stopSign = g; return; }
    if (LEVELS[this.lv].story) { this.putStopSign(); return; } if (this.lv === 1) { this.putGas(); return; }
    const g = this.lv === 2 ? this.board(['REST AREA', 'CLEAN-ISH WASHROOMS'], '#2f7a4c', '#fbf8f0') : this.board(['MOTEL', 'POOL-SHAPED AREA'], '#1c1830', '#ff6a8a');
    g.rotation.y = -0.3; g.scale.setScalar(1.6); g.position.set(16, GY, -60); this.world.add(g); this.stopSign = g;
  }
  /** the end of our street: the car pulls up to it */
  private putStopSign() {
    const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 5, 6), mat(0x9aa0a6, 0.5)); p.position.y = 2.5; g.add(p);
    const f = new THREE.Mesh(new THREE.CircleGeometry(1.25, 8), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (c) => { c.fillStyle = '#d0281e'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#fff'; c.font = '700 40px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('STOP', 64, 66); }), toneMapped: false })); f.rotation.z = Math.PI / 8; f.position.set(0, 5.4, 0.1); g.add(f);
    g.scale.setScalar(1.5); g.position.set(8.4, GY, -36); this.world.add(g); this.stopSign = g;
  }
  /** the gas station rolls up on the right as stop 2 ends */
  private putGas() {
    const g = new THREE.Group(), box = (w: number, h: number, d: number, c: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, 0.7)); m.position.set(x, y, z); g.add(m); };
    box(11, 0.6, 7, 0xe0392f, 0, 5.2, 0); box(11, 0.25, 7, 0xfbf8f0, 0, 4.8, 0); for (const x of [-4.6, 4.6]) box(0.5, 4.8, 0.5, 0xd9d4c8, x, 2.4, 0);
    for (const x of [-2, 2]) { box(1, 2, 0.7, 0xfbf8f0, x, 1, 0); box(0.8, 0.5, 0.72, 0x2a2f36, x, 1.5, 0); }
    box(7, 3.6, 5, 0xf0e6d2, 0, 1.8, -8); box(2.4, 2.2, 0.1, 0x9ad0e8, 1.5, 1.6, -5.45); box(1.1, 2.3, 0.1, 0x2f5f8a, -1.8, 1.15, -5.45);
    box(0.3, 8, 0.3, 0x9aa0a6, -7, 4, 3); const f = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2), new THREE.MeshBasicMaterial({ map: canvasTex(170, 100, (c) => { c.fillStyle = '#ffd23c'; c.fillRect(0, 0, 170, 100); c.fillStyle = '#14122a'; c.font = '900 54px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GAS', 85, 40); c.font = '700 20px sans-serif'; c.fillText('JERKY · BAIT · ICE', 85, 82); }), toneMapped: false })); f.position.set(-7, 7.2, 3.2); g.add(f);
    g.scale.setScalar(1.35); g.position.set(21, GY, -78); this.world.add(g); this.stopSign = g;
  }
  private tun: THREE.Group | null = null; private tunLamps: THREE.Object3D[] = []; private tunWallT: THREE.Texture | null = null; private tunLampM: THREE.MeshBasicMaterial | null = null; private tunHalo: THREE.Mesh[] = []; private tunExit: THREE.Mesh | null = null; private tunWallM: THREE.MeshStandardMaterial | null = null; private tunPL: THREE.PointLight | null = null;
  /** the tunnel: a tiled tube around the road with a row of sodium lamps in the roof and daylight at the far end */
  tunnel(on = true) {
    if (!on) { if (this.tun) this.tun.visible = false; this.dk.on = false; this.darkCv.style.display = 'none'; return; }
    if (this.art) { this.art.group.visible = false; this.art.sky.visible = false; } this.artOn = false; this.oldRoad.visible = true; this.hills.visible = false;
    for (const o of this.props) this.world.remove(o); this.props = [];
    if (this.soft) this.soft.on = false;
    const R = 15, cx = -4, cy = GY + 4.5, LEN = 640;
    if (!this.tun) {
      const g = new THREE.Group(); this.tun = g;
      const wall = canvasTex(256, 256, (c) => {
        c.fillStyle = '#b9ae92'; c.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 32) { const o = (y / 16) % 2 ? 16 : 0; c.fillStyle = `rgba(${200 + ((x * 7 + y) % 30)},${190 + ((x + y * 3) % 26)},${160 + ((x * 3) % 20)},1)`; c.fillRect(x + o + 1, y + 1, 30, 14); }
        const gr = c.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, 'rgba(30,26,20,.75)'); gr.addColorStop(0.18, 'rgba(30,26,20,0)'); gr.addColorStop(0.82, 'rgba(30,26,20,0)'); gr.addColorStop(1, 'rgba(30,26,20,.75)'); c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(40,34,24,${0.05 + (i % 5) * 0.03})`; c.fillRect((i * 53) % 256, 0, 2 + (i % 3) * 3, 256); }
        c.fillStyle = '#e8b93a'; c.fillRect(0, 120, 256, 8);
      });
      wall.wrapS = wall.wrapT = THREE.RepeatWrapping; wall.repeat.set(1, 40); this.tunWallT = wall;
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(R, R, LEN, 48, 1, true), new THREE.MeshStandardMaterial({ map: wall, side: THREE.BackSide, roughness: 0.55, color: 0xffffff })); this.tunWallM = tube.material as THREE.MeshStandardMaterial;
      tube.rotation.x = Math.PI / 2; tube.rotation.y = Math.PI; tube.position.set(cx, cy, -LEN / 2 + 30); g.add(tube);
      const lm = new THREE.MeshBasicMaterial({ color: 0xffb54a, toneMapped: false, fog: false }), lg = new THREE.BoxGeometry(1.6, 0.35, 3.2); this.tunLampM = lm;
      const halo = new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (c) => { const r = c.createRadialGradient(32, 32, 1, 32, 32, 31); r.addColorStop(0, 'rgba(255,190,90,.9)'); r.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, fog: false });
      for (let i = 0; i < TUN_N; i++) for (const sx of [-1, 1]) { const o = new THREE.Group(); const b = new THREE.Mesh(lg, lm); o.add(b); const h = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), halo); h.position.y = -0.4; h.rotation.x = Math.PI / 2; o.add(h); this.tunHalo.push(h); const a = sx * 0.42; o.position.set(cx + Math.sin(a) * (R - 0.3), cy + Math.cos(a) * (R - 0.3), -10 - i * TUN_GAP); o.rotation.z = -a; o.userData.lead = sx < 0; g.add(o); this.tunLamps.push(o); }
      const exit = new THREE.Mesh(new THREE.PlaneGeometry(R * 3.2, R * 3.2), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (c) => { const r = c.createRadialGradient(64, 64, 2, 64, 64, 63); r.addColorStop(0, 'rgba(255,252,236,1)'); r.addColorStop(0.28, 'rgba(255,240,200,.95)'); r.addColorStop(0.5, 'rgba(255,220,160,.35)'); r.addColorStop(1, 'rgba(255,200,140,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, toneMapped: false, fog: false })); exit.position.set(cx, cy + 2, -390); g.add(exit); this.tunExit = exit;
      const pl = new THREE.PointLight(0xffa84a, 60, 40, 1.6); pl.position.set(cx, cy + 9, -8); g.add(pl); this.tunPL = pl;
      this.world.add(g);
    }
    this.tun.visible = true; this.tunLights(true); this.dk.on = true; this.darkCv.style.display = '';
    this.bg.background = new THREE.Color(0x14100c);
    const f = this.scene.fog as THREE.Fog; f.color.set(0x1a140e); f.near = 30; f.far = 330; if (this.bg.fog) { (this.bg.fog as THREE.Fog).color.set(0x1a140e); (this.bg.fog as THREE.Fog).near = 30; (this.bg.fog as THREE.Fog).far = 330; }
    this.roadM.color.set(0x8a7c66);
    this.bgHemi.color.set(0xffb070); this.bgHemi.groundColor.set(0x2a2016); this.bgHemi.intensity = 0.55; this.bgKey.intensity = 0.25;
    { const c = 0xb08a6a; (this.dash.material as THREE.MeshBasicMaterial).color.set(c); if (this.hood) (this.hood.material as THREE.MeshBasicMaterial).color.set(c); if (this.dog) (this.dog.material as THREE.MeshBasicMaterial).color.set(c); }
  }
  /** the roof lamps on or off (the blackout) */
  private tunLights(on: boolean) { this.tunLampM?.color.set(on ? 0xffb54a : 0x2a2016); for (const h of this.tunHalo) h.visible = on; }
  private tunStep(v: number, dt: number) {
    if (!this.tun || !this.tun.visible) return;
    if (this.tunWallT) this.tunWallT.offset.y = (this.tunWallT.offset.y + v * dt / 16) % 1;
    for (const o of this.tunLamps) { const z0 = o.position.z; o.position.z += v * dt; if (o.userData.lead && z0 < TUN_AT && o.position.z >= TUN_AT) this.lampPass(); if (o.position.z > 6) o.position.z -= TUN_N * TUN_GAP; }
    if (this.tunExit) this.tunExit.scale.setScalar(1 + 1.6 * Math.min(1, this.got / LEVELS[this.lv].need) + (this.dk.black ? 0.8 : 0));   // the light at the end gets closer
  }
  // ---- LIGHTS OUT (Luke 2026-12-13): the glass is dark; each roof lamp going over lights a strip of it top to bottom.
  // Dad has the kids' flashlight on him, bugs show their eyes, a golden bug glows like a lantern, the power plunge lights it all, the wiper's flash is the warning.
  // Near the end the lamps die (THE BLACKOUT): golden bugs light the way out.
  private dk = { on: false, band: -1, flash: 0, black: false, out: -1, warnA: 0, said: false };
  private darkCv: HTMLCanvasElement = (() => { const c = document.createElement('canvas'); c.className = 'dark'; c.style.display = 'none'; return c; })();
  private lampPass() {
    if (!this.dk.on || this.dk.black || this.dk.out >= 0) return;
    this.dk.band = -1;   // no light strip down the glass any more (Luke 2026-12-13: the flashing was too much)
    if (this.phase === 'hang' || this.phase === 'jump') this.snd('lamp', () => this.host.audio.tone('sine', 140, 96, 0.22, 0.05), { vol: 0.5 });
  }
  private darkStep(dt: number) {
    const d = this.dk; if (!d.on) return;
    const prog = Math.min(1, this.got / LEVELS[this.lv].need), playing = this.phase === 'hang' || this.phase === 'jump' || this.phase === 'fall';
    if (d.band >= 0) { d.band += dt / DK_BAND; if (d.band > 1) d.band = -1; }
    d.flash = Math.max(0, d.flash - dt);
    d.warnA = 0;
    if (d.out < 0 && this.tun?.visible) { const fl = d.flash > 0 ? Math.min(1, d.flash / 0.6) : 0, k = (d.black ? DK_W[1] : DK_W[0]) + fl * 1.2; this.tunWallM?.color.setScalar(k); if (this.tunPL) this.tunPL.intensity = 60 * k; this.bgHemi.intensity = 0.55 * k; this.roadM.color.set(0x8a7c66).multiplyScalar(k); }   // the dark is the tunnel itself now: the bugs this side of the glass stay bright
    if (!d.black && playing && !this.result && prog >= DK_BLACK) {   // THE BLACKOUT
      d.black = true; d.band = -1; this.tunLights(false); this.shake = Math.max(this.shake, 0.3);
      this.snd('fever_off', () => this.host.audio.tone('sawtooth', 220, 55, 0.5, 0.12), { rate: 0.6 });
      this.shout('LIGHTS OUT!'); this.sayNow(next('q.black', QUIP.black)); this.quipT = this.time;
    }
    if (!d.said && playing && this.time > 1.5) { d.said = true; this.beat('tunnel'); }
    if (d.out >= 0) {   // out the far end: white, then daylight and the sign
      const o = d.out; d.out += dt / 1.3;
      if (o < 0.45 && d.out >= 0.45) { this.setWorld(2, true); this.tunnel(false); this.darkCv.style.display = ''; this.dk.on = true; this.dk.out = d.out;
        if (this.artOn) { const g = this.art!.arrival(); this.world.add(g); this.stopSign = g; } else { const g = this.board(['MOTEL', 'POOL-SHAPED AREA'], '#1c1830', '#ff6a8a'); g.rotation.y = -0.3; g.scale.setScalar(1.6); g.position.set(16, GY, -60); this.world.add(g); this.stopSign = g; } }
      if (d.out >= 1) { d.out = -1; d.on = false; this.darkCv.style.display = 'none'; }
    }
  }
  /** the dark, drawn small over the glass every frame (soft edges for free), with holes where there is light */
  private darkDraw() {
    const d = this.dk, cv = this.darkCv; if (!d.on) return;
    const W = Math.max(1, Math.round(this.el.clientWidth / 4)), H = Math.max(1, Math.round(this.el.clientHeight / 4));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d')!; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    if (d.out >= 0) { const u = d.out, a = u < 0.45 ? u / 0.45 : 1 - (u - 0.45) / 0.55; g.fillStyle = `rgba(255,250,232,${(a * 0.95).toFixed(3)})`; g.fillRect(0, 0, W, H); return; }   // the light at the end
    return;   // Luke 2026-12-13: nothing paints over the bugs. The dark is the tunnel behind the glass (darkStep); this canvas is only the light at the end
    const fl = d.flash > 0 ? Math.min(1, d.flash / 0.6) : 0;
    let A = (d.black ? DK_A[1] : DK_A[0]) * (1 - fl * 0.92);
    if (this.phase === 'ready' || this.onMap) A *= 0.55;
    if (A < 0.02) return;
    const wa = d.warnA * (0.6 + 0.4 * Math.sin(this.t * 22));   // the wiper's yellow flash: the whole glass goes amber
    g.fillStyle = `rgba(${Math.round(6 + 80 * wa)},${Math.round(4 + 55 * wa)},2,${(A * (1 - 0.35 * wa)).toFixed(3)})`; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-out';
    const r = this.el.getBoundingClientRect(), k4 = W / r.width, u = r.height / (2 * this.gh) * k4;   // screen px per glass unit, on the small canvas
    const hole = (x: number, y: number, r0: number, r1: number, a: number) => { const p = this.scr(new THREE.Vector3(x, y, GZ)), px = (p.x - r.left) * k4, py = (p.y - r.top) * k4, gr = g.createRadialGradient(px, py, r0 * u, px, py, r1 * u); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(px - r1 * u, py - r1 * u, r1 * u * 2, r1 * u * 2); };
    if (d.band >= 0) {   // the lamp going over: a strip of light slides down the glass
      const c = (-0.25 + 1.5 * d.band) * H, h = H * 0.42, gr = g.createLinearGradient(0, c - h / 2, 0, c + h / 2);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.3, 'rgba(0,0,0,.95)'); gr.addColorStop(0.7, 'rgba(0,0,0,.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, c - h / 2, W, h);
    }
    if (this.dad) { const sx = Math.sin(this.th), cy = Math.cos(this.th); hole(this.ax + sx * L * 0.45, this.ay - cy * L * 0.45, 0.6, d.black ? 2.6 : 2.2, 0.85); }   // the kids' flashlight on Dad
    for (const k of this.things) {
      if (k.kind !== 'small' || k.pop !== undefined) continue;
      if (k.gold) { hole(k.x, k.y, 1.0, 3.4, 1); continue; }   // the lantern
      hole(k.x, k.y + 0.2, 0.15, 1.15, d.black ? 0.5 : 0.36);   // eyes in the dark
    }
    g.globalCompositeOperation = 'source-over';
    if (d.band >= 0) { const c = (-0.25 + 1.5 * d.band) * H, h = H * 0.42, gr = g.createLinearGradient(0, c - h / 2, 0, c + h / 2); gr.addColorStop(0, 'rgba(255,170,70,0)'); gr.addColorStop(0.5, 'rgba(255,170,70,.16)'); gr.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = gr; g.fillRect(0, c - h / 2, W, h); }   // sodium orange
    for (const k of this.things) if (k.gold && k.kind === 'small' && k.pop === undefined) { const p = this.scr(new THREE.Vector3(k.x, k.y, GZ)), px = (p.x - r.left) * k4, py = (p.y - r.top) * k4, gr = g.createRadialGradient(px, py, 0, px, py, 4.2 * u); gr.addColorStop(0, 'rgba(255,214,80,.42)'); gr.addColorStop(0.5, 'rgba(255,190,40,.14)'); gr.addColorStop(1, 'rgba(255,190,40,0)'); g.fillStyle = gr; g.fillRect(px - 4.2 * u, py - 4.2 * u, 8.4 * u, 8.4 * u); }
  }
  private makeProp(i: number, storm = false) {
    const g = new THREE.Group(), k = i % 5, side = i % 2 ? 1 : -1;
    if (k === 0 || k === 3) {   // a pine
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 2, 6), mat(0x6b4a32)); t.position.y = 1; g.add(t);
      for (let j = 0; j < 3; j++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.2 - j * 0.5, 3, 8), mat(0x3f7a44, 0.95)); c.position.y = 3 + j * 1.7; g.add(c); }
    } else if (k === 1) {   // a round tree
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 3, 6), mat(0x6b4a32)); t.position.y = 1.5; g.add(t);
      const c = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), mat(0x5b9844, 0.95)); c.position.y = 5; g.add(c);
    } else if (k === 2) {   // a telephone pole
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 9, 6), mat(0x5a4636)); t.position.y = 4.5; g.add(t);
      const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.18), mat(0x5a4636)); b.position.y = 8.2; g.add(b);
    } else {   // a highway sign
      for (const x of [-1.6, 1.6]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4, 6), mat(0x9aa0a6, 0.5)); t.position.set(x, 2, 0); g.add(t); }
      const b = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.2, 0.1), mat(0x2f7a4c, 0.6)); b.position.y = 4.6; g.add(b);
      const l = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.3, 0.12), mat(0xf4f1e6, 0.6)); l.position.y = 4.9; g.add(l); const l2 = l.clone(); l2.scale.x = 0.6; l2.position.y = 4.2; g.add(l2);
    }
    g.userData.side = side; g.scale.setScalar(1.5); g.position.set(side < 0 ? -17 - (i * 7 % 12) : 9 + (i * 5 % 12), GY, 0);
    if (storm) { g.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.color) m.color.multiplyScalar(0.5); }); g.rotation.z = -0.13 - (i % 3) * 0.04; g.userData.sway = i; }
    return g;
  }
  private worldStep(dt: number) {
    let v = this.phase === 'over' || this.phase === 'ready' ? 26 : 30 + 55 * Math.min(1, this.got / LEVELS[this.lv].need);   // the faster things come, the faster we drive
    if (LEVELS[this.lv].story) { const t = this.phase === 'ready' || this.phase === 'over' ? 0 : 10 + 24 * Math.min(1, this.got / LEVELS[this.lv].need); this.carV += (t - this.carV) * Math.min(1, dt * (t ? 0.9 : 2.2)); v = this.carV; } else if (this.result === 'win') { this.carV += (0 - this.carV) * Math.min(1, dt * 1.6); v = this.carV; } else this.carV = v;   // every stop ends with the car pulling up
    if (LEVELS[this.lv].dark && this.result !== 'win') { v = this.phase === 'over' || this.phase === 'ready' ? 24 : 28 + 22 * Math.min(1, this.got / LEVELS[this.lv].need); this.carV = v; }   // lamps go over in a beat you can play to
    this.roadT.offset.y += v * dt / (700 / 30); this.odo += v * dt;
    this.tunStep(v, dt); this.darkStep(dt);
    if (this.artOn) { const a = this.art!; a.streetT.offset.y = (this.odo / TILE) % 1; a.groundT.offset.y = (this.odo / a.gu) % 1; a.step(this.odo, this.t); }
    for (const o of this.props) { o.position.z += v * dt; if (o.position.z > -3) o.position.z -= 240 + Math.random() * 20; }
    if (this.stopSign) this.stopSign.position.z += v * dt;
    if (this.wld === 2) for (const o of this.props) if (o.userData.spin) (o.userData.spin as THREE.Object3D).rotation.z += dt * 1.6;
    if (this.wld === 3) {
      for (const o of this.props) if (o.userData.sway !== undefined) o.rotation.z = -0.13 + Math.sin(this.t * 2.3 + o.userData.sway) * 0.05;
      this.boltT -= dt; const W = WORLDS[3];
      if (this.boltT < 0) {
        this.boltT = 4 + Math.random() * 6;
        if (!this.bolt) { this.bolt = new THREE.Mesh(new THREE.PlaneGeometry(26, 62), new THREE.MeshBasicMaterial({ map: canvasTex(128, 256, (g) => { g.clearRect(0, 0, 128, 256); g.lineCap = 'round'; g.lineJoin = 'round'; for (const [lw, c] of [[14, 'rgba(190,210,255,.35)'], [5, '#ffffff']] as [number, string][]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(70, 0); let x = 70; for (let y = 22; y <= 256; y += 22) { x += ((y * 37) % 50) - 25; g.lineTo(x, y); } g.stroke(); g.beginPath(); g.moveTo(58, 110); g.lineTo(24, 150); g.lineTo(30, 190); g.stroke(); } }), transparent: true, fog: false, toneMapped: false, depthWrite: false })); this.world.add(this.bolt); }
        this.bolt.position.set((Math.random() * 2 - 1) * 120, GY + 34, -320); this.bolt.scale.x = Math.random() < 0.5 ? 1 : -1; this.bolt.visible = true; this.bolt.userData.t = 0.22;
        this.snd('thunder', () => { this.host.audio.tone('sawtooth', 62, 30, 1.3, 0.22, 0.35); this.host.audio.tone('square', 90, 40, 0.5, 0.12, 0.3); }, { at: 0.3 });
      }
      if (this.bolt?.visible) { const b = this.bolt; b.userData.t -= dt; const on = b.userData.t > 0; (b.material as THREE.MeshBasicMaterial).opacity = on && Math.sin(b.userData.t * 70) > -0.3 ? 1 : 0; this.hemi.intensity = BUG_LIGHT.hemi[2] * (on ? 1.6 : 1); this.bgHemi.intensity = (this.art ? this.art.hemi[2] : W.hemi[2]) * (on ? 2.6 : 1); this.art?.flash(on ? 1 : 0); RIM.c.value.set(RIMS[3][0]).multiplyScalar(RIMS[3][1] * (on ? 3.5 : 1)); if (!on) b.visible = false; }
    }
    { const r = this.phase === 'hang' || this.phase === 'jump' || this.phase === 'fall' ? 1 + 2 * Math.min(1, this.got / LEVELS[this.lv].need) : 1; this.world.position.y = (Math.sin(this.t * 31) * 0.012 + Math.sin(this.t * 13) * 0.02) * r; }   // road rumble
  }
  // ---- the wiper
  private pivot() { return { x: -this.gw * 0.12, y: -this.gh + this.dashH * 0.72 }; }
  private wiperStep(dt: number, playing: boolean) {
    const w = this.wp; w.t += dt;
    if (w.phase === 'rest') { if (playing && LEVELS[this.lv].wiper && this.time > w.next && this.sw.phase === 'rest' && !this.bossOn() && !this.hz.busy()) { w.phase = 'warn'; w.t = 0; this.snd('wiper_warn', () => this.host.audio.rubberSqueak(0.2)); { const p = this.pivot(); for (const k of this.bodies()) this.feel(k, 'cower', 1.6, p.x, p.y + 2); } w.cue = (this.save.taught.wiper || 0) < 3; this.ui.warn.innerHTML = `${this.ic('wiper')}<span>WIPER!</span>`; this.ui.warn.classList.add('on'); this.host.vibrate(40); for (let i = 0; i < 4; i++) this.host.audio.tone('square', 880, 880, 0.09, 0.12, i * 0.32); } }
    else if (w.phase === 'warn') {
      // it twitches and the glass in its way flashes: about a second to get off
      if (w.t > 0.45 && w.t - dt <= 0.45 && !this.sx.has('wiper_warn')) this.host.audio.rubberSqueak(0.6);
      if (w.t > 0.55 && w.t - dt <= 0.55 && !w.back) { const y = -this.gh + this.dashH + 0.3; this.fx.washer([-this.gw * 0.42, this.gw * 0.42], y); this.host.audio.squirt(); this.host.vibrate(25); }   // Luke 2026-12-14: a squirt of washer fluid, 0.85 s before the blade moves (the wiper timing itself is unchanged)
      if (w.t > 1.4) { w.phase = 'sweep'; w.t = 0; this.ui.warn.classList.remove('on'); this.snd('wiper_sweep', () => { this.host.audio.tone('sawtooth', 160, 90, 0.5, 0.12); this.host.audio.rubberSqueak(1); }); }
    } else {
      const u = Math.min(1, w.t / 0.75), e = u * u * (3 - 2 * u), a0 = w.dir > 0 ? 0.07 : Math.PI - 0.07, a1 = w.dir > 0 ? Math.PI - 0.07 : 0.07;
      w.ang = a0 + (a1 - a0) * e;
      const p = this.pivot(), bx = Math.cos(w.ang), by = Math.sin(w.ang);
      if (u > 0.04 && u < 0.97) this.fx.wiperSpray(p.x, p.y, bx, by, w.len, w.dir > 0 ? 1 : -1, dt);
      const dist = (px: number, py: number) => { const t = THREE.MathUtils.clamp((px - p.x) * bx + (py - p.y) * by, 0, w.len); return Math.hypot(px - p.x - bx * t, py - p.y - by * t); };
      // it clears the glass: anything it reaches is thrown off sideways
      for (const k of this.things) if ((k.kind === 'wide' || (k.kind === 'tox' && this.live(k))) && !k.fling && dist(k.x, k.y) < 0.8) { k.fling = (w.dir > 0 ? -1 : 1) * 16; }
      const reach = (px: number, py: number) => { const t = Math.max(0, (px - p.x) * bx + (py - p.y) * by); return Math.hypot(px - p.x - bx * t, py - p.y - by * t); };   // under ?waves the wiper reaches the top of the glass too
      if (this.wv.on) for (const k of this.things) if (k.kind === 'small' && this.live(k) && !k.gold && k.boss === undefined && k.gait !== 'jack' && !k.fling && reach(k.x, k.y) < 1.05) {   // Bert is wiper-proof (Luke 2026-12-14): he has to be plunged   // ?waves (Luke 2026-12-13): the wiper does what a wiper does, every bug it reaches goes
        this.wipeKill(k);   // Luke 2026-12-13: a bug the wiper takes is a kill, not one that got away
        k.fling = (w.dir > 0 ? -1 : 1) * (15 + Math.random() * 5); k.off = true; this.guts(k.x, k.y, k.col ?? GOO[0], 8); if (k.body) this.feel(k, 'gasp', 1, p.x, p.y);
        this.snd('wiper_squash', () => this.host.audio.rubberSqueak(0.55), { pan: this.panX(k.x), vol: 0.7 });
      }
      for (const k of this.things) if (k.body && k.kind === 'small' && this.live(k) && dist(k.x, k.y) < 0.95 && this.time - (k.wsw ?? -9) > 1) { k.wsw = this.time; k.flat = 0.5; this.snd('wiper_squash', () => this.host.audio.rubberSqueak(0.55), { pan: this.panX(k.x) }); }
      if (this.phase === 'hang' && this.t > 0.03) { const sx = Math.sin(this.th), cy = Math.cos(this.th); if (dist(this.ax, this.ay) < 0.42 || dist(this.ax + sx * L * 0.6, this.ay - cy * L * 0.6) < 0.4) { this.wipe(w.dir > 0 ? -1 : 1); } }
      if (u >= 1 && (WIPE2_ALL || LEVELS[this.lv].wipe2) && !w.back) { w.back = true; w.phase = 'warn'; w.t = 1.4 - WIPE2_GAP; w.dir = -w.dir; }   // the double wipe test: it comes straight back
      else if (u >= 1) { if (SKC) this.skWiped(); w.back = false; this.wpEndT = this.time; if (this.phase === 'hang' || this.phase === 'jump') this.beat('dodge', 0.6); w.phase = 'rest'; w.dir = -w.dir; { const g = LEVELS[this.lv].wg ?? [7.5, 4.5]; w.next = this.time + THREE.MathUtils.lerp(g[0], g[1], Math.min(1, this.time / 55)) + Math.random() * 2; } }
    }
    if (w.phase === 'rest') w.ang = w.dir > 0 ? 0.07 : Math.PI - 0.07;
    else if (w.cue && this.phase === 'hang' && (w.phase === 'warn' ? w.t - 1.4 : w.t) >= this.wiperAt() - 0.42) { w.cue = false; this.tapCue('wiper'); }
    { // a glow at the edge it sweeps from: first a slow pulse a moment before (works with the sound off), then a hard flash while it twitches
      const pre = w.phase === 'rest' && playing && LEVELS[this.lv].wiper && this.time > w.next - 1.6 && this.sw.phase === 'rest', st = w.phase === 'warn' ? 'go' : pre ? 'pre' : '', e = this.ui.wedge;
      if (e.dataset.s !== st || e.dataset.d !== String(w.dir)) { e.dataset.s = st; e.dataset.d = String(w.dir); e.className = 'wedge' + (st ? ' ' + st : '') + (w.dir > 0 ? ' r' : ' l'); } }
    const tw = w.phase === 'warn' ? Math.sin(w.t * 34) * 0.05 * w.dir + 0.05 * w.dir : 0;
    const p = this.pivot(); this.wiper.position.set(p.x, p.y, GZ - 0.05); this.wiper.rotation.z = w.ang + tw; this.wiper.visible = !this.hood || w.phase !== 'rest';   // parked, it is the pair painted on the hood
    (this.wiper.userData.blade as THREE.Mesh).scale.x = w.len; (this.wiper.userData.blade as THREE.Mesh).position.x = w.len / 2; (this.wiper.userData.arm as THREE.Mesh).scale.x = w.len * 0.62; (this.wiper.userData.arm as THREE.Mesh).position.x = w.len * 0.31;
    this.fan.position.set(p.x, p.y, GZ - 0.06); this.fan.scale.setScalar(w.len);
    { const u = w.phase === 'sweep' ? Math.min(1, w.t / 0.75) : 0, go = w.dir > 0 ? 1 : -1; this.blur.visible = u > 0 && u < 1; this.blur.position.set(p.x, p.y, GZ - 0.055); this.blur.rotation.z = w.ang; this.blur.scale.set(w.len, go * w.len, 1); (this.blur.material as THREE.MeshBasicMaterial).opacity = 0.6 * Math.min(1, 6 * u * (1 - u)); }
    (this.fan.material as THREE.MeshBasicMaterial).opacity = w.phase === 'warn' ? 0.42 + 0.22 * Math.sin(w.t * 22) : 0;
  }
  /** how long after the sweep starts the blade gets to him */
  private wiperAt() {
    const w = this.wp, p = this.pivot(), a0 = w.dir > 0 ? 0.07 : Math.PI - 0.07, a1 = w.dir > 0 ? Math.PI - 0.07 : 0.07;
    const ad = THREE.MathUtils.clamp(Math.atan2(this.ay - L * 0.3 - p.y, this.ax - p.x), 0.07, Math.PI - 0.07), f = (ad - a0) / (a1 - a0);
    let lo = 0, hi = 1; for (let i = 0; i < 14; i++) { const u = (lo + hi) / 2; if (u * u * (3 - 2 * u) < f) lo = u; else hi = u; }
    return lo * 0.75 - 0.04;
  }
  /** TAP! right by him, at the moment to do it (the first few wipers and sprinklers only: after that it is his timing) */
  private tapCue(key: string) {
    this.save.taught[key] = (this.save.taught[key] || 0) + 1; store(this.save);
    const p = this.scr(new THREE.Vector3(this.ax, this.ay - L * 0.5, GZ)), r = this.el.getBoundingClientRect(), e = document.createElement('div');
    e.className = 'cue'; e.innerHTML = `${this.ic('tap')}<b>TAP!</b>`; e.style.left = `${THREE.MathUtils.clamp(p.x - r.left, 70, r.width - 70)}px`; e.style.top = `${p.y - r.top}px`;
    this.ui.tips.appendChild(e); setTimeout(() => e.remove(), 650); this.snd('tick', () => this.host.audio.tone('square', 1320, 1320, 0.07, 0.14), { rate: 2, vol: 1.2 });
  }
  private overlap(k: Thing, cx: number, cy: number, r: number) {
    const nx = THREE.MathUtils.clamp(cx, k.x - k.w / 2, k.x + k.w / 2), ny = THREE.MathUtils.clamp(cy, k.y - k.h / 2, k.y + k.h / 2);
    return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
  }
  /** stuck on the glass: does anything touch the cup, his head or his body? (his legs get a pass) */
  private hitNow() {
    const sx = Math.sin(this.th), cy = Math.cos(this.th);
    // the cup and his head and chest count; his swinging hips and legs get a pass, so a big swing never feels like a cheap hit
    const pts: [number, number, number][] = [[this.ax, this.ay, CUP * 0.42], [this.ax + sx * L * 0.6, this.ay - cy * L * 0.6, 0.3]];
    return this.things.some((k) => k.kind === 'wide' && pts.some(([px, py, r]) => this.overlap(k, px, py, r)));
  }
  // ---- level one's story: tutorial flick, golden bugs, the sprinkler, Big Gary ----
  private sy = { shOut: false, rbOut: false, wasClean: false, gold: 0, goldOut: 0, lost: false, best: 0, stars: 0, dly: 0, dlyN: 0, spr: { phase: 'rest' as 'rest' | 'warn' | 'go', t: 0, next: 13, dir: -1, said: false, cue: false, ret: 0 }, boss: null as Thing | null, bossPh: 'none' as 'none' | 'shadow' | 'on' | 'leave' | 'dead', bossT: 0, bossHp: 3, tx: 0, ty: 0, launched: false, big: 0, lit: 0, had: 0, hailHit: false, cupOut: false, hotSaid: false, blewSaid: false, popSaid: false, puffSaid: false };
  private sprM: THREE.Mesh | null = null; private shadowM: THREE.Mesh | null = null; private shadowR: THREE.Mesh | null = null; private glowT: THREE.Texture | null = null;
  private storyReset() {
    this.sqSwipe = -1; this.pw = 0; this.pwr = null; this.diveA = 0; this.pq = []; this.pwN = 0; this.pwDraw(); this.el.classList.remove('bam', 'pwo', 'fever'); this.ui.pwo?.classList.remove('on', 'go');
    this.dk.band = -1; this.dk.flash = 0; this.dk.black = false; this.dk.out = -1; this.dk.warnA = 0; this.dk.said = false;
    const s = this.sy; s.shOut = false; s.rbOut = false; s.gold = 0; s.goldOut = 0; s.lost = false; s.best = 0; s.stars = 0; s.big = 0; s.lit = 0; s.had = 0; s.hailHit = false; s.cupOut = false; this.joe = 0; s.hotSaid = false; s.blewSaid = false; s.popSaid = false; s.puffSaid = false; this.bq = []; this.popN = 0; this.puffNext = 0; this.run = 0; this.escN = 0; this.escDraw(); s.spr.phase = 'rest'; s.spr.t = 0; s.spr.next = 13; s.spr.ret = 0; this.ballReset(); s.boss = null; s.bossPh = 'none'; s.bossT = 0; s.bossHp = 3; s.launched = false;
    if (this.sprM) this.sprM.visible = false; if (this.sprJ) this.sprJ.visible = false; if (this.sprR) this.sprR.visible = false; if (this.shadowM) this.shadowM.visible = false; if (this.shadowR) this.shadowR.visible = false;
    if (this.stopSign) { this.world.remove(this.stopSign); this.stopSign = null; }
    if (this.ui.pops) this.ui.pops.innerHTML = ''; if (this.ui.tips) this.ui.tips.innerHTML = '';
    this.setWorld(this.lv); void this.loadStop(this.lv); if (LEVELS[this.lv].story) this.carV = 0;
  }
  /** a number that jumps out of the spot */
  private pop(x: number, y: number, text: string, cls: string) {
    const p = this.scr(new THREE.Vector3(x, y, GZ)), r = this.el.getBoundingClientRect(), e = document.createElement('span'); e.className = cls; e.textContent = text; e.style.left = `${Math.max(70, Math.min(r.width - 70, p.x - r.left))}px`; e.style.top = `${Math.max(150, p.y - r.top)}px`;
    this.ui.pops.appendChild(e); setTimeout(() => e.remove(), 800);
  }
  private twinkle(x: number, y: number) {
    this.fx.twinkles(x, y, 3);
  }
  /** the first screen shows a thumb flicking toward the bug */
  private tutOn = false;
  private tutStep() {
    const on = false && this.phase === 'ready' && !!LEVELS[this.lv].story && !this.save.beaten.includes(this.lv) && !this.onMap && this.active;
    if (on !== this.tutOn) { this.tutOn = on; this.ui.tut.classList.toggle('on', on); }
    if (!on) return;
    const k = this.things.find((t) => t.kind === 'small'); if (!k) return;
    const dx = k.x - this.ax, dy = k.y - this.ay, d = Math.hypot(dx, dy) || 1;
    this.ui.tut.style.setProperty('--dx', `${dx / d * 110}px`); this.ui.tut.style.setProperty('--dy', `${-dy / d * 110}px`);
  }
  private storySpawn(dt: number) {
    const s = this.sy, v = LEVELS[this.lv], cap = v.need - (v.boss?.hp ?? 0);
    if (v.boss && s.bossPh === 'none' && this.got >= cap) this.bossStart();
    this.spawnT -= dt * this.fevK(); if (this.spawnT > 0) return;
    const boss = s.bossPh !== 'none';
    this.spawnT = boss ? 2.6 : THREE.MathUtils.lerp(v.sp[0], v.sp[1], Math.min(1, this.got / cap)) * (0.8 + Math.random() * 0.4);
    const hk = this.hk();
    if (boss) { if (this.puffCan(v, true)) this.addPuff(); else if (this.bugs() < 3) this.addBug(false, false, undefined, { aim: !SKM && !hk && Math.random() < 0.3 }); return; }
    if (hk) {   // the first minute: one fat bug at a time, then three; one gold one; nobody aims at him or walks off
      if (s.goldOut < 1 && this.got >= 5 && !this.things.some((k) => k.gold)) { this.addGold(); this.carSay('KIDS', 'A gold one!', '', 2, true); return; }
      if (this.bugs() >= (this.got < 3 ? 1 : 3)) { this.spawnT = 0.25; return; }
      this.spawnT = Math.min(this.spawnT, this.got < 3 ? 0.45 : 0.9); this.addBug(false, false, undefined, this.got < 3 ? { sc: 1.15 } : {}); this.goalText(); return;
    }
    if (this.puffCan(v)) { this.addPuff(); return; }
    if (this.cupCan(v)) { this.addCup(); return; }
    if ((!SKM || SKA) && s.goldOut < 1 && this.got >= [10, 10, 16][s.goldOut] && !this.things.some((k) => k.gold)) { this.addGold(); return; }
    const k = this.addBug(false, false, undefined, { aim: !SKM && this.got >= 6 && Math.random() < 0.3 }); if (k && !k.aim && !SKM && this.got >= 11 && Math.random() < 0.3) k.walk = (Math.random() < 0.5 ? -1 : 1) * 0.55;   // later ones do not sit still
    this.goalText();
    if (this.bugs() >= MAXB && !this.pwr && (this.phase === 'hang' || this.phase === 'jump')) { this.blind = true; this.snd('oof', () => this.host.audio.oof()); this.sx.play('fall', { at: 0.05 }); this.cause = 'blind'; this.next = null; this.vx = 0; this.vy = 2; this.target = FLY; this.poseK = 10; this.go('fall'); }
  }
  /** a golden one: worth five, and it does not wait around */
  /** a special one: a shiny grasshopper (once a stop from stop 2) or Roy the rainbow scarab (once a stop from stop 3). Hops about, glows, leaves in ~6 s */
  private addShiny(rb: boolean) {
    const s = this.sy, ci = rb ? RAINBOW_CI : SHINY[(this.lv - 1) % 4], k = this.addBug(false, false, undefined, { ci }); if (!k) return;
    if (rb) { s.rbOut = true; k.rb = true; } else { s.shOut = true; k.shiny = ci; }
    k.tm = rb ? 6 : 6.5; k.gait = 'hop'; k.hd = Math.random() * 6.283; k.gT = 0.4; k.gPh = 0; k.spT = 3;
    this.glowHalo(k, rb ? 0xffffff : GOO[ci]);
    this.snd('gold', () => [1318, 1760, 2349, 2794].forEach((f, i) => this.host.audio.tone('triangle', f, f, 0.12, 0.16, i * 0.06)), { vol: 0.7 });
    this.pop(k.x, k.y + 1.6, rb ? 'RAINBOW!' : SHINY_NAME[ci] + '!', 'g');
  }
  private wGlowT: THREE.Texture | null = null;
  private glowHalo(k: Thing, col: number) {
    this.wGlowT ??= canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
    const h = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: this.wGlowT, color: col, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); h.position.z = -0.4; h.renderOrder = 3; k.m.add(h); k.halo = h;
  }
  /** plunged a special one. Roy = GOLD RUSH: every bug on the glass turns into a golden bug */
  private shinyGet(bug: Thing) {
    const add = PTS * (bug.rb ? 3 : 8) * this.mult(); this.gain(add); this.pwAdd();
    this.pop(bug.x, bug.y + 1.4, (bug.rb ? 'GOLD RUSH! +' : (SHINY_NAME[bug.shiny!] ?? 'SHINY') + '! +') + add, 'g');
    this.fx.pickup(bug.x, bug.y, bug.rb ? 0xffd23c : GOO[bug.ci ?? 0]); this.snd('gold', () => this.host.audio.magic());
    this.shake = Math.max(this.shake, 0.5); this.host.vibrate(60); this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
    if (!bug.rb) { this.say(['Shiny.', 'Going on the mantel.', 'Don’t tell your mother.'][Math.floor(Math.random() * 3)], 2); return; }
    this.say('Gold rush.', 2);
    for (const o of [...this.things]) {
      if (o === bug || o.kind !== 'small' || !this.live(o) || o.gold || o.sp || o.boss !== undefined || o.shiny !== undefined || o.gait === 'jack' || o.qf !== undefined || o.zb || o.ss) continue;
      const g = this.addBug(true, false, undefined, { gold: true, ci: o.ci ?? 0, at: { x: o.x, y: o.y } }); if (!g) continue;
      g.gold = true; g.tm = 5; g.born = g.fly || 0; this.glowHalo(g, 0xffd23c); o.off = true; o.gone = 0; this.twinkle(o.x, o.y);
    }
  }
  private addGold() {
    const s = this.sy, ros = LEVELS[this.lv].crit ?? [0, 1, 2, 3], k = this.addBug(false, false, undefined, { gold: true, ci: ros[s.goldOut % ros.length] }); if (!k) return;
    k.gold = true; k.tm = 5.2; s.goldOut++;
    this.glowT ??= canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62); gr.addColorStop(0, 'rgba(255,245,170,.95)'); gr.addColorStop(0.5, 'rgba(255,205,50,.45)'); gr.addColorStop(1, 'rgba(255,200,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,250,200,.7)'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.beginPath(); g.moveTo(64 + Math.cos(a) * 30, 64 + Math.sin(a) * 30); g.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60); g.stroke(); } });
    const h = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: this.glowT, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); h.position.z = -0.4; h.renderOrder = 3; k.m.add(h); k.halo = h;
    this.snd('gold', () => [1568, 2093, 2637].forEach((f, i) => this.host.audio.tone('triangle', f, f, 0.14, 0.18, i * 0.07)), { vol: 0.7 });
    if (s.goldOut === 1) this.beat('gold');
  }
  /** the Hendersons' sprinkler sweeps the glass. On the glass = soaked and off. Tap to pop off as it passes */
  private sprStep(dt: number, playing: boolean) {
    const p = this.sy.spr; if (!LEVELS[this.lv].story || this.hk()) return;
    if (p.phase === 'rest') {
      if (playing && !SKB && !SKC && this.time > p.next && this.got >= 11 && this.sy.bossPh === 'none') {
        p.phase = 'warn'; p.t = 0; p.dir = -p.dir; p.cue = (this.save.taught.spr || 0) < 3; this.ui.warn.innerHTML = `${this.ic('spr')}<span>SPRINKLER!</span>`; this.ui.warn.classList.add('on'); this.host.vibrate(40);
      }
      if (p.ret > 0) { const r0 = p.ret; p.ret -= dt; if (Math.floor(r0 * 17) !== Math.floor(p.ret * 17)) this.host.audio.sprTick(0.55, true); }   // the head ratchets back: tktktktk
      return;
    }
    if (!playing && p.phase === 'warn') return;
    p.t += dt;
    if (Math.floor(p.t * (p.phase === 'warn' ? 5 : 7)) !== Math.floor((p.t - dt) * (p.phase === 'warn' ? 5 : 7))) this.host.audio.sprTick(p.phase === 'warn' ? 0.8 : 1);   // chk... chk... chk
    if (p.cue && this.phase === 'hang' && (p.phase === 'warn' ? p.t - 1.35 : p.t) >= (p.dir * this.ax + this.gw + 2 - 0.85) / (2 * this.gw + 4) * 1.15 - 0.4) { p.cue = false; this.tapCue('spr'); }
    if (p.phase === 'warn') { if (p.t > 1.35) { p.phase = 'go'; p.t = 0; this.ui.warn.classList.remove('on'); this.snd('sprinkler', () => this.host.audio.gush()); this.beat('spr', 0.6); } return; }
    if (!this.sprM) { this.sprM = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: canvasTex(128, 256, (g) => { g.clearRect(0, 0, 128, 256); const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, 'rgba(190,225,255,0)'); gr.addColorStop(0.5, 'rgba(215,238,255,.8)'); gr.addColorStop(1, 'rgba(190,225,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 256); g.fillStyle = 'rgba(255,255,255,.95)'; for (let i = 0; i < 120; i++) { const x = 20 + Math.random() * 88, y = Math.random() * 256; g.beginPath(); g.ellipse(x, y, 1.5 + Math.random() * 2.5, 4 + Math.random() * 9, 0.3, 0, 6.3); g.fill(); } }), transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); this.sprM.renderOrder = 7; this.layer.add(this.sprM); }
    const u = p.t / 1.15, x = p.dir * (-(this.gw + 2) + u * (2 * this.gw + 4)), m = this.sprM;
    m.visible = true; m.scale.set(1.5, this.gh * 2 + 2, 1); m.position.set(x, Math.sin(p.t * 40) * 0.3, GZ + 0.02); m.rotation.z = -p.dir * 0.12; (m.material as THREE.MeshBasicMaterial).opacity = 0.4;
    this.sprJets(x, p.dir, dt);
    for (const k of this.things) { if (Math.abs(k.x - x) > 1) continue; if (k.kind === 'tox' && k.pop === undefined) k.pop = 0; else if (k.body) k.jv = (k.jv || 0) + p.dir * 40 * dt; }
    if (Math.floor(p.t * 14) !== Math.floor((p.t - dt) * 14)) this.addMark('fog', x - p.dir * 0.8, (Math.random() * 2 - 1) * (this.gh - 2));
    if (this.phase === 'hang' && this.t > 0.03 && Math.abs(this.ax - x) < 0.85) this.knock('I showered already.', p.dir * 5, 'spr');
    if (u >= 1) { p.phase = 'rest'; p.next = this.time + 13 + Math.random() * 5; m.visible = false; if (this.sprJ) this.sprJ.visible = false; if (this.sprR) this.sprR.visible = false; p.ret = 0.75; }
  }
  /** the jets: a fan of water streams arcing in from the Hendersons' sprinkler off the side of the glass, landing on the sweep line, with spray flying off them */
  private sprJ: THREE.Points | null = null; private sprR: THREE.Mesh | null = null; private sprD: { ty: number; s: number; h: number; j: number }[] = [];
  private sprJets(x: number, dir: number, dt: number) {
    const N = 260, S = 13, SEG = 22, gh = this.gh, tt = this.sy.spr.t;
    if (!this.sprJ) {
      const tex = canvasTex(32, 32, (g) => { g.clearRect(0, 0, 32, 32); const r = g.createRadialGradient(16, 16, 0, 16, 16, 15); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(225,242,255,.85)'); r.addColorStop(1, 'rgba(190,225,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      this.sprJ = new THREE.Points(geo, new THREE.PointsMaterial({ map: tex, size: 0.42, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, color: 0xeef8ff })); this.sprJ.renderOrder = 7; this.sprJ.frustumCulled = false; this.layer.add(this.sprJ);
      for (let i = 0; i < N; i++) this.sprD.push({ ty: 0, s: Math.random(), h: 0, j: 0 });
      // the streams: ribbons with water dashes running down them
      const st = canvasTex(256, 32, (g) => { g.clearRect(0, 0, 256, 32); const v = g.createLinearGradient(0, 0, 0, 32); v.addColorStop(0, 'rgba(200,230,255,0)'); v.addColorStop(0.5, 'rgba(225,243,255,.75)'); v.addColorStop(1, 'rgba(200,230,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 256, 32); g.fillStyle = 'rgba(255,255,255,.95)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(Math.random() * 256, 16 + (Math.random() - 0.5) * 10, 6 + Math.random() * 14, 2 + Math.random() * 2, 0, 0, 6.3); g.fill(); } });
      st.wrapS = THREE.RepeatWrapping; st.repeat.set(3, 1);
      const rg = new THREE.BufferGeometry(), V = S * (SEG + 1) * 2, uv = new Float32Array(V * 2), idx: number[] = [];
      for (let k = 0; k < S; k++) for (let i = 0; i <= SEG; i++) { const o = (k * (SEG + 1) + i) * 2; uv.set([i / SEG, 0, i / SEG, 1], o * 2); if (i < SEG) idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
      rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3)); rg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); rg.setIndex(idx);
      this.sprR = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide })); this.sprR.renderOrder = 7; this.sprR.frustumCulled = false; this.layer.add(this.sprR);
    }
    const xn = -dir * (this.gw + 0.5), yn = -gh * 0.4, far = Math.abs(x - xn);
    const arc = (tx: number, ty: number, h: number, s: number, out: THREE.Vector2) => { const cx = (xn + tx) / 2, cy = Math.max(yn, ty) + (0.2 * far + 0.9) * h, o = 1 - s; return out.set(o * o * xn + 2 * o * s * cx + s * s * tx, o * o * yn + 2 * o * s * cy + s * s * ty); };
    // the streams
    const R = this.sprR!, ra = R.geometry.getAttribute('position') as THREE.BufferAttribute, A = new THREE.Vector2(), B = new THREE.Vector2();
    R.visible = true; (R.material as THREE.MeshBasicMaterial).map!.offset.x = -tt * 3.2 * dir * dir;
    for (let k = 0; k < S; k++) {
      const ty = -gh - 0.3 + (2 * gh + 0.6) * (k + 0.5) / S + Math.sin(tt * 5 + k * 1.7) * 0.35, h = 0.85 + 0.3 * Math.sin(k * 2.3);
      for (let i = 0; i <= SEG; i++) {
        const s = i / SEG; arc(x, ty, h, s, A); arc(x, ty, h, Math.min(1, s + 0.02), B); if (i === SEG) { arc(x, ty, h, s - 0.02, B); B.sub(A).negate(); } else B.sub(A);
        const n = B.normalize(), w = 0.04 + 0.16 * s, o = (k * (SEG + 1) + i) * 2;
        ra.setXYZ(o, A.x - n.y * w, A.y + n.x * w, GZ + 0.03); ra.setXYZ(o + 1, A.x + n.y * w, A.y - n.x * w, GZ + 0.03);
      }
    }
    ra.needsUpdate = true;
    // spray coming off them
    const pts = this.sprJ, a = pts.geometry.getAttribute('position') as THREE.BufferAttribute; pts.visible = true;
    for (let i = 0; i < N; i++) {
      const d = this.sprD[i]; d.s += dt * (1.9 + (i % 5) * 0.12);
      if (d.s >= 1) { d.s -= 1; d.ty = (Math.random() * 2 - 1) * (gh + 0.5); d.h = 0.7 + Math.random() * 0.6; d.j = (Math.random() - 0.5) * 0.6; }
      arc(x + d.j, d.ty, d.h, d.s, A); a.setXYZ(i, A.x, A.y + Math.sin(i * 7.1) * 0.25 * d.s, GZ + 0.03);
    }
    a.needsUpdate = true;
  }
  /** once a run on the Driveway a neighbour kid boots a soccer ball at the glass (Luke 2026-12-14). The red ring follows Dad, then locks: move or pop off */
  private bl = { st: 'wait' as 'wait' | 'warn' | 'fly' | 'off' | 'done', t: 0, x: 0, y: 0, side: 1, vx: 0, vy: 0, vz: 0, m: null as THREE.Mesh | null, ring: null as THREE.Mesh | null, dot: null as THREE.Mesh | null };
  private ballReset() { const b = this.bl; b.st = 'wait'; b.t = 0; for (const o of [b.m, b.ring, b.dot]) if (o) o.visible = false; }
  private ballStep(dt: number, playing: boolean) {
    const b = this.bl, R = 1.05, WARN = 1.7, LOCK = 0.75, FLY = 0.6; if (!LEVELS[this.lv].story || this.lv < FIRST.ball || b.st === 'done' || this.hk()) return;
    if (b.st === 'wait') {
      const sp = this.sy.spr;
      if (playing && this.phase === 'hang' && this.got >= 15 && sp.phase === 'rest' && sp.ret <= 0 && sp.next - this.time > 4 && this.sy.bossPh === 'none' && !this.pwr && !SKB && !SKC) {
        b.st = 'warn'; b.t = 0; b.side = Math.random() < 0.5 ? -1 : 1;
        if (!b.m) {
          const tex = canvasTex(256, 128, (g) => { g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#1d1b22'; const pent = (cx: number, cy: number, r: number) => { g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.2566; g.lineTo(cx + Math.cos(a) * r * 1.6, cy + Math.sin(a) * r); } g.fill(); }; for (let i = 0; i < 6; i++) { pent(i * 43 + 10, 40, 13); pent(i * 43 + 31, 92, 13); } pent(128, 4, 14); pent(128, 124, 14); g.strokeStyle = 'rgba(40,38,48,.35)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(i * 43 + 10, 53); g.lineTo(i * 43 + 31, 79); g.stroke(); } });
          b.m = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 20), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })); b.m.renderOrder = 8;
          b.dot = new THREE.Mesh(new THREE.CircleGeometry(R, 40), new THREE.MeshBasicMaterial({ color: 0xff2a1c, transparent: true, opacity: 0.35, depthWrite: false, depthTest: false, toneMapped: false })); b.dot.renderOrder = 5;
          b.ring = new THREE.Mesh(new THREE.RingGeometry(R * 0.88, R, 48), new THREE.MeshBasicMaterial({ color: 0xff5040, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, toneMapped: false })); b.ring.renderOrder = 5; b.ring.add(inkEdge(R, R * 1.1));
          this.layer.add(b.m, b.dot, b.ring);
        }
        b.m!.visible = false; b.dot!.visible = true; b.ring!.visible = true;
        this.ui.warn.innerHTML = `${this.ic('ball')}<span>HEADS UP!</span>`; this.ui.warn.classList.add('on'); this.host.vibrate(40);
        this.snd('hail_warn', () => { for (let i = 0; i < 3; i++) this.host.audio.tone('square', 660, 660, 0.07, 0.1, i * 0.16); });
        this.teach('ball', this.ax, this.ay);
      }
      return;
    }
    if (b.st === 'off') {   // it bounces back off the glass into the street
      b.t += dt; b.vy -= 22 * dt; const m = b.m!; m.position.x += b.vx * dt; m.position.y += b.vy * dt; m.position.z += b.vz * dt; m.rotation.x -= dt * 9; m.rotation.z += dt * 6 * b.side;
      if (b.t > 1.3) { m.visible = false; b.st = 'done'; }
      return;
    }
    if (!playing) return;
    b.t += dt;
    if (b.st === 'warn') {
      if (b.t < WARN - LOCK) { const tx = this.phase === 'hang' ? this.ax : this.x, ty = this.phase === 'hang' ? this.ay - 0.4 : this.y + L - 0.4, k = Math.min(1, dt * 10); b.x += (THREE.MathUtils.clamp(tx, -this.gw + 1, this.gw - 1) - b.x) * (b.t < dt * 1.5 ? 1 : k); b.y += (ty - b.y) * (b.t < dt * 1.5 ? 1 : k); }
      const u = b.t / WARN, lock = b.t >= WARN - LOCK;
      b.dot!.position.set(b.x, b.y, GZ + 0.008); b.ring!.position.set(b.x, b.y, GZ + 0.009); b.dot!.scale.setScalar(Math.min(1, b.t / 0.2)); b.ring!.scale.setScalar(lock ? 1 : 1 + 0.25 * Math.sin(b.t * 14));
      (b.dot!.material as THREE.MeshBasicMaterial).opacity = (lock ? 0.5 : 0.3) + 0.15 * Math.sin(b.t * (10 + 14 * u));
      if (b.t >= WARN - FLY) {   // the ball comes in from the kid's yard, way down the street
        const e = (b.t - (WARN - FLY)) / FLY, m = b.m!; m.visible = true;
        m.position.set(b.x + b.side * (1 - e) * 9, b.y - (1 - e) * 1.5 + Math.sin(e * Math.PI) * 3.2, GZ - 0.62 - (1 - e) * 34); m.rotation.x -= dt * 14; m.rotation.y += dt * 8 * b.side;
      }
      if (b.t < WARN) return;
      // smack
      this.ui.warn.classList.remove('on'); b.dot!.visible = false; b.ring!.visible = false;
      b.st = 'off'; b.t = 0; b.vx = b.side * 3.5; b.vy = 5; b.vz = -14;
      this.shake = Math.max(this.shake, 0.45); this.hitStop = Math.max(this.hitStop, 0.08); this.camPunch = Math.max(this.camPunch, 1.4); this.host.vibrate(70);
      this.snd('hail_big', () => this.host.audio.thonk(), { rate: 0.6, pan: this.panX(b.x) }); this.host.audio.thonk();
      this.addMark('ring', b.x, b.y); for (let i = 0; i < 4; i++) this.stars(b.x + (Math.random() - 0.5) * 1.2, b.y + (Math.random() - 0.5) * 1.2);
      for (const k of this.things) if (k.body && Math.hypot(k.x - b.x, k.y - b.y) < R + 1.5) k.jv = (k.jv || 0) + Math.sign(k.x - b.x || 1) * 6;
      const hang = this.phase === 'hang', sx = Math.sin(this.th), cy = Math.cos(this.th);
      if (!hang && !(this.phase === 'jump' && !this.popJ)) { this.pop(b.x, b.y, 'MISSED!', ''); return; }   // popped off: it sails under him
      const body: [number, number][] = hang ? [[this.ax, this.ay], [this.ax + sx * L * 0.6, this.ay - cy * L * 0.6]] : [[this.x, this.y + L], [this.x, this.y + L * 0.4]];
      if (body.some(([px, py]) => Math.hypot(px - b.x, py - b.y) < R + 0.14)) { if (!hang) { this.ax = this.x; this.ay = this.y + L; } this.knock('Good foot on him.', b.side * -4, 'ball'); }
      else this.pop(b.x, b.y, 'MISSED!', '');
    }
  }
  // Big Gary: three plunges. His shadow shows where he is about to land. Do not be under it
  private bossStart() {
    const s = this.sy, bs = LEVELS[this.lv].boss!; s.bossPh = 'shadow'; s.bossT = 0; s.bossHp = bs.hp; s.launched = false; this.bossAim(false);
    if (bs.tip) this.banner(bs.name + (bs.move === 'track' ? ' FOLLOWS YOU' : ' SHAKES THE GLASS'), bs.tip, 2.6); else this.banner('HERE COMES', bs.name, 1.9); this.carSay(bs.intro[0], bs.intro[1], bs.intro[2], 3.6); this.chatT = Math.max(this.chatT, 12);
    this.snd('boss_in', () => this.host.audio.tone('sawtooth', 70, 50, 0.9, 0.3)); this.host.vibrate(60); this.goalText();
    if (this.hk()) this.say('He’s a big boy.', 1.8);
  }
  private bossAim(near: boolean) {
    const s = this.sy, cx = this.phase === 'hang' ? this.ax : this.x, cy = this.phase === 'hang' ? this.ay : this.y + L, xm = this.gw - 1.9, y0 = -this.gh + this.dashH + 3.2, y1 = this.gh - 3.4;
    for (let i = 0; i < 30; i++) {
      s.tx = near ? cx + (Math.random() - 0.5) * 1.6 : (Math.random() * 2 - 1) * xm; s.ty = near ? cy - 0.6 + (Math.random() - 0.5) * 1.4 : y0 + Math.random() * (y1 - y0);
      s.tx = THREE.MathUtils.clamp(s.tx, -xm, xm); s.ty = THREE.MathUtils.clamp(s.ty, y0, y1);
      if (near || Math.hypot(s.tx - cx, s.ty - cy) > 3.2) break;
      if (i === 29) { s.tx = cx > 0 ? -xm : xm; s.ty = cy > (y0 + y1) / 2 ? y0 : y1; }
    }
  }
  private bossStep(dt: number, playing: boolean) {
    const s = this.sy, bs = LEVELS[this.lv].boss; if (s.bossPh === 'none' || s.bossPh === 'dead' || !bs) return;
    if (!this.shadowM) { this.shadowM = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0x14122a, transparent: true, opacity: 0.3, depthWrite: false, depthTest: false, toneMapped: false })); this.shadowM.renderOrder = 3; this.layer.add(this.shadowM); const rg = new THREE.Mesh(new THREE.RingGeometry(1.94, 2.06, 48), new THREE.MeshBasicMaterial({ color: 0xff3b2a, transparent: true, opacity: 0.9, depthWrite: false, depthTest: false, toneMapped: false })); rg.renderOrder = 3; rg.name = 'ring'; this.layer.add(rg); this.shadowR = rg; }
    if (this.shadowR) { this.shadowR.visible = s.bossPh === 'shadow'; this.shadowR.position.set(s.tx, s.ty, GZ + 0.005); this.shadowR.scale.setScalar(1 + 0.04 * Math.sin(s.bossT * 30)); }
    const sh = this.shadowM, k = s.boss;
    if (s.bossPh === 'leave' && k) {
      // he peels off the glass and goes round for another run
      const u = Math.max(0, (s.bossT - 0.12) / 0.55), e = u * u; k.m.position.z = GZ - 0.02 - e * 34; k.m.position.y = k.y + Math.sin(Math.min(1, u * 1.6) * Math.PI) * 1.2 + e * 4; k.m.position.x = k.x * (1 - e * 0.6); if (k.body) k.body.rotation.x = -Math.PI * 2.5 * THREE.MathUtils.smoothstep(u, 0, 0.8);   // a backflip off the glass (Luke 2026-12-15)
    }
    if (!playing) return;
    s.bossT += dt;
    if (s.bossPh === 'shadow') {
      const T = (s.bossHp === bs.hp ? (bs.tip ? 2.5 : 1.5) : Math.max(0.9, 1.15 - (bs.hp - s.bossHp - 1) * 0.07)) + (bs.move === 'track' ? 0.55 : bs.move === 'quake' ? 0.3 : 0), u = Math.min(1, s.bossT / T);
      if (bs.move === 'track' && !s.launched) {   // Barb's shadow stays on him until she commits
        const cx = this.phase === 'hang' ? this.ax : this.x, cy = (this.phase === 'hang' ? this.ay : this.y + L) - 0.6, xm = this.gw - 1.9, a = Math.min(1, dt * 4.5);
        s.tx = THREE.MathUtils.clamp(s.tx + (cx - s.tx) * a, -xm, xm); s.ty = THREE.MathUtils.clamp(s.ty + (cy - s.ty) * a, -this.gh + this.dashH + 3.2, this.gh - 3.4);
        if (s.bossT + dt >= T - 0.7) this.pop(s.tx, s.ty + 2.3, 'LOCKED!', '');
      }
      if (bs.move === 'quake' && s.bossT >= T - 0.5 && s.bossT - dt < T - 0.5) { this.pop(this.phase === 'hang' ? this.ax : this.x, (this.phase === 'hang' ? this.ay : this.y + L) + 1.2, 'TAP!', 'g'); for (let i = 0; i < 3; i++) this.snd('tick', () => this.host.audio.tone('square', 880, 880, 0.06, 0.12, i * 0.1), { at: i * 0.1, rate: 2.5, vol: 1.3 }); }
      if (bs.move === 'quake' && this.shadowR) this.shadowR.scale.setScalar(1 + u * 1.6 + 0.05 * Math.sin(s.bossT * 30));
      sh.visible = true; sh.position.set(s.tx, s.ty, GZ + 0.004); sh.scale.setScalar(0.5 + 1.5 * u); (sh.material as THREE.MeshBasicMaterial).opacity = 0.12 + 0.3 * u;
      if (!s.launched && s.bossT >= T - 0.7) {
        s.launched = true;
        if (!k) { const b = this.addBug(false, false, undefined, { at: { x: s.tx, y: s.ty }, ci: bs.ci, slot: bs.sp ? this.sp3[bs.sp] : undefined, col: bs.sp ? SPGOO[bs.sp] : undefined, sc: bs.sc }); if (b) { b.boss = bs.hp; b.fly = 0.7; b.w = 3; b.h = 3; if (!b.body) b.m.scale.setScalar(2.2); s.boss = b; } }
        else { k.off = false; k.x = s.tx; k.y = s.ty; k.born = 0; k.fly = 0.7; k.m.visible = true; k.m.position.set(0, 0.4, -46); if (k.body) k.body.rotation.set(0, 0, 0); }
        this.snd('power_go', () => this.host.audio.tone('sine', 300, 90, 0.7, 0.25), { rate: 0.7 });
      }
    } else if (s.bossPh === 'on') {
      sh.visible = false;
      if (s.bossT > 4.2 && k) { s.bossPh = 'leave'; s.bossT = 0.12; k.off = true; }   // he will not sit there all day
    } else if (s.bossPh === 'leave' && s.bossT > 0.95) {
      if (k) k.m.visible = false; s.bossPh = 'shadow'; s.bossT = 0; s.launched = false; this.bossAim(true);
    }
  }
  /** Luke 2026-12-13: the bug hits the windshield glass and you hear the GLASS, not just the bug. Big and heavy ones get a ringing
   *  hit (glass_big), the rest a thunk (glass_mid), small ones the same thunk higher and quieter. If the big ring is still going
   *  (one at a time), a mid thunk plays instead. False when the sounds aren't loaded, so the old thunk/tap plays */
  private glassHit(k: Thing, id: { land: string; pitch: number }, pan: number) {
    if (!this.sx.has('glass_mid')) return false;
    const big = k.boss || id.land === 'thunk' || id.pitch <= 0.8, small = !big && (id.land === 'tap' || id.pitch >= 1.3);
    // ?groove (Luke 2026-12-13: "blend it to the background music, like a percussive piece"): the ring is bent to a note of the
    // chord playing, and the hit waits for the next sixteenth note, but only when that is under 70 ms away so it never feels late
    const m = GROOVE ? this.mu.now() : null, at = m && m.next16 < 0.07 ? m.next16 : 0;
    const tune = m && m.pcs.length ? (take: number, r: number) => {
      const f = (big ? GLASS_F.glass_big : GLASS_F.glass_mid)[take] * r, p = 12 * Math.log2(f / 261.63), pc = ((p % 12) + 12) % 12;
      let best = 0, bd = 99;
      m.pcs.slice(0, 3).forEach((c, j) => { let d = c - pc; d -= 12 * Math.round(d / 12); const w = Math.abs(d) + j * 0.6; if (w < bd) { bd = w; best = d; } });
      return r * Math.pow(2, best / 12);
    } : undefined;
    if (big && this.sx.free('glass_big')) return this.sx.play('glass_big', { pan, rate: Math.pow(id.pitch / 0.7, 0.3), vol: k.boss ? 1.3 : 1, at, tune });
    return this.sx.play('glass_mid', { pan, rate: Math.pow(id.pitch, small ? 0.6 : 0.4), vol: small ? 0.55 : big ? 1.1 : 0.85, at, tune });
  }
  private bossSlam(k: Thing) {
    const s = this.sy; s.bossPh = 'on'; s.bossT = 0; if (this.shadowM) this.shadowM.visible = false;
    this.hitStop = Math.max(this.hitStop, 0.13); this.shake = 0.55; this.camPunch = 2.2; this.snd('bug_thunk', () => { this.host.audio.thonk(); this.host.audio.tone('sine', 95, 32, 0.45, 0.9); this.host.audio.clunk(); }, { rate: 0.7 }); this.sx.play('slam'); this.host.vibrate(90);
    for (let i = 0; i < 2; i++) this.stars(k.x + (i ? 0.8 : -0.8), k.y + 0.5);
    if (!this.crackT) this.crackT = crackTex();
    const cm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.crackT, transparent: true, depthWrite: false, toneMapped: false })); cm.scale.setScalar(5.5); cm.position.set(k.x, k.y, GZ + 0.012); cm.renderOrder = 3; this.layer.add(cm); this.marks.push({ m: cm, t: 0, life: 1.6, kind: 'crack' });
    for (const t of this.things) if (t !== k && t.kind !== 'wide' && t.pop === undefined) { if (Math.hypot(t.x - k.x, t.y - k.y) < 1.9 && !t.gold) t.fling = Math.sign(t.x - k.x || 1) * 15; else if (t.body) t.jv = (t.jv || 0) + Math.sign(t.x - k.x || 1) * 9; }   // whatever he lands on is knocked clean off the glass
    const quake = LEVELS[this.lv].boss!.move === 'quake';
    if (quake) { for (let i = 0; i < 7; i++) this.addMark('wave', (Math.random() * 2 - 1) * this.gw * 0.8, (Math.random() * 2 - 1) * this.gh * 0.7); this.shake = 0.8; }
    if (this.phase === 'hang' && (quake || Math.hypot(this.ax - k.x, this.ay - 0.5 - k.y) < 2.0)) this.knock(LEVELS[this.lv].boss!.slam[Math.floor(Math.random() * 3)], Math.sign(this.ax - k.x || 1) * 6, 'boss');
  }
  private bossHit(k: Thing) {
    const s = this.sy; s.bossHp--; k.boss = s.bossHp; this.got++;
    const bs = LEVELS[this.lv].boss!, col = k.col ?? GOO[2]; this.guts(k.x, k.y, col, 18); this.hitStop = 0.15; this.shake = 0.45; this.camPunch = 2.2; this.snd('plunge_l', () => this.host.audio.squish(1.7)); this.host.audio.yelp?.('dad'); this.host.vibrate(70); this.stars(k.x, k.y); k.jv = (k.jv || 0) + 14;
    this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
    if (s.bossHp > 0) { s.bossPh = 'leave'; s.bossT = 0; k.off = true; this.gripMax = GRIP * 1.5; this.press = PRESS_T; }
    else {
      s.bossPh = 'dead'; if (this.shadowR) this.shadowR.visible = false; k.pop = 0; this.guts(k.x, k.y, col, 40); if (this.hk()) for (let i = 0; i < 9; i++) this.leaveSplat((Math.random() * 2 - 1) * this.gw * 0.8, (Math.random() * 2 - 1) * this.gh * 0.6, col);   // the first big one covers the whole glass for (let i = 0; i < 4; i++) this.leaveSplat(k.x + Math.cos(i * 1.6) * 1.3, k.y + Math.sin(i * 1.6) * 1.1, col); this.hitStop = 0.32; this.host.audio.squish(0.8); this.host.audio.magic();
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; this.stars(k.x + Math.cos(a) * 1.2, k.y + Math.sin(a) * 1.2); this.addMark('wave', k.x + Math.cos(a) * 0.9, k.y + Math.sin(a) * 0.9); }
      this.pop(k.x, k.y - 0.6, bs.bye, 'g');
    }
    this.goalText();
  }
  // ---- the hailstorm ----
  hl = { phase: 'calm' as 'calm' | 'warn', t: 0, gap: 1.5, wave: 0, vol: 0, fin: 0, dots: [] as Hail[], safe: { x: 0, y: 0 }, cell: 0, cv: 0, ice: 0, rocks: [] as IceRock[], lph: '', told: 0 };
  private crackT: THREE.Texture | null = null;
  private hailClear() { for (const d of this.hl.dots) { this.layer.remove(d.m); this.layer.remove(d.ring); this.layer.remove(d.st); } this.hl.dots = []; for (const r of this.hl.rocks) this.layer.remove(r.m); this.hl.rocks = []; this.hl.cell = 0; this.hl.cv = 0; this.hl.ice = 0; }
  /** red dots go down all over the glass. One gap is always big enough for him, and it is never where he is now */
  private iceM: THREE.MeshStandardMaterial | null = null;
  private hailVolley() {
    const h = this.hl, fin = h.fin === 1, pr = Math.min(1, this.got / LEVELS[this.lv].need), n = fin ? 1 : HAIL2 ? (this.wv.on && this.wv.st === 'flow' ? 3 : Math.round(4 + 4 * pr)) : Math.round(6 + 7 * pr), warn = fin ? 2.5 : HAIL2 ? 1.9 - 0.4 * pr : 1.45 - 0.55 * pr, gw = this.gw, gh = this.gh;
    const cx = this.phase === 'hang' ? this.ax : this.x, cy = this.phase === 'hang' ? this.ay : this.y + L;
    const sy0 = -gh + L + 0.9 + this.dashH, sy1 = gh - 2; let S = { x: 0, y: 0 };
    for (let i = 0; i < 40; i++) { S = { x: (Math.random() * 2 - 1) * (gw - 1.3), y: sy0 + Math.random() * (sy1 - sy0) }; if (Math.hypot(S.x - cx, S.y - cy) > 2.6) break; }
    h.safe = S;
    const big = pr > 0.45 || h.vol >= 4;   // later the first one, the one on him, is golf ball size
    const ok = (x: number, y: number, pts: { x: number; y: number; r: number }[]) => Math.hypot(x - S.x, y - S.y) > HR + 0.62 && Math.hypot(x - S.x, y - (S.y - L * 0.6)) > HR + 0.6 && pts.every((q) => Math.hypot(x - q.x, y - q.y) > q.r + 0.7);
    const pts: { x: number; y: number; r: number }[] = [fin ? { x: 0, y: this.dashH / 2, r: Math.min(gw * 0.94, (gh - this.dashH / 2) * 0.8) } : { x: THREE.MathUtils.clamp(cx, -gw + 0.6, gw - 0.6), y: cy - 0.3, r: HAIL2 ? 1.3 : big ? 1.35 : HR }];
    const sw = this.wv.on ? this.wv.st === 'swarm' : true, rock = HAIL2 && !fin && sw && (this.wv.on ? this.wv.i >= 1 && h.cell !== this.wv.i + 1 : h.vol >= 3 && h.vol % 4 === 3) && !h.rocks.length; if (rock && this.wv.on) h.cell = this.wv.i + 1; let rp: { x: number; y: number; r: number } | null = null;   // ?hail2: from cell 2, the second volley brings a big rock that stays
    if (fin) this.banner('THE BIG ONE', 'TAP AS IT LANDS', 2.2);   // the first one is always on him: staying put never works
    for (let k = 1; k < n; k++) for (let i = 0; i < 60; i++) { const x = (Math.random() * 2 - 1) * (gw - 0.5), y = -gh + this.dashH + 0.7 + Math.random() * (2 * gh - this.dashH - 2); if (ok(x, y, pts)) { pts.push({ x, y, r: HR }); break; } }
    if (rock) for (let i = 0; i < 60; i++) { const x = (Math.random() * 2 - 1) * (gw - 1.4), y = sy0 + 2 + Math.random() * (sy1 - sy0 - 2); if (ok(x, y, pts) && Math.hypot(x - pts[0].x, y - pts[0].y) > 3) { rp = { x, y, r: H2_ROCK + 0.35 }; pts.push(rp); break; } }
    for (const q of pts) {
      const m = new THREE.Mesh(new THREE.CircleGeometry(q.r, 36), new THREE.MeshBasicMaterial({ color: 0xff2a1c, transparent: true, opacity: 0.4, depthWrite: false, depthTest: false, toneMapped: false })); m.position.set(q.x, q.y, GZ + 0.008); m.renderOrder = 5; m.scale.setScalar(0.01);
      const ring = new THREE.Mesh(new THREE.RingGeometry(q.r * 0.9, q.r, 44), new THREE.MeshBasicMaterial({ color: 0xff5040, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, toneMapped: false })); ring.position.set(q.x, q.y, GZ + 0.009); ring.renderOrder = 5; ring.add(inkEdge(q.r, q.r * 1.08));
      const st = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55 * q.r / HR, 1), this.iceM ??= new THREE.MeshStandardMaterial({ color: 0xe6f2fc, roughness: 0.18, emissive: 0x6d8aa6, emissiveIntensity: 0.45, flatShading: true })); st.visible = false;
      this.layer.add(m, ring, st); const isRock = q === rp, isMe = HAIL2 && !fin && q === pts[0]; h.dots.push({ m, ring, st, x: q.x, y: q.y, r: q.r, at: warn + (fin || isMe ? 0 : Math.random() * 0.45) + (isRock ? 0.5 : 0), me: isMe, rock: isRock });
      if (isRock) { st.scale.setScalar(H2_ROCK / 0.55 * 0.75); (ring.material as THREE.MeshBasicMaterial).color.set(0xffffff); }
    }
    h.phase = 'warn'; h.t = 0; this.host.vibrate(30); if (!fin) this.teach('hail', pts[0].x, pts[0].y);
    this.snd('hail_warn', () => { for (let i = 0; i < 3; i++) this.host.audio.tone('square', 660, 660, 0.07, 0.1, i * 0.16); });
    if (big && !fin && !h.wave && !HAIL2) { h.wave = 1; this.banner('IT’S GETTING WORSE', 'GOLF BALL SIZE', 1.6); this.beat('hailw'); }
    if (HAIL2 && !fin && h.told < 2) { h.told++; this.banner('RED CIRCLE = ICE', 'GET OUT!', 1.7); }
    if (rock && !h.cv) { h.cv = 1; this.say('Lawn ornament.', 1.8); }
  }
  /** hail comes in volleys the whole level, while he works the bugs. It squashes bugs too */
  private hailStep(dt: number, playing: boolean) {
    const h = this.hl; if (!LEVELS[this.lv].hail) return;
    if (!playing) { if (h.dots.length && this.phase !== 'ready' && this.phase !== 'wiped') this.hailClear(); return; }
    h.t += dt;
    if (HAIL2) this.h2Rocks(dt);
    if (h.phase === 'calm') { if (h.t > h.gap && this.sw.phase === 'rest' && !this.hz.busy() && !(this.wv.on && this.wv.st !== 'swarm' && !(HAIL2 && this.wv.st === 'flow') && !h.fin)) this.hailVolley(); return; }   // ?hail2: a light shower between the swarms too, so the hiding trick is there all the way   // no hail during a curve
    if (HAIL2) this.h2Hide(dt);
    for (let i = h.dots.length - 1; i >= 0; i--) {
      const d = h.dots[i], left = d.at - h.t, u = Math.max(0, 1 - h.t / d.at);
      d.m.scale.setScalar(Math.min(1, h.t / 0.18)); (d.m.material as THREE.MeshBasicMaterial).opacity = 0.34 + 0.16 * Math.sin(h.t * (8 + 10 * (1 - u))) + 0.25 * (1 - u);
      d.ring.scale.setScalar(1 + u * 0.6);
      if (left < 0.55) { const e = 1 - Math.max(0, left) / 0.55; d.st.visible = true; d.st.position.set(d.x * (0.4 + 0.6 * e), d.y + (1 - e) * 5, GZ - (1 - e) * 26); d.st.rotation.x += dt * 9; }
      if (left > 0) continue;
      // it lands
      this.layer.remove(d.m); this.layer.remove(d.ring); this.layer.remove(d.st); h.dots.splice(i, 1);
      if (!this.crackT) this.crackT = crackTex();
      const cm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.crackT, transparent: true, depthWrite: false, toneMapped: false })); cm.scale.setScalar(d.r * 2.5); cm.rotation.z = Math.random() * 6.28; cm.position.set(d.x, d.y, GZ + 0.012); cm.renderOrder = 6; this.layer.add(cm); this.marks.push({ m: cm, t: 0, life: 3.5, kind: 'crack' });
      const bigOne = d.r > HR, finD = d.r > 2; if (finD) { this.shake = 0.9; this.hitStop = 0.2; this.camPunch = 2.4; this.snd('hail_big', () => this.host.audio.clunk(), { rate: 0.75 }); this.sx.play('slam', { vol: 0.8 }); this.host.vibrate(120); for (let i = 0; i < 6; i++) this.stars((Math.random() * 2 - 1) * d.r * 0.6, d.y + (Math.random() * 2 - 1) * d.r * 0.6); }
      this.fx.ice(d.x, d.y, d.r);
      this.shake = Math.max(this.shake, bigOne ? 0.4 : 0.14); this.snd(bigOne ? 'hail_big' : 'hail', () => { this.host.audio.tone('triangle', 1300 + Math.random() * 700, 260, 0.07, 0.3); this.host.audio.tone('square', 130, 60, 0.05, 0.16); }, { pan: this.panX(d.x) }); this.host.vibrate(bigOne ? 40 : 12);
      if (bigOne) { if (!this.sx.has('hail_big')) this.host.audio.thonk(); this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on'); }
      if (HAIL2) { this.h2Land(d); if (d.rock) this.h2Rock(d); }
      // a bug under it is done for (no points for that; ?hail2 counts them above)
      else for (const k of this.things) if (k.kind === 'small' && !k.gold && this.live(k) && Math.hypot(k.x - d.x, k.y - d.y) < d.r + 0.3) { k.pop = 0; this.snd('squish', () => this.host.audio.squish(1.2), { pan: this.panX(k.x) }); this.leaveSplat(k.x, k.y, k.col); this.pop(k.x, k.y, 'SPLAT', ''); }
      const hang = this.phase === 'hang', sx = Math.sin(this.th), cy = Math.cos(this.th);
      if (!hang && !(this.phase === 'jump' && !this.popJ)) { if (finD) { h.fin = 2; this.win(); } continue; }   // popped off the glass, or already falling: it misses
      const body: [number, number][] = hang ? [[this.ax, this.ay], [this.ax + sx * L * 0.6, this.ay - cy * L * 0.6]] : [[this.x, this.y + L], [this.x, this.y + L * 0.4]];
      if (body.some(([px, py]) => Math.hypot(px - d.x, py - d.y) < d.r + 0.14)) {
        this.hitStop = Math.max(this.hitStop, 0.1); this.stars(this.x, this.y + L * 0.7);
        if (!hang) { this.ax = this.x; this.ay = this.y + L; }
        this.knock(['Ice. Sure. Why not.', ''][Math.floor(Math.random() * 2)], (Math.random() - 0.5) * 6, 'hail'); this.sy.hailHit = true;
        if (this.phase === 'fall' && this.noSave) { this.hz.crack(d.x, d.y, this.crackT!); this.pop(this.ax, this.ay + 1.3, 'ICE!', 'e r'); this.hitStop = Math.max(this.hitStop, 0.22); this.shake = Math.max(this.shake, 0.7); this.fx.ice(this.ax, this.ay - 0.4, 1.8); this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on'); this.host.vibrate(120); }   // it got him: a big shatter right on him, and the glass there stays cracked
      } else if (finD) { h.fin = 2; this.win(); }
    }
    if (h.dots.length) return;
    // that volley is done: a breather, shorter each time
    h.phase = 'calm'; h.t = 0; h.vol++; h.gap = THREE.MathUtils.lerp(2.6, 1.3, Math.min(1, this.got / LEVELS[this.lv].need));
    if (h.vol === 1) this.beat('hailv');
    if (HAIL2 && !h.fin) this.h2Done();
  }
  // ---- ?hail2 ----
  /** the ice took it: it counts, like a plunged one (no splat left: the ice scrubs the glass) */
  private iceKill(k: Thing, quiet = false) {
    const v = LEVELS[this.lv]; k.pop = 0; this.guts(k.x, k.y, k.col ?? GOO[0], 14); this.snd('squish', () => this.host.audio.squish(1.25), { pan: this.panX(k.x), rate: 1.1 + Math.random() * 0.2 });
    if (this.result) return;
    this.got = Math.min(this.got + 1, v.need); this.addBugCoin(k.x, k.y, 1); this.hl.ice++;
    if (!quiet) this.pop(k.x, k.y + 1.1, 'ICED +1', 'g'); this.goalText();
    if (this.got >= v.need && !this.hl.fin) { this.hl.fin = 1; if (this.hl.phase === 'calm') { this.hl.t = 0; this.hl.gap = 0.9; } }
  }
  private h2Ok(k: Thing) { return k.kind === 'small' && this.live(k) && !k.gold && k.boss === undefined && !k.sp && k.gait !== 'jack' && k.qf === undefined && !k.zb && !k.ss && k.swell === undefined && !k.mad && k.shiny === undefined && !k.rb; }
  /** ice coming: the bugs near him run to hide under Dad. If he leaves his dot early they see him go and scatter */
  private h2Hide(dt: number) {
    const h = this.hl, me = h.dots.find((d) => d.me); if (!me) return;
    const left = me.at - h.t, hang = this.phase === 'hang', inDot = hang && Math.hypot(this.ax - me.x, this.ay - 0.4 - me.y) < me.r + 0.5;
    if (inDot) {
      const tx = this.ax, ty = this.ay - 0.55;
      for (const k of this.things) { if (!this.h2Ok(k)) continue; const dx = tx - k.x, dy = ty - k.y, d = Math.hypot(dx, dy); if (d > 4.2 || d < 0.6) continue;
        if (k.hop) continue; if (k.gait) k.daze = Math.max(k.daze ?? 0, 0.2);   // it stops its walking to run for cover
        const v = Math.min(d - 0.6, dt * 3.4); k.x += dx / d * v; k.y += dy / d * v; k.m.rotation.z = Math.sin(k.born * 22) * 0.15; if (k.body && Math.random() < dt * 3) this.feel(k, 'cower', 0.6, tx, ty + 2); }
      return;
    }
    if (me.seen || left < H2_LATE || h.t < 0.25) return;
    me.seen = true;   // he went too soon: they saw, and they run back out
    let n = 0; for (const k of this.things) { if (!this.h2Ok(k)) continue; const a = Math.atan2(k.y - me.y, k.x - me.x), d = Math.hypot(k.x - me.x, k.y - me.y); if (d > me.r + 0.6) continue; k.scx = Math.cos(a) * 12; k.scy = Math.sin(a) * 9; n++; if (n === 1) this.emote(k, '!'); }
  }
  /** a stone came down: every bug under it is iced, and the goo there is scrubbed off */
  private h2Land(d: Hail) {
    let n = 0; for (const k of this.things) if (this.h2Ok(k) && Math.hypot(k.x - d.x, k.y - d.y) < d.r + 0.3) { this.iceKill(k, true); n++; }
    if (n && !this.result) this.pop(d.x, d.y + 1.3, n > 1 ? `ICED x${n}` : 'ICED +1', 'g');
    for (const k of this.things) if (k.kind === 'tox' && k.pop === undefined && Math.hypot(k.x - d.x, k.y - d.y) < d.r + 0.5) k.pop = 0;
  }
  /** that volley is done: a combo if the ice got two or more; the next one comes quick in a swarm, slow between */
  private h2Done() {
    const h = this.hl, n = h.ice; h.ice = 0;
    if (n >= 2) {
      this.banner('ICE COMBO', `x${n}`, 1.2); this.addBugCoin(undefined, undefined, n - 1); this.hitStop = Math.max(this.hitStop, 0.08); this.host.vibrate(40);
      this.snd('combo', () => [784, 988, 1319].forEach((f, i) => this.host.audio.tone('triangle', f, f, 0.12, 0.16, i * 0.06)), { vol: 0.8 });
      if (n >= 3) this.say(['I planned that.', 'Me and the sky.', 'I’m on a roll.', 'Taking credit.'][Math.floor(Math.random() * 4)], 1.8);
    }
    h.gap = this.wv.on && this.wv.st !== 'swarm' ? 3.6 : 1.1;   // the swarms are the storm; between them a shower now and then
  }
  /** the big one stays: an ice rock on the glass */
  private h2Rock(d: Hail) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(H2_ROCK, 1), this.iceM!); m.position.set(d.x, d.y, GZ + 0.25); m.scale.set(1, 0.92, 0.6); m.renderOrder = 6; this.layer.add(m);
    { const path = new THREE.Mesh(new THREE.PlaneGeometry(H2_ROCK * 1.7, 14), new THREE.MeshBasicMaterial({ color: 0xff3b2a, transparent: true, opacity: 0.16, depthWrite: false, depthTest: false, toneMapped: false })); path.position.set(0, -7.2, -0.2); path.scale.set(1, 1 / 0.92, 1); path.renderOrder = 4; m.add(path); }   // a faint red lane: where it is sliding
    this.hl.rocks.push({ m, x: d.x, y: d.y, r: H2_ROCK, t: 0 }); this.shake = Math.max(this.shake, 0.5); this.host.vibrate(60);
  }
  /** rocks slide down the glass and flatten bugs on the way. They knock him off if they reach him. Flick onto one and it shatters, icing every bug near it */
  private h2Rocks(dt: number) {
    const h = this.hl, landed = this.phase === 'hang' && h.lph === 'jump'; h.lph = this.phase;
    for (let i = h.rocks.length - 1; i >= 0; i--) {
      const r = h.rocks[i]; r.t += dt; r.y -= dt * Math.min(0.4, r.t * 0.3); r.m.position.set(r.x + Math.sin(r.t * 9) * 0.02, r.y, GZ + 0.25); 
      const bye = () => { this.layer.remove(r.m); h.rocks.splice(i, 1); this.fx.ice(r.x, r.y, 1.6); };
      if (landed && Math.hypot(this.ax - r.x, this.ay - r.y) < r.r + 0.55) {   // SMASH
        bye(); this.shake = 0.8; this.hitStop = 0.22; this.camPunch = 2; this.host.vibrate(110); this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
        this.snd('hail_big', () => this.host.audio.clunk(), { rate: 0.7 }); this.sx.play('slam', { vol: 0.8 }); for (let j = 0; j < 6; j++) { const a = j / 6 * 6.283; this.stars(r.x + Math.cos(a) * 1.4, r.y + Math.sin(a) * 1.4); }
        if (!this.result) this.pop(r.x, r.y + 1.6, 'SMASH!', 'g');
        let n = 0; for (const k of this.things) if (this.h2Ok(k) && Math.hypot(k.x - r.x, k.y - r.y) < 2.9) { this.iceKill(k, true); n++; } if (n > 1 && !this.result) this.pop(r.x, r.y + 0.4, `ICED x${n}`, 'g');
        this.say(['Somebody’s paying.', 'Ice. Handled.', 'Still got it.'][Math.floor(Math.random() * 3)], 1.5); h.ice = 0; continue;
      }
      for (const k of this.things) if (this.h2Ok(k) && Math.hypot(k.x - r.x, k.y - r.y) < r.r + 0.25) this.iceKill(k);
      for (const k of this.things) if (k.kind === 'tox' && k.pop === undefined && Math.hypot(k.x - r.x, k.y - r.y) < r.r + 0.3) k.pop = 0;
      if (this.phase === 'hang' && !landed && this.t > 0.1) { const sx = Math.sin(this.th), cy = Math.cos(this.th); if ([[this.ax, this.ay], [this.ax + sx * L * 0.6, this.ay - cy * L * 0.6]].some(([px, py]) => Math.hypot(px - r.x, py - r.y) < r.r + 0.15)) { bye(); this.knock('Rock. Sure. Why not.', (this.ax > r.x ? 1 : -1) * 4, 'hail'); this.sy.hailHit = true; continue; } }
      if (r.y < -this.gh + this.dashH - 0.5) bye();
    }
  }
  private wipeX = 0;
  private wipe(side = 0) {
    this.wipeX = side * 9; this.cause = 'wiper'; if (this.webStick > 0) { this.cause = 'web'; this.webStick = 0; this.webOff(true); }
    this.go('wiped'); this.hitStop = 0.12; this.shake = 0.4; this.wipeV = this.speed() * 0.7; this.smearT = 0;
    this.ui.flash.classList.remove('on'); void this.ui.flash.offsetWidth; this.ui.flash.classList.add('on');
    this.snd('wiped', () => { this.host.audio.oof(); this.host.audio.clunk(); }); this.host.vibrate(70);
    this.dad!.eyeShut = 0.3; this.target = { ...HANG, UpperArm_L: [0.2, 0, 2.0], UpperArm_R: [0.2, 0, -2.0], UpperLeg_L: [0, 0, 0.5], UpperLeg_R: [0, 0, -0.5] }; this.poseK = 30;
    this.ui.score.style.opacity = '0.35'; this.ui.say.classList.remove('on');
  }
  private end() {
    const o = this.ui.over, v = LEVELS[this.lv], win = this.result === 'win';
    if (win && this.sy.gold >= 1) this.notes.add('gold');
    const nk = [...this.notes], tk: [string, string, string] = win ? (nk.length ? ((k) => next('a.' + k, AFTER[k]))(nk[Math.floor(Math.random() * nk.length)]) : v.story ? AFTER.street[0] : this.moment ?? this.nextChat())
      : (this.failLine ?? (AFTER[this.cause] ? next('a.' + this.cause, AFTER[this.cause]) : null) ?? this.moment ?? ['', '', ((l) => l[Math.floor(Math.random() * l.length)])(LINES.filter((x) => v.wiper || !/wiper|washer/i.test(x)))]);
    const why = WHY[this.cause] ?? WHY.fall;
    (o.querySelector('.k') as HTMLElement).textContent = win ? (v.to ?? 'YOU MADE IT TO') : v.name;
    const n = o.querySelector('.n') as HTMLElement; n.textContent = win ? v.name : this.cause === 'boss' && v.boss ? `${v.boss.name} ${why[1]}` : why[1]; n.style.fontSize = win ? '30px' : '25px'; n.style.lineHeight = '1.1';
    const b = o.querySelector('.b') as HTMLElement; b.classList.remove('new');
    if (win) {
      const m = this.sgs[this.lv] || 0, had = this.sy.had, l = this.starList(), g = this.starGoals();
      b.innerHTML = `<div class="stars">${[0, 1, 2].map((i) => `<b class="${m >> i & 1 ? 'y' : ''}${(m & ~had) >> i & 1 ? ' nu' : ''}">★</b>`).join('')}</div>`
        + `<div class="why">${g.map(([ic, t], i) => `<div class="${m >> i & 1 ? 'y' : ''}"><em>${m >> i & 1 ? '★' : '☆'}</em>${this.ic(ic)}<span>${t}${m >> i & 1 ? '' : ' <i>' + l[i][1] + '</i>'}</span></div>`).join('')}</div>`
        + this.sweepHTML() + this.dailyHTML()
        + this.bellyRow() + this.hz.ggRow() + this.jarHTML(this.save.bugs, this.run + this.sy.dly);
    } else {
      b.innerHTML = (this.cause === 'wiper' || this.cause === 'spr' ? '' : `<div class="got">${this.ic(why[0])}<span>${why[2]}</span></div>`)   // the wiper tip isn't needed on the card (Luke 2026-12-13)
        + `<div class="short">${this.sy.bossPh !== 'none' && v.boss ? `${v.boss.name} HAD ${this.sy.bossHp} LEFT` : `${Math.max(0, v.need - this.got - (v.boss?.hp ?? 0))} BUGS SHORT OF THE STOP`}</div>`
        + this.bellyRow() + this.hz.ggRow() + (this.run ? this.jarHTML(this.save.bugs, this.run, true) : '');
    }
    (o.querySelector('.q') as HTMLElement).innerHTML = this.talk(tk[1] ? [tk[0], tk[1], ''] : tk); this.ui.car.classList.remove('on');
    (o.querySelector('.t') as HTMLElement).textContent = win ? 'TAP FOR THE MAP' : SKM ? 'GO' : 'TAP TO TRY AGAIN'; this.paintIcons();
    o.classList.toggle('lose', !win); o.classList.remove('all'); clearInterval(this.rpTm);
    if (!win) {   // the title, and the replay flicking through its frames (the last one held a moment)
      const ft = o.querySelector('.ft') as HTMLElement, title = this.cause === 'boss' && v.boss ? `${v.boss.name}!` : FAIL_TITLE[this.cause] ?? 'LET GO!';
      ft.innerHTML = title.split('').map((c, i) => `<span style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join(''); ft.style.fontSize = `${Math.min(58, Math.floor(400 / title.length))}px`;
      const imgs = this.rp?.imgs ?? [], rp = o.querySelector('.rp') as HTMLElement, im = rp.querySelector('img') as HTMLImageElement; this.rp = null; this.lastRp = imgs;
      rp.style.display = imgs.length ? '' : 'none';
      if (imgs.length) { let i = 0, hold = 0; im.src = imgs[0]; this.rpTm = window.setInterval(() => { if (i === imgs.length - 1 && hold++ < 4) return; hold = 0; i = (i + 1) % imgs.length; im.src = imgs[i]; }, 140); }
      setTimeout(() => { if (this.result === 'lose' && this.phase === 'over') { this.shake = 0.5; this.snd('slam', () => this.host.audio.thonk()); this.host.vibrate(60); } }, 120);   // the title lands
    }
    this.goShow(true, win ? 'next' : 'redo');
    o.classList.remove('pic'); o.classList.toggle('win', win); o.classList.add('on'); this.ui.say.classList.remove('on'); this.fitOver(); setTimeout(() => this.fitOver(), 450); if (win) this.celebrate(); this.ui.goal.classList.remove('on'); this.ui.stop.classList.remove('on'); this.ui.chain.classList.remove('on'); this.ui.pts.classList.remove('on'); this.ui.hud.classList.remove('on'); this.ui.warn.classList.remove('on');
    this.go('over');
  }

  /** made the stop (Luke 2026-12-12, the Angry Birds way of showing it): warm rays behind the card, confetti, the stars pop in one at a time with a ding each, and a spare plunger is shown big on its own first */
  private celebrate() {
    const c = this.ui.cele, cf = c.querySelector('.cf') as HTMLElement, cols = ['#ffd23c', '#e8452f', '#3f8fd9', '#7cc23a', '#ff7aa8', '#fbf8f0'];
    let h = ''; for (let i = 0; i < 46; i++) { const x = Math.random() * 100, d = Math.random() * 0.9, t = 2.2 + Math.random() * 1.6, w = 6 + Math.random() * 7, r = Math.random() * 720 - 360, sx = (Math.random() - 0.5) * 120; h += `<i style="left:${x.toFixed(1)}%;width:${w.toFixed(0)}px;height:${(w * (0.4 + Math.random() * 0.5)).toFixed(0)}px;background:${cols[i % cols.length]};animation-delay:${d.toFixed(2)}s;animation-duration:${t.toFixed(2)}s;--r:${r.toFixed(0)}deg;--sx:${sx.toFixed(0)}px;--fx:${Math.round((3 + Math.random() * 7) * 360)}deg"></i>`; }
    cf.innerHTML = h; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
    const m = this.sgs[this.lv] || 0; let k = 0; for (let i = 0; i < 3; i++) if (m >> i & 1) { const f = 660 * Math.pow(2, k * 4 / 12), kk = k; this.snd('star', () => { this.host.audio.tone('triangle', f, f * 1.5, 0.18, 0.16, 0.45 + i * 0.32); this.host.audio.tone('sine', f * 2, f * 2, 0.3, 0.06, 0.45 + i * 0.32); }, { take: kk, at: 0.45 + i * 0.32 }); k++; }
    this.mu.sting('win', 0.55); this.snd('win', () => { this.host.audio.tone('square', 392, 392, 0.1, 0.05, 0.1); this.host.audio.tone('square', 523, 523, 0.1, 0.05, 0.2); this.host.audio.tone('square', 784, 784, 0.25, 0.06, 0.3); });
    if (this.runSp) setTimeout(() => { if (this.result === 'win' && this.ui.over.classList.contains('on')) this.reward(svg('spare'), this.runSp > 1 ? `+${this.runSp} SPARE PLUNGERS!` : 'SPARE PLUNGER!', 'FROM THE BUG JAR'); }, 1700);
  }
  /** a reward shown big in the middle on a dimmed screen, with sparkle and one short line. Tap (or wait) and it goes */
  private reward(pic: string, big: string, small: string) {
    this.el.querySelector('.rw')?.remove();
    const e = document.createElement('div'); e.className = 'rw'; e.innerHTML = `<i class="ry"></i><div class="it">${pic}</div><b>${big}</b><small>${small}</small><em>TAP</em>`;
    for (let i = 0; i < 8; i++) { const s = document.createElement('s'); s.style.setProperty('--a', `${i * 45 + 20}deg`); s.style.animationDelay = `${0.3 + i * 0.08}s`; e.appendChild(s); }
    const go = () => { e.classList.add('out'); setTimeout(() => e.remove(), 300); };
    e.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); this.snd('click', () => this.host.audio.click()); go(); });
    this.el.appendChild(e); setTimeout(() => { if (e.isConnected) go(); }, 3200);
    this.host.audio.magic(); this.host.vibrate(60);
  }
  private addMark(kind: Mark['kind'], x: number, y: number) {
    const mm = new THREE.MeshBasicMaterial({ map: kind === 'fog' || kind === 'smear' ? this.fogT : this.ringT, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.6 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mm);
    m.scale.setScalar(kind === 'ring' ? CUP * 1.35 : kind === 'smear' ? 0.9 : 0.9); m.position.set(x, y, GZ + 0.012); m.renderOrder = 6; this.layer.add(m);
    this.marks.push({ m, t: 0, life: kind === 'ring' ? 0.9 : kind === 'wave' ? 0.28 : kind === 'smear' ? 2.2 : 2.2, kind });
  }
  private powT: THREE.Texture | null = null; private powG: THREE.PlaneGeometry | null = null;
  /** the hit itself: a quick burst of light in the bug's own colour, out from under the cup */
  private pow(x: number, y: number, col: number, n: number) {
    this.powT ??= canvasTex(256, 256, (g) => {
      g.clearRect(0, 0, 256, 256); let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const c = g.createRadialGradient(128, 128, 0, 128, 128, 120); c.addColorStop(0, 'rgba(255,255,255,.95)'); c.addColorStop(0.28, 'rgba(255,255,255,.5)'); c.addColorStop(0.6, 'rgba(255,255,255,.12)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(0, 0, 256, 256);
      g.translate(128, 128); for (let i = 0; i < 16; i++) { const a = (i + rnd() * 0.7) / 16 * 6.283, r1 = 70 + rnd() * 56, w = 0.05 + rnd() * 0.06, r0 = 22; const sp = g.createLinearGradient(Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * r1, Math.sin(a) * r1); sp.addColorStop(0, 'rgba(255,255,255,.9)'); sp.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sp; g.beginPath(); g.moveTo(Math.cos(a - w) * r0, Math.sin(a - w) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.lineTo(Math.cos(a + w) * r0, Math.sin(a + w) * r0); g.closePath(); g.fill(); }
    });
    const m = new THREE.Mesh(this.powG ??= new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.powT, color: new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.5), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
    m.position.set(x, y, GZ + 0.014); m.rotation.z = Math.random() * 6.283; m.renderOrder = 6; m.scale.setScalar(0.1); this.layer.add(m);
    this.marks.push({ m, t: 0, life: 0.3, kind: 'pow', s: Math.min(6.5, 2.7 + n * 0.09) });
  }
  private markStep(dt: number) {
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const k = this.marks[i]; k.t += dt; const u = k.t / k.life; const mm = k.m.material as THREE.MeshBasicMaterial;
      if (k.kind === 'drip') { if (k.t < 0) { mm.opacity = 0; continue; } const r = k.s || 0.2, sp = 0.18 + 0.5 * Math.min(1, k.t / 0.6) * r; k.m.position.y -= dt * sp * (this.phase === 'ready' ? 0 : 1); k.m.scale.set(r * (1 - 0.35 * u), r * (1.15 + 1.6 * Math.min(1, u * 1.5)), 1); mm.opacity = Math.min(1, k.t * 8) * Math.max(0, 1 - Math.max(0, u - 0.6) / 0.4); if (u >= 1) { this.layer.remove(k.m); this.marks.splice(i, 1); } continue; }
      if (k.kind === 'pow') { const e = 1 - (1 - Math.min(1, u)) ** 3; k.m.scale.setScalar((k.s || 3) * (0.35 + 0.65 * e)); mm.opacity = 0.9 * Math.max(0, 1 - u) ** 1.4; }
      else if (k.kind === 'wave') { k.m.scale.setScalar(CUP * (1.3 + u * 2.4)); mm.opacity = 0.9 * (1 - u); }
      else mm.opacity = (k.kind === 'ring' ? 0.3 : k.life > 1e8 ? 0.95 : 0.7) * Math.max(0, 1 - u * u);
      if (u >= 1) { this.layer.remove(k.m); this.marks.splice(i, 1); }
    }
  }

  // ---------------------------------------------------------------- Dad and the plunger on screen
  /** Luke 2026-12-14: in the chaos you lose Dad behind the bugs (they sit on the glass, nearer you). A soft ring round him, drawn over everything, so he always reads */
  private dadRing: THREE.Mesh | null = null;
  private dadRingStep() {
    if (!this.dadRing) {
      const tex = canvasTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.lineWidth = 16; g.strokeStyle = 'rgba(20,18,42,.55)'; g.beginPath(); g.arc(128, 128, 104, 0, 6.283); g.stroke(); g.lineWidth = 8; g.strokeStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(128, 128, 104, 0, 6.283); g.stroke(); });
      this.dadRing = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); this.dadRing.renderOrder = 7; this.layer.add(this.dadRing);
    }
    const r = this.dadRing, sp = this.dad?.nodes.Spine ?? this.dad?.nodes.Hips, on = !!sp && (this.phase === 'hang' || this.phase === 'jump') && !this.result && this.bugs() >= 3;
    const mt = r.material as THREE.MeshBasicMaterial; mt.opacity += ((on ? 0.6 : 0) - mt.opacity) * 0.15; r.visible = mt.opacity > 0.02;
    if (sp && r.visible) { const v = new THREE.Vector3(); sp.getWorldPosition(v); r.position.copy(v); r.scale.setScalar(2.3); }
  }
  private place(dt: number) {
    const dad = this.dad!; this.dadRingStep();
    const hanging = this.phase === 'hang' || this.phase === 'ready', wiped = this.phase === 'wiped';
    let tilt = hanging ? this.th : wiped ? this.tilt * 0.9 : THREE.MathUtils.clamp(this.phase === 'jump' ? -(this.jump.x1 - this.jump.x0) * 0.06 : -this.vx * 0.05, -0.6, 0.6);
    if (!hanging) tilt = this.tilt + (tilt - this.tilt) * Math.min(1, dt * 8);
    this.tilt = tilt;
    let z = this.z;
    const face = GZ - 0.42;
    if (hanging && this.smooshT >= 0) {
      const s = this.smooshT; z = s < 0.07 ? (s / 0.07) * face : s < 0.45 ? face : Math.max(0, face * (1 - (s - 0.45) / 0.2));
      if (s > 0.06 && s - dt <= 0.06) { this.host.audio.smoosh(); const v = new THREE.Vector3(); dad.nodes.Head?.getWorldPosition(v); this.addMark('fog', v.x, v.y); if (this.smQuiet) { this.smQuiet = false; this.say(PW_SAY[this.pwSay++ % PW_SAY.length], 1.3); this.beat('power'); } else if (Math.random() < 0.25) this.say('Clean your screen.', 0.9); }
      if (s > 0.7) this.smooshT = -1;
    }
    if (wiped) z = face;
    this.hold.position.set(this.x, this.y, z);
    if (this.jitT > 0) { const a = Math.min(1, this.jitT * 1.6); this.hold.position.x += (Math.random() - 0.5) * 0.16 * a; this.hold.position.y += (Math.random() - 0.5) * 0.08 * a; }   // the coffee shakes
    if (!this.pwr && this.diveA) { this.diveA *= Math.exp(-dt * 9); if (Math.abs(this.diveA) < 0.01 || this.phase !== 'hang') this.diveA = 0; }
    this.hold.rotation.z = tilt + (this.jitT > 0 ? (Math.random() - 0.5) * 0.14 * Math.min(1, this.jitT * 1.6) : 0); this.hold.rotation.x = this.diveA;
    this.hold.rotation.y += ((hanging || wiped ? 0.1 : this.pwr ? 0 : this.phase === 'jump' ? Math.sign(this.jump.x1 - this.jump.x0 || 1) * 0.5 : 0.3) - this.hold.rotation.y) * Math.min(1, dt * 8);
    const head = dad.nodes.Head; if (head) { const sm = wiped || (hanging && this.smooshT > 0.06 && this.smooshT < 0.5) ? 1 : 0; const want = sm ? 0.72 : 1; const cur = head.scale.z + (want - head.scale.z) * Math.min(1, dt * 30); head.scale.set(1 + (1 - cur) * 0.5, 1 + (1 - cur) * 0.3, cur); }
    const k = Math.min(1, dt * this.poseK);
    const o: Ov = {};
    for (const b of new Set([...Object.keys(this.cur), ...Object.keys(this.target)])) {
      const a = this.cur[b] ?? [0, 0, 0], t = this.target[b] ?? [0, 0, 0];
      o[b] = [a[0] + (t[0] - a[0]) * k, a[1] + (t[1] - a[1]) * k, a[2] + (t[2] - a[2]) * k];
    }
    this.cur = o;
    const f: Ov = {}; for (const b in o) f[b] = o[b].slice() as [number, number, number];
    if (hanging) { const lag = -this.w * 0.2; for (const b of ['UpperLeg_L', 'UpperLeg_R']) if (f[b]) f[b][0] += lag; if (f.UpperLeg_L) f.UpperLeg_L[2] += this.w * 0.06; if (f.UpperLeg_R) f.UpperLeg_R[2] += this.w * 0.06; }
    if (this.phase === 'fall' || (this.phase === 'jump' && this.target === FLY)) {
      const w1 = Math.sin(this.t * 22), w2 = Math.sin(this.t * 17 + 1), a = this.phase === 'fall' ? (this.t < 0.34 ? 0.08 : 1.15) : 0.5;   // a fall: the realization first, then the flail
      for (const [b, ax, v] of [['UpperArm_L', 2, 0.5 * w1], ['LowerArm_L', 0, 0.5 * w2], ['UpperLeg_L', 0, 0.6 * w2], ['UpperLeg_R', 0, -0.6 * w1], ['LowerLeg_L', 0, 0.3 + 0.4 * w1], ['LowerLeg_R', 0, 0.3 + 0.4 * w2]] as [string, number, number][]) { if (!f[b]) f[b] = [0, 0, 0]; f[b][ax] += v * a; }
    }
    this.acting(dt, f);
    dad.ov = f; dad.ovW = 1;
    dad.update(dt);
    const hp = new THREE.Vector3();
    if (dad.nodes.Hips) { dad.nodes.Hips.getWorldPosition(hp); this.hold.worldToLocal(hp); dad.root.position.sub(hp); if (DADBOB) dad.root.position.y -= BOB_DROP; }
    if (TINY && dad.nodes.Hand_R) {   // the tiny-body bobblehead hangs by his right fist beside his big head: slide him over (and up) so that fist is under the cup
      const hd = new THREE.Vector3(); dad.nodes.Hand_R.getWorldPosition(hd); this.hold.worldToLocal(hd);
      const on = this.phase === 'hang' || this.phase === 'ready' || this.phase === 'wiped' || (this.phase === 'jump' && this.target === STAB);
      this.tinyK += ((on ? 1 : 0) - this.tinyK) * Math.min(1, dt * 12);
      dad.root.position.x -= hd.x * this.tinyK; dad.root.position.y += TINY_UP * this.tinyK; }   // the toy Dad hangs a little lower, so the stick shows between the cup and his fists
    this.hold.updateMatrixWorld(true);
    this.placePlunger();
    // while the thumb is dragging: a ghost ring where the cup would land
    const dg = this.drag, lv = dg ? this.flickVec(dg) : null;
    if (dg && lv && Math.hypot(lv.x, lv.y) >= TAP_MAX && this.phase !== 'over' && this.phase !== 'wiped') { const a = this.aim(lv); this.ghost.visible = true; let gx = THREE.MathUtils.clamp(a.x, -this.gw + 0.6, this.gw - 0.6), gy = THREE.MathUtils.clamp(a.y, -this.gh + L + 0.6 + this.dashH, this.gh - 1.4), col = 0xffffff;
      // yellow = it will lock onto that bug, red = a splat, it will slip, white = bare glass
      { let bd = this.joe > 0 ? 2.1 : 1.35, hit: Thing | undefined; for (const k of this.things) if (k.kind !== 'wide' && k.sp !== 'spider' && (k.kind !== 'tox' || this.sq()) && this.live(k)) { const d = Math.hypot(k.x - gx, k.y - gy); if (d < bd) { bd = d; hit = k; } }
        if (hit) { gx = hit.x; gy = hit.y; col = 0xffd23c; } else if (!this.sq() && this.things.some((k) => k.kind === 'tox' && !k.stain && this.live(k) && Math.hypot(k.x - gx, k.y - gy) < 0.7)) col = 0xff3b2a; }
      (this.ghost.material as THREE.MeshBasicMaterial).color.setHex(col); this.ghost.scale.setScalar(col === 0xffffff ? 1 : 1.25); this.ghost.position.set(gx, gy, GZ + 0.02); } else this.ghost.visible = false;
    this.placeSay();
  }
  /** the animation pass: Dad's acting on top of the pose (dadlife.ts) and the family's reflection in the glass (carfolk.ts). Looks only */
  private acting(dt: number, f: Ov) {
    const dad = this.dad!, hanging = this.phase === 'hang' || this.phase === 'ready', w = this.wp;
    // a near miss: the wiper blade sweeps past close while he hangs on (and it does not get him)
    if (w.phase === 'sweep' && hanging) { const p = this.pivot(), a = Math.atan2(this.ay - L * 0.5 - p.y, this.ax - p.x), d = (a - w.ang) * (w.dir > 0 ? 1 : -1); if (!this.nearW && d > 0 && d < 0.3) { this.nearW = true; this.life.kick('flinch', 1, w.dir > 0 ? 1 : -1); this.folk.react('gasp'); } }
    else if (w.phase !== 'sweep') this.nearW = false;
    let look: { x: number; y: number } | null = null, bd = 6;
    for (const k of this.things) if (k.kind === 'small' && k.pop === undefined && this.live(k)) { const dx = k.x - this.x, dy = k.y - (this.y + 0.9), d = Math.hypot(dx, dy); if (d < bd) { bd = d; look = { x: dx, y: dy }; } }
    const eye = this.life.step(dt, f, { phase: this.phase, u: this.phase === 'hang' ? Math.min(1, this.grip / this.gripMax) : 0, calm: this.calm(), fev: this.fev > 0, brace: this.bracing() || this.sw.lock > 0.5, swG: this.swG(), stuck: this.stuckT > 0 || this.webStick > 0, warn: w.phase === 'warn' ? (w.dir > 0 ? 1 : -1) : 0, look });
    dad.squashV += this.life.kickSq; this.life.kickSq = 0;
    if (this.phase === 'hang' || this.phase === 'ready' || this.phase === 'jump' || this.phase === 'fall') dad.eyeShut = eye;
    this.face?.step(dt, { phase: this.phase, stab: this.phase === 'jump' && this.target === STAB, t: this.t, u: this.phase === 'hang' ? Math.min(1, this.grip / this.gripMax) : 0, warn: w.phase === 'warn' ? (w.dir > 0 ? 1 : -1) : 0, look,
      jx: this.jump.x1 - this.jump.x0, jy: this.jump.y1 - this.jump.y0, pwr: !!this.pwr, smoosh: this.phase === 'wiped' || (hanging && this.smooshT > 0.06 && this.smooshT < 0.5),
      lidMax: eye, ev: (k) => this.life.age(k) });
    this.folk.lean = this.phase === 'hang' ? THREE.MathUtils.clamp((this.grip / this.gripMax - 0.6) / 0.4, 0, 1) : 0;
    this.folk.step(dt, this.gw, -this.gh + this.dashH, GZ - 0.03, this.active && !this.onMap && !FOLK_OFF, this.swG(), FOLK_A);
  }
  fistGap = 0;
  /** the bobblehead Dad's moving face (plunger_main.ts builds it once his model is in) */
  face: DadFace | null = null;
  private placePlunger() {
    const d = this.dad!, H = new THREE.Vector3(), b = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
    // the stick is ALWAYS in his right fist; the left fist shares it only while the two fists are really together
    // (it used to sit halfway between his hands, so with his arms apart it floated beside his head)
    if (d.nodes.Hand_R) d.nodes.Hand_R.getWorldPosition(H); else this.hold.getWorldPosition(H);
    if (d.nodes.Hand_L) { d.nodes.Hand_L.getWorldPosition(b); const gap = H.distanceTo(b); this.fistGap = gap; H.lerp(b, 0.5 * (1 - THREE.MathUtils.smoothstep(gap, FIST_NEAR, FIST_FAR))); }
    const at = new THREE.Vector3(), q = new THREE.Quaternion();
    const carry = () => { const up = this.pwr ? new THREE.Vector3(0, 1, 0).applyQuaternion(this.hold.quaternion) : new THREE.Vector3(Math.sin(this.tilt) * -0.5 + 0.2, 0.7, 0.7).normalize();
      at.copy(H).addScaledVector(up, 1.25); q.setFromUnitVectors(Z, up); };
    this.gauge.visible = false;
    if (this.phase === 'hang' || this.phase === 'ready' || this.phase === 'wiped') {
      at.set(this.ax, this.ay, GZ - 0.07);
      const u = this.phase === 'hang' ? Math.min(1, this.grip / this.gripMax) : 0, peel = u > 0.4 ? (u - 0.4) / 0.6 : 0;
      q.setFromEuler(new THREE.Euler(-peel * 0.32 + Math.sin(this.t * 40) * peel * 0.04, peel * 0.18, 0)); at.z -= peel * 0.1;
      const sq = THREE.MathUtils.clamp(this.squash, -0.6, 1);
      { const lk = 1 + 0.35 * this.sw.lock; this.cup.scale.set(CUP * (1.1 + sq * 0.4) * lk, CUP * (1.1 + sq * 0.4) * lk, CUP * Math.max(0.3, 0.7 - sq * 0.45)); }
      if (CUP2) {   // the toy cup keeps its depth; b: the top lip peels off the glass and the bell hangs toward his hands
        this.cup.scale.z = CUP * Math.max(0.4, 0.95 - sq * 0.5);
        const s = this.sag, tau = SAG_TILT * s, r = 0.6 * this.cup.scale.y, lean = s > 0.02 ? Math.atan2(H.x - this.ax, Math.max(0.2, this.ay - H.y)) * Math.min(1, s) : 0;
        q.setFromEuler(new THREE.Euler(-tau - peel * 0.2 + Math.sin(this.t * 40) * peel * 0.04, peel * 0.18, 0)).premultiply(new THREE.Quaternion().setFromAxisAngle(Z, lean));
        at.set(this.ax + Math.sin(lean) * r * (1 - Math.cos(tau)) * 0.35, this.ay - r * (1 - Math.cos(tau)) * Math.cos(lean) * 0.35, GZ - 0.07 - r * Math.sin(tau) - peel * 0.1);   // (it stays near the middle of the grip ring)
        this.cup.userData.bend(s * SAG_BEND);
      }
      if (this.phase === 'hang') {
        const left = 1 - u; this.gauge.visible = true; this.gauge.geometry.dispose(); this.gauge.geometry = new THREE.RingGeometry(CUP * 0.95, CUP * 1.12, 40, 1, Math.PI / 2, Math.PI * 2 * Math.max(0.001, left));
        this.gauge.position.set(this.ax, this.ay, GZ + 0.03);
        this.gaugeMat.color.setHex(this.sw.lock > 0.5 ? 0x7fe0ff : this.joe > 0 ? (Math.sin(this.t * 18) > 0 ? 0xffd23c : 0xff9a2a) : left > 0.45 ? 0xffffff : left > 0.2 ? 0xf2c14e : 0xe8452f); this.gaugeMat.opacity = left > 0.2 ? 0.9 : 0.6 + 0.35 * Math.sin(this.t * 30);
      }
    } else {
      this.cup.scale.setScalar(CUP);
      carry();
      if (this.phase === 'jump') {
        // the last part of the jump: the cup comes at the glass, at your thumb
        const j = this.jump, u = Math.min(1, j.t / j.dur), e = this.pwr ? THREE.MathUtils.smoothstep(this.pwr.t / PW_T, PW_B, 1) : THREE.MathUtils.smoothstep(u, 0.62, 1);
        if (e > 0) { at.lerp(new THREE.Vector3(j.cx, j.cy, GZ - 0.07), e * e); q.slerp(new THREE.Quaternion(), e * e); }
      }
    }
    if (this.press > 0 && (this.phase === 'hang' || this.phase === 'wiped')) at.z -= PRESS_D * Math.min(1, this.press / (PRESS_T * 0.4));   // a bug that takes more than one hit: it is between the cup and the glass, so the cup sits on its back
    this.cup.position.copy(at); this.cup.quaternion.copy(q);
    if (CUP2) {   // the stick runs from the neck through his fists and a little past them, with a knob on the end
      if (!(this.phase === 'hang' || this.phase === 'ready' || this.phase === 'wiped')) this.cup.userData.bend(this.sag * SAG_BEND);
      const B = this.cup.userData.back(new THREE.Vector3()).multiply(this.cup.scale).applyQuaternion(q).add(at), dir = H.clone().sub(B), n = dir.length() || 1; dir.divideScalar(n);
      const K = H.clone().addScaledVector(dir, 0.2), len = n + 0.26, rod = this.handle.children[0];
      this.handle.position.copy(K); this.handle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.negate());
      rod.scale.y = len; rod.position.y = len / 2; return;
    }
    const back = new THREE.Vector3(0, 0, -0.62).applyQuaternion(q).multiply(this.cup.scale).add(at);
    const dd = back.clone().sub(H), len = Math.max(0.01, dd.length());
    this.handle.position.copy(H).addScaledVector(dd, 0.5);
    this.handle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dd.normalize());
    this.handle.scale.set(1, len, 1);
  }
  private sayT = 0; private carT = 0; private chatT = 3; private chatN = 0; private chatO: number[] = []; 
  /** somebody in the car says something (a dark bubble down by the dash); Dad may answer a beat later */
  /** the waves: which swarm, what it is doing, how dark the sky is and how much sun */
  private wv = { on: false, i: 0, st: 'flow' as 'flow' | 'build' | 'swarm' | 'mop' | 'calm', t: 0, dark: 0, sun: 0, burst: 0, bt: 0, said: false, bz: false, mus: false, swept: false };
  private wvQ: { dim: THREE.Mesh; sun: THREE.Mesh; cloud: THREE.Points; seed: Float32Array } | null = null;
  private wvBuzz: { g: GainNode; o: OscillatorNode[] } | null = null;
  private halfSaid = false; private quipT = -99; private quipN = 0; private quipQ: { k: string; t: [string, string, string]; until: number } | null = null;
  /** talk in the middle of a run (Luke 2026-12-12: the jokes stopped hitting once they reacted to nothing). One short exchange right
   *  after something happens, only once things are calm enough to read it, never in a rush. Returns true when it is said now */
  private beat(key: string, chance = 1): boolean {
    const l = QUIP[key]; if (!l || Math.random() > chance || this.result) return false;
    if (this.time - this.quipT < 10 || this.quipN >= 4 || (this.wv.on && (this.wv.st === 'calm' || this.wv.st === 'mop'))) return false;   // a few a stop, so each one lands
    const t = next('q.' + key, l);
    if (this.calm()) { this.sayNow(t); return true; }
    if (!this.quipQ) this.quipQ = { k: key, t, until: this.time + 2.5 };   // it waits a moment for a calm spot, then it is gone
    return false;
  }
  private calm() { return (this.phase === 'hang' || this.phase === 'jump') && !this.pwr && this.bugs() <= 4 && this.wp.phase === 'rest' && this.sw.phase === 'rest' && (this.sy.bossPh === 'none' || this.sy.bossPh === 'dead') && this.hl.phase === 'calm' && this.stuckT <= 0; }
  private beatStep() {
    const q = this.quipQ; if (!q) return;
    if (this.time > q.until || this.result) { this.quipQ = null; if (!this.moment) this.moment = q.t; return; }
    if (this.time - this.quipT >= 10 && this.calm()) { this.quipQ = null; this.sayNow(q.t); }
  }
  private sayNow(t: [string, string, string]) { this.quipT = this.time; this.quipN++; this.carSay(t[0], t[1], '', 2.6, true); }   // the family line alone, no answer back (Luke 2026-12-13)
  private carSay(who: string, text: string, back = '', secs = 3.8, now = false) {
    if (!text) return;
    if (!now && this.phase !== 'over' && this.phase !== 'out') { if (back && !this.moment) this.moment = [who, text, back]; return; }   // nobody can read in the middle of it: it waits for after
    this.folk.react('talk', who); const c = this.ui.car; c.innerHTML = `<div><div><b>${who}</b>${text}</div>` + (back ? `<div class="re"><b>DAD</b>${back}</div>` : '') + '</div>'; c.classList.remove('two'); c.classList.toggle('kids', who === 'KIDS'); c.classList.toggle('dad', who === 'DAD'); c.classList.add('on');
    const my = ++this.carT; setTimeout(() => { if (this.carT === my) c.classList.remove('on'); }, (secs + (back ? 1.4 : 0)) * 1000);
    if (back) setTimeout(() => { if (this.carT === my) c.classList.add('two'); }, now ? 1000 : 1300);
    this.chatT = 16 + Math.random() * 6;
  }
  private chatStep(dt: number) {
    return;   // the car chat moved to before and after a run
    this.chatT -= dt; if (this.chatT > 0 || this.wp.phase !== 'rest' || this.stopT > 0) return;
    if (this.bugs() >= MAXB - 3) { this.carSay('MOM', 'I can’t see the road.', 'Neither can I. I’m facing you.'); return; }
    if (!this.chatO.length) { this.chatO = CHAT.map((_, i) => i); for (let i = this.chatO.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.chatO[i], this.chatO[j]] = [this.chatO[j], this.chatO[i]]; } }
    const c = CHAT[this.chatO.pop()!]; this.carSay(c[0], c[1], c[2]);
  }
  /** the next of the car lines Luke kept, in turn, never the same one twice running */
  private nextChat(): [string, string, string] { const c = CHAT[this.save.chat % CHAT.length]; this.save.chat++; store(this.save); return c; }
  /** somebody in the car and Dad, as two bubbles: theirs on the left, his on the right (no faces: Luke, 2026-12-12) */
  private talk(t: [string, string, string]) {
    const [who, q, a] = t; let h = '';
    if (q) h += `<div class="tk w-${who.toLowerCase()}"><p><q>${q}</q><b>${who}</b></p></div>`;
    if (a) h += `<div class="tk me"><p><q>${a}</q><b>DAD</b></p></div>`;
    return h;
  }
  // ---------------------------------------------------------------- combos (game feel pass, Luke 2026-12-12: the Candy Crush feeling, no setup needed)
  // STREAK: bug after bug with no bare glass in between. x3 doubles the points, x6 triples, x10 is FEVER.
  // COLOUR BLAST: three of one colour in a row and every bug of that colour on the glass bursts.
  // FEVER: a streak of 10 lights the glass up for a few seconds: more bugs come, points count double, bare glass does not break it.
  private pts = 0; private ptsShown = -1; private fev = 0; private colC = -1; private colN = 0; private chainWas = 0; private chainKey = '';
  private cq: { k: Thing; t: number }[] = []; private colRingG: THREE.RingGeometry | null = null;
  private mult() { return tier(this.chain) * (this.fev > 0 ? 2 : 1); }
  private fevK() { return this.fev > 0 ? 1.6 : 1; }
  private gain(n: number) { this.pts += n; this.ptsDraw(); if (this.pts >= ptsStar(LEVELS[this.lv].need) && !(this.sy.lit & 4)) this.starCheck(); }
  private ptsDraw() {
    const e = this.ui.pts; if (!e) return; const goal = ptsStar(LEVELS[this.lv].need);
    if (this.pts === this.ptsShown) return; const up = this.pts > this.ptsShown && this.ptsShown >= 0; this.ptsShown = this.pts;
    e.innerHTML = `<b>${this.pts.toLocaleString('en-US')}</b><small${this.pts >= goal ? ' class="y"' : ''}>★ ${goal.toLocaleString('en-US')}</small>`;
    if (up) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
  }
  /** one plunged bug: points (times the streak), a note that climbs with the streak, and the colour count */
  private combo(k: Thing, label = true) {
    if (SKM) { this.gain(PTS); return; }   // the one-skill tests: no multipliers, blasts or fever
    const m = this.mult(), add = PTS * m * (k.gr ? 2 : k.gold ? 5 : 1) * (k.sp ? 3 : 1) * (k.boss !== undefined ? 3 : 1), t = tier(this.chain);
    this.gain(add);
    if (label) this.pop(k.x, k.y + 0.55, '+' + add, `pt t${t}${this.fev > 0 ? ' fv' : ''}`);
    if (this.chain >= 2) { const f = 392 * Math.pow(2, Math.min(this.chain - 2, 16) / 12); if (this.sx.has('tick')) { const r = f / 523.25; this.sx.play('tick', { rate: r, at: 0.05 }); if (this.fev > 0) this.sx.play('tick', { rate: r * 2, at: 0.09, vol: 0.5 }); } else { this.host.audio.tone('triangle', f, f * 1.5, 0.1, 0.07, 0.03); if (this.fev > 0) this.host.audio.tone('sine', f * 2, f * 2, 0.12, 0.04, 0.06); } this.sx.play('coin', { at: 0.12, rate: 1 + Math.min(this.chain, 16) * 0.012 }); }
    if (this.chain >= 3 && this.chain % 3 === 0) this.pwAdd();   // a streak fills the power plunge faster
    if (this.chain === 3 || this.chain === 6) this.tierUp(tier(this.chain));
    if (this.chain >= FEVER_AT && this.chain % FEVER_AT === 0) this.feverOn();
    if (k.ci !== undefined && !k.gold && k.boss === undefined && k.swell === undefined && !k.sp) {
      if (k.ci === this.colC) this.colN++; else { this.colC = k.ci; this.colN = 1; }
      if (this.colN >= 3) { this.colN = 0; this.colourBlast(k); }
    }
    if (this.chain === (STREAK_STAR[this.lv] ?? 10)) this.starCheck();
    this.chainDraw(true);
  }
  /** x2, x3: the multiplier steps up big in the middle for a beat */
  private tierUp(t: number) {
    this.life.kick('tier', t >= 4 ? 1.3 : 1); this.folk.react('cheer');
    this.shout(`x${t} POINTS!`, TIER_COL[t]); this.snd('tier', () => { this.host.audio.tone('square', 523, 523, 0.07, 0.05); this.host.audio.tone('square', 659, 659, 0.07, 0.05, 0.07); this.host.audio.tone('square', 784 * (t === 3 ? 1.26 : 1), 784 * (t === 3 ? 1.26 : 1), 0.16, 0.06, 0.14); this.host.vibrate(25); }, { take: Math.max(0, Math.min(2, t - 2)) });
  }
  /** a big word slams into the middle of the glass and goes (not a banner: it never covers Dad for long) */
  private shout(text: string, col = '#ffd23c', cls = '') {
    const e = document.createElement('div'); e.className = 'shout ' + cls; e.textContent = text; e.style.color = col; this.el.appendChild(e); setTimeout(() => e.remove(), 1100);
  }
  /** three of one colour in a row: every bug that colour on the glass bursts, nearest first, and the glass flashes that colour */
  private colourBlast(src: Thing) {
    this.life.kick('tier', 1.3); this.folk.react('cheer');
    const col = src.col ?? GOO[src.ci ?? 0], hex = '#' + col.toString(16).padStart(6, '0');
    const all = this.things.filter((o) => o !== src && o.kind === 'small' && o.ci === src.ci && o.boss === undefined && !o.gold && !o.sp && o.swell === undefined && this.live(o) && !this.bq.some((q) => q.k === o));
    for (const o of all) this.cq.push({ k: o, t: 0.1 + Math.hypot(o.x - src.x, o.y - src.y) * 0.05 });
    const bonus = PTS * 5 * this.mult(); this.gain(bonus); this.pop(src.x, src.y + 1.4, `+${bonus}`, 'pt t4');
    this.shout('COLOUR BLAST!', hex, 'cb'); this.tint(hex);
    this.snd('blast', () => { this.host.audio.magic(); this.host.audio.tone('sawtooth', 220, 880, 0.35, 0.08); }); this.host.vibrate(60); this.shake = Math.max(this.shake, 0.35); this.hitStop = Math.max(this.hitStop, 0.06);
    this.fx.burst(src.x, src.y, col, 1.6); this.pwAdd(); this.pwAdd();
    this.teach('blast', src.x, src.y + 1, false);
  }
  /** the whole glass flashes one colour for a moment */
  private tint(hex: string) { const f = this.ui.flash; f.style.background = hex; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); setTimeout(() => { f.style.background = ''; }, 260); }
  private colStep(dt: number) {
    for (let i = this.cq.length - 1; i >= 0; i--) { const q = this.cq[i]; q.t -= dt; if (q.t <= 0) { this.cq.splice(i, 1); this.blastHit(q.k, false, true); } }
    // two of a colour in a row: the rest of that colour on the glass glow, so you can see the third
    const want = this.colN === 2 && !this.result ? this.colC : -1, pulse = 1 + 0.12 * Math.sin(this.time * 12);
    for (const k of this.things) {
      if (k.kind !== 'small') continue; const on = want >= 0 && k.ci === want && k.boss === undefined && !k.gold && !k.sp && k.swell === undefined && this.live(k);
      if (on && !k.cring) { this.colRingG ??= new THREE.RingGeometry(0.62, 0.86, 36); const m = new THREE.Mesh(this.colRingG, new THREE.MeshBasicMaterial({ color: k.col ?? 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, depthTest: false, toneMapped: false, blending: THREE.AdditiveBlending })); m.renderOrder = 7; k.m.add(m); k.cring = m; }
      if (k.cring) { if (!on || k.pop !== undefined) { k.cring.removeFromParent(); (k.cring.material as THREE.Material).dispose(); k.cring = undefined; } else { const sx = Math.abs(k.m.scale.x) || 1; k.cring.position.set(0, 0, 0.04); k.cring.scale.setScalar(pulse * 1.15 / sx); } }
    }
  }
  /** a streak of ten: FEVER. The glass glows, more bugs come, every point counts double for a few seconds */
  private feverOn() {
    this.folk.react('cheer'); this.fev = FEVER_T; this.el.classList.add('fever'); this.shout('FEVER!', '#ff4fb0', 'fv');
    this.snd('fever_on', () => { for (let i = 0; i < 4; i++) { const f = 523 * Math.pow(2, [0, 4, 7, 12][i] / 12); this.host.audio.tone('square', f, f, 0.1, 0.06, i * 0.07); } this.host.audio.magic(); }); this.host.vibrate(80); this.shake = Math.max(this.shake, 0.3); this.pwAdd(); this.pwAdd(); this.pwAdd();
    this.fx.confetti(-this.gw + 0.5, this.gh - 1, 18, 10, 1, 1); this.fx.confetti(this.gw - 0.5, this.gh - 1, 18, 10, 1, -1);
    this.teach('fever', 0, this.gh - 3.2, false, true);
  }
  private feverStep(dt: number) {
    if (this.fev <= 0) return; this.fev -= dt;
    if (this.fev <= 0 || this.result) { this.fev = 0; this.el.classList.remove('fever'); this.snd('fever_off', () => this.host.audio.tone('sine', 880, 330, 0.35, 0.08)); }
    this.chainDraw();
  }
  /** the streak badge under the lives: how long the streak is, what the points are multiplied by, how close FEVER is, and the colour count */
  private chainDraw(bump = false) {
    const c = this.ui.chain; if (!c) return; const f = this.fev > 0, show = (this.chain >= 2 || f) && !this.result && this.phase !== 'ready';
    const pct = Math.round((f ? this.fev / FEVER_T : (this.chain % FEVER_AT) / FEVER_AT) * 100), hex = this.colC >= 0 ? '#' + GOO[this.colC].toString(16).padStart(6, '0') : '#fff';
    const pips = this.colN > 0 ? `<em style="--c:${hex}">${'<i class="y"></i>'.repeat(this.colN)}${'<i></i>'.repeat(3 - this.colN)}</em>` : '';
    const key = `${show}|${this.chain}|${f}|${pct}|${this.colN}|${this.colC}`; if (key === this.chainKey && !bump) return; this.chainKey = key;
    c.classList.toggle('on', show); c.classList.toggle('fv', f); c.dataset.t = String(tier(this.chain));
    c.innerHTML = `<b>x${this.chain}</b><span><small>${f ? 'FEVER! ' : ''}POINTS x${this.mult()}</small><u><i style="width:${pct}%"></i></u>${pips}</span>`;
    if (bump) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
  }

  // ---------------------------------------------------------------- a tap on a bug shows the flick
  private fhT = 0; private fhBug: Thing | undefined; private fhSaid = false;
  private flickHint(k: Thing) {
    const l = this.ui.lsn; this.fhBug = k; this.fhT = FH_T;
    l.classList.remove('on'); void l.offsetWidth; l.classList.add('on', 'mini'); this.lessonPlace(k);
    this.snd('hop', () => this.host.audio.popOff(true), { rate: 1.5, vol: 0.35 });
    if (!this.fhSaid) { this.fhSaid = true; this.say('Flick. Don’t poke.', 1.4); }
  }
  private fhStep(dt: number) {
    this.fhT -= dt; const k = this.fhBug;
    if (this.fhT <= 0 || !k || !this.live(k) || this.phase !== 'hang' || this.result) { this.fhEnd(); return; }
    this.lessonPlace(k);
  }
  private fhEnd() { if (this.fhT <= 0 && !this.ui.lsn.classList.contains('mini')) return; this.fhT = 0; this.fhBug = undefined; this.ui.lsn.classList.remove('on', 'mini'); }

  // ---------------------------------------------------------------- ?tap: tap a bug, keep the beat
  /** the bug nearest a tap on the screen, if one is close enough */
  private tapPick(cx: number, cy: number) {
    const p = this.toGlass(cx, cy); let best: Thing | undefined, bd = Infinity;
    for (const k of this.things) {
      if (k.kind === 'wide' || (k.kind === 'tox' && !this.sq()) || !this.live(k)) continue;
      const r = k.boss !== undefined ? TAP_R * 1.5 : TAP_R, d = Math.hypot(k.x - p.x, k.y - p.y) / r;
      if (d < 1 && d < bd) { bd = d; best = k; }
    }
    return best;
  }
  /** he goes for the next bug: on the beat the streak lives, too soon or too late it starts over */
  private beatCheck() {
    if (this.chain < 1 || this.result || this.wvRest()) return;
    const on = this.phase === 'hang' && this.t >= BEAT_LO && this.t <= BEAT_HI;
    if (on) return;
    if (this.fev > 0) return;   // FEVER forgives
    const late = this.phase === 'hang' && this.t > BEAT_HI;
    if (this.chain >= 2) { this.pop(this.ax, this.ay + 1.2, late ? 'LATE' : 'TOO SOON', ''); this.snd('slip', () => this.host.audio.smoosh(), { vol: 0.35, rate: 1.4 }); }
    this.chain = 0; this.setChain();
  }
  private bRing: THREE.Mesh | null = null;
  /** the ring that closes in on the cup after he lands on a bug: white, then GREEN (go now), then gone */
  private tapRingStep() {
    if (!this.bRing) { this.bRing = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (g) => { g.strokeStyle = 'rgba(16,40,6,.9)'; g.lineWidth = 40; g.beginPath(); g.arc(128, 128, 100, 0, 7); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 26; g.beginPath(); g.arc(128, 128, 100, 0, 7); g.stroke(); }), transparent: true, depthWrite: false, toneMapped: false })); this.bRing.renderOrder = 7; this.layer.add(this.bRing); }
    const m = this.bRing, mat = m.material as THREE.MeshBasicMaterial;
    const show = this.active && this.phase === 'hang' && this.chain >= 1 && !this.result && this.t < BEAT_HI && !this.wvRest() && this.bugs() > 0;
    m.visible = show; if (!show) return;
    const t = this.t, green = t >= BEAT_LO && t <= BEAT_HI, u = Math.min(1, t / BEAT_LO);
    m.position.set(this.ax, this.ay, GZ + 0.014);
    m.scale.setScalar(CUP * (green ? 1.9 + 0.12 * Math.sin((t - BEAT_LO) * 30) : 3.6 - 1.7 * u));   // closes in, then sits round the cup and throbs GREEN while it's time
    mat.color.setHex(green ? 0x9bff2a : 0xffffff);
    mat.opacity = green ? 1 : t < BEAT_LO ? 0.6 : Math.max(0, 1 - (t - BEAT_HI) / 0.12);
  }

  // ---------------------------------------------------------------- ONE SKILL tests (?skill=a|b|c)
  private sk = { h: 0, wave: 0, on: false, gap: 0, flicks: 0, miss: 0, perf: 0, best: 0, el: null as HTMLElement | null, tg: new Map<Thing, THREE.Mesh>(), tgT: null as THREE.Texture | null, key: '' };
  // ---------------------------------------------------------------- GET THEM ALL
  /** a bug that can get away: a plain one (not gold, not a creature, not a puffer, Gus or Bert, not a boss) */
  private escOk(k: Thing) { return k.kind === 'small' && !k.gold && k.shiny === undefined && !k.rb && !k.sp && k.boss === undefined && k.swell === undefined && k.qf === undefined && k.gait !== 'jack'; }
  private escStep(dt: number, playing: boolean) {
    if (this.hk()) return;   // nobody gets away in the first minute
    const T = (ESC_T[this.lv] ?? 9) * (TAP ? TAP_ESC : 1);
    for (let i = this.things.length - 1; i >= 0; i--) {
      const k = this.things[i];
      if (k.gone !== undefined) {   // off it goes: up, out and away into the sky
        k.gone += dt; const wv = k.spr && SPRS[k.spr.key].bye ? SPRS[k.spr.key].bye![1] / SPRS[k.spr.key].fps : 0; if (k.gone < wv) continue; /* a sprite bug waves bye first (his own clip), then goes */ const u = Math.min(1, (k.gone - wv) / (wv ? 0.9 : 0.7)); k.y += dt * (3 + 12 * u); k.x += dt * (k.x > 0 ? 3 : -3) * u; k.m.position.set(k.x, k.y, GZ - 0.02 - 6 * u * u); if (!k.spr) k.m.rotation.z += dt * (k.x > 0 ? -4 : 4);   // a sprite bug flies off upright, in his own clip
        if (u >= 1) { this.bye(k); if (k.tag) k.tag.remove(); if (k.sh) this.layer.remove(k.sh); this.things.splice(i, 1); }
        continue;
      }
      if (!playing || this.result || this.wvRest() || !this.escOk(k) || !this.live(k) || k.fling) continue;
      const was = k.esc ?? 0; k.esc = was + dt;
      if (was < T - ESC_WARN && k.esc >= T - ESC_WARN) { this.emote(k, 'BYE?'); this.feel(k, 'ooh', ESC_WARN, k.x, k.y + 3); }   // it looks up: it is thinking about it
      if (k.esc > T - ESC_WARN) { const q = (k.esc - (T - ESC_WARN)) / ESC_WARN; k.m.position.x = k.x + Math.sin(k.esc * 40) * 0.06 * q; }   // fidgety, more and more
      if (k.esc >= T) { this.gotAway(k); k.off = true; k.gone = 0; }
    }
  }
  /** the wiper took him: he counts toward the finish and the clean sweep, like a plunged bug (Luke 2026-12-13: only the ones that
   *  leave on their own got away). The boss still has to be beaten: the count stops where he comes in */
  private wipeKill(k: Thing) {
    const v = LEVELS[this.lv]; if (this.result || this.bossOn()) return;
    this.got = Math.min(this.got + 1, v.boss ? v.need - v.boss.hp : v.need); this.addBugCoin(k.x, k.y, 1);
    this.pop(k.x, k.y + 1.1, 'WIPED +1', 'g'); this.goalText();
  }
  /** one got away: counted, and everybody hears about it */
  private gotAway(k: Thing) {
    this.escN++; this.escDraw(true);
    this.pop(k.x, k.y + 1.1, 'GOT AWAY!', 'e r');
    this.host.audio.tone('sine', 420, 1300, 0.35, 0.05);
    if (this.escN === 1) this.say(['One got away.', 'He’ll be back.', 'Rude.'][this.lv % 3], 1.3);
  }
  private escDraw(bump = false) {
    const e = this.ui.hud?.querySelector('.esc') as HTMLElement | null; if (!e) return;
    e.classList.toggle('on', this.escN > 0); e.innerHTML = this.escN ? `<b>${this.escN}</b><small>GOT<br>AWAY</small>` : '';
    if (bump) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
  }
  /** the win card: a clean sweep opens the next stop; if any got away it says so */
  private sweepHTML() {
    const nx = LEVELS[this.lv + 1];
    if (!this.escN) return `<div class="sweep y"><b>CLEAN SWEEP!</b><span>${nx ? (this.sy.wasClean ? 'EVERY BUG. AGAIN.' : `${nx.name} IS OPEN`) : 'EVERY LAST BUG'}</span></div>`;
    return `<div class="sweep"><b>${this.escN} GOT AWAY</b><span>${nx && !this.sy.wasClean ? `GET EVERY BUG TO OPEN ${nx.name}` : 'GET THEM ALL NEXT TIME'}</span></div>`;
  }
  /** the Daily Drive line on the win card, the first stop made today */
  private dailyHTML() {
    const n = this.sy.dlyN; if (!this.sy.dly) return '';
    return `<div class="sweep dly"><b>DAY ${n} ON THE ROAD</b><span>+${this.sy.dly} BUGS IN THE JAR · TOMORROW +${dayGift(n + 1)}</span></div>`;
  }
  // ---------------------------------------------------------------- WAVES (?waves)
  private wvCap() { const v = LEVELS[this.lv]; return v.need - (v.boss?.hp ?? 0); }
  private wvEnd(i: number) { return Math.round(this.wvCap() * WV_AT[i]); }
  /** the breath after a swarm: no grip ticking, bare glass holds, nothing new comes */
  private wvRest() { return this.wv.on && (this.wv.st === 'calm' || (this.wv.st === 'flow' && this.wv.t < 4 && this.wv.i > 0 && !this.things.some((k) => k.kind === 'small' && this.live(k)))); }   // and after it, until the first bug is back on the glass
  private wvReset() {
    const w = this.wv; w.on = WAVES && !LEVELS[this.lv].story; w.i = 0; w.st = 'flow'; w.t = 0; w.dark = 0; w.sun = 0; w.burst = 0; w.bt = 0; w.said = false; w.bz = false; w.mus = false;
    this.wvBuzzStop(0.05); this.mu.calm(false); this.wvMake(); if (this.wvQ) this.wvQ.cloud.visible = false;
    this.wvBar();
  }
  /** spawning under the waves: true = nothing new right now. A swarm lands as a burst, then the stop's own rhythm (a bit quicker each swarm) */
  private wvHold(dt: number) {
    const w = this.wv;
    if (this.sy.bossPh !== 'none') return false;   // the boss is the end of the last swarm: his fight runs as it always has
    if (w.st === 'mop' || w.st === 'calm') return true;
    if (w.st !== 'swarm' && !(w.st === 'flow' && w.burst > 0)) return false;   // the flow and the build-up: the steady trickle
    if (w.burst > 0) { w.bt -= dt; if (w.bt <= 0) { w.bt = 0.13; w.burst--; if (this.bugs() < MAXB - 2) this.addBug(false, false, undefined, { aim: false }); } return true; }
    return false;
  }
  private wvStep(dt: number, playing: boolean) {
    const w = this.wv; if (!w.on) return; if (playing) w.t += dt;
    if (this.result && (this.wvBuzz || w.mus)) { this.wvBuzzStop(0.3); this.mu.calm(false); w.mus = false; }
    const rest = w.st === 'calm';
    if (rest && playing) {   // the clock stands still for the wiper, the curve, the puffers, the porcupine and the hail
      if (this.wp.phase === 'rest') this.wp.next += dt; if (this.sw.phase === 'rest') this.sw.next += dt; this.sy.spr.next += dt; this.porcNext += dt; this.puffNext += dt;
      if (this.hl.phase === 'calm' && !this.hl.fin) this.hl.t = Math.min(this.hl.t, Math.max(0, this.hl.gap - 0.6));
    }
    if (playing && !this.result) {
      if (w.st === 'flow' && w.i < 3 && this.got >= this.wvEnd(w.i) - WV_HUGE[w.i] + (LEVELS[this.lv].soft ? 1 : 0)) { w.st = 'build'; w.t = 0; w.bz = true; this.wvBuzzGo(); if (w.mus) { w.mus = false; this.mu.calm(false); } }
      else if (w.st === 'flow' && w.mus && w.t > 1.6) { w.mus = false; this.mu.calm(false); }
      else if (w.st === 'swarm' && w.i < 2 && this.got >= this.wvEnd(w.i)) { w.st = 'mop'; w.t = 0; w.swept = false; }   // the wiper ends the swarm: it takes the rest of them with it
      else if (w.st === 'mop') {
        const wip = LEVELS[this.lv].wiper;
        if (wip) { if (this.wp.phase === 'sweep') w.swept = true; else if (!w.swept && (this.bugs() === 0 || w.t > WV_GRACE)) this.wp.next = Math.min(this.wp.next, this.time + 0.3); }   // the wiper ends the swarm: it takes the rest of them with it
        if ((this.phase === 'hang' || this.phase === 'jump') && this.wp.phase === 'rest' && this.sw.phase === 'rest' && this.hl.dots.length === 0 && (this.bugs() === 0 || (wip ? w.swept : w.t > WV_MOP))) this.wvCalm();
      }
      else if (w.st === 'calm') {
        if (!w.said && w.t > 0.3) { w.said = true; const l = next('wv.line', WV_LINE); this.quipT = this.time; this.carSay(l[0], l[1], '', 2.8, true); }
        if (w.t > WV_CALM) { w.i++; w.st = 'flow'; w.t = 0; this.spawnT = 0.9; w.burst = 2; w.bt = 0; }   // two to grab straight away, then the trickle
      } else if (w.st === 'build') {
        if (WV_SAY[w.i] && w.t > 0.7 && w.t - dt <= 0.7) this.say(WV_SAY[w.i], 1.3);
        if (w.t > WV_BUILD) this.wvLand();
      }
    }
    // the sky: dark as it comes, a little dim while it lasts, sun in the calm
    const dk = !playing || this.result ? 0 : w.st === 'build' ? 0.85 * Math.min(1, w.t / (WV_BUILD * 0.8)) : w.st === 'swarm' || w.st === 'mop' ? 0.25 : 0, sn = w.st === 'calm' ? 0.7 : 0;
    if (!playing && !this.result) { w.dark = 0; w.sun = 0; }
    w.dark += (dk - w.dark) * Math.min(1, dt * (dk > w.dark ? 2.2 : 0.9)); w.sun += (sn - w.sun) * Math.min(1, dt * (sn > w.sun ? 4 : 0.7));   // the sun breaks through fast, then fades back into the flow
    this.wvDraw(dt, playing);
  }
  /** that swarm is gone: the sun, the music steps back, one line from the car, a bump on the bar */
  private wvCalm() {
    const w = this.wv; w.st = 'calm'; w.t = 0; w.said = false; this.goalText();
    this.mu.calm(true); w.mus = true; this.quipQ = null;
    this.snd('sparkle', () => this.host.audio.magic(), { vol: 0.5 }); this.host.audio.tone('sine', 523, 523, 0.5, 0.05, 0.05); this.host.audio.tone('sine', 659, 659, 0.6, 0.05, 0.2); this.host.audio.tone('sine', 784, 784, 0.9, 0.05, 0.35);
    this.wvBar(w.i);
  }
  /** the swarm hits the glass */
  private wvLand() {
    const w = this.wv; w.st = 'swarm'; w.t = 0; w.burst = WV_BURST[w.i] - (LEVELS[this.lv].soft ? 1 : 0); w.bt = 0; this.spawnT = 1.2;
    this.wvBuzzStop(1.4, true); this.shake = Math.max(this.shake, 0.25); this.host.vibrate(60);
    this.wvBar();
  }
  /** the buzz of a swarm coming up the road: a few saws a hair apart, swelling as it gets near */
  private wvBuzzGo(secs = WV_BUILD) {
    const a = this.host.audio, c = a.ctx; if (!c || !a.sfxBus) return; this.wvBuzzStop(0.05);
    const t = c.currentTime, g = c.createGain(), bp = c.createBiquadFilter(), lp = c.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.5; lp.type = 'lowpass'; lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(3600, t + secs);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + secs * 0.35); g.gain.exponentialRampToValueAtTime(0.2 + 0.05 * this.wv.i, t + secs);
    const o: OscillatorNode[] = [];
    for (let i = 0; i < 7; i++) {
      const os = c.createOscillator(), f = 170 + i * 13 + Math.random() * 9; os.type = 'sawtooth'; os.frequency.setValueAtTime(f, t);
      for (let x = 0.04; x < secs + 2; x += 0.05 + Math.random() * 0.06) os.frequency.linearRampToValueAtTime(f * (0.93 + Math.random() * 0.16) * (1 + 0.12 * Math.min(1, x / secs)), t + x);
      os.connect(bp); os.start(t); o.push(os);
    }
    bp.connect(lp); lp.connect(g); g.connect(a.sfxBus); this.wvBuzz = { g, o };
  }
  private wvBuzzStop(fade: number, hit = false) {
    const b = this.wvBuzz, c = this.host.audio.ctx; this.wvBuzz = null; if (!b || !c) return;
    const t = c.currentTime, v = Math.max(0.0001, b.g.gain.value); b.g.gain.cancelScheduledValues(t); b.g.gain.setValueAtTime(v, t);
    if (hit) b.g.gain.linearRampToValueAtTime(v * 1.5, t + 0.08);
    b.g.gain.exponentialRampToValueAtTime(0.0001, t + (hit ? 0.08 : 0) + fade); for (const o of b.o) o.stop(t + fade + 0.2);
  }
  /** the dark, the sun and the cloud of bugs coming: drawn between the world and the glass, so nothing ever covers the bugs on the glass */
  private wvMake() {
    if (this.wvQ || !this.soft) return;
    const vs = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const dim = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: vs,
      fragmentShader: 'uniform float k; varying vec2 vUv; void main() { float v = smoothstep(0.25, 0.95, length((vUv - vec2(0.5, 0.6)) * vec2(1.0, 1.3))); gl_FragColor = vec4(0.03, 0.035, 0.09, k * (0.66 + 0.26 * v)); }' }));
    const sun = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, t: { value: 0 } }, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: vs,
      fragmentShader: `uniform float k; uniform float t; varying vec2 vUv; void main() { vec2 d = (vUv - vec2(0.12, 1.02)) * vec2(1.0, 1.6); float r = length(d), a = atan(d.y, d.x);
        float g = exp(-r * 2.6), rays = 0.5 + 0.5 * sin(a * 9.0 + t * 0.4) * sin(a * 5.0 - t * 0.25);
        gl_FragColor = vec4(vec3(1.0, 0.82, 0.5) * k * (0.05 + 0.7 * g + 0.22 * rays * exp(-r * 1.2)), 1.0); }` }));
    for (const m of [dim, sun]) { m.frustumCulled = false; m.visible = false; }
    dim.renderOrder = 40; sun.renderOrder = 41;
    const N = 420, pos = new Float32Array(N * 3), seed = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) { seed[i * 4] = Math.random() * 6.283; seed[i * 4 + 1] = Math.sqrt(Math.random()); seed[i * 4 + 2] = 0.6 + Math.random() * 1.6; seed[i * 4 + 3] = Math.random() * 6.283; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dot = canvasTex(32, 32, (c) => { const r = c.createRadialGradient(16, 16, 0, 16, 16, 15); r.addColorStop(0, 'rgba(20,16,12,1)'); r.addColorStop(0.55, 'rgba(20,16,12,.9)'); r.addColorStop(1, 'rgba(20,16,12,0)'); c.fillStyle = r; c.fillRect(0, 0, 32, 32); });
    const cloud = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, size: 0.55, sizeAttenuation: true, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
    cloud.frustumCulled = false; cloud.renderOrder = 42; cloud.visible = false;
    this.soft.mid.add(dim, sun, cloud); this.wvQ = { dim, sun, cloud, seed };
  }
  private wvDraw(dt: number, playing: boolean) {
    const q = this.wvQ, w = this.wv; if (!q) return;
    (q.dim.material as THREE.ShaderMaterial).uniforms.k.value = w.dark; q.dim.visible = w.on && w.dark > 0.005;
    const su = (q.sun.material as THREE.ShaderMaterial).uniforms; su.k.value = w.sun; su.t.value += dt; q.sun.visible = w.on && w.sun > 0.005;
    // the cloud: far down the road, swirling, coming closer and spreading; when it lands it rushes the glass and is gone
    const on = w.on && playing && !this.result && (w.st === 'build' || (w.st === 'swarm' && w.t < 0.6)); q.cloud.visible = on; if (!on) return;
    const u = w.st === 'build' ? Math.min(1, w.t / WV_BUILD) : 1, rush = w.st === 'swarm' ? w.t / 0.6 : 0, e = u * u;
    const z = -95 + 60 * e + rush * 32, R = 2.5 + 7 * e + rush * 6, cy = 2.6 + 1.2 * e, T = su.t.value, a = q.cloud.geometry.attributes.position as THREE.BufferAttribute, s = q.seed;
    for (let i = 0; i < a.count; i++) {
      const ang = s[i * 4] + T * s[i * 4 + 2] * (i % 2 ? 1 : -1), r = s[i * 4 + 1] * R;
      a.setXYZ(i, Math.cos(ang) * r + Math.sin(T * 3 + s[i * 4 + 3]) * 0.25, cy + Math.sin(ang) * r * 0.55 + Math.sin(T * 7 + s[i * 4 + 3]) * 0.18, z + Math.sin(ang * 2 + s[i * 4 + 3]) * 3);
    }
    a.needsUpdate = true; (q.cloud.material as THREE.PointsMaterial).opacity = Math.min(1, u * 3) * (1 - rush);
  }
  /** the three bumps on the bar: where each swarm ends. A bump lights up as its swarm is cleared */
  private wvBar(done = -1) {
    const bar = this.ui.hud?.querySelector('.bar') as HTMLElement | null; if (!bar) return;
    bar.querySelectorAll('.wf').forEach((e) => e.remove()); if (!this.wv.on) return;
    const need = LEVELS[this.lv].need;
    for (let i = 0; i < 3; i++) {
      const b = document.createElement('b'); b.className = 'wf' + (i < this.wv.i || (i === done) ? ' got' : '') + (i === done ? ' pop' : '') + (i === 2 ? ' last' : '');
      b.style.left = `${this.wvEnd(i) / need * 100}%`; b.innerHTML = '<i></i>'; bar.appendChild(b);
    }
  }
  private skReset() {
    const s = this.sk; s.h = 0; s.wave = 0; s.on = false; s.gap = 0.5; s.flicks = 0; s.miss = 0; s.perf = 0; s.best = 0;
    for (const m of s.tg.values()) this.layer.remove(m); s.tg.clear();
    if (SKB) {   // a ladder of bugs up the glass, the first one just above him
      this.ax = 0; this.ay = -1.0; this.swing(0);
      let y = this.ay + 2.1, x = 0; while (this.gh > 0 && y < this.gh - 1.4) { x = THREE.MathUtils.clamp(x + (Math.random() < 0.5 ? -1 : 1) * (1.0 + Math.random() * 1.4), -this.gw + 1, this.gw - 1); this.addBug(true, false, undefined, { at: { x, y } }); y += 2.1 + Math.random() * 0.4; }
    } else if (SKC) this.wp.next = 1e9;   // the wiper comes with each wave
    else if (LEVELS[this.lv].story) this.addBug(true, false, undefined, { at: { x: STORY_BUG_X, y: -0.3 } }); else for (let i = 0; i < 3; i++) this.addBug(true);
    this.skDraw();
  }
  private skStep(dt: number, playing: boolean) {
    const s = this.sk;
    if (SKA) this.skTargets();
    if (SKB && playing && !this.result) {   // the glass climbs: everything on it sinks, and so does he
      const follow = this.phase === 'hang' && this.ay > 0.6 ? (this.ay - 0.6) * 1.5 : 0, dy = (Math.min(1.5, 0.55 + s.h * 0.004) + follow) * dt; s.h += dy * 1.6;   // it also follows him up, so climbing is the way forward
      for (const k of this.things) k.y -= dy;
      if (this.phase === 'hang') this.ay -= dy; else if (this.phase === 'jump') { this.jump.cy -= dy; this.jump.y1 -= dy; }
      if (this.phase === 'hang' && this.ay < -this.gh + this.dashH + L + 0.1) this.letGo();
      let top = -1e9, tx = 0; for (const k of this.things) if (k.kind === 'small' && k.pop === undefined && k.y > top) { top = k.y; tx = k.x; }
      if (top < this.gh - 3.4) {
        const gap = 2.0 + Math.min(0.9, s.h / 250) + Math.random() * 0.4, y = top < -1e8 ? this.gh - 1.6 : Math.min(this.gh - 1.4, top + gap);
        const x = THREE.MathUtils.clamp(tx + (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 1.7), -this.gw + 1, this.gw - 1);
        this.addBug(false, false, undefined, { at: { x, y } });
      }
    }
    if (SKC && playing && !this.result) {
      if (!s.on) { s.gap -= dt; if (s.gap <= 0 && s.wave < C_WAVES.length) this.skWave(); }
      else if (this.bugs() === 0) {   // the glass is clean before the wiper got there
        s.on = false; s.gap = 1.0; if (this.wp.phase === 'rest') this.wp.next = 1e9;
        const n = C_WAVES[s.wave - 1], clean = s.flicks <= n;
        this.shout(clean ? 'PERFECT WAVE!' : 'CLEAN!', clean ? '#ffd23c' : '#7dff6a'); this.folk.react('cheer');
        this.snd('tier', () => { this.host.audio.tone('square', 523, 523, 0.07, 0.05); this.host.audio.tone('square', 659, 659, 0.07, 0.05, 0.07); this.host.audio.tone('square', 1046, 1046, 0.2, 0.06, 0.14); });
        if (s.wave >= C_WAVES.length) this.got = LEVELS[this.lv].need;
      }
    }
    this.skDraw();
  }
  /** waves: a set group of bugs, then the wiper comes for whatever is left */
  private skWave() {
    const s = this.sk, n = C_WAVES[s.wave]; s.wave++; s.on = true; s.flicks = 0;
    const L5: [number, number][][] = [
      [[-0.6, 0.8], [0.6, 0.8], [-0.6, 0.3], [0.6, 0.3]],
      [[-0.8, 0.92], [0.8, 0.92], [-0.4, 0.6], [0.4, 0.6], [0, 0.28]],
      [[-0.78, 0.92], [0.78, 0.92], [0, 0.6], [-0.78, 0.28], [0.78, 0.28]],
      [[-0.8, 0.88], [0, 0.88], [0.8, 0.88], [-0.8, 0.4], [0, 0.4], [0.8, 0.4]],
      [[-0.85, 0.25], [-0.75, 0.62], [-0.32, 0.92], [0.32, 0.92], [0.75, 0.62], [0.85, 0.25], [0, 0.5]],
    ];
    const yLo = -this.gh + L + 1.4 + this.dashH, yHi = this.gh - 2.0, xw = this.gw - 1.0, flip = Math.random() < 0.5 ? -1 : 1;
    for (const [u, v] of L5[s.wave - 1].slice(0, n)) { let x = u * xw * flip, y = yLo + v * (yHi - yLo); if (Math.hypot(x - this.ax, y - this.ay) < 1.5) y += 1.6; this.addBug(false, false, undefined, { at: { x, y } }); }
    this.shout(`WAVE ${s.wave}`, '#fff');
    this.wp.next = this.time + 2.4 + n * 1.05 - s.wave * 0.25;
  }
  /** waves: the wiper takes whatever is left of the wave */
  private skWiped() {
    const s = this.sk; if (!s.on) return; let m = 0;
    for (const k of this.things) if (k.kind === 'small' && k.pop === undefined) { k.pop = 0; k.fling = (this.wp.dir > 0 ? 1 : -1) * 10; m++; }
    this.got += m; s.miss += m; s.on = false; s.gap = 0.8;
    if (m) this.pop(0, this.gh - 3.4, `MISSED ${m}`, '');
    if (s.wave >= C_WAVES.length) this.got = LEVELS[this.lv].need;
  }
  /** bullseye: the rings on every bug */
  private skTargets() {
    const s = this.sk, R = 0.8;
    s.tgT ??= canvasTex(128, 128, (g) => {
      const c = 64, px = 64 / R;
      g.lineWidth = 10; g.strokeStyle = 'rgba(20,18,42,.55)'; g.beginPath(); g.arc(c, c, A_GOOD * px, 0, 6.3); g.stroke();
      g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(c, c, A_GOOD * px, 0, 6.3); g.stroke();
      g.lineWidth = 9; g.strokeStyle = 'rgba(20,18,42,.55)'; g.beginPath(); g.arc(c, c, A_PERF * px, 0, 6.3); g.stroke();
      g.lineWidth = 5; g.strokeStyle = '#ffd21f'; g.beginPath(); g.arc(c, c, A_PERF * px, 0, 6.3); g.stroke();
      g.fillStyle = '#14122a'; g.beginPath(); g.arc(c, c, 8, 0, 6.3); g.fill(); g.fillStyle = '#ffd21f'; g.beginPath(); g.arc(c, c, 5.5, 0, 6.3); g.fill();
    });
    const seen = new Set<Thing>();
    for (const k of this.things) if (k.kind === 'small' && k.boss === undefined && k.pop === undefined && !(k.fly && k.born < k.fly)) {
      seen.add(k); let m = s.tg.get(k);
      if (!m) { m = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), new THREE.MeshBasicMaterial({ map: s.tgT, transparent: true, opacity: 0.92, depthWrite: false, depthTest: false, toneMapped: false })); m.renderOrder = 8; this.layer.add(m); s.tg.set(k, m); }
      m.position.set(k.x, k.y, GZ + 0.03);
    }
    for (const [k, m] of s.tg) if (!seen.has(k)) { this.layer.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); s.tg.delete(k); }
  }
  /** bullseye: he hit the edge of the bug. The cup will not hold there */
  private skSlip(bug: Thing, j: { x0: number; x1: number; y1: number; cx: number; cy: number }) {
    WHY.edge ??= ['grip', 'YOU HIT THE EDGE', 'Aim for the middle of the bug']; FAIL_TITLE.edge ??= 'SLIPPED!';
    this.snd('slip', () => this.host.audio.smoosh(), { pan: this.panX(j.cx) }); this.host.vibrate(30); this.shake = 0.18;
    this.sk.perf = 0; this.chain = 0; this.setChain(); if (bug.body) this.feel(bug, 'laugh', 1.2, j.cx, j.cy);
    this.pop(j.cx, j.cy + 0.7, 'EDGE!', '');
    this.x = j.x1; this.y = j.y1; this.vy = 1; this.vx = (j.x1 - j.x0) * 0.3; this.target = FLY; this.poseK = 10; this.cause = 'edge'; this.go('fall');
  }
  /** bullseye: PERFECT (dead centre) or GOOD */
  private skGrade(bug: Thing, grade: number) {
    const s = this.sk;
    if (grade === 2) {
      s.perf++; s.best = Math.max(s.best, s.perf); if (this.sy.bossPh === 'none') this.got++;
      this.pop(bug.x, bug.y + 0.9, s.perf > 1 ? `PERFECT ×${s.perf}` : 'PERFECT!', 'g');
      this.hitStop = Math.max(this.hitStop, 0.11); this.shake = Math.max(this.shake, 0.24); this.camPunch = 2.1;
      const f = 660 * Math.pow(2, Math.min(s.perf - 1, 12) / 12); this.host.audio.tone('triangle', f, f * 1.5, 0.14, 0.1, 0.04); this.host.audio.tone('sine', f * 2, f * 2, 0.18, 0.05, 0.1);
      this.fx.burst(bug.x, bug.y, 0xffd23c, 1.1); this.chain = s.perf;
    } else { s.perf = 0; this.chain = 0; this.pop(bug.x, bug.y + 0.9, 'GOOD', ''); }
  }
  /** the one thing to read at the top: perfect streak, height, or wave + wiper */
  private skDraw() {
    if (!SKM || !this.el) return; const s = this.sk;
    if (!s.el) { s.el = document.createElement('div'); s.el.className = 'skp'; this.el.appendChild(s.el); }
    let t = '';
    if (SKA) t = s.perf > 0 ? `🎯 PERFECT ×${s.perf}` : `🎯 BEST ×${s.best}`;
    else if (SKB) t = `⬆ ${Math.floor(s.h)} m`;
    else { const w = this.wp, ws = !s.on ? '' : w.phase !== 'rest' ? '  ·  WIPER!' : `  ·  WIPE IN ${Math.max(0, Math.ceil(w.next - this.time))}`; t = `WAVE ${Math.max(1, s.wave)}/${C_WAVES.length}${ws}`; }
    if (t !== s.key) { s.key = t; s.el.textContent = t; }
    s.el.classList.toggle('on', this.phase !== 'ready' && !this.result && !this.onMap);
  }
  private setChain() {
    const was = this.chainWas; this.chainWas = this.chain; this.sy.best = Math.max(this.sy.best, this.chain);
    if (this.chain === 0) { this.colN = 0; this.colC = -1; if (was >= 4 && !this.result) { const c = this.ui.chain; c.classList.remove('brk'); void c.offsetWidth; c.classList.add('brk'); this.snd('chain_break', () => this.host.audio.tone('sawtooth', 330, 110, 0.3, 0.06)); } }
    this.chainDraw();
  }
  private say(text: string, secs: number) { if (!text || this.ui.over.classList.contains('on')) return; /* never over the end card (2026-12-15) */ const s = this.ui.say; s.textContent = text; s.classList.add('on'); this.placeSay(); const my = ++this.sayT; setTimeout(() => { if (this.sayT === my) s.classList.remove('on'); }, secs * 1000); }
  private placeSay() {
    const s = this.ui.say; if (!s.classList.contains('on')) return;
    const v = new THREE.Vector3(); (this.dad?.nodes.Head ?? this.hold).getWorldPosition(v); v.y += 0.5; const p = this.scr(v);
    const r = this.host.renderer.domElement.getBoundingClientRect(), w = s.offsetWidth || 160;
    const h = s.offsetHeight || 40; let x = THREE.MathUtils.clamp(p.x + 50, r.left + w / 2 + 8, r.right - w / 2 - 8); const y = Math.max(r.top + 110 + h, p.y);   // y is the bottom of the line: the whole line stays under the HUD
    // the power buttons on the right (punch, ZAP, SWIPE) sit on top of the glass: the line moves left of them instead of under them (Luke 2026-12-15)
    for (const b of [this.ui.pw, this.ui.zpb, this.ui.sqb]) {
      if (!b || getComputedStyle(b).opacity === '0' || b.offsetWidth === 0) continue;
      const q = b.getBoundingClientRect(); if (y > q.top - 6 && y - h < q.bottom + 6 && x + w / 2 > q.left - 8) x = Math.max(r.left + w / 2 + 8, q.left - 10 - w / 2);
    }
    s.style.left = x + 'px'; s.style.top = y + 'px';
  }
  /** the end card always sits clear of the big bug button (Luke 2026-12-15: GO covered the card's bottom lines). The win card rises
   *  as far as the top buttons let it, then the card (win or lose) shrinks a little if it still doesn't fit */
  private fitOver() {
    const o = this.ui.over, g = this.ui.gobig; o.style.removeProperty('top'); o.style.setProperty('--fit', '1');
    if (!o.classList.contains('on') || !g?.classList.contains('on') || !o.offsetHeight) return;
    const goTop = g.offsetTop - 10, h = o.offsetHeight; let top = o.offsetTop;
    if (o.classList.contains('win')) { const mus = this.ui.mus as HTMLElement | undefined, minTop = Math.max(this.ui.quit.offsetTop + this.ui.quit.offsetHeight, mus && mus.offsetWidth ? mus.offsetTop + mus.offsetHeight : 0) + 14; top = Math.max(minTop, Math.min(top, goTop - h)); o.style.top = top + 'px'; }
    if (top + h > goTop) o.style.setProperty('--fit', Math.max(0.7, (goTop - top) / h).toFixed(3));
  }

  // ---------------------------------------------------------------- clarity: pictures, first-time tags, the guide
  private hush = 0; private tipT = 0; private pend: { key: string; k: Thing } | null = null; private icons: Record<string, string> = {};
  private icoRT: THREE.WebGLRenderTarget | null = null; private icoSc: THREE.Scene | null = null; private icoCam: THREE.OrthographicCamera | null = null;
  /** the very first bugs of the very first stop: the cup holds much longer, so there is time to get it */
  private easy() { return this.lv === 0 && !this.save.beaten.includes(0) && this.got < 4; }
  /** a thing's picture for cards and tags: a drawn one, or a portrait of the real creature */
  private ic(k: string) {
    if (k === 'splat') return '<i class="ic gsp"><b></b></i>'; if (k === 'blind') return '<i class="ic gsp many"><b></b><b></b><b></b></i>'; if (k === 'jar') return `<i class="ic">${jarArt(0.6)}</i>`;
    if (SVG[k]) return `<i class="ic">${svg(k)}</i>`;
    try { if (k === 'cup' && !this.icons.cup) this.icons.cup = (this.cupTex().image as HTMLCanvasElement).toDataURL(); if (k === 'sq' && !this.icons.sq) this.icons.sq = ((this.toolT ??= toolTex()).image as HTMLCanvasElement).toDataURL(); } catch { /* no picture, the words still say it */ }
    const u = this.icons[k]; return `<i class="ic pt" data-ic="${k}"${u ? ` style="background-image:url(${u})"` : ''}></i>`;
  }
  /** portraits that were not ready when a card was written get filled in once the model is in */
  private paintIcons() { document.querySelectorAll<HTMLElement>('i[data-ic]').forEach((e) => { const u = this.icons[e.dataset.ic!]; if (u && !e.style.backgroundImage) e.style.backgroundImage = `url(${u})`; }); }
  /** take a creature's portrait off its real 3D model (so the cards always show the bug you meet on the glass) */
  private shoot(key: string, o: THREE.Object3D, gold = false) {
    if (this.icons[key]) return;
    try {
      const S = 160, r = this.host.renderer, rt = (this.icoRT ??= new THREE.WebGLRenderTarget(S, S));
      if (!this.icoSc) { const sc = new THREE.Scene(); sc.environment = this.host.env; sc.environmentIntensity = 0.5; sc.add(new THREE.HemisphereLight(0xffffff, 0x9a8f80, 1.5)); const d = new THREE.DirectionalLight(0xffffff, 1.5); d.position.set(-3, 5, 8); sc.add(d); this.icoSc = sc; this.icoCam = new THREE.OrthographicCamera(-1.16, 1.16, 1.16, -1.16, 0.1, 30); this.icoCam.position.set(0, 0, 10); this.icoCam.lookAt(0, 0, 0); }
      const c = o.clone(); if (gold) { c.traverse((m) => { if ((m as THREE.Mesh).isMesh && !m.userData.eye) (m as THREE.Mesh).material = this.goldM; }); goldEyes(c); } this.icoSc.add(c);
      const old = r.getRenderTarget(), cc = new THREE.Color(), ca = r.getClearAlpha(); r.getClearColor(cc);
      r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(); r.render(this.icoSc, this.icoCam!);
      const px = new Uint8Array(S * S * 4); r.readRenderTargetPixels(rt, 0, 0, S, S, px); r.setRenderTarget(old); r.setClearColor(cc, ca); this.icoSc.remove(c);
      const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d')!, im = g.createImageData(S, S), lut = new Uint8Array(256); for (let i = 0; i < 256; i++) lut[i] = Math.round(255 * Math.pow(i / 255, 1 / 2.2));
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = ((S - 1 - y) * S + x) * 4, b = (y * S + x) * 4; im.data[b] = lut[px[a]]; im.data[b + 1] = lut[px[a + 1]]; im.data[b + 2] = lut[px[a + 2]]; im.data[b + 3] = px[a + 3]; }
      g.putImageData(im, 0, 0); this.icons[key] = cv.toDataURL('image/png');
    } catch { /* no portrait: the card still has the words */ }
  }
  /** one of the tiles that say what a thing is */
  private chip(k: string) { const h = HELP[k]; return `<div class="chip">${this.ic(h.ic)}<span><b>${h.t}</b>${h.s}</span></div>`; }
  /** what is new at a stop (Luke 2026-12-12): each tile slides in from the right in turn, and a little scene in its box shows what the thing does */
  private demoChip(k: string, i: number) { const h = HELP[k]; return `<div class="chip demo" style="--i:${i}"><i class="dm d-${k}">${this.demo(k, h.ic)}</i><span><b>${h.t}</b>${h.s}</span></div>`; }
  private demo(k: string, ic: string) {
    const cup = '<s class="cu"></s>', me = '<s class="me"></s>';
    switch (k) {
      case 'wiper': return `<s class="rd"></s>${me}<b class="bl"></b><em class="tp">TAP</em>`;
      case 'spr': return `<s class="rd"></s>${me}<b class="wt"></b><em class="tp">TAP</em>`;
      case 'hot': return `<span class="a">${this.ic('c0')}</span><span class="b">${this.ic('c5')}</span>${cup}<em class="mad">!</em>`;
      case 'bee': return `<span class="a">${this.ic('bee')}</span>${cup}`;
      case 'spider': return `<b class="wb">${svg('web')}</b><s class="th"></s><span class="a">${this.ic('spider')}</span>`;
      case 'frog': return `<span class="a">${this.ic('frog')}</span><b class="tg"></b>${me}`;
      case 'hail': return `<s class="rg"></s><b class="ic2"></b>`;
      case 'swerve': return `<s class="rd"></s>${me}<b class="gr"></b>`;
      case 'flick': return `${me}<b class="ar"></b>`;
      case 'tap': return `${me}<b class="rp"></b>`;
      default: return `<span class="a bob">${this.ic(ic)}</span>`;
    }
  }
  /** the bottom of the stop card. First time at a stop: what is new here, as pictures. After that: the stars still to get */
  private hintHTML() {
    if (TAP) return `<div class="nu"><small>TAP TEST</small><div class="boomh">TAP A BUG. DAD GETS IT.<br>TAP THE NEXT ONE IN THE GREEN RING</div></div>`;
    if (this.save.beaten.includes(this.lv)) { const m = this.sgs[this.lv] || 0; return `<div class="goals">${this.starGoals().map(([ic, t], i) => `<div class="${m >> i & 1 ? 'y' : ''}"><em>${m >> i & 1 ? '★' : '☆'}</em>${this.ic(ic)}<span>${t}</span></div>`).join('')}</div>`; }
    if (BOOM) return `<div class="nu"><small>BOOM TEST</small><div class="boomh">EVERY BUG IS A TIME BOMB.<br>THE SHAKY ONES ARE ABOUT TO BLOW</div></div>`;
    return '';   // Luke 2026-12-13: no "new at this stop" tiles, they'll figure out what's new as they play (v.nu still feeds the guide)
  }
  /** the first couple of times a thing turns up, time slows for a beat and a tag points at it: its picture and a few words */
  private teach(key: string, x: number, y: number, slow = true, flat = false) {
    if (!TAGS) { if ((this.save.taught[key] || 0) < 2 && HELP[key]) { this.save.taught[key] = 2; store(this.save); } return false; }   // met = taught, so nothing waits to show it later
    const n = this.save.taught[key] || 0, h = HELP[key]; if (n >= 2 || !h || (this.auto && !this.autoTips) || this.result || this.stopT > 0 || this.ui.warn.classList.contains('on')) return false;
    if (performance.now() < this.tipT) { if (key !== 'red') return false; this.ui.tips.querySelectorAll('.tip').forEach((e) => e.remove()); }   // the one that can hurt right now goes first
    this.save.taught[key] = n + 1; store(this.save);
    const p = this.scr(new THREE.Vector3(x, y, GZ)), r = this.el.getBoundingClientRect(), px = p.x - r.left, py = p.y - r.top, e = document.createElement('div'), dn = py < 250;
    e.className = 'tip' + (flat ? ' flat' : dn ? ' dn' : ''); e.innerHTML = `${this.ic(h.ic)}<span><b>${h.t}</b>${h.s}</span>`; e.style.top = `${py}px`; this.ui.tips.appendChild(e);
    const hw = e.offsetWidth / 2 + 6, cx = THREE.MathUtils.clamp(px, hw, Math.max(hw, r.width - hw)); e.style.left = `${cx}px`; e.style.setProperty('--ax', `${THREE.MathUtils.clamp(px - cx, -hw + 26, hw - 26)}px`); setTimeout(() => e.remove(), 2700); this.tipT = performance.now() + 2700;
    void slow; this.snd('tip', () => this.host.audio.tone('triangle', 880, 1320, 0.12, 0.12));
    return true;
  }
  private toastT = 0;
  private toast(html: string, secs = 2.8) { const t = this.ui.toast; t.innerHTML = html; t.classList.add('on'); const my = ++this.toastT; setTimeout(() => { if (this.toastT === my) t.classList.remove('on'); }, secs * 1000); }
  /** a locked stop says what it is waiting for, and the stops that still have stars to give light up */
  private whyLocked(i: number, el: HTMLElement) {
    const s = this.save, lv = LEVELS[i]; if (!lv) return; const tot = s.stars.reduce((a, b) => a + (b || 0), 0);
    el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); this.host.audio.thonk();
    if (!s.beaten.includes(i - 1)) { this.toast(`<i class="ic">${svg('lock')}</i><span><b>${LEVELS[i - 1].name} FIRST</b>One stop after the other</span>`); return; }
    { const e = (s.escB ?? [])[i - 1]; this.toast(`<i class="ic">${svg('lock')}</i><span><b>GET EVERY BUG AT ${LEVELS[i - 1].name}</b>${e ? `${e} got away last time. ` : ''}None can get away</span>`, 3.4); }
    this.ui.map.querySelectorAll<HTMLElement>('.pin.ok').forEach((p) => { if ((s.stars[+p.dataset.i!] || 0) < 3) { p.classList.remove('hey'); void p.offsetWidth; p.classList.add('hey'); } });
  }
  /** the guide: every thing you have met so far, its picture and what to do about it. One tap away from the map */
  private showGuide() {
    this.toastT++; this.ui.toast.classList.remove('on');
    const s = this.save, met = (k: string) => (s.taught[k] || 0) > 0 || s.beaten.includes(MET[k]) || (k === 'sq' && s.tools.includes('SQUEEGEE'));
    const all = Object.keys(MET), seen = all.filter(met), sec = (t: string, ks: string[]) => ks.length ? `<h3>${t}</h3>${ks.map((k) => this.chip(k)).join('')}` : '';
    this.ui.guide.innerHTML = `<div class="gc"><h2>HOW IT WORKS</h2>${sec('DAD', ['flick', 'tap', 'grip', 'splat', 'red', ...(this.save.taught.power ? ['power'] : [])])}${sec('ON THE ROAD', seen)}${all.length > seen.length ? `<p>+ ${all.length - seen.length} more to meet down the road</p>` : ''}${sec('THE TRIP', ['sweep', 'away', 'jar', 'bank', 'spare', 'star'])}<small>TAP TO CLOSE</small></div>`;
    this.ui.guide.classList.add('on'); this.ui.guide.scrollTop = 0; this.paintIcons();
  }

  /** test hooks */
  debug() { return { pts: this.pts, fev: +this.fev.toFixed(2), chain: this.chain, lv: this.lv, lives: this.lives, result: this.result, map: this.onMap, save: this.save, got: this.got, bugs: this.bugs(), phase: this.phase, x: +this.x.toFixed(2), y: +this.y.toFixed(2), score: this.score, time: +this.time.toFixed(1), things: this.things.length, gw: +this.gw.toFixed(2), gh: +this.gh.toFixed(2) }; }
  /** tap a spot given on the glass (x -1..1, y -1..1 of the screen) */
  /** flick by this much, measured on the glass (0,0 = a tap) */
  flickNow(vx: number, vy: number) { const r = this.host.renderer.domElement.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; this.drag = { id: -1, x, y, cx: x + vx / (2 * this.gw) * r.width, cy: y - vy / (2 * this.gh) * r.height }; this.release(); }
  tapNow(nx: number, ny: number) { const r = this.host.renderer.domElement.getBoundingClientRect(); this.tapAt(r.left + (nx + 1) / 2 * r.width, r.top + (1 - ny) / 2 * r.height); }
  /** a bot: when something is about to reach him it hops to the clearest spot (for pictures and to check it can be played) */
  auto = false; autoTips = false;
  autoStep() {
    if (!this.auto || (this.phase !== 'hang' && this.phase !== 'fall')) return;
    const danger = (px: number, py: number, look: number) => this.things.some((k) => k.kind === 'wide' && Math.abs(k.x - px) < k.w / 2 + 0.95 && k.y - k.h / 2 < py + 1.2 + look && k.y + k.h / 2 > py - L - 1);
    const u = this.grip / this.gripMax;
    if (this.wp.phase === 'warn' && this.wp.t > 1.22 && this.phase === 'hang') { this.jumpTo(this.ax, this.ay, POP); return; }   // the wiper: pop off
    if (this.wp.phase !== 'rest') return;
    if (this.phase === 'hang' && this.things.some((k) => k.fly && k.born < k.fly && k.fly - k.born < 0.3 && Math.hypot(k.x - this.ax, k.y - this.ay + 0.4) < 1.3)) { this.jumpTo(this.ax, this.ay, POP); return; }
    if (this.phase === 'hang' && this.hl.phase === 'warn' && this.hl.dots.some((d) => d.at - this.hl.t < 0.6 && Math.hypot(d.x - this.ax, d.y - this.ay + 0.5) < d.r + 1.1)) { const far = this.things.find((k) => k.kind === 'small' && this.live(k) && !this.hl.dots.some((d) => Math.hypot(d.x - k.x, d.y - k.y + 0.5) < d.r + 1.1)); if (far) this.jumpTo(far.x, far.y); else this.jumpTo(this.hl.safe.x, this.hl.safe.y); return; }
    { const p = this.sy.spr; if (p.phase === 'go' && this.phase === 'hang') { const x = p.dir * (-(this.gw + 2) + p.t / 1.15 * (2 * this.gw + 4)); if ((this.ax - x) * p.dir > 0 && Math.abs(this.ax - x) < 2.2) { this.jumpTo(this.ax, this.ay, POP); return; } } }
    if (this.sy.bossPh === 'shadow' && this.phase === 'hang' && Math.hypot(this.ax - this.sy.tx, this.ay - this.sy.ty) < 2.6 && this.sy.bossT > 0.25) { this.jumpTo(this.sy.tx + (this.sy.tx > 0 ? -3.4 : 3.4), this.sy.ty + 1); return; }
    if (this.phase === 'hang' && this.t < 0.16) return;
    const bx = this.phase === 'hang' ? this.ax : this.x, by = this.phase === 'hang' ? this.ay : this.y + L;
    let best: Thing | null = null, bd = MAXD;
    for (const k of this.things) if (k.kind !== 'wide' && (k.kind !== 'tox' || this.sq()) && this.live(k) && !danger(k.x, k.y, 4) && (k.swell === undefined || k.swell > 0.75 || this.crowd(k) >= 3)) { const d = Math.hypot(k.x - bx, k.y - by); if (d < bd && d > 0.3) { bd = d; best = k; } }
    if (best) this.jumpTo(best.x, best.y);
    else if (this.phase === 'fall' || u > 0.6 || danger(this.ax, this.ay, 3)) this.jumpTo(-Math.sign(bx || 1) * 1.5, Math.min(by + 2, 2));
  }
}
