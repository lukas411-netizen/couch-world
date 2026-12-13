// LEVEL 1's THREE MINI BOSSES (Luke 2026-12-07). He picked the pictures (laundry B wicker hamper, garbage B dented silver can,
// dishes C dish rack with a sponge hat), saw them made in 3D, then: "they lack detail ... Do they have to be 3d?" / "yeah flat".
// So each one is its own picture, cut into moving parts by art/pipeline/minis/flat/parts.py (public/minis/<id>/), and then
// "animate them quite a bit and add stuff so they pop out. scaling up and down, arms and legs and eyes moving and blinking".
//
// From his v1 answers: "Minis: laundry = overflowing basket throwing socks; garbage can guy keep, lid frisbee; dishes look
// experiment, plates slide off; minis take 2 hits". They stand on a seat at 250, 500 and 750 m (levels.ts MINI_M).
// The rules are the hassles' rules: come down on top = a stomp, a kick = a hit, touch it (or what it throws) any other way and
// Dad goes down. Two hits and it is done: knocked off its seat, two buttons. Climb past it and it is simply left behind.
import * as THREE from 'three';

export type MiniId = 'hamper' | 'can' | 'rack' | 'olive' | 'nib' | 'pickle';
export const MINI_ORDER: MiniId[] = ['hamper', 'can', 'rack'];
/** level 2, Cheese and Crackers: the locked Meshy olive, pepperoni nib and pickle, redrawn flat (Luke's questionnaire: "olive
 *  spits pimento, nib punches in bunches, pickle squirts brine; beat with stomp or weapon") */
export const MINI_ORDER2: MiniId[] = ['olive', 'nib', 'pickle'];
export const miniOrder = (level: number): MiniId[] | null => (level === 1 ? MINI_ORDER : level === 2 ? MINI_ORDER2 : null);
const INFO: Record<MiniId, { name: string; word: string; shot: string; taunt: string[]; hello: string; hit: string; ko: string; bye: string }> = {
  hamper: { name: 'THE DIRTY LAUNDRY', word: 'LAUNDRY DAY!', shot: 'SOCKED!', taunt: ['SORT ME!', 'SMELL THAT?', 'WASH ME!'], hello: "That's not my laundry. That's... mostly my laundry.", hit: 'Hey, those were clean-ish.', ko: 'LAUNDRY: DONE!', bye: 'Folded. Ish.' },
  can: { name: 'THE GARBAGE CAN', word: 'GARBAGE NIGHT!', shot: 'LIDDED!', taunt: ['TAKE ME OUT!', "IT'S TUESDAY!", 'CURB! NOW!'], hello: 'I took you out last week.', hit: 'Smells like victory. Mostly smells.', ko: 'TAKEN OUT!', bye: 'Mark it on the calendar.' },
  olive: { name: 'THE OLIVE', word: 'PITTED!', shot: "PIMENTO'D!", taunt: ['I AM STUFFED!', 'NO PITS, NO MERCY!', 'FANCY, HUH?'], hello: 'An olive. With a toothpick. Somebody was being fancy.', hit: 'He spat at me. At Christmas.', ko: 'OLIVE: PICKED OFF!', bye: 'Back in the jar, pal.' },
  nib: { name: 'THE PEPPERONI', word: 'SPICY!', shot: 'PUNCHED!', taunt: ['PUT EM UP!', 'ONE-TWO!', 'SPICY!'], hello: "Pepperoni. Fists up. It's that kind of party.", hit: 'That is a lot of grease for one punch.', ko: 'PEPPERONI: SLICED!', bye: 'Back on the tray, champ.' },
  pickle: { name: 'THE PICKLE', word: 'BRINED!', shot: 'SQUIRTED!', taunt: ['BIG DILL!', 'SOUR!', 'I AM KIND OF A BIG DILL.'], hello: "A pickle at a Christmas party. Can't say he's wrong to be mad.", hit: 'Dill with it.', ko: 'PICKLE: DONE!', bye: 'Big dill. Small dill now.' },
  rack: { name: 'THE DIRTY DISHES', word: 'YOUR TURN!', shot: 'CHIPPED!', taunt: ['YOUR TURN!', 'SCRUB ME!', 'NOT IN THE SINK!'], hello: 'Those were soaking. I was letting them soak.', hit: 'Air dry. Air dry!', ko: 'DISHES: DONE!', bye: 'Put away. In the couch. Same thing.' },
};
export const MINI_WORD: Record<string, string> = Object.fromEntries([...MINI_ORDER, ...MINI_ORDER2].flatMap((id) => [[id, INFO[id].word], [id + 'Shot', INFO[id].shot]]));

export interface MiniEnv {
  scene: THREE.Object3D;
  dad(): { x: number; y: number; vx: number; vy: number };
  /** Dad's kick right now, if he is kicking: where the foot is and how far it reaches */
  kick(): { x: number; y: number; r: number } | null;
  dead(): boolean; god: boolean;
  camY(): number; halfH(): number; halfW(): number;
  /** the seats, to stand on */
  seats(): { x: number; y: number; w: number; type: string; alive: boolean; broken: boolean }[];
  /** clear ordinary hassles off this stretch, so the fight is the only thing there */
  clearAround(y0: number, y1: number): void;
  stompBounce(): void; kickBack(dir: number): void;
  kill(id: string, x: number, y: number): void;
  pop(text: string, cls: string, x: number, y: number): void;
  banner(text: string, sub: string): void;
  say(text: string, secs?: number, delay?: number): void;
  sfx(kind: 'arrive' | 'throw' | 'windup' | 'hit' | 'stomp' | 'ko' | 'bonk' | 'smash' | 'lid' | 'spit' | 'punch' | 'squirt'): void;
  shake(k: number): void; hitStop(s: number): void; vibrate(ms: number): void;
  emit(x: number, y: number, z: number, n: number, opt: { color: number | number[]; speed?: number; up?: number; size?: number; life?: number; grow?: number; g?: number; spread?: number; vx?: number }): void;
  reward(n: number, x: number, y: number): void;
}

