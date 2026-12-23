// HAZARDS + BIG MOMENTS for the windshield game (Luke 2026-12-23: "yes to everything" on the shortlist).
//  pothole : a sign warns, the truck slams. Stuck on the glass = fine. In the air = bounced off.
//  semi    : a big rig passes and sprays mud over half the glass. You can't see the bugs under it till the wiper clears it.
//  bird    : drops a white splat. It is slippery for as long as it is there.
//  branch  : sweeps across the TOP of the glass (the wiper's opposite). Be low, or be off the glass.
//  frost   : patches where the cup will not stick. A hail hit leaves a crack that works the same, for the rest of the stop.
//  gold    : the golden bug's big moment: slow motion, gold burst, then GOLD TIME (every bug gold, worth double).
//  revive  : the spare plunger's show: all stops, the spare lights up, a beam finds Dad, he is thwacked back on the glass.
// It talks to the game through `g` (RoadTrip) so road.ts only carries the hooks.   ?haz=pothole|semi|bird|branch|frost = only that one, often, at any stop.   ?nohaz = none
import * as THREE from 'three';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Kind = 'pothole' | 'semi' | 'bird' | 'branch' | 'frost';
const Q = new URLSearchParams(location.search);
const ONLY = (Q.get('haz') || '') as Kind | '';
const OFF = Q.has('nohaz');
export const GOLD_TIME = 5;
/** which ones live at which stop (0 Driveway has none: it is the gimme) */
const AT: Record<number, Kind[]> = { 1: ['bird', 'pothole'], 2: ['semi', 'pothole'], 3: ['frost', 'branch'] };
const BLOCKS: Record<Kind, boolean> = { pothole: true, semi: true, branch: true, bird: false, frost: false };

