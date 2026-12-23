// The bug character pass (Luke, 2026-12-12): every bug its own self, stuck ON the glass, full to bursting with goo,
// and the splats they leave lit the same soft, wet, jelly way as the bugs (no flat stickers, no black outlines).
import * as THREE from 'three';

/** how each kind lands on the glass */
export type Land = 'splat' | 'tap' | 'face' | 'thunk' | 'boing' | 'stab' | 'roll';
/** what each kind does when nothing is going on */
export type Idle = 'ooze' | 'flutter' | 'groove' | 'flex' | 'hold' | 'buzz' | 'hiccup' | 'hover' | 'creep' | 'throat' | 'drift';
export interface BugId {
  beat: number;   // heartbeats a second when it lands (it speeds up the longer it sits there)
  lump: number;   // how much its cysts swell
  glow: number;   // how much the goo inside shows through
  land: Land; idle: Idle;
  hitT: number;   // how long the smashed face shows after it hits
  pitch: number;  // its landing thud, higher for the little ones
}
// Doug the shy grub, Linda the flitty moth, Gary the goof, Stan the tough beetle, Pam the puffer, Rick the hothead, Walt the sleepy bean
export const ID: Record<string, BugId> = {
  grub: { beat: 0.95, lump: 1.0, glow: 1.0, land: 'splat', idle: 'ooze', hitT: 1.0, pitch: 0.8 },
  moth: { beat: 1.7, lump: 0.6, glow: 0.85, land: 'tap', idle: 'flutter', hitT: 0, pitch: 1.6 },
  fuzz: { beat: 1.1, lump: 0.8, glow: 0.9, land: 'face', idle: 'groove', hitT: 0.95, pitch: 1 },
  beetle: { beat: 0.7, lump: 0.55, glow: 0.7, land: 'thunk', idle: 'flex', hitT: 0.18, pitch: 0.6 },
  puff: { beat: 1.3, lump: 1.25, glow: 1.1, land: 'boing', idle: 'hold', hitT: 0.5, pitch: 1.2 },
  spike: { beat: 2.3, lump: 0.7, glow: 1.0, land: 'stab', idle: 'buzz', hitT: 0.3, pitch: 1.3 },
  bean: { beat: 1.0, lump: 0.9, glow: 0.9, land: 'roll', idle: 'hiccup', hitT: 0.35, pitch: 1.1 },
  bee3: { beat: 1.9, lump: 0.5, glow: 0.8, land: 'tap', idle: 'hover', hitT: 0.2, pitch: 1.5 },
  spider3: { beat: 0.8, lump: 0.85, glow: 0.85, land: 'stab', idle: 'creep', hitT: 0.25, pitch: 0.9 },
  tick: { beat: 1.0, lump: 1, glow: 1, land: 'boing', idle: 'hold', hitT: 0, pitch: 0.8 },
  skeeter: { beat: 1.8, lump: 1, glow: 1, land: 'tap', idle: 'flutter', hitT: 0, pitch: 1.6 },
  firefly: { beat: 1.2, lump: 1, glow: 1.2, land: 'tap', idle: 'hiccup', hitT: 0, pitch: 1.3 },
  stink: { beat: 0.8, lump: 1, glow: 0.9, land: 'thunk', idle: 'flex', hitT: 0, pitch: 0.7 },
  dot: { beat: 1.1, lump: 1, glow: 1, land: 'boing', idle: 'ooze', hitT: 0, pitch: 1.2 },
  fly3: { beat: 1.9, lump: 1, glow: 1, land: 'tap', idle: 'buzz', hitT: 0, pitch: 1.4 },
  aphid: { beat: 1.0, lump: 1, glow: 1, land: 'splat', idle: 'ooze', hitT: 0, pitch: 1.1 },
  honey: { beat: 0.9, lump: 1, glow: 1.1, land: 'splat', idle: 'groove', hitT: 0, pitch: 0.9 },
  maggot: { beat: 1.0, lump: 1, glow: 1, land: 'splat', idle: 'groove', hitT: 0, pitch: 1.0 },
  june: { beat: 0.8, lump: 1, glow: 0.9, land: 'thunk', idle: 'flex', hitT: 0, pitch: 0.65 },
  cricket: { beat: 1.6, lump: 1, glow: 1.1, land: 'boing', idle: 'hiccup', hitT: 0, pitch: 1.3 },
  roach: { beat: 1.3, lump: 1, glow: 1.1, land: 'thunk', idle: 'buzz', hitT: 0, pitch: 0.9 },
  batbug: { beat: 1.7, lump: 1, glow: 1.2, land: 'tap', idle: 'flutter', hitT: 0, pitch: 1.5 },
  angler: { beat: 0.9, lump: 1, glow: 1.4, land: 'stab', idle: 'hold', hitT: 0, pitch: 0.8 },
  pillbug: { beat: 1.0, lump: 1, glow: 1.1, land: 'roll', idle: 'ooze', hitT: 0, pitch: 1.2 },
  thorn: { beat: 1.1, lump: 1, glow: 1, land: 'stab', idle: 'flex', hitT: 0, pitch: 0.9 },
  zap: { beat: 1.8, lump: 1, glow: 1.4, land: 'boing', idle: 'buzz', hitT: 0, pitch: 1.3 },   // Rod the zapper bug (?zap)
  jack: { beat: 1.3, lump: 1, glow: 1.1, land: 'thunk', idle: 'flex', hitT: 0, pitch: 0.75 },
  porc: { beat: 1.4, lump: 1, glow: 1.1, land: 'boing', idle: 'hiccup', hitT: 0, pitch: 1.2 },
  molecricket: { beat: 0.8, lump: 1, glow: 1.2, land: 'thunk', idle: 'flex', hitT: 0, pitch: 0.7 },
  hopper: { beat: 1.5, lump: 1, glow: 1, land: 'boing', idle: 'hiccup', hitT: 0, pitch: 1.3 },
  stalk: { beat: 1.8, lump: 1, glow: 1, land: 'tap', idle: 'buzz', hitT: 0, pitch: 1.5 },
  stalk2: { beat: 1.8, lump: 0, glow: 0.6, land: 'tap', idle: 'buzz', hitT: 0, pitch: 1.5 },   // the new-rules stalk-eye fly (road.ts NEWBUG)
  skeeter2: { beat: 1.6, lump: 0, glow: 0.6, land: 'boing', idle: 'hiccup', hitT: 0, pitch: 1.4 }, pill2: { beat: 1.6, lump: 0, glow: 0.6, land: 'boing', idle: 'hiccup', hitT: 0, pitch: 0.9 }, gob2: { beat: 1.6, lump: 0, glow: 0.6, land: 'boing', idle: 'hiccup', hitT: 0, pitch: 1.1 },   // the next three redone (road.ts NEWBUG)
  cricket2: { beat: 1.6, lump: 0, glow: 0.6, land: 'boing', idle: 'hiccup', hitT: 0, pitch: 1.3 },   // cave cricket B redone (road.ts NEWBUG)
  stalk3: { beat: 1.8, lump: 0, glow: 0.6, land: 'tap', idle: 'buzz', hitT: 0, pitch: 1.5 },   // the new-rules stalk-eye fly (road.ts NEWBUG)
  devil: { beat: 1.1, lump: 1, glow: 1.1, land: 'stab', idle: 'flex', hitT: 0, pitch: 0.9 },
  peanut: { beat: 0.9, lump: 1, glow: 1, land: 'thunk', idle: 'hold', hitT: 0, pitch: 0.8 },
  herc: { beat: 0.7, lump: 1, glow: 1, land: 'thunk', idle: 'flex', hitT: 0, pitch: 0.55 },
  rosy: { beat: 1.6, lump: 1, glow: 1.1, land: 'tap', idle: 'flutter', hitT: 0, pitch: 1.6 },
  leaf: { beat: 1.0, lump: 1, glow: 1, land: 'tap', idle: 'groove', hitT: 0, pitch: 1.1 },
  rainbow: { beat: 1.4, lump: 1, glow: 1.3, land: 'boing', idle: 'groove', hitT: 0, pitch: 1.4 },
  hop: { beat: 1.6, lump: 1, glow: 1, land: 'boing', idle: 'hiccup', hitT: 0, pitch: 1.2 },
  prionus: { beat: 0.7, lump: 1, glow: 1, land: 'thunk', idle: 'flex', hitT: 0, pitch: 0.55 },
  tenline: { beat: 1.2, lump: 1, glow: 1.1, land: 'thunk', idle: 'hiccup', hitT: 0, pitch: 0.9 },
  mantis: { beat: 1.0, lump: 1, glow: 1, land: 'tap', idle: 'hold', hitT: 0, pitch: 1.2 },
  ghchrome: { beat: 1.6, lump: 1, glow: 1.3, land: 'boing', idle: 'hiccup', hitT: 0, pitch: 1.3 },
  ghemerald: { beat: 1.6, lump: 1, glow: 1.3, land: 'boing', idle: 'hiccup', hitT: 0, pitch: 1.3 },
  ghcopper: { beat: 1.6, lump: 1, glow: 1.3, land: 'boing', idle: 'hiccup', hitT: 0, pitch: 1.3 },
  ghlava: { beat: 1.6, lump: 1, glow: 1.3, land: 'boing', idle: 'hiccup', hitT: 0, pitch: 1.3 },
  honeysprite: { beat: 1.1, lump: 0, glow: 0, land: 'face', idle: 'drift', hitT: 0.9, pitch: 0.9 },   // ?bug=honeysprite: Luke's honey beetle clips (road.ts SPRS)
  battsprite: { beat: 1.1, lump: 0, glow: 0, land: 'face', idle: 'drift', hitT: 0.9, pitch: 1.1 },   // ?bug=battsprite (road.ts SPRS)
  tick2: { beat: 1.0, lump: 0, glow: 0.6, land: 'boing', idle: 'hold', hitT: 0, pitch: 0.8 },   // the new-rules tick (road.ts NEWBUG)
  doug2: { beat: 1.1, lump: 0, glow: 0, land: 'face', idle: 'drift', hitT: 0.9, pitch: 1 },   // ?bug=doug2 (road.ts SPRS)
  spidersprite: { beat: 1.1, lump: 0, glow: 0, land: 'face', idle: 'drift', hitT: 0.9, pitch: 0.8 },   // ?bug=spidersprite (road.ts SPRS)
  dougsprite: { beat: 1.1, lump: 0, glow: 0, land: 'face', idle: 'drift', hitT: 0.9, pitch: 1.0 },   // ?bug=dougsprite: Luke's 2D sprite sheets (road.ts SPRITE)
  doug: { beat: 1.1, lump: 0, glow: 0, land: 'face', idle: 'drift', hitT: 0.9, pitch: 1.0 },   // Luke's own flying goo-belly bug (road.ts RAW)
  gobeetle: { beat: 1.2, lump: 1, glow: 1.3, land: 'boing', idle: 'groove', hitT: 0, pitch: 1.1 },
  frog3: { beat: 1.2, lump: 0.6, glow: 0.7, land: 'splat', idle: 'throat', hitT: 0.6, pitch: 0.7 },
};
export const ID0 = ID.fuzz;