const HIT_COLS: Record<MiniId, number[]> = { hamper: [0xe05a6a, 0x5a8fd0, 0xf0b43c, 0xffffff], can: [0xd7dade, 0x9aa0a8, 0xffffff, 0x8ab04a], rack: [0x7fc28a, 0xffffff, 0xf3e3c3, 0xffe66b], olive: [0x8aa83a, 0xd8231f, 0xffffff, 0xe8d9a0], nib: [0x8e1a1e, 0xffd9c8, 0xffffff, 0xffb02e], pickle: [0x4d8a2e, 0xc9df5a, 0xffffff, 0xeaf5b0] };
const mlog = (...a: unknown[]) => { const g = globalThis as any; const l = (g.__mlog ??= []); l.push(a.join(' ')); if (l.length > 60) l.shift(); };
// ---- the pictures ------------------------------------------------------------------------------------------------------
interface PartDef { id: string; x: number; y: number; w: number; h: number; px: number; py: number; z: number }
interface Sheet { w: number; h: number; legTop: number; bands: [number, number, number, number][]; parts: PartDef[] }
const TALL = 3.3;   // world units, feet to top of the picture (a plain hassle is about 1)
/** each mini's size against TALL (hit boxes follow, they are cut from the same picture). Luke 2026-12-08: "the olive is huge ..
 *  make him about 50%". The nib and pickle are bar snacks too, so they come down with him */
const SIZE: Partial<Record<MiniId, number>> = { olive: 0.5, nib: 0.6, pickle: 0.75 };
const BASE = (() => { try { return (import.meta as any).env?.BASE_URL ?? '/'; } catch { return '/'; } })();
const sheets: Partial<Record<MiniId, Promise<{ sheet: Sheet; tex: Record<string, THREE.Texture> }>>> = {};
function load(id: MiniId) {
  return (sheets[id] ??= (async () => {
    const sheet: Sheet = await (await fetch(`${BASE}minis/${id}/parts.json`)).json();
    const L = new THREE.TextureLoader(), tex: Record<string, THREE.Texture> = {};
    await Promise.all(sheet.parts.map((p) => L.loadAsync(`${BASE}minis/${id}/${p.id}.png`).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; tex[p.id] = t; })));
    return { sheet, tex };
  })());
}
/** start loading the pictures early, so the first one is ready long before Dad gets to 250 m */
export function preloadMinis() { MINI_ORDER.forEach((id) => load(id).catch(() => { /* tried again when it is needed */ })); }

