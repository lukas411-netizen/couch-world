// Round 20 (Luke 2026-12-04): "The entry exit in and out of the couch needs work ... Dad just quickly and clunkily jumps in
// and out. I think he should reach his hand in, say something, then his head, say something again, then his legs are only
// sticking out and he says something else then finally all the way in. The girls say something funny."
// This file is the acting: the poses Dad goes through and the script of each version. main.ts runs it (entryStep/exitStep).
// A pose is where his feet-origin is in the room (x, height above the floor, z), which way he is turned, and his bones.
export type V3 = [number, number, number];
export interface Pose {
  p: V3; yaw: number;
  b: Record<string, V3>;
  /** 0..1 live movement the runner adds on top: the arm feeling about down the crack, the legs kicking in the air */
  grope?: number; kick?: number;
  /** 0..1 how far the back cushion at his end is tipped back, opening the slot behind the seat cushion */
  gap?: number;
  /** 0..1 his backside filled out round (two cheeks on his hip bone, main.ts bumSet): for the poses where it is stuck up in the air */
  bum?: number;
  /** -1..1 a side eye (+ = toward the girls) */
  eye?: number;
  /** hide whatever is below the top of the seat cushion (it is inside the couch) */
  clip?: boolean;
}
export const BONES = ['Hips', 'Spine', 'Chest', 'Neck', 'Head', 'UpperArm_L', 'LowerArm_L', 'Hand_L', 'UpperArm_R', 'LowerArm_R', 'Hand_R',
  'UpperLeg_L', 'LowerLeg_L', 'Foot_L', 'UpperLeg_R', 'LowerLeg_R', 'Foot_R'];
const P = (p: V3, yaw: number, b: Record<string, V3>, extra: Partial<Pose> = {}): Pose => {
  const full: Record<string, V3> = {}; for (const k of BONES) full[k] = b[k] ?? [0, 0, 0];
  return { p, yaw, b: full, clip: true, ...extra };
};
// Dad's own numbers, measured off the model in the room (metres above the floor / above his feet): the top of the seat
// cushion SEAT, his hip joint HIP and knee joint KNEE above his feet, his thigh THIGH long. He is a big man on a low couch:
// kneeling up straight his chest is above the top of the back, so to get an arm down behind the cushion he sits on his heels.
export const DAD = { SEAT: 0.573, HIP: 1.11, KNEE: 0.6, THIGH: 0.51, CX: -0.74, EZ: -0.175, FACE: -0.06 };
const D = DAD, YAW = -Math.PI /* he turns away from Iris, toward the couch arm */, KNEE_Y = D.SEAT + 0.11;
// Luke 2026-12-04 after the first pass: "he goes through the couch instead of behind the cushion. I'd like him to kind of slip
// between the back of the cushion and the face of the backrest. That goes for in and out sequences." So the back cushion at
// his end tips back out of the way (`gap`, main.ts gapSet) and a dark slot opens between it and the seat: that is where his
// arm, then his head, then the rest of him goes. EZ is the middle of that slot, FACE where the back cushion's face normally is.
// He leaves his pop on the arm of the couch before he starts (his arm held up with it looked twisted at the armpit).
/** kneeling on the cushion facing the back: knees at depth kz, thighs tipped a (+ = hips forward over the knees, - = sat back
 *  on his heels), the body bent forward th at the hips. Works out where his feet-origin goes and what the legs do. */