/** lub-DUB: a heartbeat shape over one beat (0..1) */
export function heart(p: number) {
  const f = p - Math.floor(p), a = (f - 0.06) / 0.07, b = (f - 0.26) / 0.08;
  return Math.exp(-a * a) + 0.7 * Math.exp(-b * b);
}

/** goes into the bug skins next to the face code: cysts that swell in turn, the whole body throbbing with each beat */
export const GOO_UNI = 'uniform vec4 uCy[3]; uniform float uBeat; uniform float uLump; uniform float uGR; uniform float uGT; uniform float uLegT; uniform float uWalk; uniform vec3 uLegY; uniform vec2 uSacZ; uniform float uSlosh; uniform float uCore; uniform vec3 uWing; attribute float aSac; varying float vGoo; varying vec3 vOP; varying float vWing; varying float vSacA;\n';
export const GOO_V = `
{ vec3 gp = transformed / uGR * 3.2;
  float gl = sin(gp.x * 1.7 + uGT * 2.3 + uCy[0].w) * sin(gp.y * 1.9 - uGT * 1.7) * sin(gp.z * 1.5 + uGT * 1.3 + uCy[1].w);
  gl = gl * 0.5 + 0.5; gl = gl * gl;
  transformed += objectNormal * uGR * (uBeat * 0.03 + gl * 0.02 * uLump) * (uSacZ.x > -90.0 ? 0.0 : 1.0);   /* the new-rules bugs keep their sculpted shape: the heartbeat swell fattened their thin legs and stalks (Luke 2026-12-21 'too chunky'); only their sac breathes */ vGoo = clamp(uBeat * 0.6, 0.0, 1.3); vOP = transformed / uGR; }
// legs that move (Luke 2026-12-18: "the legs/arms and wings dont move at all"): the bit of the sculpt below uLegY.x..y (mesh units,
// down) and within uLegY.z of the middle paddles a little. Off for every bug without a NEWBUG entry (uLegY far away)
{ float lw = smoothstep(uLegY.x, uLegY.y, -position.y) * smoothstep(uLegY.z, uLegY.z * 0.8, abs(position.x)) * (1.0 - smoothstep(0.2, 0.6, aSac));   /* never the sac: the bottom of the belly hangs as low as the feet and the leg wiggle sent waves across it (Luke 2026-12-21 'tummy still rippling') */
  float lp = uLegT * 11.0 + position.x * 13.0 + position.z * 7.0 + sign(position.x) * 1.57 * uWalk, la = 1.0 + 1.6 * uWalk;   /* walking (uWalk): bigger, quicker, left and right legs out of step, and they reach forward and pull back */
  transformed.x += sin(lp) * 0.035 * la * lw * uGR;
  transformed.y += max(0.0, cos(lp)) * 0.03 * la * lw * uGR;
  transformed.z += sin(lp) * 0.11 * uWalk * lw * uGR; }
// the sac breathes and wobbles like a full water balloon (Luke 2026-12-18 "a bloated, fluid-filled sack"): the back of the sculpt behind
// uSacZ swells slowly and leans after every jolt on the slosh spring. Off unless NEWBUG gives sacZ
{ // wings (Luke 2026-12-18 "legs/arms and wings dont move at all"): behind uWing.x and above uWing.y they lift slowly and now and then buzz, hinged at the root
  float ww = uWing.z * smoothstep(uWing.y, uWing.y + 0.06, position.y) * smoothstep(uWing.x, uWing.x - 0.1, position.z), wd = max(0.0, uWing.x - position.z);
  float wf = 0.05 * sin(uGT * 2.3) + 0.05 * sin(uGT * 34.0) * smoothstep(0.75, 1.0, sin(uGT * 0.6));
  transformed.y += ww * wd * wf; transformed.x += sign(position.x) * ww * wd * wf * 0.6; vWing = ww; vSacA = aSac; }
{ float sw = 1.0 - smoothstep(uSacZ.x, uSacZ.y, position.z);
  transformed += objectNormal * uGR * sw * (0.008 + 0.01 * sin(uGT * 1.3));
  transformed.x += uSlosh * sw * sw * 0.06 * uGR * (0.6 + position.y);
  transformed.y -= abs(uSlosh) * sw * sw * 0.025 * uGR;
  transformed -= objectNormal * uGR * sw * uCore * 0.075; }   // the glowing core of a two-layer sac sits a little inside the skin
`;
export const GOO_FU = 'uniform vec3 uGoo; uniform float uGlow; uniform float uWet; uniform float uGT2; uniform float uSlosh; uniform float uLevel; uniform float uCrack; uniform float uGR; uniform float uCases; uniform vec3 uBodyT; uniform vec3 uWingC; uniform vec4 uEW[2]; uniform float uSac; uniform float uSacS; uniform vec3 uSacC; uniform float uCore; varying float vGoo; varying vec3 vOP; varying float vWing; varying float vSacA;\n' + `
vec3 gH3(vec3 p) { p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
// thin cracks: the edges between cells, broken up so it is a few runs of cracks, not a net
float gCrackW(vec3 p, float w) {   // the same cracks, drawn w times wider (Gord's belly look)
  vec3 q = p * 2.3, ip = floor(q), fp = fract(q); float d1 = 8.0, d2 = 8.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 o = vec3(float(x), float(y), float(z)); vec3 r = o + gH3(ip + o) - fp; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
  return 1.0 - smoothstep(0.008 * w, 0.035 * w, sqrt(d2) - sqrt(d1));
}
float gCrack(vec3 p) {
  vec3 q = p * 2.3, ip = floor(q), fp = fract(q); float d1 = 8.0, d2 = 8.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 o = vec3(float(x), float(y), float(z)); vec3 r = o + gH3(ip + o) - fp; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
  float e = sqrt(d2) - sqrt(d1), c = 1.0 - smoothstep(0.008, 0.035, e);
  return c * smoothstep(0.3, 0.65, sin(p.x * 3.1 + 1.3) * sin(p.y * 2.6 - 0.7) * sin(p.z * 2.9 + 2.1) * 0.5 + 0.5);
}
`;
/** the lumps and the thin edges show the goo through the skin */
// a water balloon: goo sloshing in the bottom half, its surface tipping and rolling as the bug moves; lit from inside; glowing cracks
export const GOO_COL = `
float gWet = 0.0, gLine = 0.0;   // the goo level slosh inside is gone (Luke 2026-12-12: "not hitting")
float gCr = uCrack > 0.0 ? gCrack(vOP) * uCrack : 0.0;
// THE SAC (new bug rules, Luke 2026-12-18: no goo ball, a bloated abdomen that reads apart from the body, gummy, an accent colour):
// the sculpt paints it a pale cream; that paint is found by colour (pale and a little warm, not the white of the eyes) and turned gummy
// uSacS picks a look to try (Luke 2026-12-18, his photo of the grape and gummy sacs, plus one for fun): 0 cream accent, 1 grape (soft, satin,
// glowing deep inside), 2 gummy like Gord (glassy, sharp wet shine, little bubbles in it), 3 lava lamp (warm blobs drifting about inside)
float gSac = 0.0, gLava = 0.0, gFleck = 0.0, gInner = 0.0, gFill = 1.0, gMen = 0.0, gEW = 0.0;
for (int i = 0; i < 2; i++) { if (uEW[i].w > 0.0) { vec3 ec = diffuseColor.rgb; float emx = max(ec.r, max(ec.g, ec.b)), est = (emx - min(ec.r, min(ec.g, ec.b))) / max(emx, 0.001);   // the whites of the sculpted eyes: pure white so they pop (Luke 2026-12-21)
  gEW = max(gEW, smoothstep(1.5, 1.2, length(vOP * uGR - uEW[i].xyz + vec3(0.0, 0.0, uEW[i].w)) / uEW[i].w) * smoothstep(0.3, 0.45, emx) * smoothstep(0.3, 0.18, est)); } }
if (uSac > 0.0) { vec3 sc = diffuseColor.rgb; float smx = max(sc.r, max(sc.g, sc.b)), sst = (smx - min(sc.r, min(sc.g, sc.b))) / max(smx, 0.001);
  gSac = uSac * (uSacS > 0.5 ? (uSacS > 18.5 ? smoothstep(0.58, 0.5, sst) * smoothstep(0.46, 0.4, abs(vOP.x)) : smoothstep(0.5, 0.36, sst)) * (uSacS > 16.5 ? smoothstep(0.1, 0.2, smx) : smoothstep(0.25, 0.4, smx)) * (uSacS > 18.5 ? 1.0 : smoothstep(0.9, 0.98, sc.r / max(sc.g, 0.001))) * (uSacS > 18.5 ? 1.0 - smoothstep(0.3, 0.5, vOP.z) * smoothstep(-0.06, 0.02, vOP.y) : (1.0 - smoothstep(0.3, 0.5, vOP.z) * smoothstep(0.08, 0.03, sst)) * (uSacS > 4.5 ? 1.0 - smoothstep(0.42, 0.56, vOP.z) : 1.0)) : smoothstep(0.03, 0.08, sst) * smoothstep(0.42, 0.3, sst) * smoothstep(0.38, 0.55, smx));   // the looks take in all the pale paint (not the eye whites up front)
  if (uSacS > 16.5) gSac = uSac * smoothstep(0.3, 0.7, vSacA);   // the newer looks: where the sac is was worked out once per corner of the sculpt (road.ts sacAttr). Reading it off the paint here went wrong far away, where the blurred paint turned patches of the sac brown and they rippled as he flew in (Luke 2026-12-21)
  if (uSacS > 19.5 && uSacS < 20.5) gSac = max(gSac, uSac * smoothstep(-0.03, -0.12, vOP.z) * smoothstep(0.36, 0.3, abs(vOP.x)));   // 20: the whole back end is candy too, not just the cream belly
  vec3 sb = uSacC * (0.62 + 0.38 * smx);
  if (uSacS > 16.5) {   // 17 THE FIRST PICTURE (Luke 2026-12-21: "we need to capture that first picture"): a pale mint sac that is its own soft light, on a deeper matte green body
    gInner = smx; sb = vec3(0.1, 0.26, 0.05);
    { float wv = smoothstep(0.9, 0.98, abs(sin(abs(vOP.x) * 14.0 + vOP.z * 4.0)));   // wings: one even green a shade lighter than the body, fine veins, none of the sculpt's blotches
      diffuseColor.rgb = mix(diffuseColor.rgb, (uSacS > 20.5 ? uWingC : vec3(0.14, 0.27, 0.12)) * (1.0 - 0.07 * wv), vWing * (1.0 - gSac)); }
    if (uSacS > 18.5) sb = vec3(0.22, 0.0, 0.01);   // 19, 20: cherry candy
    if (uCases > 0.5) { float cm = (1.0 - gSac) * smoothstep(0.52, 0.42, vOP.y) * smoothstep(-0.6, -0.48, vOP.y) * max(smoothstep(0.3, 0.42, abs(vOP.x)), smoothstep(-0.15, -0.3, vOP.z)), cl = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));   // the go beetle's wing cases: green at the top running to blue (Luke 2026-12-21, his picture)
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.03, 0.4, 0.2), vec3(0.03, 0.17, 0.6), smoothstep(0.35, -0.35, vOP.y)) * (0.45 + 1.1 * cl) / uBodyT, cm); }
    if (uSacS > 20.5) sb = uSacC * 0.3;   // 21: the same glowing candy sac in the bug's own colour
    diffuseColor.rgb *= mix(uSacS > 20.5 ? uBodyT : uSacS > 18.5 ? vec3(0.82, 0.62, 0.45) : vec3(0.6, 0.7, 0.58), vec3(1.0), gSac);
    if (uSacS > 17.5 && uSacS < 18.5) {   // 18 (Luke 2026-12-21: "the first pic sac isnt quite full of fluid"): a clear skin, the glowing fluid standing most of the way up it
      float fy = vOP.y + 0.09 + 0.012 * sin(vOP.z * 9.0 + vOP.x * 7.0); gFill = smoothstep(0.03, -0.03, fy); gMen = smoothstep(0.035, 0.0, abs(fy));
      diffuseColor.a = mix(diffuseColor.a, mix(0.92, 1.0, gFill), gSac); } }
  else if (uSacS > 15.5) {   // 16 TWO LAYERS: uCore 1 = the solid glowing green core (only its sac is drawn); uCore 0 = the clear skin around it
    vec3 vn7 = normalize(vNormal); float e7 = 1.0 - abs(vn7.z); gInner = smx;
    if (uCore > 0.5) { if (gSac < 0.45) discard; sb = vec3(0.2, 0.45, 0.07) * (0.7 + 0.4 * smx); }
    else { sb = vec3(0.42, 0.75, 0.3); diffuseColor.a = mix(diffuseColor.a, mix(0.12, 0.75, pow(e7, 1.6)), gSac); } }
  else if (uSacS > 12.5) {   // 13-15 LIKE THE PICTURE (Luke 2026-12-21 on the stalk-eye fly: "the images ... look a little nicer, especially the goo belly"):
    // a glossy gummy lit from inside, its colour rich in the middle and glowing at the thin edges, the sculpt's own segment grooves kept
    vec3 vn5 = normalize(vNormal); float e5 = 1.0 - abs(vn5.z);
    sb = uSacC * (0.5 + 0.4 * smx);
    if (uSacS < 13.5) { sb = vec3(0.09, 0.2, 0.04); gInner = smx; }   // green: barely lit from outside, nearly all its light comes from inside (below)   // green: a deeper green skin; the light coming through does the rest
    diffuseColor.a = mix(diffuseColor.a, mix(1.0, 0.7, smoothstep(0.5, 0.95, e5)), gSac); }
  else if (uSacS > 4.5) {   // 5-9 CLEAR SAC (Luke 2026-12-20 "clear or transparent with a goo inside that looks like a gel with bubbles. No sloshing, it's a full sac"):
    // a clear skin you can see the street through at the thin edges, the gel thick in the middle, bubbles hanging at different depths in it
    // that slide past each other as he turns. 5 honey, 6 clear jelly, 7 lime slime, 8 strawberry jelly, 9 blue gel
    vec3 vd = normalize(vViewPosition), vn = normalize(vNormal); float ed = pow(1.0 - abs(vn.z), 1.3);
    float K = uSacS > 8.5 ? 6.5 : uSacS > 7.5 ? 5.0 : uSacS > 6.5 ? 4.5 : uSacS > 5.5 ? 8.0 : 3.5, dens = uSacS > 8.5 ? 0.5 : uSacS > 5.5 && uSacS < 6.5 ? 0.6 : 0.35;
    float bub = 0.0;
    for (int l = 0; l < 3; l++) { float d = 0.08 + 0.14 * float(l); vec3 bp = (vOP - vd * d) * K * (1.0 + 0.3 * float(l)); vec3 ci = floor(bp), rr = gH3(ci + float(l) * 17.0);
      if (rr.y < dens) { float rad = 0.16 + 0.2 * rr.z, dd = length(fract(bp) - (0.3 + 0.4 * rr));
        bub += (smoothstep(rad, rad * 0.78, dd) - 0.75 * smoothstep(rad * 0.8, rad * 0.45, dd) + smoothstep(rad * 0.3, 0.0, length(fract(bp) - (0.3 + 0.4 * rr) - vec3(-0.35, 0.35, 0.0) * rad)) * 0.9) * (1.0 - 0.25 * float(l)); } }
    gFleck = clamp(bub, 0.0, 1.2) * (1.0 - ed * 0.7); gInner = 1.0 - ed;
    sb = mix(uSacC * (0.75 + 0.25 * smx), vec3(0.92, 0.95, 1.0), ed * 0.2);
    diffuseColor.a = mix(diffuseColor.a, mix(0.97, 0.12, smoothstep(0.2, 0.8, ed)), gSac); }
  else if (uSacS > 3.5) {   // 4 = Gord's old belly (Luke 2026-12-18 11:43 AM PT "can we try and mimic that original"): amber, lit from inside in warm yellow
    // patches, with the glowing crack lines running over it, very wet. No drips
    float mt = sin(vOP.x * 3.3 + 0.7) * sin(vOP.y * 2.9 + 1.9) * sin(vOP.z * 3.1 + 0.3) + 0.35 * sin(vOP.x * 7.0 + vOP.z * 5.0) * sin(vOP.y * 6.0 + 2.0);
    gLava = smoothstep(-0.1, 0.45, mt); gFleck = gCrackW(vOP * 0.55, 2.2) * smoothstep(-0.2, 0.3, sin(vOP.x * 2.1 - 0.6) * sin(vOP.y * 1.8 + 0.9) * 0.5 + 0.5);
    // like the original: pale peach plates, soft yellow patches, deep glowing orange in the crack runs, a little see-through at the rim
    sb = mix(vec3(0.66, 0.2, 0.03), vec3(0.9, 0.5, 0.05), gLava * 0.7); sb = mix(sb, vec3(0.32, 0.05, 0.0), gFleck * 0.85);
    { vec3 vn4 = normalize(vNormal); diffuseColor.a = mix(diffuseColor.a, mix(1.0, 0.55, smoothstep(0.35, 0.9, 1.0 - abs(vn4.z))), gSac); } }
  else if (uSacS > 2.5) { float ln = sin(vOP.x * 5.5 + uGT2 * 0.45) * sin(vOP.y * 4.5 - uGT2 * 0.6 + sin(vOP.z * 3.0 + uGT2 * 0.3) * 1.2) * sin(vOP.z * 5.0 + uGT2 * 0.35 + vOP.x * 1.3);
    gLava = smoothstep(0.04, 0.3, ln); sb = mix(uSacC * 0.7, vec3(1.0, 0.74, 0.16), gLava); }
  else if (uSacS > 1.5) { vec3 q = vOP * 9.0, ip = floor(q), rr = gH3(ip); gFleck = step(0.6, rr.x) * smoothstep(0.15, 0.05, length(fract(q) - (0.25 + 0.5 * rr))); sb = uSacC * (0.54 + 0.22 * smx);
    // fluid inside, seen through the skin: soft cloudy shapes sampled deeper in along the view, so they slide against the surface as he turns
    vec3 vd = normalize(vViewPosition), iq = vOP - vd * 0.32;
    float cl = sin(iq.x * 3.6 + 1.3 + uGT2 * 0.15) * sin(iq.y * 3.1 - 0.4) * sin(iq.z * 3.3 + 2.0 - uGT2 * 0.1), c2 = sin(iq.x * 8.0 + 0.7) * sin(iq.y * 7.0 + 1.1) * sin(iq.z * 6.5);
    gInner = smoothstep(-0.05, 0.45, cl) * 0.7 + smoothstep(0.25, 0.7, c2) * 0.3;
    sb *= 1.0 - gInner * 0.4;
    // fine veins in the stretched skin
    float vn = abs(sin(vOP.x * 11.0 + sin(vOP.y * 6.0 + vOP.z * 3.0) * 2.2) * sin(vOP.z * 9.0 + sin(vOP.x * 5.0) * 1.7));
    sb = mix(sb, uSacC * vec3(0.75, 0.42, 0.3), (1.0 - smoothstep(0.0, 0.07, vn)) * 0.5); }
  else if (uSacS > 0.5) sb = uSacC * (0.72 + 0.28 * smx);
  diffuseColor.rgb = mix(diffuseColor.rgb, sb, gSac); }
{ float gl = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)); diffuseColor.rgb = max(mix(vec3(gl), diffuseColor.rgb, 1.35), 0.0);   // richer colour so it pops off the soft world
  diffuseColor.rgb *= 0.86 + 0.2 * smoothstep(-0.9, 0.7, vOP.y); }                                                                   // a touch darker underneath: rounder, more solid
`;
export const GOO_EM = `
{ float gF = pow(max(0.0, 1.0 - abs(normalize(normal).z)), 1.8);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), gEW); totalEmissiveRadiance += vec3(0.3) * gEW;
  totalEmissiveRadiance += uGoo * (0.02 + 0.32 * gF * (0.5 + vGoo) + gWet * (0.38 + 0.3 * vGoo)) * uGlow * (uSacS > 16.5 ? 0.0 : 1.0);   // lit from inside: thin edges glow, the goo glows, flaring on the beat
  totalEmissiveRadiance += (uGoo * 1.25 + vec3(0.12)) * gLine * 0.8 * uGlow;                                  // the shiny surface of the goo inside
  totalEmissiveRadiance += uGoo * 1.8 * gCr * (0.8 + 1.0 * vGoo); diffuseColor.rgb *= 1.0 - gCr * 0.5;
  float sE = uSacS > 16.5 ? -0.3 * vGoo : uSacS > 15.5 ? 0.0 : uSacS > 12.5 ? 0.22 + 1.5 * pow(gF, 1.5) : uSacS > 4.5 ? 0.18 + 0.25 * gInner : uSacS > 3.5 ? 0.04 + 0.15 * gLava + 0.8 * gF * gF : uSacS > 2.5 ? 0.3 + 0.8 * gF * gF + 0.9 * gLava : uSacS > 1.5 ? 0.1 + 2.4 * gF * gF : uSacS > 0.5 ? 0.28 + 0.9 * pow(gF, 1.2) : 0.3 + 1.1 * gF * gF;
  totalEmissiveRadiance += mix(uSacC, vec3(1.0, 0.7, 0.12), gLava) * gSac * (sE + 0.3 * vGoo) + (uSacS > 4.5 ? vec3(1.0) * 0.9 : uSacS > 3.5 ? vec3(0.5, 0.12, 0.0) * 0.4 : vec3(1.0, 0.92, 0.75) * 0.8) * gSac * gFleck;
  if (uSacS > 16.5) {   // the first picture: pale mint all over, the grooves between its segments a shade darker, the bottom edge brightest, nearly white
    vec3 n8 = normalize(normal); float cv = (dFdx(n8.x) + dFdy(n8.y)) / max(length(fwidth(vViewPosition)), 0.00001);
    float gr8 = smoothstep(0.5, -7.0, cv), lo8 = smoothstep(0.6, -0.8, n8.y);
    vec3 cB = uSacS > 18.5 ? vec3(0.4, 0.0, 0.015) : vec3(0.2, 0.66, 0.09), cR = uSacS > 18.5 ? vec3(0.8, 0.06, 0.05) : vec3(0.36, 1.0, 0.16);
    if (uSacS > 20.5) { cB = uSacC * 0.5; cR = uSacC * 0.9 + 0.06; }
    totalEmissiveRadiance += gSac * (cB * (0.8 + 0.4 * lo8) * (1.0 - 0.5 * gr8) * (0.75 + 0.3 * gInner) * mix(0.7, 1.0, gFill) + cR * pow(gF, 1.2) * (0.25 + 0.7 * lo8 * lo8) * mix(0.35, 1.0, gFill) + vec3(0.4, 0.9, 0.2) * gMen * 0.25); }
  else if (uSacS > 15.5) {   // two layers: the core glows; the skin only catches the core's light at its thin edges
    if (uCore > 0.5) totalEmissiveRadiance += gSac * vec3(0.3, 0.95, 0.08) * (0.6 + 0.75 * pow(gF, 1.2)) * (0.6 + 0.5 * gInner);
    else totalEmissiveRadiance += gSac * vec3(0.45, 1.0, 0.3) * pow(gF, 1.6) * 0.45; }
  if (uSacS > 12.5 && uSacS < 13.5) {   // the green gummy (Luke 2026-12-21: "like theres light shining through it a little bit"): light from behind comes through the
    // thin skin, the whole sac glows softly from inside, brightest low down and at the back, like his first picture
    vec3 n6 = normalize(normal), L6 = normalize(vec3(0.5, 0.7, -0.6));
    float tr = pow(max(0.0, dot(-n6, L6) * 0.6 + 0.4), 2.0) * (0.4 + 0.6 * pow(gF, 0.8));
    float lo6 = smoothstep(0.5, -0.7, n6.y);   // brightest low down, where the light pools in the goo
    totalEmissiveRadiance += gSac * vec3(0.4, 0.92, 0.16) * (0.3 + tr * 0.2 + lo6 * 0.3 + pow(gF, 1.2) * 0.4) * (0.55 + 0.6 * gInner); }   // gInner here = the sculpt's shading, so the segment grooves stay darker
  if (uSacS > 4.5 && uSacS < 12.5) { totalEmissiveRadiance += gSac * vec3(0.85, 0.92, 1.0) * pow(gF, 2.5) * 0.35; diffuseColor.rgb *= 1.0 - gSac * 0.35; }   // clear sac: a cool glassy rim, less matte surface light
  if (uSacS > 1.5 && uSacS < 2.5) {   // gummy: thick and deep in the middle; thin, pale and lit through at the edges; light coming through
    vec3 nn = normalize(normal);
    diffuseColor.rgb *= 1.0 - gSac * (0.4 * (1.0 - gF) + 0.08);                                             // less surface shading: it reads as a skin over something, not a solid shell
    totalEmissiveRadiance += gSac * (mix(uSacC * 0.6, vec3(1.0, 0.62, 0.16), gF) * (0.1 + 0.08 * (1.0 - gInner)) // a soft glow from inside, a little less where the cloudy fluid is
      + vec3(1.0, 0.55, 0.1) * pow(gF, 1.2) * smoothstep(0.2, -0.7, nn.y) * 1.1); } }                       // the sun through the skin along the bottom edge, like a balloon of juice held up to the light   // gummy: deeper in the middle, bright at the thin edges   // the sac: lit from inside, its thin edges glowing like a gummy held up to the light                         // light leaking out of the cracks
`;
/** wet: small sharp highlights, so they look slick without going shiny-plastic all over */
export const GOO_WET = `
{ vec3 gN = normalize(normal); vec3 gV = normalize(vViewPosition); vec3 gH = normalize(normalize(vec3(-0.45, 0.75, 0.55)) + gV);
  float gS = pow(max(dot(gN, gH), 0.0), 64.0) * (0.3 + 0.7 * vGoo) + pow(max(dot(gN, normalize(vec3(0.6, -0.2, 0.8) + gV)), 0.0), 90.0) * 0.25;
  outgoingLight += vec3(1.0, 0.98, 0.94) * gS * uWet * (uSacS > 16.5 ? 0.12 : 1.0);
  { float sh = max(dot(gN, gH), 0.0), s2 = max(dot(gN, normalize(vec3(0.6, -0.2, 0.8) + gV)), 0.0);
    float sS = uSacS > 18.5 ? pow(sh, 130.0) * 3.0 + pow(sh, 30.0) * 0.12 + pow(s2, 70.0) * 1.0 + pow(max(dot(gN, normalize(vec3(0.7, 0.6, 0.5) + gV)), 0.0), 110.0) * 1.5 : uSacS > 16.5 ? pow(sh, 24.0) * 0.4 + pow(s2, 18.0) * 0.22 : uSacS > 15.5 ? (uCore > 0.5 ? pow(sh, 30.0) * 0.15 : pow(sh, 160.0) * 4.0 + pow(sh, 50.0) * 0.5 + pow(s2, 70.0) * 1.2 + pow(max(dot(gN, normalize(vec3(0.7, 0.6, 0.5) + gV)), 0.0), 120.0) * 1.5)
             : uSacS > 12.5 && uSacS < 13.5 ? pow(sh, 90.0) * 1.4 + pow(s2, 40.0) * 0.4
             : uSacS > 12.5 ? pow(sh, 18.0) * 0.45 + pow(sh, 80.0) * 1.6 + pow(s2, 30.0) * 0.7 + pow(max(dot(gN, normalize(vec3(0.7, 0.6, 0.5) + gV)), 0.0), 60.0) * 0.8
             : uSacS > 4.5 ? pow(sh, 220.0) * 5.0 + pow(sh, 60.0) * 0.6 + pow(s2, 90.0) * 2.0 + pow(max(dot(gN, normalize(vec3(0.7, 0.6, 0.5) + gV)), 0.0), 160.0) * 2.5
             : uSacS > 3.5 ? pow(sh, 120.0) * 3.5 + pow(sh, 30.0) * 0.25 + pow(s2, 50.0) * 1.0 + pow(max(dot(gN, normalize(vec3(0.7, 0.6, 0.5) + gV)), 0.0), 100.0) * 1.5
             : uSacS > 2.5 ? pow(sh, 90.0) * 2.0 + pow(sh, 10.0) * 0.1 + pow(s2, 40.0) * 0.3
             : uSacS > 1.5 ? pow(sh, 140.0) * 4.0 + pow(sh, 30.0) * 0.45 + pow(s2, 50.0) * 1.2 + pow(max(dot(gN, normalize(vec3(0.7, 0.6, 0.5) + gV)), 0.0), 120.0) * 2.0
             : uSacS > 0.5 ? pow(sh, 14.0) * 0.28 + pow(sh, 40.0) * 0.3 + pow(s2, 12.0) * 0.08
             : pow(sh, 48.0) * 1.5 + pow(sh, 8.0) * 0.12 + pow(s2, 20.0) * 0.18;
    outgoingLight += vec3(1.0, 0.97, 0.9) * gSac * sS; }   // gummy: a broad wet shine on the sac
  // shimmer: tiny glints that twinkle on and off all over the skin, and a sheen of light sliding across it now and then
  vec3 gc = floor(vOP * 8.0); float gr = fract(sin(dot(gc, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  float tw = max(0.0, sin(uGT2 * (2.0 + gr * 5.0) + gr * 40.0)); vec3 gfp = fract(vOP * 8.0) - 0.5;
  float glint = step(0.84, gr) * pow(tw, 4.0) * pow(max(0.0, 1.0 - length(gfp) * 2.6), 2.0);
  float sw = dot(vOP, vec3(0.8, 0.6, 0.0)) - (fract(uGT2 * 0.22) * 4.0 - 2.0);
  float sheen = exp(-sw * sw * 30.0) * (0.3 + 0.7 * pow(max(0.0, 1.0 - abs(gN.z)), 1.5));
  outgoingLight += (vec3(1.0) * glint * 2.6 + mix(vec3(1.0), uGoo, 0.4) * sheen * 0.5) * uWet; }
`;
/** where its cysts are: on the top and the sides, never over the face */
export function cysts(seed: number) {
  let s = (seed * 9301 + 49297) % 233280; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const sd = r() < 0.5 ? -1 : 1;   // a blister on the belly, one on a shoulder, one up the back on the other side: where you can see them, clear of the eyes and mouth
  return [[0.32 * sd, -0.55, 0.78], [0.8 * sd, 0.05, 0.5], [-0.55 * sd, 0.7, 0.15]].map(([x, y, z]) => {
    const n = new THREE.Vector3(x + (r() - 0.5) * 0.2, y + (r() - 0.5) * 0.2, z).normalize();
    return new THREE.Vector4(n.x, n.y, n.z, r() * 6.28);
  });
}

