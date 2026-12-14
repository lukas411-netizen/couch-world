// ANIMATION PASS (bible pass 4, 2026-12-12): Dad's acting on the glass. Pure pose on top of the game: nothing here moves him,
// times anything or changes what can hit him. road.ts place() hands over the blended pose each frame and this layers on:
//  - anticipation + follow-through: legs coil and snap on a flick, squash on the landing, the head and chest keep going a beat after
//  - grip strain as it fades: arms shake, eyes go up to the cup, legs start to pedal
//  - idle life while he hangs and nothing's happening: breathing, a dangling foot, tired lids, looking at a bug or a flat stare at the family
//  - reactions: flinch from a close wiper, heel click on a combo tier, fever swagger, braced knees in a curve, the realization before a fall
// Bone axes (the climb rig): Head x < 0 tips the chin up, UpperLeg x < 0 brings the knees up, LowerLeg x > 0 bends the knee.

export type Ov = Record<string, [number, number, number]>;
export type LifeCtx = {
  phase: string; u: number; calm: boolean; fev: boolean; brace: boolean; swG: number; stuck: boolean;
  warn: number;               // the wiper is about to go: which side it comes from (-1 left, 1 right), 0 none
  look: { x: number; y: number } | null;   // the nearest bug, relative to his head (glass units)
};
type Ev = { k: string; t: number; a: number; d: number };
const add = (f: Ov, b: string, x: number, y = 0, z = 0) => { const r = f[b] ?? (f[b] = [0, 0, 0]); r[0] += x; r[1] += y; r[2] += z; };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (u: number) => u * u * (3 - 2 * u);
/** 0 -> 1 -> 0 over an event's life, quick in, slow out */
const hump = (age: number, dur: number, inn = 0.2) => { const u = age / dur; if (u <= 0 || u >= 1) return 0; return u < inn ? ease(u / inn) : 1 - ease((u - inn) / (1 - inn)); };

export class DadLife {
  private time = 0; private ev: Ev[] = [];
  // overlap springs: the head and chest lag behind the body and settle
  private hp = 0; private hv = 0; private sp = 0; private sv = 0;
  private yaw = 0; private pit = 0;   // where he is looking
  private still = 0;                  // seconds since anything happened to him
  private lookMode: 'cam' | 'bug' | 'cup' | 'down' = 'cam'; private lookT = 2;
  /** squash/stretch impulse for CastHero (squash > 0 stretches him tall), read once and cleared */
  kickSq = 0;

  reset() { this.ev = []; this.hp = this.hv = this.sp = this.sv = 0; this.yaw = this.pit = 0; this.still = 0; this.kickSq = 0; }
  /** something happened to him: takeoff, land (a = how hard), gotbug, bare, tier, flinch (d = side), fall, win, wiped */
  kick(k: string, a = 1, d = 0) {
    this.ev = this.ev.filter((e) => e.k !== k); this.ev.push({ k, t: 0, a, d }); this.still = 0;
    if (k === 'takeoff') { this.kickSq += 5.5; this.hv -= 3; }
    if (k === 'land') { this.kickSq -= 4 + 4 * a; this.hv += 7 * a; this.sv += 5 * a; }
    if (k === 'gotbug') this.hv += 3;
    if (k === 'tier') { this.kickSq += 4 * a; }
    if (k === 'flinch') { this.kickSq -= 2; }
    if (k === 'win') { this.kickSq += 6; this.hv -= 4; }
  }
  /** the event of that name if it is still going (his face reads these too) */
  age(k: string) { const e = this.ev.find((v) => v.k === k); return e ? e : null; }

