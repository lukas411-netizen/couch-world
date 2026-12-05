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
// kneeling up straight his chest is above the top of the back, so to get an arm down the crack he has to sit on his heels.
export const DAD = { SEAT: 0.573, HIP: 1.11, KNEE: 0.6, THIGH: 0.51, CX: -0.72, EZ: 0.19 };
const D = DAD, YAW = Math.PI, KNEE_Y = D.SEAT + 0.11;
/** kneeling on the cushion facing the back: knees at depth kz, thighs tipped a (+ = hips forward over the knees, - = sat back
 *  on his heels), the body bent forward th at the hips. Works out where his feet-origin goes and what the legs do. */
function kneel(kz: number, a: number, th: number, b: Record<string, V3>, extra: Partial<Pose> = {}, dx = 0): Pose {
  const hz = kz - D.THIGH * Math.sin(a), hy = KNEE_Y + D.THIGH * Math.cos(a), shin = Math.PI / 2 + 0.16 - a;
  return P([D.CX + dx, hy - D.HIP, hz], YAW, { Hips: [th, 0, 0],
    UpperLeg_L: [a - th, 0, 0.12], LowerLeg_L: [shin, 0, 0], Foot_L: [0.7, 0, 0], UpperLeg_R: [a - th, 0, -0.12], LowerLeg_R: [shin, 0, 0], Foot_R: [0.7, 0, 0], ...b }, extra);
}
export const POSES: Record<string, Pose> = {
  // up on his knees on his own cushion, turned round to the back of the couch, pop held up out of harm's way
  kneel: kneel(0.34, 0, 0.1, { Spine: [0.1, 0, 0], Head: [0.3, 0, 0], UpperArm_L: [-0.3, 0, 0.25], LowerArm_L: [-0.5, 0, 0], UpperArm_R: [-3.3, 0, -0.2], LowerArm_R: [-0.15, 0, 0] }),
  // (his can arm points straight up at the ceiling in every one of these, whatever the rest of him is doing: the pop goes in last)
  // 1 HAND: sat back on his heels, leaning in, one arm down the crack to the elbow
  reach: kneel(0.24, -1.05, 0.55, { Spine: [0.2, 0, 0.1], Chest: [0.15, 0, 0.1], Neck: [-0.2, 0, 0], Head: [-0.35, -0.7, 0],
    UpperArm_L: [-1.2, 0, 0.02], LowerArm_L: [-0.05, 0, 0], UpperArm_R: [-4.0, 0, -0.25], LowerArm_R: [-0.1, 0, 0] }, { grope: 1 }),
  // 2 HEAD: bum in the air, head and shoulders gone down the back
  headin: kneel(0.3, 0.3, 2.75, { Spine: [0.15, 0, 0], Chest: [0.1, 0, 0], Head: [0.2, 0, 0],
    UpperArm_L: [-2.9, 0, 0.25], LowerArm_L: [-0.1, 0, 0], UpperArm_R: [-6.15, 0, -0.3], LowerArm_R: [0, 0, 0] }, { grope: 0.5 }, -0.02),
  // 3 LEGS: in to the waist, upside down, only his legs sticking up out of the couch
  legs: P([D.CX - 0.04, D.SEAT - D.HIP + 0.02, D.EZ], YAW, { Hips: [Math.PI, 0, 0],
    UpperLeg_L: [0.05, 0, 0.16], LowerLeg_L: [0.25, 0, 0], Foot_L: [0.3, 0, 0], UpperLeg_R: [0.05, 0, -0.16], LowerLeg_R: [0.25, 0, 0], Foot_R: [0.3, 0, 0],
    UpperArm_L: [-3, 0, 0.1], UpperArm_R: [-6.28, 0, -0.12] }, { kick: 1 }),
  // 4 GONE: the couch has the rest of him, boots last
  gone: P([D.CX - 0.04, D.SEAT - D.HIP - 1.3, D.EZ], YAW, { Hips: [Math.PI, 0, 0],
    UpperLeg_L: [0, 0, 0.05], LowerLeg_L: [0.05, 0, 0], Foot_L: [0.9, 0, 0], UpperLeg_R: [0, 0, -0.05], LowerLeg_R: [0.05, 0, 0], Foot_R: [0.9, 0, 0],
    UpperArm_L: [-3, 0, 0.1], UpperArm_R: [-6.28, 0, -0.12] }, { kick: 0.3 }),

  // ---- coming back out, facing the room
  under: P([D.CX, D.SEAT - 2.75, D.EZ], 0, { UpperArm_R: [0, 0, -3.0], UpperArm_L: [0, 0, 0.2] }),
  // the pop comes up first
  canup: P([D.CX, D.SEAT - 2.07, D.EZ], 0, { UpperArm_R: [0, 0, -3.0], LowerArm_R: [0, 0, 0], UpperArm_L: [0, 0, 0.2], Head: [-0.3, 0, 0] }),
  // then his head and shoulders, pop still up
  headup: P([D.CX, D.SEAT - 1.42, D.EZ], 0, { Spine: [0.12, 0, 0], Neck: [-0.1, 0, 0], Head: [-0.1, 0.35, 0.1],
    UpperArm_R: [-0.3, 0, -2.5], LowerArm_R: [-0.5, 0, 0], UpperArm_L: [0, 0, 0.15] }),
  // up he gets: stood on the cushion for a second, swaying, before he drops back into his seat
  stand: P([D.CX, D.SEAT + 0.01, D.EZ + 0.08], 0, { Spine: [0.1, 0, 0], Head: [0.15, 0, 0],
    UpperArm_R: [-0.4, 0, -0.5], LowerArm_R: [-1.1, 0, 0], UpperArm_L: [-0.2, 0, 0.18], LowerArm_L: [-0.4, 0, 0], UpperLeg_L: [-0.15, 0, 0.12], LowerLeg_L: [0.3, 0, 0], UpperLeg_R: [-0.15, 0, -0.12], LowerLeg_R: [0.3, 0, 0] }),
};