function kneel(kz: number, a: number, th: number, b: Record<string, V3>, extra: Partial<Pose> = {}, dx = 0): Pose {
  const hz = kz - D.THIGH * Math.sin(a), hy = KNEE_Y + D.THIGH * Math.cos(a), shin = Math.PI / 2 + 0.16 - a;
  return P([D.CX + dx, hy - D.HIP, hz], YAW, { Hips: [th, 0, 0],
    UpperLeg_L: [a - th, 0, 0.12], LowerLeg_L: [shin, 0, 0], Foot_L: [0.7, 0, 0], UpperLeg_R: [a - th, 0, -0.12], LowerLeg_R: [shin, 0, 0], Foot_R: [0.7, 0, 0], ...b }, extra);
}
export const POSES: Record<string, Pose> = {
  // up on his knees on his own cushion, turned round to the back of the couch
  // Luke 2026-12-07: "his hands look robotic as he twists around". Hands now rest on the top of the back cushion, wrists
  // bent, a bit different left to right; the slot stays shut until his hand goes in (a half-open slot showed as a black line)
  kneel: kneel(0.16, 0, 0.1, { Spine: [0.1, 0, 0.03], Head: [0.3, 0.08, 0], UpperArm_L: [-0.7, 0, 0.18], LowerArm_L: [-0.75, 0, 0], Hand_L: [-0.35, 0, 0.1], UpperArm_R: [-0.6, 0, -0.12], LowerArm_R: [-0.9, 0, 0], Hand_R: [-0.25, 0, -0.1] }, {}, -0.05),
  // getting round without leaving the cushion (Luke: "he can't appear to be floating when he turns around"): first he swings
  // his legs up and sits on his heels side on, facing the couch arm, then he comes up onto his knees facing the back
  // one hand goes back to the backrest to steady himself, the other hangs loose for balance (both held out in front was robotic)
  turn: { ...kneel(0.3, -1.05, 0.3, { Spine: [0.1, 0, -0.05], Head: [0.1, -0.5, 0], UpperArm_L: [-0.2, 0, 0.3], LowerArm_L: [-0.45, 0, 0], Hand_L: [0.15, 0, 0], UpperArm_R: [-0.75, 0, -0.2], LowerArm_R: [-0.55, 0, 0], Hand_R: [-0.4, 0, 0] }), yaw: YAW / 2,
    p: [D.CX + 0.14, KNEE_Y + D.THIGH * Math.cos(-1.05) - D.HIP, 0.3] as V3 },
  // 1 HAND: sat back on his heels and bent right over, one arm down behind the seat cushion to the elbow, looking back at the room
  reach: kneel(0.06, -1.05, 1.1, { Spine: [0.2, 0, 0.1], Chest: [0.15, 0, 0.1], Neck: [-0.45, 0, 0], Head: [-0.6, -0.9, 0],
    UpperArm_L: [-1.6, 0, 0.1], LowerArm_L: [-0.05, 0, 0], UpperArm_R: [-1.0, 0, -0.1], LowerArm_R: [-1.2, 0, 0] }, { grope: 1, gap: 1, bum: 1 }, -0.05),
  // 2 HEAD: bum in the air, head and shoulders gone down behind the cushion
  headin: kneel(0.36, 0.9, 2.8, { Spine: [0.1, 0, 0], Chest: [0.05, 0, 0], Head: [0.2, 0, 0], UpperLeg_L: [0.9 - 2.8, 0, 0.05], UpperLeg_R: [0.9 - 2.8, 0, -0.05],   // knees together, so less of a gap under his backside
    UpperArm_L: [-2.9, 0, 0.2], LowerArm_L: [-0.1, 0, 0], UpperArm_R: [-2.9, 0, -0.2], LowerArm_R: [-0.1, 0, 0] }, { grope: 0.5, gap: 1, bum: 1 }),
  // OVER: his legs come up off the cushion and over, straight up out of the slot. Bent double like that his front is to the room.
  over: P([D.CX, D.SEAT - D.HIP + 0.12, D.EZ], YAW, { Hips: [Math.PI, 0, 0],
    UpperLeg_L: [-0.3, 0, 0.16], LowerLeg_L: [0.2, 0, 0], Foot_L: [0.35, 0, 0], UpperLeg_R: [-0.3, 0, -0.16], LowerLeg_R: [0.2, 0, 0], Foot_R: [0.35, 0, 0],
    UpperArm_L: [-3, 0, 0.1], UpperArm_R: [-3, 0, -0.1] }, { kick: 0.6, gap: 1, bum: 0.6 }),
  // 3 LEGS: in to the waist, upside down, only his legs sticking up out of the couch. His back is to the room (Luke: "his feet
  // are still backwards"): we see his heels and the backs of his legs, toes pointing at the wall. From OVER he wriggles half a
  // turn on the spot (yaw -PI -> -2 PI) while he is straight up and down, so it is a corkscrew down the hole and never a sideways lie.
  legs: P([D.CX, D.SEAT - D.HIP + 0.02, D.EZ], 2 * YAW, { Hips: [Math.PI, 0, 0],
    UpperLeg_L: [0.5, 0, 0.16], LowerLeg_L: [0.2, 0, 0], Foot_L: [0.35, 0, 0], UpperLeg_R: [0.5, 0, -0.16], LowerLeg_R: [0.2, 0, 0], Foot_R: [0.35, 0, 0],
    UpperArm_L: [-3, 0, 0.1], UpperArm_R: [-3, 0, -0.1] }, { kick: 1, gap: 1 }),
  // 4 GONE: the couch has the rest of him, socks last
  gone: P([D.CX, D.SEAT - D.HIP - 1.3, D.EZ], YAW, { Hips: [Math.PI, 0, 0],
    UpperLeg_L: [0.12, 0, 0.05], LowerLeg_L: [0.05, 0, 0], Foot_L: [0.5, 0, 0], UpperLeg_R: [0.12, 0, -0.05], LowerLeg_R: [0.05, 0, 0], Foot_R: [0.5, 0, 0],
    UpperArm_L: [-3, 0, 0.1], UpperArm_R: [-3, 0, -0.1] }, { kick: 0.3, gap: 1 }),

  // ---- coming back out, facing the room, up through the same slot
  under: P([D.CX, D.SEAT - 2.75, D.EZ], 0, { UpperArm_R: [0, 0, -0.15], UpperArm_L: [0, 0, 0.15] }, { gap: 1 }),
  // the top of his hat, then his eyes: a look over the cushion
  peek: P([D.CX, D.SEAT - 1.7, D.EZ], 0, { UpperArm_R: [0, 0, -0.15], UpperArm_L: [0, 0, 0.15], Head: [0.05, -0.12, 0] }, { gap: 1, eye: 1 }),
  // in the air on the way out: knees up, elbows in and hands forward (arms out wide made him a glider)
  tuck: P([0, 0, 0], 0, { Spine: [0.15, 0, 0], Head: [-0.1, 0, 0], UpperLeg_L: [-1.5, 0, 0.14], LowerLeg_L: [1.7, 0, 0], UpperLeg_R: [-1.5, 0, -0.14], LowerLeg_R: [1.7, 0, 0],
    UpperArm_L: [-0.75, 0, 0.28], LowerArm_L: [-0.95, 0, 0], UpperArm_R: [-0.75, 0, -0.28], LowerArm_R: [-0.95, 0, 0] }, { gap: 1 }),
  // then his head and shoulders
  headup: P([D.CX, D.SEAT - 1.36, D.EZ], 0, { Spine: [0.08, 0, 0], Neck: [-0.1, 0, 0], Head: [-0.1, 0.4, 0.1], UpperArm_R: [0, 0, -0.15], UpperArm_L: [0, 0, 0.15] }, { gap: 1 }),
  // up he gets: stood on the cushion for a second, swaying, before he drops back into his seat
  stand: P([D.CX, D.SEAT + 0.01, 0.2], 0, { Spine: [0.1, 0, 0], Head: [0.15, 0, 0],
    UpperArm_R: [-0.2, 0, -0.3], LowerArm_R: [-0.4, 0, 0], UpperArm_L: [-0.2, 0, 0.18], LowerArm_L: [-0.4, 0, 0], UpperLeg_L: [-0.15, 0, 0.12], LowerLeg_L: [0.3, 0, 0], UpperLeg_R: [-0.15, 0, -0.12], LowerLeg_R: [0.3, 0, 0] }, { gap: 0.3 }),
};