// ---------------------------------------------------------------- splats, lit like the bugs
const splatCache: Record<string, THREE.CanvasTexture> = {};
/**
 * A wet splat of goo in a bug's own colour: a fat jelly middle, lobes, flung drops and a drip or two running down.
 * Built as a height field and lit from the same side as the bugs (up and left), thick parts glow lighter, thin parts
 * see-through, a couple of sharp wet highlights, soft edges. `film` = the thin slick a bug sits in.
 */
export function splatTex(col: number, v = 0, film = false): THREE.CanvasTexture {
  const key = `${col}-${v}-${film ? 1 : 0}`; if (splatCache[key]) return splatCache[key];
  const N = film ? 96 : 160, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!;
  let s = 7 + v * 131 + (col % 977); const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // blobs: [x, y, radius] in 0..1
  const B: number[][] = [];
  if (film) { B.push([0.5, 0.5, 0.3]); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + r() * 0.5, d = 0.18 + r() * 0.06; B.push([0.5 + Math.cos(a) * d, 0.5 + Math.sin(a) * d * 0.9, 0.13 + r() * 0.06]); } }
  else {
    B.push([0.5, 0.47, 0.2]); B.push([0.5 + (r() - 0.5) * 0.08, 0.5 + (r() - 0.5) * 0.08, 0.17]);
    const lobes = 6 + Math.floor(r() * 3);
    for (let i = 0; i < lobes; i++) { const a = (i + r() * 0.6) / lobes * 6.283, d = 0.17 + r() * 0.12; B.push([0.5 + Math.cos(a) * d, 0.47 + Math.sin(a) * d, 0.07 + r() * 0.06]); if (r() < 0.6) B.push([0.5 + Math.cos(a) * (d + 0.1), 0.47 + Math.sin(a) * (d + 0.1), 0.035 + r() * 0.025]); }
    for (let i = 0; i < 9; i++) { const a = r() * 6.283, d = 0.33 + r() * 0.12; B.push([0.5 + Math.cos(a) * d, 0.47 + Math.sin(a) * d, 0.018 + r() * 0.022]); }
    // drips running down (y grows downward in the picture)
    const drips = 1 + Math.floor(r() * 2.5);
    for (let i = 0; i < drips; i++) { const x = 0.38 + r() * 0.24, len = 0.14 + r() * 0.2; for (let u = 0; u <= 1; u += 0.08) B.push([x + Math.sin(u * 3) * 0.01, 0.6 + u * len, 0.03 - u * 0.008]); B.push([x, 0.6 + len + 0.02, 0.042]); }
  }
  const H = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const px = (x + 0.5) / N, py = (y + 0.5) / N; let f = 0;
    for (const b of B) { const dx = px - b[0], dy = py - b[1], q = (dx * dx + dy * dy) / (b[2] * b[2]); if (q < 6) f += Math.exp(-q * 1.6); }
    H[y * N + x] = f;
  }
  const im = g.createImageData(N, N), p = im.data, C = new THREE.Color(col).lerp(new THREE.Color(0xffffff), film ? 0.25 : 0), hi = C.clone().lerp(new THREE.Color(0xffffff), 0.35), lo = C.clone().multiplyScalar(0.55);
  const T = 0.42, L = new THREE.Vector3(-0.5, 0.7, 0.75).normalize(), Hv = L.clone().add(new THREE.Vector3(0, 0, 1)).normalize();
  const h = (x: number, y: number) => { x = Math.max(0, Math.min(N - 1, x)); y = Math.max(0, Math.min(N - 1, y)); const f = H[y * N + x]; return Math.sqrt(Math.max(0, Math.min(1, (f - T) / (film ? 0.6 : 2.0)))); };
  const sc = film ? 4 : 7.5;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, f = H[y * N + x];
    if (f < T * 0.82) { p[i + 3] = 0; continue; }
    const th = h(x, y), nx = -(h(x + 1, y) - h(x - 1, y)) * sc, ny = (h(x, y + 1) - h(x, y - 1)) * sc, nl = Math.hypot(nx, ny, 1), n = new THREE.Vector3(nx / nl, ny / nl, 1 / nl);
    const dif = Math.max(0, n.dot(L)), spec = Math.pow(Math.max(0, n.dot(Hv)), 48), sp2 = Math.pow(Math.max(0, n.dot(new THREE.Vector3(0.5, -0.3, 0.8).normalize())), 70) * 0.35;
    const k = new THREE.Color().copy(lo).lerp(C, Math.min(1, 0.35 + dif * 0.8)).lerp(hi, th * 0.55);   // thick goo glows lighter, like the light goes into it
    const w = film ? spec * 0.6 : spec + sp2, rim = Math.max(0, 1 - th * 3.2) * 0.25;
    p[i] = Math.min(255, (k.r * (1 - rim) + w) * 255); p[i + 1] = Math.min(255, (k.g * (1 - rim) + w) * 255); p[i + 2] = Math.min(255, (k.b * (1 - rim) + w) * 255);
    const edge = Math.min(1, (f - T * 0.82) / (T * 0.3));   // a soft edge, no outline
    p[i + 3] = Math.round(255 * edge * (film ? 0.22 + 0.25 * th + w * 0.5 : 0.62 + 0.38 * Math.min(1, th * 1.6 + w)));
  }
  g.putImageData(im, 0, 0);
  // bits of bug in it: a few soft darker specks in the thick part
  if (!film) { g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 4; i++) { const a = r() * 6.283, d = r() * 0.14; g.fillStyle = `rgba(${Math.round(lo.r * 160)},${Math.round(lo.g * 160)},${Math.round(lo.b * 160)},0.2)`; g.beginPath(); g.ellipse(N * (0.5 + Math.cos(a) * d), N * (0.47 + Math.sin(a) * d), N * (0.008 + r() * 0.012), N * (0.006 + r() * 0.01), r() * 3, 0, 6.3); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (splatCache[key] = t);
}