// little drawn things it throws
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const SOCK_COLS = [['#e05a6a', '#f3d3d8'], ['#5a8fd0', '#dfe9f7'], ['#7fb069', '#eef3e2'], ['#f0b43c', '#fff1cf'], ['#8b6fc4', '#ece4f8'], ['#9aa0a8', '#e9eaec']];
let sockT: THREE.Texture[] | null = null, plateT: THREE.Texture[] | null = null;
function socks() {
  return (sockT ??= SOCK_COLS.map(([a, b]) => canvasTex(128, 128, (g) => {
    // a rolled-up gym sock: leg, heel, toe, with stripes at the top
    g.lineCap = 'round'; g.lineJoin = 'round';
    const path = () => { g.beginPath(); g.moveTo(44, 14); g.lineTo(44, 74); g.quadraticCurveTo(44, 104, 74, 106); g.lineTo(104, 106); g.quadraticCurveTo(118, 106, 118, 92); g.quadraticCurveTo(118, 78, 100, 76); g.lineTo(80, 74); g.lineTo(80, 14); g.closePath(); };
    g.fillStyle = b; path(); g.fill(); g.lineWidth = 6; g.strokeStyle = 'rgba(40,30,30,.55)'; g.stroke();
    g.save(); path(); g.clip(); g.fillStyle = a; g.fillRect(40, 22, 44, 9); g.fillRect(40, 38, 44, 9); g.beginPath(); g.ellipse(108, 92, 16, 18, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(52, 96, 13, 13, 0, 0, Math.PI * 2); g.fill(); g.restore();
  })));
}
function plates() {
  return (plateT ??= [['#fbfbf8', '#7fa7c9'], ['#f3e3c3', '#c9a56a'], ['#d98a64', '#b5613e']].map(([a, rim]) => canvasTex(128, 128, (g) => {
    const r = g.createRadialGradient(54, 50, 6, 64, 64, 62); r.addColorStop(0, '#ffffff'); r.addColorStop(0.5, a); r.addColorStop(1, a);
    g.fillStyle = r; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
    g.lineWidth = 7; g.strokeStyle = rim; g.beginPath(); g.arc(64, 64, 50, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 3; g.strokeStyle = 'rgba(50,40,40,.35)'; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(64, 64, 32, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(44, 36, 14, 6, -0.6, 0, Math.PI * 2); g.fill();
  })));
}
let pimT: THREE.Texture | null = null, fistT: THREE.Texture | null = null, brineT: THREE.Texture | null = null;
const pimento = () => (pimT ??= canvasTex(96, 96, (g) => {   // a spat-out pimento: a shiny red curl
  g.fillStyle = '#d8231f'; g.beginPath(); g.ellipse(48, 50, 34, 24, -0.3, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#9e1210'; g.beginPath(); g.ellipse(52, 56, 16, 9, -0.3, 0, Math.PI * 2); g.fill();
  g.lineWidth = 4; g.strokeStyle = 'rgba(60,10,10,.6)'; g.beginPath(); g.ellipse(48, 50, 34, 24, -0.3, 0, Math.PI * 2); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(34, 38, 10, 5, -0.5, 0, Math.PI * 2); g.fill();
}));
const fist = () => (fistT ??= canvasTex(128, 128, (g) => {   // a little pepperoni punch, with speed lines behind it
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 5; g.lineCap = 'round'; for (const y of [42, 64, 86]) { g.beginPath(); g.moveTo(6, y); g.lineTo(40, y); g.stroke(); }
  g.fillStyle = '#7d1418'; g.beginPath(); g.arc(78, 64, 36, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#a8242a'; for (const y of [42, 60, 78]) { g.beginPath(); g.ellipse(104, y + 4, 10, 8, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = 'rgba(255,230,220,.8)'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(60 + (i * 37) % 40, 40 + (i * 23) % 50, 3, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#ffffff'; g.fillRect(40, 52, 14, 26); g.lineWidth = 3; g.strokeStyle = 'rgba(40,10,10,.6)'; g.beginPath(); g.arc(78, 64, 36, 0, Math.PI * 2); g.stroke();
}));
const brine = () => (brineT ??= canvasTex(64, 64, (g) => {   // a drop of pickle brine
  const r = g.createRadialGradient(26, 26, 2, 32, 34, 28); r.addColorStop(0, '#fbffd8'); r.addColorStop(0.45, '#c9df5a'); r.addColorStop(1, 'rgba(140,170,40,.9)');
  g.fillStyle = r; g.beginPath(); g.moveTo(32, 4); g.quadraticCurveTo(56, 34, 54, 42); g.arc(32, 42, 22, 0, Math.PI); g.quadraticCurveTo(8, 34, 32, 4); g.fill();
}));
const mat = (t: THREE.Texture) => new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.04, depthWrite: false, color: 0xffffff, fog: false, toneMapped: false });
const plane = (t: THREE.Texture, w: number, h: number) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(t));

// ---- one mini -----------------------------------------------------------------------------------------------------------
interface Shot { kind: 'sock' | 'lid' | 'plate' | 'pimento' | 'fist' | 'brine'; life?: number; m: THREE.Mesh; x: number; y: number; vx: number; vy: number; t: number; r: number; spin: number; out?: boolean; home?: [number, number, number, number]; back?: boolean; dead?: boolean }
type Phase = 'idle' | 'windup' | 'throw' | 'hurt' | 'ko' | 'gone';
class Mini {
  root = new THREE.Group(); face = new THREE.Group(); upper = new THREE.Group();
  P: Record<string, THREE.Object3D> = {}; base: Record<string, [number, number, number]> = {};   // each part's resting x, y, rotation
  mats: THREE.MeshBasicMaterial[] = [];
  u = 1; H = TALL; W = 1; legTop = 0; bands: [number, number, number, number][] = [];
  x = 0; y = 0; seat: { x: number; y: number; w: number; alive: boolean; broken: boolean } | null = null;
  hp = 2; phase: Phase = 'idle'; pt = 0; t = Math.random() * 5; next = 1.6; cool = 0; dir = 1; faceK = 1; walkV = 0.35; off = 0;
  blinkT = 1.5 + Math.random() * 2; blink = 0; look = new THREE.Vector2(); said = false; tauntT = 3; squash = 0; squashV = 0; flash = 0;
  born = 0; koV = new THREE.Vector2(); shots: Shot[] = []; lidOut = false; sockN = 0;
  constructor(public id: MiniId, sheet: Sheet, tex: Record<string, THREE.Texture>) {
    const tall = TALL * (SIZE[id] ?? 1); this.H = tall; const u = (this.u = tall / sheet.h); this.W = sheet.w * u; this.legTop = (sheet.h - sheet.legTop) * u;
    this.bands = sheet.bands.map(([x0, y0, x1, y1]) => [(x0 - sheet.w / 2) * u, (sheet.h - y1) * u, (x1 - sheet.w / 2) * u, (sheet.h - y0) * u]);
    this.root.add(this.face); this.upper.position.y = this.legTop; this.face.add(this.upper);
    const at = (px: number, py: number): [number, number] => [(px - sheet.w / 2) * u, (sheet.h - py) * u];
    const eyes: Record<string, THREE.Group> = {};
    let ro = 0;
    for (const p of [...sheet.parts].sort((a, b) => a.z - b.z)) {
      if (p.id === 'lidFly') continue;
      const t = tex[p.id], m = plane(t, p.w * u, p.h * u); this.mats.push(m.material as THREE.MeshBasicMaterial); m.renderOrder = 40 + ro++;
      const [cx, cy] = at(p.x + p.w / 2, p.y + p.h / 2), [px, py] = at(p.px, p.py);
      const isLeg = p.id.startsWith('leg'), isPupil = p.id.startsWith('pupil'), isEye = p.id.startsWith('eye');
      if (isPupil) {   // the pupil lives inside its eye, so it blinks with it
        const e = eyes['eye' + p.id.slice(5)]; const g = new THREE.Group(); g.position.set(px - e.position.x, py - this.legTop - e.position.y, 0.002); m.position.set(cx - px, cy - py, 0); g.add(m); e.add(g);
        this.P[p.id] = g; this.base[p.id] = [g.position.x, g.position.y, 0]; continue;
      }
      const g = new THREE.Group(); g.position.set(px, py - (isLeg ? 0 : this.legTop), p.z); m.position.set(cx - px, cy - py, 0); g.add(m);
      (isLeg ? this.face : this.upper).add(g);
      if (isEye) { eyes[p.id] = g; g.position.y = py - this.legTop; }
      this.P[p.id] = g; this.base[p.id] = [g.position.x, g.position.y, 0];
      if (p.id === 'body') this.P.bodyMesh = m;
    }
    if (tex.lidFly) { const d = sheet.parts.find((q) => q.id === 'lidFly')!; this.lidTex = [tex.lidFly, d.w * u, d.h * u]; }
  }
  lidTex: [THREE.Texture, number, number] | null = null;
  top() { return this.y + this.H; }
  boxes(): [number, number, number, number][] {
    const k = this.faceK, out: [number, number, number, number][] = [];
    for (const [x0, y0, x1, y1] of this.bands) { const a = this.x + x0 * k, b = this.x + x1 * k; out.push([Math.min(a, b), this.y + y0, Math.max(a, b), this.y + y1]); }
    if (this.id === 'can' && this.lidOut) { /* no lid in his hand: the left slices are thinner */ for (const b of out) { if (k > 0) b[0] = Math.max(b[0], this.x - this.W * 0.2); else b[2] = Math.min(b[2], this.x + this.W * 0.2); } }
    return out;
  }
  /** a hand: where things leave from */
  hand(): [number, number] {
    const k = this.faceK;
    if (this.id === 'hamper') return [this.x + k * this.W * 0.38, this.y + this.H * 0.4];
    if (this.id === 'can') return [this.x - k * this.W * 0.3, this.y + this.H * 0.55];
    if (this.id === 'olive') return [this.x + k * this.W * 0.03, this.y + this.H * 0.5];
    if (this.id === 'nib') return [this.x + k * this.W * 0.42, this.y + this.H * 0.8];
    if (this.id === 'pickle') return [this.x + k * this.W * 0.05, this.y + this.H * 0.64];
    return [this.x - k * this.W * 0.3, this.y + this.H * 0.45];
  }
}

export class Minis {
  list: Mini[] = []; want: number[] = []; on = false; order: MiniId[] = MINI_ORDER; ready: Partial<Record<MiniId, { sheet: Sheet; tex: Record<string, THREE.Texture> }>> = {};
  constructor(private scene: THREE.Object3D, private marks: number[], private metres: number) {}
  /** a new climb: the minis still above where it starts come back */
  reset(startM: number, on: boolean, order: MiniId[] | null = MINI_ORDER) {
    this.clear(); this.on = on && !!order; this.order = order ?? MINI_ORDER; on = this.on; this.want = on ? this.marks.map((m, i) => (m > startM + 8 ? i : -1)).filter((i) => i >= 0) : [];
    if (on) this.order.forEach((id) => load(id).then((r) => { this.ready[id] = r; }).catch(() => { delete sheets[id]; }));
  }
  clear() { for (const m of this.list) { this.scene.remove(m.root); m.shots.forEach((s) => this.scene.remove(s.m)); } this.list = []; }
  /** is a mini fight on the screen right now (the world keeps other hassles away from it) */
  busyAt(y: number) { return this.list.some((m) => m.phase !== 'gone' && Math.abs(y - (m.y + 1)) < 3.2); }
  step(dt: number, E: MiniEnv) {
    if (!this.on) return;
    const camTop = E.camY() + E.halfH();
    // put the next one on a seat just above the top of the screen
    if (this.want.length) {
      const i = this.want[0], id = this.order[i], targ = this.marks[i] / this.metres;
      if (camTop > targ - 3 && this.ready[id]) {
        let seats = E.seats().filter((p) => !this.list.some((q) => q.seat === p) && p.alive && !p.broken && (p.type === 'normal') && p.y > camTop - 1.2 && p.y > targ - 2 && p.y < targ + 8);
        if (seats.some((p) => Math.abs(p.x) < E.halfW() - 0.5)) seats = seats.filter((p) => Math.abs(p.x) < E.halfW() - 0.5);
        seats.sort((a, b) => (Math.abs(a.y - targ) - b.w * 2.5) - (Math.abs(b.y - targ) - a.w * 2.5));
        if (seats.length) {
          this.want.shift();
          const { sheet, tex } = this.ready[id]!, m = new Mini(id, sheet, tex), p = seats[0];
          m.seat = p; m.x = p.x; m.y = p.y + 0.17; m.dir = p.x > 0 ? -1 : 1; m.root.position.set(m.x, m.y, 0.2); this.scene.add(m.root); this.list.push(m);
          E.clearAround(p.y - 1.2, p.y + 3.4); mlog('spawn', id, p.x.toFixed(2), p.y.toFixed(1), p.w.toFixed(2), 'cam', E.camY().toFixed(1));
        } else if (camTop > targ + 6) { mlog('noseat', id, camTop.toFixed(1), JSON.stringify(E.seats().filter((p) => Math.abs(p.y - targ) < 9).map((p) => [p.type, p.y.toFixed(1), p.x.toFixed(1), p.alive, p.broken]))); this.want.shift(); }   // nowhere to stand: let this one go
      }
    }
    const D = E.dad();
    for (const m of this.list) this.one(m, dt, E, D);
    this.list = this.list.filter((m) => { if (m.phase === 'gone' && !m.shots.length) { this.scene.remove(m.root); return false; } return true; });
  }

  private one(m: Mini, dt: number, E: MiniEnv, D: { x: number; y: number; vx: number; vy: number }) {
    m.t += dt; m.pt += dt; const P = m.P, I = INFO[m.id], halfH = E.halfH(), camY = E.camY();
    const onScreen = m.y + m.H > camY - halfH && m.y < camY + halfH;
    this.shotsStep(m, dt, E, D);
    if (m.phase === 'gone') return;
    if (m.phase === 'ko') {
      m.koV.y -= dt * 22; m.x += m.koV.x * dt; m.y += m.koV.y * dt; m.root.rotation.z += dt * 6 * Math.sign(m.koV.x || 1);
      m.root.position.set(m.x, m.y, 0.2); if (m.y < camY - halfH - 4) { m.phase = 'gone'; m.root.visible = false; }
      return;
    }
    if (m.y + m.H < camY - halfH - 2) { mlog('passed', m.id); m.phase = 'gone'; m.root.visible = false; return; }   // he climbed past it
    if (m.seat && (!m.seat.alive || m.seat.broken)) { mlog('seatgone', m.id); m.phase = 'ko'; m.koV.set(0, 2); return; }
    // ---- arriving on the screen: its name, its noise, Dad's line
    if (!m.said && onScreen && m.y < camY + halfH - 1.2) {
      m.said = true; E.sfx('arrive'); E.banner('MINI BOSS', I.name); E.say(I.hello, 3.2, 0.5);
      const [hx, hy] = [m.x, m.top() + 0.3]; E.pop(I.taunt[0], 'boing', hx, hy); m.next = 2.2; m.squashV = 4;
    }
    // ---- where it stands: a little walk about the middle of its seat, always facing Dad
    if (m.seat) {
      const half = Math.max(0, Math.min(0.55, m.seat.w / 2 - 0.5)), walking = m.phase === 'idle';
      if (walking) { m.off += m.walkV * dt * (m.hp < 2 ? 1.5 : 1); if (m.off > half) { m.off = half; m.walkV = -Math.abs(m.walkV); } if (m.off < -half) { m.off = -half; m.walkV = Math.abs(m.walkV); } }
      m.x = m.seat.x + m.off; m.y = m.seat.y + 0.17;
    }
    m.dir = D.x < m.x - 0.2 ? -1 : D.x > m.x + 0.2 ? 1 : m.dir;
    m.faceK += (m.dir - m.faceK) * Math.min(1, dt * 7);   // turning round reads as a flip of the picture
    // ---- the fight
    if (m.cool > 0) m.cool -= dt;
    const fighting = onScreen && !E.dead() && m.said;
    if (m.phase === 'idle' && fighting) {
      m.next -= dt;
      if (m.next <= 0 && D.y < m.top() + 3 && !(m.id === 'can' && m.lidOut)) { m.phase = 'windup'; m.pt = 0; E.sfx('windup'); }
      if ((m.tauntT -= dt) <= 0) { m.tauntT = 5 + Math.random() * 3; E.pop(I.taunt[Math.floor(Math.random() * I.taunt.length)], 'boing', m.x, m.top() + 0.35); }
    }
    if (m.phase === 'windup' && m.pt > (m.hp < 2 ? 0.42 : 0.6)) { m.phase = 'throw'; m.pt = 0; this.fire(m, E, D); }
    if (m.phase === 'throw' && m.pt > 0.45) { m.phase = 'idle'; m.next = (m.hp < 2 ? 1.6 : 2.4) + Math.random() * 0.6; }
    if (m.phase === 'hurt' && m.pt > 0.7) { m.phase = 'idle'; m.next = 1.0; }
    // ---- Dad against it: stomp, kick or touch
    if (fighting && m.cool <= 0 && m.phase !== 'hurt') {
      const bs = m.boxes(), falling = D.vy < 0, n = bs.length; let touch = false, stomp = false;
      for (let i = 0; i < n; i++) {
        const [x0, y0, x1, y1] = bs[i]; if (D.y + 1.3 < y0 || D.y + 0.06 > y1) continue;
        const dx = D.x < x0 ? x0 - D.x : D.x > x1 ? D.x - x1 : 0;
        if (falling && dx < 0.4 && D.y > m.y + m.H * 0.55) { stomp = true; break; }
        if (dx < 0.27) touch = true;
      }
      const k = E.kick(); let kicked = false;
      if (k && !stomp) kicked = bs.some((b) => Math.hypot(Math.max(b[0] - k.x, 0, k.x - b[2]), Math.max(b[1] - k.y, 0, k.y - b[3])) < k.r + 0.15);
      if (stomp) { E.stompBounce(); this.hurt(m, E, 'stomp'); }
      else if (kicked) { E.kickBack(Math.sign(D.x - m.x) || 1); this.hurt(m, E, 'kick'); }
      else if (touch && !E.god) E.kill(m.id, m.x, m.y + 1);
    }
    this.animate(m, dt, D);
  }

  private hurt(m: Mini, E: MiniEnv, how: 'stomp' | 'kick') {
    mlog('hurt', m.id, how, m.hp);
    m.hp--; m.cool = 0.9; m.flash = 0.22; m.squash = how === 'stomp' ? -0.42 : 0; m.squashV = how === 'stomp' ? 0 : 7;
    E.hitStop(0.08); E.shake(0.4); E.vibrate(45); E.sfx(how === 'stomp' ? 'stomp' : 'hit');
    const top = m.top();
    E.emit(m.x, top - 0.3, 0.3, 26, { color: HIT_COLS[m.id], speed: 7, size: 0.14, life: 0.6 });
    if (m.hp > 0) {
      m.phase = 'hurt'; m.pt = 0; E.pop(how === 'stomp' ? 'STOMP! ONE MORE!' : 'KICKED! ONE MORE!', 'boing', m.x, top + 0.5); E.say(INFO[m.id].hit, 2.4);
      m.walkV = Math.sign(m.walkV || 1) * 0.55;
      return;
    }
    // knocked out: off the seat with a spin, a big word, two buttons
    m.phase = 'ko'; m.pt = 0; m.koV.set((Math.sign(m.x - E.dad().x) || 1) * 4, 9);
    E.sfx('ko'); E.hitStop(0.16); E.shake(0.7); E.vibrate(90);
    E.banner(INFO[m.id].ko, '+2 buttons'); E.say(INFO[m.id].bye, 3, 0.9);
    E.emit(m.x, top - 0.6, 0.3, 60, { color: [0xff2d55, 0xffe14a, 0xffffff, 0x5ad1ff], speed: 10, size: 0.16, life: 0.9, spread: 2 });
    setTimeout(() => E.reward(2, m.x, m.y + 1.2), 250);
    m.shots.forEach((s) => { if (s.kind === 'lid' && !s.dead) s.back = false; });
  }

  // ---- what each one throws
  private fire(m: Mini, E: MiniEnv, D: { x: number; y: number }) {
    mlog('fire', m.id);
    const [hx, hy] = m.hand(); E.sfx(m.id === 'can' ? 'lid' : m.id === 'pickle' ? 'squirt' : m.id === 'olive' ? 'spit' : m.id === 'nib' ? 'punch' : 'throw'); m.squashV = -5;
    if (m.id === 'hamper') {
      // a handful of socks lobbed at where Dad is, the middle one right at him
      const n = m.hp < 2 ? 4 : 3, tx = THREE.MathUtils.clamp(D.x, -E.halfW() + 0.5, E.halfW() - 0.5), ty = Math.max(D.y + 0.5, m.y - 6);
      for (let i = 0; i < n; i++) {
        const T = 1.05 + i * 0.12, aim = tx + (i - (n - 1) / 2) * 0.9, g = 9;
        const s = this.shot(m, 'sock', hx, hy, (aim - hx) / T, (ty - hy + 0.5 * g * T * T) / T, 0.24, 0.6);
        s.t = -i * 0.09;
      }
    } else if (m.id === 'can') {
      // the lid, frisbeed out flat across the seat and back again like a boomerang
      m.lidOut = true; if (m.P.lid) m.P.lid.visible = false;
      const reach = Math.min(E.halfW() * 1.6, Math.max(3.2, Math.abs(D.x - hx) + 1.4)), ty = THREE.MathUtils.clamp(D.y + 0.6, m.y - 1.2, m.y + 2.2);
      const s = this.shot(m, 'lid', hx, hy, 0, 0, 0.42, 0.7); s.home = [hx, hy, m.dir * reach, ty - hy];
    } else if (m.id === 'olive') {
      // spits his pimento straight at Dad (two when he's cross), and grows another
      const n = m.hp < 2 ? 2 : 1;
      for (let i = 0; i < n; i++) { const tx = D.x + (i ? 0.7 * m.dir : 0), ty = D.y + 0.7, dx = tx - hx, dy = ty - hy, T = Math.max(0.7, Math.hypot(dx, dy) / 6.5); const s = this.shot(m, 'pimento', hx, hy, dx / T, (dy + 0.5 * 4 * T * T) / T, 0.22, 0.48); s.t = -i * 0.22; }
      if (m.P.pimento) m.P.pimento.scale.setScalar(0.01);
    } else if (m.id === 'nib') {
      // punches in bunches: a flurry of little punches flying out flat at Dad's height
      const n = m.hp < 2 ? 4 : 3, ty = THREE.MathUtils.clamp(D.y + 0.7, m.y + 0.3, m.y + m.H * 0.9);
      for (let i = 0; i < n; i++) { const yy = hy + (ty - hy) * 0.6 + (i % 2 ? 0.25 : -0.15); const s = this.shot(m, 'fist', hx, yy, m.dir * 7.5, 0, 0.24, 0.62); s.t = -i * 0.17; s.life = 0.95; s.spin = 0; s.m.scale.x = m.dir; }
    } else if (m.id === 'pickle') {
      // a squirt of brine: a spray of drops arcing over at Dad
      const n = m.hp < 2 ? 9 : 7, tx = D.x, ty = D.y + 0.6, g = 9, T = 0.95;
      for (let i = 0; i < n; i++) { const aim = tx + (i - n / 2) * 0.22; const s = this.shot(m, 'brine', hx, hy, (aim - hx) / T, (ty - hy + 0.5 * g * T * T) / T + (Math.random() - 0.5) * 0.8, 0.13, 0.26); s.t = -i * 0.045; s.spin = 0; }
    } else {
      // plates slide off the rack and come skimming down and across towards Dad
      const n = m.hp < 2 ? 3 : 2;
      for (let i = 0; i < n; i++) { const s = this.shot(m, 'plate', hx, hy + 0.4 - i * 0.25, m.dir * (2.6 + i * 1.1), 3.2 - i * 0.6, 0.27, 0.5); s.t = -i * 0.16; }
    }
  }
  private shot(m: Mini, kind: Shot['kind'], x: number, y: number, vx: number, vy: number, r: number, size: number): Shot {
    let t: THREE.Texture, w = size, h = size;
    if (kind === 'sock') { t = socks()[m.sockN++ % SOCK_COLS.length]; }
    else if (kind === 'plate') t = plates()[Math.floor(Math.random() * 3)];
    else if (kind === 'pimento') t = pimento(); else if (kind === 'fist') t = fist(); else if (kind === 'brine') t = brine();
    else { const [lt, lw, lh] = m.lidTex!; t = lt; w = lw; h = lh; }
    const me = plane(t, w * (kind === 'lid' ? 1 : 1.25), h * (kind === 'lid' ? 1 : 1.25)); me.renderOrder = 60; me.position.set(x, y, 0.35); me.visible = false;
    (me.material as THREE.MeshBasicMaterial).color.set(0xffffff);
    this.scene.add(me);
    const s: Shot = { kind, m: me, x, y, vx, vy, t: 0, r, spin: (Math.random() < 0.5 ? -1 : 1) * (kind === 'lid' ? 14 : 8) };
    m.shots.push(s); return s;
  }
  private shotsStep(m: Mini, dt: number, E: MiniEnv, D: { x: number; y: number; vy: number }) {
    const k = E.kick(), camY = E.camY(), halfH = E.halfH();
    for (const s of m.shots) {
      s.t += dt; if (s.t < 0) continue; s.m.visible = !s.dead || s.out === true;
      if (s.kind === 'lid' && s.home && !s.out) {
        // out and back: a long flat loop, spinning
        const T = m.hp < 2 ? 1.7 : 2.1, u = Math.min(1, s.t / T), [x0, y0, dx, dy] = s.home;
        if (m.phase === 'ko' || m.phase === 'gone') { s.out = true; s.vx = dx > 0 ? 3 : -3; s.vy = 1; }
        else {
          s.x = x0 + dx * Math.sin(Math.PI * u); s.y = y0 + dy * Math.sin(Math.PI * Math.min(1, u * 1.6)) * (u < 0.62 ? 1 : 1) + Math.sin(Math.PI * u) * 0.25;
          const [hx, hy] = m.hand(); if (u > 0.5) { const w = (u - 0.5) * 2; s.x = s.x * (1 - w * w) + hx * w * w; s.y = s.y * (1 - w * w) + hy * w * w; }
          if (u >= 1) { s.dead = true; m.lidOut = false; if (m.P.lid) m.P.lid.visible = true; E.sfx('bonk'); m.squashV = 3; }
        }
        s.m.rotation.z += s.spin * dt; s.m.scale.y = 0.55 + 0.12 * Math.sin(s.t * 9);   // seen edge-on-ish, like a frisbee
      } else {
        if (s.life !== undefined && !s.out && (s.life -= dt) <= 0) { s.dead = true; s.m.visible = false; E.emit(s.x, s.y, 0.3, 6, { color: [0xffffff, 0xffd9c8], speed: 2, size: 0.07, life: 0.3 }); continue; }
        s.vy -= (s.kind === 'plate' ? 11 : s.kind === 'fist' ? 0 : s.kind === 'pimento' ? 4 : 9) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.m.rotation.z += s.spin * dt;
        if (s.kind === 'plate' && !s.out && m.seat && s.y < m.seat.y - 0.1 && s.y > m.seat.y - 0.5 && Math.abs(s.x - m.seat.x) < m.seat.w / 2 && s.vy < 0) { /* skims off the seat edge */ }
      }
      s.m.position.set(s.x, s.y, 0.35);
      if (s.dead) continue;
      if (s.out) {   // kicked back: it can hit him
        if (m.phase !== 'ko' && m.phase !== 'gone' && m.cool <= 0 && m.boxes().some((b) => s.x > b[0] - s.r && s.x < b[2] + s.r && s.y > b[1] - s.r && s.y < b[3] + s.r)) {
          s.dead = true; s.m.visible = false; E.pop('RETURN TO SENDER!', 'perfect', m.x, m.top() + 0.9); this.hurt(m, E, 'kick'); if (s.kind === 'lid') { m.lidOut = false; if (m.P.lid) m.P.lid.visible = true; }
        }
        if (s.y < camY - halfH - 3 || Math.abs(s.x) > E.halfW() + 3) { s.dead = true; s.m.visible = false; if (s.kind === 'lid' && m.phase !== 'ko') { m.lidOut = false; if (m.P.lid) m.P.lid.visible = true; } }
        continue;
      }
      // Dad's kick knocks it back the way it came
      if (k && Math.hypot(s.x - k.x, s.y - k.y) < k.r + s.r + 0.15) {
        s.out = true; const dx = m.x - s.x, dy = m.top() - 0.8 - s.y, L = Math.hypot(dx, dy) || 1; s.vx = (dx / L) * 13; s.vy = (dy / L) * 13 + 3; s.spin *= -2;
        E.sfx('bonk'); E.pop('KICKED BACK!', 'boing', s.x, s.y + 0.6); E.hitStop(0.04); E.emit(s.x, s.y, 0.3, 10, { color: [0xffffff, 0xffe14a], speed: 4, size: 0.09, life: 0.35 });
        continue;
      }
      // or it gets him
      if (!E.dead() && !E.god && Math.abs(s.x - D.x) < s.r + 0.22 && s.y > D.y + 0.05 - s.r && s.y < D.y + 1.3 + s.r) {
        s.dead = true; s.m.visible = false; if (s.kind === 'lid') { m.lidOut = false; if (m.P.lid) m.P.lid.visible = true; }
        if (s.kind === 'plate') { E.sfx('smash'); E.emit(s.x, s.y, 0.3, 16, { color: [0xffffff, 0xdfe9f7, 0x7fa7c9], speed: 5, size: 0.09, life: 0.5 }); }
        E.kill(m.id + 'Shot', s.x, s.y); continue;
      }
      if (s.kind !== 'lid' && (s.y < camY - halfH - 2 || s.y < m.y - 14)) { s.dead = true; s.m.visible = false; }
      if (s.kind === 'plate' && s.y < camY - halfH + 0.2 && !s.dead) { /* falls away out of the picture */ }
    }
    m.shots = m.shots.filter((s) => { if (s.dead && !(s.out && s.m.visible)) { this.scene.remove(s.m); return false; } return true; });
  }

  // ---- making it alive: Luke "scaling up and down, arms and legs and eyes moving and blinking ... little things"
  private animate(m: Mini, dt: number, D: { x: number; y: number }) {
    const P = m.P, t = m.t, B = m.base, ph = m.phase, angry = m.hp < 2;
    // squash and stretch on a spring, with a breath underneath
    m.squashV += (-m.squash * 90 - m.squashV * 9) * dt; m.squash += m.squashV * dt;
    const wind = ph === 'windup' ? Math.min(1, m.pt / 0.5) : 0, thr = ph === 'throw' ? Math.max(0, 1 - m.pt / 0.35) : 0;
    const breath = Math.sin(t * (angry ? 4.6 : 3.2)) * 0.035, sy = 1 + breath + m.squash - wind * 0.1 + thr * 0.12;
    m.born = Math.min(1, m.born + dt / 0.45); const b = m.born, pop = 1 + 2.7 * (b - 1) ** 3 + 1.7 * (b - 1) ** 2;   // springs up out of the seat
    m.root.scale.set(m.faceK * (1 - (sy - 1) * 0.6) * pop, sy * pop, 1);
    m.root.position.set(m.x, m.y, 0.2);
    // walking legs (and a stamp while it winds up), the top bobbing along on them
    const walking = ph === 'idle', st = t * (angry ? 9 : 7), stamp = ph === 'windup' ? Math.sin(m.pt * 40) * 0.25 : 0;
    for (const [n, s] of [['legL', 1], ['legR', -1]] as [string, number][]) if (P[n]) P[n].rotation.z = (walking ? Math.sin(st) * 0.32 * s : 0) + stamp * s + (ph === 'hurt' ? 0.4 * s * Math.sin(m.pt * 30) : 0);
    m.upper.position.y = m.legTop + (walking ? Math.abs(Math.sin(st)) * 0.05 : 0) + (ph === 'hurt' ? -0.05 : 0);
    m.upper.rotation.z = (walking ? Math.sin(st) * 0.05 : 0) - wind * 0.16 + thr * 0.22 + (ph === 'hurt' ? Math.sin(m.pt * 34) * 0.12 * (1 - m.pt) : 0);
    // eyes: follow Dad, blink every couple of seconds (twice now and then), go wide on a wind-up
    m.blinkT -= dt; if (m.blinkT <= 0) { m.blink = 0.14; m.blinkT = Math.random() < 0.25 ? 0.22 : 1.8 + Math.random() * 2.6; }
    if (m.blink > 0) m.blink -= dt;
    const closed = m.blink > 0 || ph === 'hurt' && m.pt < 0.35 ? 0.08 : 1, wide = 1 + wind * 0.12;
    const lx = THREE.MathUtils.clamp((D.x - m.x) * m.dir / 2.5, -1, 1), ly = THREE.MathUtils.clamp((D.y + 0.8 - (m.y + m.H * 0.6)) / 3, -1, 1);
    m.look.x += (lx - m.look.x) * Math.min(1, dt * 8); m.look.y += (ly - m.look.y) * Math.min(1, dt * 8);
    for (const s of ['L', 'R']) {
      const e = P['eye' + s], pu = P['pupil' + s]; if (!e || !pu) continue;
      e.scale.set(wide, closed * wide, 1);
      const rx = 18 * m.u, jit = ph === 'hurt' ? Math.sin(t * 50) * 0.02 : 0;
      pu.position.x = B['pupil' + s][0] + m.look.x * rx + jit + (ph === 'hurt' ? Math.cos(t * 12) * 0.03 : 0);
      pu.position.y = B['pupil' + s][1] + m.look.y * rx * 0.7 + (ph === 'hurt' ? Math.sin(t * 12) * 0.03 : 0);
      pu.scale.setScalar(ph === 'hurt' ? 0.75 : 1 - wind * 0.15);
    }
    // brows: knit down when it means it, jump up when it is hit
    for (const [n, s] of [['browL', 1], ['browR', -1]] as [string, number][]) {
      const b = P[n]; if (!b) continue;
      const down = (angry ? 0.02 : 0) + wind * 0.05 - (ph === 'hurt' ? 0.07 : 0);
      b.position.y = B[n][1] - down + Math.sin(t * 2.3) * 0.008; b.rotation.z = -s * (wind * 0.22 + (angry ? 0.08 : 0)) + (ph === 'hurt' ? s * 0.3 : 0);
    }
    // mouth: chews while it grumbles, opens wide to shout when it throws
    if (P.mouth) { const talk = Math.max(0, Math.sin(t * 7)) * 0.25; P.mouth.scale.set(1 + thr * 0.25, 1 + (walking ? talk : 0) + wind * 0.6 + thr * 1.1 + (ph === 'hurt' ? 0.9 : 0), 1); }
    // its own bits
    if (P.arm) P.arm.rotation.z = Math.sin(t * 2.4) * 0.06 + wind * 0.35 - thr * 0.5 + (ph === 'hurt' ? -0.3 : 0);
    if (P.lid && m.id === 'hamper') P.lid.rotation.z = -(Math.max(0, Math.sin(t * 1.9)) ** 6 * 0.28 + wind * 0.2 + thr * 0.45 + (ph === 'hurt' ? 0.35 : 0));
    if (P.lid && m.id === 'can') P.lid.rotation.z = Math.sin(t * 2.1) * 0.05 + wind * 0.5;
    // level 2: arms out to the sides swing about; the pepperoni throws punches; the olive grows his pimento back
    const k2 = m.dir * m.faceK >= 0 ? 1 : -1;
    for (const [n, sgn] of [['armL', 1], ['armR', -1]] as [string, number][]) {
      const a = P[n]; if (!a) continue; const front = (n === 'armR') === (k2 > 0);
      if (m.id === 'nib') {
        const jab = ph === 'throw' ? Math.max(0, Math.sin(m.pt * 34 + (front ? 0 : Math.PI))) : 0, guard = Math.sin(t * 6 + (front ? 0 : 1.6)) * 0.03;
        a.position.x = B[n][0] - sgn * jab * 0.45; a.position.y = B[n][1] + guard - wind * 0.08; a.rotation.z = sgn * (wind * 0.25 - jab * 0.35) + Math.sin(t * 5 + sgn) * 0.05;
      } else if (m.id === 'olive' && n === 'armR') a.rotation.z = Math.sin(t * 2.2) * 0.06 + wind * 0.25 - thr * 0.3 + (ph === 'hurt' ? Math.sin(t * 30) * 0.2 : 0);
      else a.rotation.z = sgn * (Math.sin(t * (angry ? 5 : 3.3) + sgn) * 0.18 + wind * 0.45 - thr * 0.3) + (ph === 'hurt' ? sgn * 0.5 * Math.sin(m.pt * 25) : 0);
    }
    if (P.pimento) { const ps = P.pimento.scale.x; const g2 = Math.min(1, ps + dt * 1.4); P.pimento.scale.set(g2, g2 * (1 + wind * 0.3), 1); P.pimento.position.y = B.pimento[1] + wind * 0.06; }
    if (P.banana) P.banana.rotation.z = Math.sin(t * 4.3) * 0.16 + (ph === 'hurt' ? Math.sin(t * 30) * 0.4 : 0) + thr * 0.3;
    if (P.sponge) { P.sponge.rotation.z = Math.sin(t * 2.7) * 0.06 + wind * 0.1 + (ph === 'hurt' ? Math.sin(t * 28) * 0.25 : 0); P.sponge.scale.set(1 + Math.sin(t * 5.4) * 0.03, 1 - Math.sin(t * 5.4) * 0.04 + thr * 0.12, 1); }
    // a hit flashes it white, and it blinks in and out while it is catching its breath
    if (m.flash > 0) m.flash -= dt;
    const f = m.flash > 0 ? 1 : 0, vis = m.cool > 0 && m.phase !== 'ko' ? (Math.sin(t * 40) > -0.2 ? 1 : 0.45) : 1;
    for (const mt of m.mats) { mt.color.setRGB(f ? 1.7 : 1, f ? 1.25 : 1, f ? 1.25 : 1); mt.opacity = vis; }
  }
}