export type Step =
  | { to: string; dur: number; sfx?: string }
  | { say: string; text: string; muf?: boolean; min?: number }
  | { fx: string }
  | { leap: 1 }
  | { wait: number };

// ---- the words. Dad: deadpan, dazed, tired. The bar is "I've seen things. / I found a raisin."
/** the first time (and the long version): every beat has its line */
export const ENTRY_FULL: Step[] = [
  { to: 'turn', dur: 0.45, sfx: 'up' },
  { to: 'kneel', dur: 0.5 },
  { to: 'reach', dur: 0.55, sfx: 'in' },
  { say: 'dad', text: 'Got something.' },
  { say: 'dad', text: "...It's wet." },
  { to: 'headin', dur: 0.6, sfx: 'in' },
  { say: 'dad', text: "There's a whole thing going on in here.", muf: true },
  // Luke 2026-12-06 (v1 answers): "hand in, then head, then all the way in", lines as now. No more over-the-cushion and legs beats.
  { say: 'iris', text: "Dad, you're blocking the TV." },
  { say: 'dad', text: 'Tell your mother I tried.', muf: true },
  { to: 'over', dur: 0.35 },   // legs up over him first, so he goes down the slot head first and never lies flat across the seat
  { to: 'gone', dur: 0.55, sfx: 'gone' },
  { fx: 'gone' },
  { say: 'lulu', text: "He's gone." },
  { say: 'iris', text: 'Dibs on his spot.' },
];
/** every climb after that: about three seconds, hand, legs, gone, and one line that changes */
export const QUICK_LINES: [string, string, boolean?][] = [
  ['dad', 'Five more minutes.'],
  ['dad', 'If anybody asks, I was never here.'],
  ['dad', "Don't wait up."],
  ['iris', "Dad, you're blocking the TV."],
  ['dad', 'Still wet.'],
  ['lulu', 'Bring back snacks!'],
  ['dad', 'Tell your mother I tried.', true],
  ['dad', 'Back in a bit. Or not.'],
  ['mom', 'Shoes off, dear.'],
  ['dad', 'Nobody touch my pop.'],
];
export function entryQuick(n: number): Step[] {
  const [who, text, muf] = QUICK_LINES[n % QUICK_LINES.length];
  const line: Step = { say: who, text, muf: !!muf, min: 1.25 };
  return [
    { to: 'turn', dur: 0.35, sfx: 'up' },
    { to: 'kneel', dur: 0.35 },
    { to: 'reach', dur: 0.4, sfx: 'in' },
    ...(muf ? [] : [line]),
    { to: 'headin', dur: 0.45, sfx: 'in' },   // Luke 2026-12-06: hand, head, all the way in
    ...(muf ? [line] : [{ wait: 0.25 } as Step]),
    { to: 'over', dur: 0.25 },
    { to: 'gone', dur: 0.45, sfx: 'gone' },
    { fx: 'gone' },
  ];
}
/** out again after a climb: the top of his hat, his eyes, his head and shoulders, a look round, and he hauls himself back into his seat */
export const EXIT: Step[] = [
  { wait: 0.35 },
  { to: 'peek', dur: 0.4, sfx: 'pop' },
  { wait: 1.0 },
  { leap: 1 },
];