  /** layer the acting onto the blended pose. Returns what his eyelids should do (null = blink as normal) */
  step(dt: number, f: Ov, c: LifeCtx): number | null {
    this.time += dt; this.still += dt; const T = this.time;
    for (const e of this.ev) e.t += dt;
    this.ev = this.ev.filter((e) => e.t < 2.5);
    const h = Math.min(dt, 0.05);
    this.hv += (-140 * this.hp - 10 * this.hv) * h; this.hp += this.hv * h;
    this.sv += (-110 * this.sp - 9 * this.sv) * h; this.sp += this.sv * h;
    add(f, 'Head', Math.max(-0.08, this.hp * 0.09)); add(f, 'Spine', this.sp * 0.06);
    let eye: number | null = null, ty = 0, tp = 0;
    const hang = c.phase === 'hang' || c.phase === 'ready';

    // FLICK: the legs were coiled and snap out behind him as he shoves off (the anticipation is in the shove)
    { const e = this.age('takeoff'); if (e && e.t < 0.22) { const s = 1 - ease(e.t / 0.22); add(f, 'UpperLeg_L', -0.9 * s, 0, 0.1 * s); add(f, 'UpperLeg_R', -0.7 * s, 0, -0.1 * s); add(f, 'LowerLeg_L', 1.2 * s); add(f, 'LowerLeg_R', 1.0 * s); add(f, 'Spine', 0.25 * s); } }
    // LANDING: knees fold under the hit and swing back out; the free foot keeps going
    { const e = this.age('land'); if (e && e.t < 0.5) { const s = hump(e.t, 0.5, 0.12) * e.a; add(f, 'UpperLeg_L', -0.35 * s); add(f, 'UpperLeg_R', -0.5 * s); add(f, 'LowerLeg_L', 0.5 * s); add(f, 'LowerLeg_R', 0.7 * s); add(f, 'UpperArm_L', 0.12 * s); add(f, 'UpperArm_R', 0.12 * s); } }
    // GOT ONE: a small satisfied kick of one heel
    { const e = this.age('gotbug'); if (e && e.t < 0.45) { const s = hump(e.t, 0.45, 0.35); add(f, 'LowerLeg_R', 0.9 * s); add(f, 'UpperLeg_R', 0.15 * s); } }
    // BARE GLASS: eyes up at the cup. Is this going to hold?
    { const e = this.age('bare'); if (e && e.t < 0.9 && hang) { tp -= 0.18; eye = 1.2; } }
    // COMBO TIER: a heel click
    { const e = this.age('tier'); if (e && e.t < 0.55) { const s = hump(e.t, 0.55, 0.3) * Math.min(1.3, e.a); const o = e.t < 0.3 ? 1 : Math.max(-0.15, 1 - (e.t - 0.3) / 0.06); add(f, 'UpperLeg_L', -0.3 * s, 0, 0.6 * s * o); add(f, 'UpperLeg_R', -0.3 * s, 0, -0.6 * s * o); add(f, 'LowerLeg_L', 0.5 * s); add(f, 'LowerLeg_R', 0.5 * s); add(f, 'Foot_L', 0, 0, -0.5 * s); add(f, 'Foot_R', 0, 0, 0.5 * s); } }
    // NEAR MISS: knees up, chin down, eyes screwed shut, then a breath out
    { const e = this.age('flinch'); if (e && e.t < 0.7) { const s = hump(e.t, 0.7, 0.12); add(f, 'UpperLeg_L', -1.1 * s); add(f, 'UpperLeg_R', -1.0 * s); add(f, 'LowerLeg_L', 1.4 * s); add(f, 'LowerLeg_R', 1.3 * s); add(f, 'Spine', 0.3 * s); tp += 0.5 * s; ty += 0.4 * e.d * s; if (s > 0.3) eye = 0.12; } }
    // WIN: a little kick of the heels and a nod at the family
    { const e = this.age('win'); if (e && e.t < 1.4) { const s = hump(e.t, 1.4, 0.15); const k = Math.sin(e.t * 13); add(f, 'LowerLeg_L', (0.6 + 0.5 * k) * s); add(f, 'LowerLeg_R', (0.6 - 0.5 * k) * s); add(f, 'UpperLeg_L', -0.2 * s, 0, 0.2 * s); add(f, 'UpperLeg_R', -0.2 * s, 0, -0.2 * s); } }

    if (c.phase === 'fall') {
      // the realization: a beat where he just looks at you, eyes wide. Then the flail (road.ts) comes in big
      const e = this.age('fall'), a = e ? e.t : 9;
      if (a < 0.34) { eye = 1.3; ty *= 0; tp = -0.15; }
      else if (a < 0.44) eye = 0.1;
    }

    if (hang) {
      const s = clamp((c.u - 0.45) / 0.55, 0, 1);
      if (s > 0) {   // GRIP STRAIN: the arms shake, the chest arches, the eyes go up to the cup, the legs pedal for it
        const sh = 0.04 + 0.05 * s;
        add(f, 'UpperArm_L', Math.sin(T * 43) * sh * s, 0, Math.sin(T * 37) * sh * s); add(f, 'UpperArm_R', Math.sin(T * 41 + 1) * sh * s, 0, -Math.sin(T * 39 + 2) * sh * s);
        add(f, 'LowerArm_L', 0, 0, -0.2 * s); add(f, 'LowerArm_R', 0, 0, 0.2 * s);
        add(f, 'Spine', -0.12 * s); tp -= 0.22 * s; eye = 1 + 0.22 * s;
        const p = clamp((s - 0.12) / 0.6, 0, 1);
        if (p > 0) { const r = T * (7 + 6 * p); add(f, 'UpperLeg_L', -0.85 * p * (0.5 + 0.5 * Math.sin(r)), 0, 0.15 * p); add(f, 'UpperLeg_R', -0.85 * p * (0.5 + 0.5 * Math.sin(r + Math.PI))); add(f, 'LowerLeg_L', 1.0 * p * (0.5 + 0.5 * Math.sin(r + 1))); add(f, 'LowerLeg_R', 1.0 * p * (0.5 + 0.5 * Math.sin(r + 1 + Math.PI))); }
        this.still = Math.min(this.still, 0.5);
      }
      if (c.stuck) {   // in the web: kicking to get loose
        add(f, 'UpperLeg_L', -0.5 * (0.5 + 0.5 * Math.sin(T * 17))); add(f, 'UpperLeg_R', -0.5 * (0.5 + 0.5 * Math.sin(T * 17 + 2))); add(f, 'LowerLeg_L', 0.6); add(f, 'LowerLeg_R', 0.6); this.still = 0;
      }
      if (c.swG) {   // THE CURVE: braced = knees tucked up tight, eyes shut. Not braced = the legs get flung with the car
        const g = Math.abs(c.swG);
        if (c.brace) { add(f, 'UpperLeg_L', -1.2 * g); add(f, 'UpperLeg_R', -1.2 * g); add(f, 'LowerLeg_L', 1.5 * g); add(f, 'LowerLeg_R', 1.5 * g); add(f, 'Spine', 0.25 * g); eye = 0.15; tp += 0.3 * g; }
        else { add(f, 'UpperLeg_L', 0, 0, c.swG * 0.9); add(f, 'UpperLeg_R', 0, 0, c.swG * 0.9); add(f, 'LowerLeg_L', 0.6 * g * (0.5 + 0.5 * Math.sin(T * 19))); add(f, 'LowerLeg_R', 0.6 * g * (0.5 + 0.5 * Math.sin(T * 19 + 2))); ty += c.swG * 0.4; eye = 1.25; }
        this.still = 0;
      }
      if (c.warn && s < 0.5) { ty += c.warn * 0.75; tp -= 0.1; eye = 1.2; this.still = 0; }   // the wiper twitches: he looks right at it
      if (c.fev) {   // FEVER: chin up, legs running in the air, a bit of swagger
        const r = T * 15; add(f, 'UpperLeg_L', -0.6 * (0.5 + 0.5 * Math.sin(r))); add(f, 'UpperLeg_R', -0.6 * (0.5 + 0.5 * Math.sin(r + Math.PI))); add(f, 'LowerLeg_L', 0.9 * (0.5 + 0.5 * Math.sin(r + 1.2))); add(f, 'LowerLeg_R', 0.9 * (0.5 + 0.5 * Math.sin(r + 1.2 + Math.PI))); add(f, 'Spine', 0, 0, 0.08 * Math.sin(T * 7)); tp -= 0.1; this.still = 0;
      }
      // IDLE: he breathes, one foot swings, the lids droop. He looks at a bug, or gives the family a long flat stare
      const idle = clamp((this.still - 0.9) / 0.6, 0, 1) * (s > 0 ? 0 : 1) * (c.calm ? 1 : 0.4);
      add(f, 'Spine', 0.04 * Math.sin(T * 2.1)); add(f, 'Head', 0.025 * Math.sin(T * 2.1 - 0.6));
      if (idle > 0) {
        const sw = Math.sin(T * 1.6); add(f, 'UpperLeg_R', -0.15 * idle * (0.5 + 0.5 * sw), 0, -0.3 * idle * sw); add(f, 'LowerLeg_R', idle * 0.55 * (0.5 + 0.5 * Math.sin(T * 1.6 + 0.8))); add(f, 'Foot_R', idle * 0.3 * Math.sin(T * 1.6 - 0.5)); add(f, 'UpperLeg_L', idle * 0.05, 0, -idle * 0.1);
        this.lookT -= dt;
        if (this.lookT <= 0) { const r = Math.random(); this.lookMode = c.look && r < 0.45 ? 'bug' : r < 0.85 ? 'cam' : 'down'; this.lookT = this.lookMode === 'cam' ? 1.8 + Math.random() * 1.2 : 1.2 + Math.random() * 1.6; if (this.lookMode === 'cam') { this.kickSq -= 2.2; this.hv += 2.5; } }   // the flat stare comes with a sigh
        if (this.lookMode === 'bug' && c.look) { ty += idle * clamp(c.look.x * 0.22, -0.75, 0.75); tp += idle * clamp(-c.look.y * 0.1, -0.5, 0.35); }
        else if (this.lookMode === 'cup') tp -= idle * 0.2;
        else if (this.lookMode === 'down') { tp += idle * 0.35; ty += idle * 0.25; }
        if (eye === null || eye === 1) eye = this.lookMode === 'cam' ? 0.55 : 0.78;   // tired lids; the stare is the flattest
      }
    }
    tp = Math.max(tp, -0.15);   // never tip the chin far back: the cap brim hides his face
    this.yaw += (ty - this.yaw) * Math.min(1, dt * 7); this.pit += (tp - this.pit) * Math.min(1, dt * 7);
    add(f, 'Head', this.pit, this.yaw * 0.9, 0); add(f, 'Spine', 0, this.yaw * 0.15, 0);
    return eye;
  }
}