/** each landing: feet first for how long, flat for how long and how flat, then how it wobbles back (amount, speed, how fast it settles), slide, dizzy, how hard it hits */
export interface LandK { feet: number; flat: number; deep: number; amp: number; wob: number; damp: number; slide: number; dizzy: number; hit: number; jig: number; stars: boolean }
export const LAND: Record<Land, LandK> = {
  splat: { feet: 0, flat: 0.55, deep: 1, amp: 0.7, wob: 9, damp: 2.6, slide: 1.1, dizzy: 1.2, hit: 1, jig: 0.6, stars: false },   // gloop: spreads out like jelly and oozes down
  tap: { feet: 0.1, flat: 0.1, deep: 0.45, amp: 0.3, wob: 24, damp: 7, slide: 0, dizzy: 0, hit: 0.5, jig: 1.4, stars: false },    // tap-tap, light as anything
  face: { feet: 0.11, flat: 0.45, deep: 1, amp: 0.55, wob: 19, damp: 4.2, slide: 0.8, dizzy: 2, hit: 1, jig: 1, stars: true },  // face first, squeaks down, sees stars
  thunk: { feet: 0.06, flat: 0.16, deep: 0.3, amp: 0.12, wob: 30, damp: 9, slide: 0, dizzy: 0, hit: 1.5, jig: 0.3, stars: false },   // a brick. Doesn't even blink
  boing: { feet: 0.05, flat: 0.22, deep: 1, amp: 0.85, wob: 11, damp: 2.2, slide: 0, dizzy: 0.8, hit: 0.8, jig: 1.6, stars: false },   // a water balloon
  stab: { feet: 0.04, flat: 0.1, deep: 0.4, amp: 0.18, wob: 42, damp: 5, slide: 0, dizzy: 0, hit: 0.9, jig: 0.5, stars: false },    // spikes in, quivers
  roll: { feet: 0.08, flat: 0.3, deep: 0.8, amp: 0.45, wob: 16, damp: 4, slide: 0, dizzy: 2.6, hit: 0.8, jig: 1, stars: true },     // rolls round on the glass
};