// ---- the first time he is ever inside (Luke: "a little scene kind of like what just happened where am I then he starts jumping")
export const FIRST_INSIDE: [string, string][] = [
  ['dad', 'Where am I?'],
  ['dad', "...It's quiet."],
  ['dad', "Oh, that's nice."],
  ['ring', ''],
  ['dad', 'Nope.'],
];

export function lerpPose(a: Pose, b: Pose, u: number, out: Pose): Pose {
  const e = u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
  for (let i = 0; i < 3; i++) out.p[i] = a.p[i] + (b.p[i] - a.p[i]) * e;
  out.yaw = a.yaw + (b.yaw - a.yaw) * e;
  out.grope = (a.grope ?? 0) + ((b.grope ?? 0) - (a.grope ?? 0)) * e; out.kick = (a.kick ?? 0) + ((b.kick ?? 0) - (a.kick ?? 0)) * e; out.gap = (a.gap ?? 0) + ((b.gap ?? 0) - (a.gap ?? 0)) * e; out.eye = (a.eye ?? 0) + ((b.eye ?? 0) - (a.eye ?? 0)) * e; out.bum = (a.bum ?? 0) + ((b.bum ?? 0) - (a.bum ?? 0)) * e;
  // arms trail the body a touch (upper arm, then forearm, then hand), so they follow through instead of moving in lock step
  const lag = (d: number) => { const v = u <= d ? 0 : u >= 1 ? 1 : (u - d) / (1 - d); return v * v * (3 - 2 * v); };
  const eU = lag(0.1), eL = lag(0.18), eH = lag(0.26);
  for (const k of BONES) { const x = a.b[k] ?? [0, 0, 0], y = b.b[k] ?? [0, 0, 0], o = out.b[k] ?? (out.b[k] = [0, 0, 0]);
    const ek = k.startsWith('UpperArm') ? eU : k.startsWith('LowerArm') ? eL : k.startsWith('Hand') ? eH : e;
    for (let i = 0; i < 3; i++) o[i] = x[i] + (y[i] - x[i]) * ek; }
  return out;
}
export const blankPose = (): Pose => P([0, 0, 0], 0, {});
export const clonePose = (a: Pose): Pose => lerpPose(a, a, 0, blankPose());