export type Step =
  | { to: string; dur: number; sfx?: string }
  | { say: string; text: string; muf?: boolean; min?: number }
  | { fx: string }
  | { wait: number };

// ---- the words. Dad: deadpan, dazed, tired. The bar is "I've seen things. / I found a raisin."
/** the first time (and the long version): every beat has its line */
export const ENTRY_FULL: Step[] = [
  { to: 'kneel', dur: 0.75, sfx: 'up' },
  { to: 'reach', dur: 0.55, sfx: 'in' },
  { say: 'dad', text: 'Got something.' },
  { say: 'dad', text: "...It's wet." },
  { to: 'headin', dur: 0.6, sfx: 'in' },
  { say: 'dad', text: "There's a whole thing going on in here.", muf: true },
  { to: 'legs', dur: 0.7, sfx: 'slip' },
  { say: 'iris', text: "Dad, you're blocking the TV." },
  { say: 'dad', text: 'Tell your mother I tried.', muf: true },
  { to: 'gone', dur: 0.8, sfx: 'gone' },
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
  ['dad', 'Going in. Hold my pop.'],
];
export function entryQuick(n: number): Step[] {
  const [who, text, muf] = QUICK_LINES[n % QUICK_LINES.length];
  const line: Step = { say: who, text, muf: !!muf, min: 1.25 };
  return [
    { to: 'kneel', dur: 0.45, sfx: 'up' },
    { to: 'reach', dur: 0.4, sfx: 'in' },
    ...(muf ? [] : [line]),
    { to: 'legs', dur: 0.6, sfx: 'slip' },
    ...(muf ? [line] : [{ wait: 0.25 } as Step]),
    { to: 'gone', dur: 0.6, sfx: 'gone' },
    { fx: 'gone' },
  ];
}
/** out again after a climb: the pop first, then his head, a look round, and he hauls himself back into his seat */
export const EXIT: Step[] = [
  { wait: 0.35 },
  { to: 'canup', dur: 0.4, sfx: 'pop' },
  { wait: 0.45 },
  { to: 'headup', dur: 0.5, sfx: 'out' },
  { wait: 0.6 },
  { to: 'stand', dur: 0.7, sfx: 'up' },
  { wait: 0.15 },
  { to: 'sit', dur: 0.5 },
  { fx: 'sat' },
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
  out.grope = (a.grope ?? 0) + ((b.grope ?? 0) - (a.grope ?? 0)) * e; out.kick = (a.kick ?? 0) + ((b.kick ?? 0) - (a.kick ?? 0)) * e;
  for (const k of BONES) { const x = a.b[k] ?? [0, 0, 0], y = b.b[k] ?? [0, 0, 0], o = out.b[k] ?? (out.b[k] = [0, 0, 0]); for (let i = 0; i < 3; i++) o[i] = x[i] + (y[i] - x[i]) * e; }
  return out;
}
export const blankPose = (): Pose => P([0, 0, 0], 0, {});
export const clonePose = (a: Pose): Pose => lerpPose(a, a, 0, blankPose());