// ---------------------------------------------------------------- the magic belly (Luke 2026-12-12: "a semi transparent belly that looks like magic happening in there that might explode")
const BELLY_V = `
varying vec3 vP; varying vec3 vN; varying vec3 vV;
void main() { vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }
`;
const BELLY_F = `
uniform vec3 uCol; uniform float uT; uniform float uBeat; uniform float uSeed; uniform float uA;
varying vec3 vP; varying vec3 vN; varying vec3 vV;
float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main() {
  vec3 N = normalize(vN), V = normalize(vV); float ndv = max(dot(N, V), 0.0), fr = pow(1.0 - ndv, 2.0);
  float t = uT + uSeed;
  // look a little way into it: goo swirling round in layers
  float acc = 0.0, spk = 0.0;
  for (int i = 0; i < 3; i++) {
    float d = float(i);
    vec3 q = vP * (0.92 - d * 0.22) - V * d * 0.12;
    float a = t * (0.7 + d * 0.25) + length(q.xy) * 4.0;
    q.xy = mat2(cos(a), -sin(a), sin(a), cos(a)) * q.xy;
    float n = sin(q.x * 7.0 + t * 1.7) * sin(q.y * 6.0 - t * 1.3 + d) * sin(q.z * 5.0 + t + d * 2.0);
    acc += pow(smoothstep(0.05, 0.85, n), 1.5) * (0.85 - d * 0.2);
    // little bubbles and sparks drifting up inside
    vec3 g = q * 6.0 + vec3(0.0, -t * (1.1 + d * 0.4), d * 7.0); vec3 c = floor(g), f = fract(g) - 0.5;
    float r = h3(c + uSeed);
    if (r > 0.72) { float s = max(0.0, 1.0 - length(f) / (0.16 + 0.2 * (r - 0.72) * 3.5)); spk += s * (0.6 + 0.4 * sin(t * 9.0 + r * 40.0)) * (1.0 - d * 0.3); }
  }
  float core = 1.0 - smoothstep(0.0, 1.0, length(vP.xy));
  vec3 col = uCol * 0.18 + uCol * acc * (1.1 + 0.6 * uBeat) + (uCol * 0.6 + vec3(0.4)) * core * core * (0.45 + 0.7 * uBeat);   // dark goo with bright streaks curling through it and a glow at the heart
  col += mix(vec3(1.0), uCol, 0.25) * spk * 2.0;
  col = mix(col, uCol * 0.2, fr * 0.6);   // the edge is deeper, like looking through more goo
  vec3 H = normalize(normalize(vec3(-0.45, 0.75, 0.55)) + V); col += vec3(1.0) * (pow(max(dot(N, H), 0.0), 40.0) * 1.1 + fr * 0.18);   // a wet glassy skin over it
  col *= 1.5; float a = clamp(0.72 + 0.2 * fr + acc * 0.1 + spk * 0.5, 0.0, 0.96) * uA;
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}
`;
export const BELLY = false;   // the belly dome: replaced by the water balloon + cracks + inner glow (Luke picked 1, 2, 8)
export function bellyMat(col: number) {
  return new THREE.ShaderMaterial({ vertexShader: BELLY_V, fragmentShader: BELLY_F, transparent: true, depthWrite: false,
    uniforms: { uCol: { value: (() => { const c = new THREE.Color(col), h = { h: 0, s: 0, l: 0 }; c.getHSL(h); return c.setHSL(h.h, 1, 0.6); })() }, uT: { value: 0 }, uBeat: { value: 0 }, uSeed: { value: Math.random() * 50 }, uA: { value: 1 } } });
}