export const HAZ_FAIL: Record<string, string> = { pothole: 'BOUNCED!', branch: 'BRANCHED!', bird: 'SLIPPED!', frost: 'NO GRIP!', crackslip: 'NO GRIP!' };
export const HAZ_WHY: Record<string, [string, string, string]> = {
  pothole: ['pothole', 'THE POTHOLE BOUNCED YOU', 'Stay stuck on the glass for the bump'],
  branch: ['branch', 'THE BRANCH GOT YOU', 'Get down low, or hop off the glass'],
  bird: ['bird', 'SLIPPED ON THE BIRD’S GIFT', 'White splats are slippery. Land on bugs'],
  frost: ['frost', 'NO GRIP ON FROST', 'The cup won’t stick to frost. Land on bugs'],
  crackslip: ['frost', 'NO GRIP ON A CRACK', 'The cup won’t stick to cracked glass'],
};
export const HAZ_TIPS: Record<string, { ic: string; t: string; s: string }> = {
  pothole: { ic: 'pothole', t: 'POTHOLE', s: 'Stay stuck on. Don’t be in the air' },
  semi: { ic: 'semi', t: 'BIG RIG', s: 'Mud hides the bugs. The wiper clears it' },
  bird: { ic: 'bird', t: 'BIRD', s: 'White splats are slippery' },
  branch: { ic: 'branch', t: 'BRANCH', s: 'It sweeps the top. Get down low' },
  frost: { ic: 'frost', t: 'FROST', s: 'The cup won’t stick to it' },
};
export const HAZ_AFTER: Record<string, [string, string, string][]> = {
  pothole: [['MOM', 'Was that a pothole?', ''], ['', '', 'That was three potholes.'], ['KIDS', 'Do it again!', ''], ['MOM', 'I saw it. I just didn’t miss it.', ''], ['', '', 'I felt that in my fillings.']],
  branch: [['KIDS', 'The tree got Dad.', ''], ['', '', 'I let it win.'], ['MOM', 'We need to trim that.', ''], ['', '', 'It’s not our tree.'], ['', '', 'Tree. Sure. Why not.']],
  bird: [['KIDS', 'Ewww.', ''], ['MOM', 'That’s good luck, you know.', ''], ['', '', 'It doesn’t feel lucky.']],
  frost: [['KIDS', 'Dad slid off.', ''], ['', '', 'I was done up there anyway.'], ['MOM', 'Should I turn on the defrost?', ''], ['', '', 'Now you ask.']],
  crackslip: [['MOM', 'Is that crack new?', ''], ['', '', 'It’s got my name on it.'], ['KIDS', 'Dad broke the truck.', ''], ['', '', 'The sky broke the truck.']],
};
const INK = '#14122a';
export const HAZ_SVG: Record<string, string> = {
  pothole: `<path d="M24 4 L44 24 L24 44 L4 24Z" fill="#ffd23c" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M11 28 H18 Q24 16 30 28 H37" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
  semi: `<rect x="4" y="12" width="28" height="20" rx="3" fill="#f3e6c4" stroke="${INK}" stroke-width="3"/><path d="M32 18 H40 L44 25 V32 H32Z" fill="#e8452f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="12" cy="35" r="5" fill="${INK}"/><circle cx="24" cy="35" r="5" fill="${INK}"/><circle cx="38" cy="35" r="5" fill="${INK}"/><circle cx="8" cy="42" r="3" fill="#7a4a22"/><circle cx="18" cy="44" r="2.5" fill="#7a4a22"/>`,
  bird: `<path d="M4 20 Q14 8 24 22 Q34 8 44 20 Q34 18 28 28 H20 Q14 18 4 20Z" fill="#f2f6fb" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="24" cy="40" rx="6" ry="4.5" fill="#fff" stroke="${INK}" stroke-width="3"/>`,
  branch: `<path d="M3 14 Q24 8 45 16" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M3 14 Q24 8 45 16" fill="none" stroke="#8a5a2c" stroke-width="5" stroke-linecap="round"/><ellipse cx="12" cy="27" rx="5" ry="8" fill="#5cb83a" stroke="${INK}" stroke-width="3"/><ellipse cx="25" cy="30" rx="5" ry="9" fill="#5cb83a" stroke="${INK}" stroke-width="3"/><ellipse cx="38" cy="29" rx="5" ry="8" fill="#5cb83a" stroke="${INK}" stroke-width="3"/>`,
  frost: `<circle cx="24" cy="24" r="19" fill="#dff1ff" stroke="${INK}" stroke-width="3"/><path d="M24 9 V39 M11 16.5 L37 31.5 M37 16.5 L11 31.5 M24 15 l-4 -4 M24 15 l4 -4 M24 33 l-4 4 M24 33 l4 4" fill="none" stroke="#5aa8e8" stroke-width="3" stroke-linecap="round"/>`,
};
export const HAZ_CSS = `
#rd .warn.hz { background:#ffd23c; }
#rd .warn.hz.red { background:#ff5a3c; color:#fff; }
#rd .warn.hz .ic { width:50px; height:50px; flex:none; } #rd .warn.hz .ic svg { width:100%; height:100%; display:block; }
/* the spare plunger's show */
#rd .rv { position:absolute; inset:0; pointer-events:none; opacity:0; transition:opacity .22s; background:radial-gradient(ellipse at 50% 46%, rgba(20,18,42,.2) 0, rgba(20,18,42,.78) 100%); z-index:6; }
#rd .rv.on { opacity:1; }
#rd .rv .lost { position:absolute; z-index:2; left:0; right:0; top:30%; text-align:center; font:400 clamp(44px,14vw,64px)/1 var(--slab); color:#ff5a3c; -webkit-text-stroke:6px ${INK}; paint-order:stroke; text-shadow:0 6px 0 rgba(0,0,0,.35); transform:rotate(-3deg); }
#rd .rv .lost small { display:block; margin-top:14px; font:800 14px/1.3 'Nunito',system-ui,sans-serif; letter-spacing:.18em; color:#fff; -webkit-text-stroke:0; text-shadow:0 2px 0 ${INK}; opacity:0; transition:opacity .2s; }
#rd .rv.s1 .lost small { opacity:1; }
#rd .rv .big { position:absolute; width:34px; height:34px; margin:-17px; transform:scale(1); transition:transform .45s cubic-bezier(.2,1.7,.4,1), opacity .25s; filter:drop-shadow(0 0 5px #fff) drop-shadow(0 0 14px #ffd23c); opacity:0; }
#rd .rv .big svg { width:100%; height:100%; display:block; }
#rd .rv.s1 .big { opacity:1; transform:scale(3) rotate(-10deg); }
#rd .rv.s3 .big { opacity:0; transform:scale(.6); }
#rd .rv .beam { position:absolute; height:26px; margin-top:-13px; transform-origin:0 50%; border-radius:13px; background:linear-gradient(90deg, #fff 0, #fff3a8 30%, #ffd23c 100%); box-shadow:0 0 18px 6px rgba(255,220,90,.85), 0 0 60px 18px rgba(255,200,60,.5); transform:rotate(var(--a)) scaleX(0); opacity:0; }
#rd .rv .beam.go { animation:rvBeam .55s cubic-bezier(.2,.9,.3,1) forwards; }
@keyframes rvBeam { 0% { transform:rotate(var(--a)) scaleX(0); opacity:1; } 45% { transform:rotate(var(--a)) scaleX(1); opacity:1; } 75% { transform:rotate(var(--a)) scaleX(1) scaleY(1.5); opacity:1; } 100% { transform:rotate(var(--a)) scaleX(1) scaleY(.1); opacity:0; } }
#rd .rv .ring { position:absolute; width:20px; height:20px; margin:-10px; border-radius:50%; border:6px solid #fff3a8; box-shadow:0 0 22px 8px rgba(255,214,90,.8); opacity:0; }
#rd .rv .ring.go { animation:rvRing .6s ease-out forwards; }
@keyframes rvRing { 0% { transform:scale(.4); opacity:1; } 100% { transform:scale(11); opacity:0; } }
#rd .rv .ry { position:absolute; width:260px; height:260px; margin:-130px; border-radius:50%; background:repeating-conic-gradient(rgba(255,230,120,.75) 0 9deg, rgba(255,230,120,0) 9deg 22deg); -webkit-mask:radial-gradient(circle, #000 0, #000 22%, transparent 68%); mask:radial-gradient(circle, #000 0, #000 22%, transparent 68%); opacity:0; }
#rd .rv .ry.go { animation:rvRay 1.5s linear forwards; }
@keyframes rvRay { 0% { transform:scale(.2) rotate(0); opacity:0; } 18% { transform:scale(1) rotate(20deg); opacity:1; } 80% { transform:scale(1.1) rotate(120deg); opacity:1; } 100% { transform:scale(.6) rotate(150deg); opacity:0; } }
#rd .hud .lives .pl.used { opacity:.4; filter:grayscale(1) brightness(1.8); }
#rd .hud .lives .pl.hid { visibility:hidden; }
/* the golden bug's moment */
#rd .gburst { position:absolute; width:20px; height:20px; margin:-10px; pointer-events:none; z-index:4; }
#rd .gburst i { position:absolute; left:-140vmax; top:-140vmax; width:280vmax; height:280vmax; background:repeating-conic-gradient(rgba(255,214,60,.55) 0 7deg, rgba(255,214,60,0) 7deg 17deg); -webkit-mask:radial-gradient(circle, #000 0, transparent 46%); mask:radial-gradient(circle, #000 0, transparent 46%); animation:gbRay 1.4s ease-out forwards; }
#rd .gburst b { position:absolute; left:-10px; top:-10px; width:20px; height:20px; border-radius:50%; background:radial-gradient(circle, #fff 0, #ffe680 35%, rgba(255,200,40,0) 70%); animation:gbPop 1s ease-out forwards; }
@keyframes gbRay { 0% { transform:scale(.05) rotate(0); opacity:1; } 30% { opacity:1; } 100% { transform:scale(1) rotate(50deg); opacity:0; } }
@keyframes gbPop { 0% { transform:scale(1); opacity:1; } 100% { transform:scale(60); opacity:0; } }
#rd .gtime { position:absolute; inset:0; pointer-events:none; opacity:0; transition:opacity .25s; box-shadow:inset 0 0 0 5px #ffd23c, inset 0 0 40px 8px rgba(255,200,40,.55); z-index:3; }
#rd .gtime.on { opacity:1; animation:gtPulse .5s ease-in-out infinite alternate; }
@keyframes gtPulse { to { box-shadow:inset 0 0 0 5px #fff3a8, inset 0 0 56px 14px rgba(255,214,60,.7); } }
#rd .gtime .chip { position:absolute; left:50%; top:calc(196px + env(safe-area-inset-top)); transform:translateX(-50%) rotate(-2deg); background:#ffd23c; border:4px solid ${INK}; border-radius:12px; padding:6px 14px 4px; font:400 22px/1 var(--slab); color:${INK}; white-space:nowrap; box-shadow:0 5px 0 ${INK}; }
#rd .gtime .chip small { display:block; height:6px; margin:5px 0 3px; border-radius:3px; background:rgba(20,18,42,.25); overflow:hidden; }
#rd .gtime .chip small u { display:block; height:100%; width:100%; background:${INK}; transform-origin:0 50%; }
`;

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const TEX: Record<string, THREE.Texture> = {};
function tex(n: string) { if (!TEX[n]) { const t = new THREE.TextureLoader().load(`plunge/haz/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TEX[n] = t; } return TEX[n]; }
const ASPECT: Record<string, number> = { semi: 1024 / 483, bird: 640 / 223, branch: 1100 / 327, mud: 640 / 608, birdsplat: 420 / 302, frost: 1 };
function plane(n: string, w: number, ro: number, opacity = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / ASPECT[n]), new THREE.MeshBasicMaterial({ map: tex(n), transparent: true, opacity, depthWrite: false, depthTest: false, toneMapped: false })); m.renderOrder = ro; return m;
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

interface Slick { m: THREE.Mesh; x: number; y: number; r: number; t: number; life: number; kind: 'frost' | 'crack' }
interface Mud { m: THREE.Mesh; x: number; y: number; r: number; t: number; at: number; gone: number; s: number }

export class Hazards {
  kind: Kind | '' = ''; ph = ''; t = 0; next = 14; private n = 0; private side = 1; private told: Record<string, number> = {};
  private slicks: Slick[] = []; private muds: Mud[] = []; private semiM: THREE.Mesh | null = null; private holeM: THREE.Mesh | null = null;
  private birdM: THREE.Mesh | null = null; private blob: { m: THREE.Mesh; x: number; y: number; t: number; x0: number; y0: number; onDad: boolean } | null = null; private birdT = -1; private birdDrop = false;
  private branchM: THREE.Mesh | null = null; private zone: THREE.Mesh | null = null; private swept = false;
  goldT = 0; private gEl: HTMLElement | null = null; private gBar: HTMLElement | null = null;
  rv: { t: number; st: number; title: string; el: HTMLElement; icon: HTMLElement | null; tx: number; ty: number } | null = null; used = 0;
  constructor(private g: any, private GZ: number, private L: number) {}

  /** a blocking one is on: the wiper and the curve wait their turn */
  busy() { return !!this.kind && BLOCKS[this.kind as Kind]; }
  private list(): Kind[] { if (OFF) return []; if (ONLY) return [ONLY]; return AT[this.g.lv] ?? []; }
  /** a new run of a stop */
  reset() {
    const g = this.g; this.end(); this.t = 0; this.n = 0; this.next = ONLY ? 4 : 14; this.used = 0; this.goldT = 0; this.goldUi(false);
    for (const s of this.slicks) g.layer.remove(s.m); this.slicks = []; for (const m of this.muds) g.layer.remove(m.m); this.muds = [];
    if (this.rv) { this.rv.el.remove(); this.rv = null; }
  }
  private end() {
    const g = this.g; this.kind = ''; this.ph = '';
    for (const m of [this.semiM, this.holeM]) if (m) g.scene.remove(m); for (const m of [this.birdM, this.branchM, this.zone, this.blob?.m]) if (m) g.layer.remove(m);
    this.semiM = this.holeM = this.birdM = this.branchM = this.zone = null; this.blob = null; this.birdT = -1;
    g.ui?.warn?.classList.remove('hz', 'red');
  }
  private warn(ic: string, small: string, big: string, red = false) {
    const w = this.g.ui.warn as HTMLElement; w.innerHTML = `<span class="ic">${svgWrap(ic)}</span><span><small>${small}</small>${big}</span>`; w.classList.remove('curve'); w.classList.add('on', 'hz'); w.classList.toggle('red', red); this.g.host.vibrate(40);
  }
  private unwarn() { this.g.ui.warn.classList.remove('on', 'hz', 'red'); }
  private floor() { return -this.g.gh + this.g.dashH; }

  step(dt: number, playing: boolean) {
    const g = this.g;
    this.slickStep(dt); this.mudStep(dt); this.birdStep(dt, playing); this.goldStep(dt, playing);
    if (!playing || g.result) { if (this.kind && this.kind !== 'bird') { this.unwarn(); this.end(); } return; }
    this.t += dt;
    if (!this.kind) {
      const L = this.list(); if (!L.length || g.hk?.() || g.time < this.next) return;
      if (g.wp.phase !== 'rest' || g.sw.phase !== 'rest' || g.hl.phase !== 'calm' || g.bossOn() || g.pwr || this.birdT >= 0) return;
      const k = L[this.n++ % L.length]; this.next = g.time + (ONLY ? rnd(6, 8) : rnd(13, 19));
      if (BLOCKS[k] && g.wp.next - g.time < 3.2 && g.wp.next > g.time) { this.n--; this.next = g.time + 1; return; }   // not right on top of a wiper
      this.kind = k; this.ph = 'warn'; this.t = 0; this.side = Math.random() < 0.5 ? -1 : 1; this.told[k] = (this.told[k] || 0) + 1;
      if (k === 'pothole') this.potholeStart(); else if (k === 'semi') this.semiStart(); else if (k === 'branch') this.branchStart(); else if (k === 'bird') { this.birdStart(); this.kind = ''; } else { this.frostStart(); this.kind = ''; }
      return;
    }
    if (this.kind === 'pothole') this.potholeStep(dt); else if (this.kind === 'semi') this.semiStep(dt); else if (this.kind === 'branch') this.branchStep(dt);
  }

  // ---------------------------------------------------------------- pothole
  private holeT: THREE.Texture | null = null;
  private potholeStart() {
    const g = this.g; this.warn('pothole', 'STAY STUCK ON!', 'POTHOLE');
    g.snd('hail_warn', () => { for (let i = 0; i < 2; i++) g.host.audio.tone('square', 520, 520, 0.12, 0.1, i * 0.2); }, { rate: 0.8 });
    this.holeT ??= canvasTex(256, 128, (c) => {
      c.clearRect(0, 0, 256, 128); const e = (rx: number, ry: number, f: string) => { c.fillStyle = f; c.beginPath(); c.ellipse(128, 64, rx, ry, 0, 0, 6.3); c.fill(); };
      e(122, 58, 'rgba(60,56,70,.55)'); e(108, 48, '#4a4652'); e(98, 40, '#22202c'); c.fillStyle = '#0d0c14'; c.beginPath(); c.ellipse(128, 70, 86, 30, 0, 0, 6.3); c.fill();
      c.strokeStyle = 'rgba(60,56,70,.8)'; c.lineWidth = 4; c.lineCap = 'round'; for (const [x0, y0, x1, y1] of [[20, 50, 2, 38], [236, 76, 254, 92], [60, 110, 44, 126], [200, 20, 214, 4]]) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshBasicMaterial({ map: this.holeT, transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = 1; m.position.z = -4; this.holeM = m; g.scene.add(m);
    if (this.told.pothole <= 2) g.teach?.('pothole', g.ax, g.ay + 1.2, false);
  }
  private potholeStep(dt: number) {
    const g = this.g, WARN = 1.7;
    if (this.ph === 'warn') {
      const u = Math.min(1, this.t / WARN), e = Math.pow(u, 2.6), m = this.holeM!;   // it comes down the road at you: small at the horizon, big at the hood
      m.position.set(this.side * 0.5 * (1 - e), THREE.MathUtils.lerp(0.9, this.floor() - 1.2, e), -4); m.scale.setScalar(0.12 + 3.6 * e);
      if (this.t < WARN) return;
      // SLAM
      this.unwarn(); g.scene.remove(m); this.holeM = null; this.ph = 'after'; this.t = 0;
      g.shake = Math.max(g.shake, 1.1); g.camPunch = Math.max(g.camPunch, 2.6); g.hitStop = Math.max(g.hitStop, 0.07); g.host.vibrate(150);
      g.snd('hail_big', () => g.host.audio.clunk(), { rate: 0.55, vol: 1.2 }); g.sx.play('slam', { vol: 0.9 }); g.host.audio.thonk?.(); g.host.audio.tone('sine', 90, 34, 0.4, 0.5);
      g.ui.flash.classList.remove('on'); void g.ui.flash.offsetWidth; g.ui.flash.classList.add('on');
      for (const k of g.things) if (k.body && k.kind === 'small' && g.live(k)) { k.jv = (k.jv || 0) + (Math.random() - 0.5) * 26; }
      if (g.phase === 'hang') {
        g.w += (Math.random() < 0.5 ? -1 : 1) * 3.4; g.squashV = (g.squashV || 0) + 9; g.gripMax = Math.max(g.gripMax, 1.2); g.grip = 0;
        if (!g.result) { const add = 30 * g.mult(); g.gain(add); g.pop(g.ax, g.ay + 1.3, 'HELD ON! +' + add, 'g'); g.pwAdd(); g.snd('sparkle', () => g.host.audio.magic(), { vol: 0.6 }); }
        if (Math.random() < 0.6) g.say(pick(['Found it.', 'That’s the alignment.', 'Mom’s doing great.', 'I felt that in my fillings.']), 1.6);
      } else if (g.phase === 'jump') {
        g.ax = g.x; g.ay = g.y + this.L; g.pop(g.x, g.y + this.L + 0.8, 'BOUNCED!', 'e r'); g.stars(g.x, g.y + this.L * 0.7);
        g.knock('Pothole. Sure. Why not.', (Math.random() - 0.5) * 7, 'pothole'); g.vy = 7;
      }
      if (Math.random() < 0.5) g.carSay?.('MOM', pick(['Sorry!', 'Didn’t see it.', 'That one was on purpose.']), '', 1.8);
      return;
    }
    if (this.t > 0.7) this.end();
  }

  // ---------------------------------------------------------------- the big rig and its mud
  private semiStart() {
    const g = this.g, right = this.side > 0; this.warn('semi', 'MUD COMING!', right ? 'BIG RIG ⮕' : '⬅ BIG RIG');
    g.snd('horn', () => { g.host.audio.tone('sawtooth', 185, 185, 0.5, 0.12); g.host.audio.tone('sawtooth', 233, 233, 0.5, 0.1); }, { rate: 0.62, vol: 1.1 });
    const m = plane('semi', 13, 1); (m.material as THREE.MeshBasicMaterial).depthTest = true; m.position.z = -4; m.visible = false; this.semiM = m; g.scene.add(m);   // the picture drives left: on our right it is flipped so it still drives away from us
    if (this.told.semi <= 2) g.teach?.('semi', this.side * g.gw * 0.5, 1, false);
  }
  private semiStep(dt: number) {
    const g = this.g, WARN = 1.3, PASS = 2.3, m = this.semiM!;
    if (this.ph === 'warn') { if (this.t > WARN) { this.ph = 'pass'; this.t = 0; this.unwarn(); m.visible = true; g.shake = Math.max(g.shake, 0.3); g.sx.play('tyres', { vol: 0.35, rate: 0.6 }); g.host.audio.tone('sawtooth', 70, 55, PASS, 0.12); } return; }
    if (this.ph === 'pass') {
      const u = Math.min(1, this.t / PASS), e = 1 - Math.pow(1 - u, 2.2), s = THREE.MathUtils.lerp(1.5, 0.16, e);   // it comes up beside us, huge, and pulls away down the road
      m.position.set(this.side * THREE.MathUtils.lerp(g.gw + 5, 0.9, e), THREE.MathUtils.lerp(-2.2, 0.75, e) + Math.sin(this.t * 30) * 0.03, -4); m.scale.set((this.side > 0 ? 1 : -1) * s, s, 1); (m.material as THREE.MeshBasicMaterial).opacity = u > 0.85 ? (1 - u) / 0.15 : 1;
      g.shake = Math.max(g.shake, 0.12 * (1 - u));
      if (this.t > 0.35 && this.t - dt <= 0.35) this.mudFly();
      if (u >= 1) { g.scene.remove(m); this.semiM = null; this.ph = 'after'; this.t = 0; if (g.wiperOn()) g.wp.next = Math.min(g.wp.next, g.time + 2.2); }
      return;
    }
    if (this.t > 0.4) this.end();
  }
  /** mud across that half of the glass: blobs land one after the other, over the bugs */
  private mudFly() {
    const g = this.g, gw = g.gw, y0 = this.floor() + 1.2, y1 = g.gh - 2.8, n = 6;
    for (let i = 0; i < n; i++) {
      const s = rnd(3.6, 4.8), x = this.side * rnd(0.16, 0.95) * gw, y = y0 + (i + rnd(0.1, 0.9)) / n * (y1 - y0), m = plane('mud', s, 8, 0.97); m.position.set(x, y, this.GZ + 0.9); m.rotation.z = rnd(0, 6.28); m.scale.setScalar(0.01); m.visible = false; g.layer.add(m);
      this.muds.push({ m, x, y, r: s * 0.3, t: 0, at: i * 0.09 + rnd(0, 0.05), gone: -1, s });
    }
    g.say(pick(['Thanks, buddy.', 'That’s a Kenworth.', 'I can’t see my bugs.', 'Honk if you’re sorry.']), 1.8);
    if (Math.random() < 0.6) g.carSay?.('KIDS', pick(['Honk honk!', 'Do the arm thing!', 'He got Dad!']), '', 1.8);
  }
  private mudStep(dt: number) {
    const g = this.g; if (!this.muds.length) return;
    const w = g.wp, sweep = w.phase === 'sweep', p = sweep ? g.pivot() : null, bx = sweep ? Math.cos(w.ang) : 0, by = sweep ? Math.sin(w.ang) : 0;
    for (let i = this.muds.length - 1; i >= 0; i--) {
      const d = this.muds[i]; d.t += dt; const mat = d.m.material as THREE.MeshBasicMaterial;
      if (d.t < d.at) continue;
      if (!d.m.visible) { d.m.visible = true; g.fx.thump(d.x, d.y, 0x7a4a22, 1.6); g.shake = Math.max(g.shake, 0.22); g.snd('tox_splat', () => g.host.audio.smoosh(), { pan: g.panX(d.x), rate: 0.7, vol: 0.8 }); g.host.vibrate(18); }
      const a = Math.min(1, (d.t - d.at) / 0.16), ov = 1 + 0.25 * Math.sin(a * Math.PI); d.m.scale.setScalar(a * ov);
      if (d.gone < 0) {
        d.y -= dt * 0.12; d.m.position.y = d.y;   // it creeps down the glass
        if (p) { const tt = Math.max(0, (d.x - p.x) * bx + (d.y - p.y) * by); if (Math.hypot(d.x - p.x - bx * tt, d.y - p.y - by * tt) < 1.5) { d.gone = 0; g.addMark?.('smear', d.x, d.y); g.snd('wiper_squash', () => g.host.audio.rubberSqueak(0.6), { pan: g.panX(d.x), vol: 0.6 }); } }
        if (d.t > 10) d.gone = 0;
      } else { d.gone += dt; d.m.position.x += (w.dir > 0 ? -1 : 1) * dt * (p ? 14 : 0); d.m.position.y -= dt * (p ? 0 : 5); mat.opacity = Math.max(0, 0.97 * (1 - d.gone / 0.45)); if (d.gone > 0.45) { g.layer.remove(d.m); this.muds.splice(i, 1); } }
    }
  }
  /** is this spot under mud (the game hides its aim help there) */
  muddy(x: number, y: number) { return this.muds.some((d) => d.gone < 0 && d.m.visible && Math.hypot(d.x - x, d.y - y) < d.r); }

  // ---------------------------------------------------------------- the bird
  private birdStart() {
    const g = this.g, m = plane('bird', 4.4, 8); this.birdM = m; this.birdT = 0; this.birdDrop = false; g.layer.add(m);
    if (this.side < 0) m.scale.x = -1;
    g.snd('bird', () => { for (let i = 0; i < 3; i++) g.host.audio.tone('sawtooth', 1150 - i * 90, 760, 0.16, 0.09, i * 0.22); });
    if (this.told.bird <= 2) g.teach?.('bird', 0, g.gh * 0.5, false);
  }
  private birdStep(dt: number, playing: boolean) {
    const g = this.g, m = this.birdM;
    if (m && this.birdT >= 0) {
      if (!playing || g.result) { g.layer.remove(m); this.birdM = null; this.birdT = -1; if (this.blob) { g.layer.remove(this.blob.m); this.blob = null; } return; }
      this.birdT += dt; const D = 2.1, u = this.birdT / D, x = -this.side * (g.gw + 3) * (1 - 2 * u), y = g.gh * 0.56 + Math.sin(u * Math.PI) * 0.9 + Math.sin(this.birdT * 9) * 0.12;
      m.position.set(x, y, this.GZ + 0.6); m.scale.y = 1 + 0.16 * Math.sin(this.birdT * 22); m.rotation.z = this.side * -0.08 + Math.sin(this.birdT * 11) * 0.05;
      if (!this.birdDrop && u > 0.42) {
        this.birdDrop = true; const hang = g.phase === 'hang', onDad = hang && Math.random() < 0.3; let tx = g.ax, ty = g.ay - 0.2;
        if (!onDad) for (let i = 0; i < 30; i++) { tx = rnd(-g.gw + 1.2, g.gw - 1.2); ty = rnd(this.floor() + 2.6, g.gh * 0.42); if (Math.hypot(tx - g.ax, ty - g.ay) > 2.4 && Math.hypot(tx - g.ax, ty - (g.ay - this.L)) > 2 && !g.things.some((k: any) => k.kind === 'small' && Math.hypot(k.x - tx, k.y - ty) < 1.3)) break; }
        const b = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false, toneMapped: false })); b.renderOrder = 8; g.layer.add(b);
        this.blob = { m: b, x: tx, y: ty, t: 0, x0: x, y0: y - 0.5, onDad }; g.host.audio.tone('sine', 900, 300, 0.4, 0.08);
      }
      if (u >= 1) { g.layer.remove(m); this.birdM = null; this.birdT = -1; }
    }
    const b = this.blob; if (!b) return;
    b.t += dt; const u = Math.min(1, b.t / 0.5), e = u * u; b.m.position.set(THREE.MathUtils.lerp(b.x0, b.x, u), THREE.MathUtils.lerp(b.y0, b.y, e), this.GZ + 0.5); b.m.scale.set(1, 1 + 1.2 * u, 1);
    if (u < 1) return;
    g.layer.remove(b.m); this.blob = null; g.fx.thump(b.x, b.y, 0xffffff, 1.5); g.shake = Math.max(g.shake, 0.16); g.host.vibrate(22); g.snd('tox_splat', () => g.host.audio.smoosh(), { pan: g.panX(b.x), rate: 1.25 });
    if (b.onDad && g.phase === 'hang' && Math.hypot(g.ax - b.x, g.ay - 0.2 - b.y) < 1.1) {   // right on the hat: no harm done, except to the hat
      g.pop(g.ax, g.ay + 1.2, 'SPLAT!', ''); g.say(pick(['Not the hat.', 'That’s good luck.', 'Right on the cap.']), 1.8); g.life?.kick?.('bare'); if (Math.random() < 0.7) g.carSay?.('KIDS', pick(['Ewww!', 'It got Dad!', 'Bullseye!']), '', 1.6); return;
    }
    g.birdSplat(b.x, b.y);
    if (Math.random() < 0.5) g.say(pick(['Rude.', 'Classy.', 'He was aiming.']), 1.4);
  }

  // ---------------------------------------------------------------- the low branch
  private branchStart() {
    const g = this.g; this.warn('branch', 'GET DOWN LOW!', 'BRANCH', true); this.swept = false;
    const yb = this.zoneY(), h = g.gh - yb, z = new THREE.Mesh(new THREE.PlaneGeometry(g.gw * 2, h), new THREE.MeshBasicMaterial({ color: 0xff2a1c, transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false })); z.position.set(0, yb + h / 2, this.GZ + 0.008); z.renderOrder = 5; this.zone = z; g.layer.add(z);
    g.snd('hail_warn', () => { for (let i = 0; i < 3; i++) g.host.audio.tone('square', 660, 660, 0.07, 0.1, i * 0.16); });
    const m = plane('branch', g.gw * 2.5, 8); m.visible = false; if (this.side < 0) m.scale.x = -1; this.branchM = m; g.layer.add(m);
    if (this.told.branch <= 2) g.teach?.('branch', 0, yb + h / 2, false);
  }
  /** the branch owns the top of the glass, down to here */
  private zoneY() { const g = this.g, f = this.floor(); return f + (g.gh - f) * 0.6; }
  private branchStep(dt: number) {
    const g = this.g, WARN = 1.6, GO = 0.95, yb = this.zoneY(), m = this.branchM!, z = this.zone!;
    if (this.ph === 'warn') {
      (z.material as THREE.MeshBasicMaterial).opacity = 0.16 + 0.1 * Math.sin(this.t * 14) + 0.1 * this.t / WARN;
      if (Math.random() < dt * 14) g.fx.twinkles(rnd(-g.gw, g.gw), rnd(yb, g.gh), 1, pick([0x5cb83a, 0x3f8a1c, 0x9be050]));
      if (this.t > WARN) { this.ph = 'go'; this.t = 0; this.unwarn(); m.visible = true; g.snd('wiper_sweep', () => g.host.audio.tone('sawtooth', 140, 70, 0.6, 0.14), { rate: 0.6, vol: 1.1 }); g.host.audio.rubberSqueak?.(0.3); g.host.vibrate(90); }
      return;
    }
    if (this.ph === 'go') {
      const u = Math.min(1, this.t / GO), W = g.gw * 2.5, x = -this.side * (g.gw + W / 2) * (1 - 2 * u), lead = x + this.side * W / 2, tail = x - this.side * W / 2;
      m.position.set(x, yb + (g.gh - yb) * 0.62 + Math.sin(this.t * 20) * 0.08, this.GZ + 0.7); m.rotation.z = this.side * -0.05 + Math.sin(this.t * 13) * 0.03; (z.material as THREE.MeshBasicMaterial).opacity = 0.2 * (1 - u);
      g.shake = Math.max(g.shake, 0.1);
      const under = (px: number) => this.side > 0 ? px < lead && px > tail : px > lead && px < tail;
      for (const k of g.things) if (k.kind === 'small' && g.live(k) && !k.gold && k.boss === undefined && k.gait !== 'jack' && !k.fling && !k.sp && k.y > yb + 0.2 && under(k.x)) {   // it rakes the bugs off the top for you
        g.wipeKill(k); k.fling = this.side * (15 + Math.random() * 5); k.off = true; g.guts(k.x, k.y, k.col ?? 0x7cc23a, 8); g.snd('wiper_squash', () => g.host.audio.rubberSqueak(0.55), { pan: g.panX(k.x), vol: 0.7 });
      }
      if (!this.swept && g.phase === 'hang' && g.t > 0.03 && g.ay > yb && under(g.ax)) {
        this.swept = true; g.hitStop = Math.max(g.hitStop, 0.1); g.stars(g.ax, g.ay - 0.6); g.pop(g.ax, g.ay + 0.9, 'BRANCHED!', 'e r'); g.knock('Tree. Sure. Why not.', this.side * 9, 'branch');
      }
      if (u >= 1) { if (!this.swept && !g.result && g.phase === 'hang' && Math.random() < 0.6) g.say(pick(['Who planted that?', 'Not our tree.', 'I ducked. In spirit.']), 1.6); this.end(); }
    }
  }

  // ---------------------------------------------------------------- frost, and the crack a hail hit leaves
  private frostStart() {
    const g = this.g, f = this.floor(); let made = 0;
    for (let i = 0; i < 40 && made < 2; i++) {
      const r = rnd(1.5, 1.9), x = rnd(-g.gw + 1, g.gw - 1), y = rnd(f + 2.4, g.gh - 3);
      if (Math.hypot(x - g.ax, y - g.ay) < r + 2.2 || this.slicks.some((s) => Math.hypot(s.x - x, s.y - y) < s.r + r)) continue;
      const m = plane('frost', r * 2.5, 5, 0); m.position.set(x, y, this.GZ + 0.011); m.rotation.z = rnd(0, 6.28); g.layer.add(m); this.slicks.push({ m, x, y, r, t: 0, life: 10, kind: 'frost' }); made++;
    }
    if (!made) return;
    g.snd('frost', () => { for (let i = 0; i < 5; i++) g.host.audio.tone('triangle', 2200 + i * 260, 2600 + i * 260, 0.09, 0.05, i * 0.07); });
    if (this.told.frost <= 2) { const s = this.slicks[this.slicks.length - 1]; g.teach?.('frost', s.x, s.y, false); }
    if (this.told.frost === 1) g.say('Frost. In this economy.', 1.8);
  }
  /** a hail stone got him here: the glass is cracked for the rest of the stop and the cup will not hold on it */
  crack(x: number, y: number, t: THREE.Texture) {
    const g = this.g, m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); m.scale.setScalar(3.4); m.rotation.z = rnd(0, 6.28); m.position.set(x, y, this.GZ + 0.012); m.renderOrder = 5; g.layer.add(m);
    this.slicks.push({ m, x, y, r: 1.15, t: 0, life: 1e9, kind: 'crack' });
  }
  private slickStep(dt: number) {
    const g = this.g;
    for (let i = this.slicks.length - 1; i >= 0; i--) {
      const s = this.slicks[i]; s.t += dt; const mat = s.m.material as THREE.MeshBasicMaterial;
      if (s.kind === 'crack') { mat.opacity = 0.75 + 0.2 * Math.sin(s.t * 3); continue; }
      const a = Math.min(1, s.t / 1.4), out = Math.min(1, Math.max(0, (s.life - s.t) / 1.2)); mat.opacity = a * out * 0.95; s.m.scale.setScalar(0.35 + 0.65 * (1 - Math.pow(1 - a, 3)));
      if (s.t > s.life) { g.layer.remove(s.m); this.slicks.splice(i, 1); }
    }
  }
  /** bare glass here will not hold the cup: 'frost' | 'crack' | '' */
  slick(x: number, y: number): string { for (const s of this.slicks) if ((s.kind === 'crack' || (s.t > 0.9 && s.t < s.life - 0.8)) && Math.hypot(s.x - x, s.y - y) < s.r * 0.85) return s.kind; return ''; }

  // ---------------------------------------------------------------- the golden bug's moment
  private goldUi(on: boolean) {
    const g = this.g; if (!g.el) return;
    if (on && !this.gEl) { const e = document.createElement('div'); e.className = 'gtime'; e.innerHTML = `<div class="chip">GOLD TIME ×2<small><u></u></small></div>`; g.el.appendChild(e); this.gEl = e; this.gBar = e.querySelector('u'); }
    this.gEl?.classList.toggle('on', on); g.el.classList.toggle('goldtime', on);
  }
  /** he plunged a golden bug: the show, then five seconds where every bug is gold and worth double */
  gold(bug: any) {
    const g = this.g; if (g.result) return;
    g.slow = Math.max(g.slow, 0.8); g.hitStop = Math.max(g.hitStop, 0.2); g.shake = Math.max(g.shake, 0.6); g.camPunch = Math.max(g.camPunch, 2.8); g.host.vibrate(120);
    g.snd('plunge_l', () => g.host.audio.squish(0.6), { rate: 0.5, vol: 1.3, pan: g.panX(bug.x) }); g.sx.play('power_go', { vol: 0.5, rate: 0.8 });   // the long schloop
    for (let i = 0; i < 4; i++) g.host.audio.tone('triangle', [1047, 1319, 1568, 2093][i], [1047, 1319, 1568, 2093][i], 0.2, 0.12, 0.25 + i * 0.09);
    g.guts(bug.x, bug.y, 0xffd23c, 54); g.fx.pickup(bug.x, bug.y, 0xffd23c); g.fx.twinkles(bug.x, bug.y, 18, 0xfff3a8);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rnd(0, 0.5), r = rnd(1.6, 4.6); setTimeout(() => { if (g.active && !g.result) { g.fx.thump(bug.x + Math.cos(a) * r, bug.y + Math.sin(a) * r, 0xffd23c, 1.5); g.fx.twinkles(bug.x + Math.cos(a) * r, bug.y + Math.sin(a) * r, 4, 0xfff3a8); } }, 120 + i * 45); }   // gold goo bursts out across the glass
    { const p = g.scr(new THREE.Vector3(bug.x, bug.y, this.GZ)), r = g.el.getBoundingClientRect(), e = document.createElement('div'); e.className = 'gburst'; e.style.left = `${p.x - r.left}px`; e.style.top = `${p.y - r.top}px`; e.innerHTML = '<i></i><b></b>'; g.el.appendChild(e); setTimeout(() => e.remove(), 1500); }
    g.shout('GOLD TIME!', '#ffd23c', 'fv'); g.folk.react('cheer'); g.life.kick('tier', 1.4);
    g.carSay?.(pick(['KIDS', 'KIDS', 'MOM']), pick(['GOLD! GOLD! GOLD!', 'Dad got the gold one!', 'GET THEM ALL, DAD!']), '', 2.2, true);
    this.goldT = GOLD_TIME; this.goldUi(true);
  }
  private goldOk(o: any) { const g = this.g; return o.kind === 'small' && g.live(o) && !o.gold && !o.sp && o.boss === undefined && o.shiny === undefined && !o.rb && o.gait !== 'jack' && o.qf === undefined && !o.zb && !o.ss && o.swell === undefined && !o.mad && !o.hoodD && o.ci !== undefined; }
  private goldStep(dt: number, playing: boolean) {
    const g = this.g; if (this.goldT <= 0) return;
    if (g.result || g.phase === 'over' || g.phase === 'ready') { this.goldT = 0; this.goldUi(false); return; }
    if (!playing) return;
    this.goldT -= dt; if (this.gBar) this.gBar.style.transform = `scaleX(${Math.max(0, this.goldT / GOLD_TIME)})`;
    if (this.goldT > 0.3) for (const o of [...g.things]) {   // every bug on the glass, and each new one that lands, turns to gold
      if (!this.goldOk(o)) continue;
      const k = g.addBug(true, false, undefined, { gold: true, ci: o.ci, at: { x: o.x, y: o.y } }); if (!k) continue;
      k.gold = true; k.gr = true; k.tm = 99; k.born = k.fly || 0; g.glowHalo(k, 0xffd23c); o.off = true; o.gone = 0; g.twinkle(o.x, o.y);
    }
    if (Math.floor(this.goldT * 4) !== Math.floor((this.goldT + dt) * 4)) g.host.audio.tone('triangle', 1568, 1568, 0.04, this.goldT < 1.5 ? 0.07 : 0.03);   // it ticks, louder at the end
    if (this.goldT > 0) return;
    // time's up: the ones he did not get go back to what they were
    this.goldT = 0; this.goldUi(false); g.snd('power_ready', () => g.host.audio.tone('sine', 880, 440, 0.3, 0.1), { rate: 0.7, vol: 0.5 });
    for (const o of [...g.things]) { if (!o.gr || !g.live(o)) continue; const k = g.addBug(true, false, undefined, { ci: o.ci, at: { x: o.x, y: o.y } }); if (k) { k.born = k.fly || 0; } o.off = true; o.gone = 0; g.twinkle(o.x, o.y); }
  }

  // ---------------------------------------------------------------- the spare plunger's show
  /** he fell with a spare in the bar: everything stops, the spare lights up, a beam goes to where he comes back, and he is thwacked onto the glass */
  revive(title: string, iconSvg: string) {
    const g = this.g, el = document.createElement('div'); el.className = 'rv'; el.innerHTML = `<div class="lost">${title}<small>SPARE PLUNGER TO THE RESCUE</small></div><div class="ry"></div><div class="beam"></div><div class="ring"></div><div class="big">${iconSvg}</div>`; g.el.appendChild(el);
    const icon = Array.from(g.ui.hud.querySelectorAll('.pl.sp:not(.used)')).pop() as HTMLElement | undefined ?? null;
    this.rv = { t: 0, st: 0, title, el, icon, tx: 0, ty: 0 }; void el.offsetWidth; el.classList.add('on');
    g.ui.warn.classList.remove('on'); g.host.vibrate(60);
    g.snd('lose', () => g.host.audio.tone('sawtooth', 300, 110, 0.35, 0.1), { vol: 0.5, rate: 1.3 });
  }
  /** runs on real time while the game stands still. Returns true when it is time to put him back */
  reviveStep(dt: number): boolean {
    const v = this.rv, g = this.g; if (!v) return false; v.t += dt;
    const r = g.el.getBoundingClientRect();
    if (v.st === 0 && v.t > 0.6) {   // the spare lights up
      v.st = 1; const ic = v.icon;
      if (ic) { const a = ic.getBoundingClientRect(); v.tx = a.left - r.left + a.width / 2; v.ty = a.top - r.top + a.height / 2; ic.classList.remove('in'); ic.classList.add('hid'); } else { v.tx = 60; v.ty = 70; }
      const big = v.el.querySelector('.big') as HTMLElement; big.style.left = `${v.tx}px`; big.style.top = `${v.ty}px`; void big.offsetWidth; v.el.classList.add('s1');
      const ry = v.el.querySelector('.ry') as HTMLElement; ry.style.left = `${v.tx}px`; ry.style.top = `${v.ty}px`; ry.classList.add('go');
      g.snd('power_ready', () => g.host.audio.magic(), { vol: 0.9 }); for (let i = 0; i < 4; i++) g.host.audio.tone('triangle', 660 + i * 220, 660 + i * 220, 0.1, 0.1, i * 0.08); g.host.vibrate(40);
    }
    if (v.st === 1 && v.t > 1.15) {   // the beam goes from it to where he comes back on
      v.st = 2; const p = g.scr(new THREE.Vector3(0, 0.5, this.GZ)), px = p.x - r.left, py = p.y - r.top, b = v.el.querySelector('.beam') as HTMLElement, len = Math.hypot(px - v.tx, py - v.ty);
      b.style.left = `${v.tx}px`; b.style.top = `${v.ty}px`; b.style.width = `${len}px`; b.style.setProperty('--a', `${Math.atan2(py - v.ty, px - v.tx)}rad`); b.classList.add('go');
      const ring = v.el.querySelector('.ring') as HTMLElement; ring.style.left = `${px}px`; ring.style.top = `${py}px`; setTimeout(() => ring.classList.add('go'), 230);
      g.snd('power_go', () => g.host.audio.tone('sine', 520, 1560, 0.35, 0.16), { vol: 0.9, rate: 1.3 }); g.host.vibrate(70);
    }
    if (v.st === 2 && v.t > 1.45) {   // THWACK: back on the glass, and the spare in the bar is spent
      v.st = 3; this.used++; v.el.classList.remove('on'); v.el.classList.add('s3'); g.ui.flash.classList.remove('on'); void g.ui.flash.offsetWidth; g.ui.flash.classList.add('on');
      g.shake = 0.7; g.camPunch = 2.2; g.host.vibrate(110); g.sx.play('slam', { vol: 0.7 }); g.host.audio.thonk?.(); g.snd('spare', () => g.host.audio.magic());
      g.fx.pickup(0, 0.5, 0xfff3a8); g.fx.twinkles(0, 0.5, 14, 0xfff3a8);
      const el = v.el; setTimeout(() => el.remove(), 700); this.rv = null;
      setTimeout(() => { if (g.active && !g.result) { g.banner('SPARE PLUNGER', 'SAVED YOU!', 1.5); g.say(this.used === 1 ? 'That was the good one.' : pick(['That was the spare spare.', 'Don’t tell your mother.', 'One left in the garage. Maybe.']), 2); } }, 380);
      return true;
    }
    return false;
  }
  /** the spent ones stay in the bar, hollow, so you know you had it and it is gone */
  usedHtml(icon: string) { return Array.from({ length: Math.min(3, this.used) }, () => `<span class="pl sp used">${icon}</span>`).join(''); }
}
function svgWrap(k: string) { return `<svg viewBox="0 0 48 48">${HAZ_SVG[k] ?? ''}</svg>`; }
