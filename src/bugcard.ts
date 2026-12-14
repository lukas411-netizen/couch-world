// THE BUG CLOSE-UP (Luke 2026-12-13): "in the owner's manual under the bugs, press on a bug you've discovered and it has a
// description and you can swipe it to turn it. Maybe turn the glow belly on or off. Something cool."
// Tap a found bug on the BUGS page: its card comes up over the manual with the REAL 3D bug (the same model, eyes and goo skin
// as on the glass) on a little stand. Swipe the bug = it spins (with a bit of throw). Tap the bug = POKE: he squashes, goes
// dizzy, says something. His eyes follow your finger. The GLOW switch turns the lights down and his goo belly lights up and
// beats like a heart; off, the lights come up and the belly goes dark. Dad's marker notes say who he is.
// Swipes on the card never reach the manual (its own layer, stops every touch), so page swipes and bug spins don't fight.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { heart } from './bugfx';
import { driveEyes, type EyeState } from './bugeyes';

/** Dad's notes on each one: [what he is, the line]. Who they are, never where they live (the stops decide that) */
export const NOTES: Record<string, [string, string]> = {
  grub: ['HAPPY GOOF', 'Smiles at everything. Even the plunger. Especially the plunger.'],
  moth: ['THE DREAMER', 'Drifts off toward any light. Lost her to the dome light twice.'],
  fuzz: ['THE GRUMP', 'Hasn’t smiled since 1987. Neither have I. We get each other.'],
  beetle: ['GOOFBALL', 'One eye bigger than the other. Goes cross-eyed for the kids. Works every time.'],
  puff: ['HOLDS HER BREATH', 'Squish her in a crowd and everybody goes. Pam brings friends.'],
  spike: ['LITTLE PUNK', 'Squish his buddy and he comes for you. Loyal. Loud. Pointy.'],
  bean: ['HALF ASLEEP', 'Nods off in the middle of a sentence. I respect Walt.'],
  tick: ['NERVOUS WRECK', 'Can’t sit still. Can’t look at one thing. Easy on the coffee, Gord.'],
  skeeter: ['ALWAYS HUNGRY', 'Says he only wants a little. It’s never a little, Dwayne.'],
  firefly: ['TOO COOL', 'Glows. Knows it. Won’t shut up about it.'],
  stink: ['THE STINK-EYE', 'Gives everybody the stink-eye. Also just stinks. Two for one.'],
  dot: ['SWEETHEART', 'Big blue eyes. Seven spots. The kids want to keep her. No.'],
  fly3: ['EYES EVERYWHERE', 'Each eye looks a different way. Sees everything. Learns nothing.'],
  aphid: ['THE WORRIER', 'Worries about everything. Right now it’s you.'],
  honey: ['FULL OF HONEY', 'Sweetest bug on the road. Won’t share. Not even a little.'],
  maggot: ['DOPEY', 'Kyle has no legs. Kyle has no plan. Kyle is doing great.'],
  june: ['SUNNY', 'Shows up in June. And July. It’s December, June.'],
  cricket: ['THE COWBOY', 'Squints like he’s seen things. He’s seen a cooler. Once.'],
  roach: ['SLEAZY', 'Lazy eye. Rolls the other one at me. Will outlive us all.'],
  batbug: ['NIGHT OWL', 'Red eyes. Doesn’t do mornings. Honestly, same.'],
  angler: ['CREEPY', 'Has her own little lamp. Wants you to come closer. Don’t.'],
  pillbug: ['SHY GUY', 'Won’t look at you. Rolls up in a ball when life gets hard. Teach me, Phil.'],
  molecricket: ['GRUMPY MINER', 'Digs. Doesn’t know why. Just digs. Like me in the garage.'],
  porc: ['FIERCE', 'Plunge him before he fires. Quills don’t come out of flannel.'],
  thorn: ['SMUG', 'Looks like a thorn. Acts like a thorn. Thinks he’s cool. He’s a thorn.'],
  jack: ['MANIC', 'Brought a jackhammer to a windshield. Three drills and we’re walking.'],
  zap: ['CRACKLING', 'Full of zap. Catch him and the zap is yours. Good luck catching him.'],
  storm: ['WILD', 'Drops in on a string. Blue ring means web. Get out of the ring.'],
  hopper: ['THE WORRIER', 'Born with that thing on his head. Don’t mention it. He knows.'],
  stalk: ['EYES ON POLES', 'Each eye goes its own way. He can see in the glovebox.'],
  devil: ['UP TO SOMETHING', 'Horns. That grin. Calls me pal. I’m not his pal.'],
  peanut: ['DEADPAN', 'Head like a peanut. Allergic to himself. Doesn’t want to talk about it.'],
  herc: ['THE BIG LUG', 'Strongest bug on the road. Still can’t open a pickle jar.'],
  rosy: ['SWEETIE', 'Pink and fluffy. Bats her eyes at me. It’s working.'],
  leaf: ['LAID BACK', 'Looks like a leaf. Thinks we can’t see him. We see you, Cliff.'],
};
/** what they say when you poke them */
const OW = ['Hey!', 'Rude.', 'Do you mind?', 'Again?!', 'Ow.', 'Ticklish!', 'That’s my belly.', 'Easy, pal.', 'I bruise.', 'Hee hee!'];

export const BUGCARD_CSS = `
#rd .bcd { position:absolute; inset:0; z-index:3; display:none; background:rgba(10,16,34,.5); touch-action:none; }
#rd .bcd.on { display:block; animation:htoIn .2s ease-out; }
#rd .bcd .cd { position:absolute; left:50%; top:calc(58px + env(safe-area-inset-top)); bottom:calc(min(46vw,196px) + env(safe-area-inset-bottom)); width:min(94vw,390px); margin-left:calc(min(94vw,390px) / -2); max-height:760px;
  display:flex; flex-direction:column; padding:12px 12px 14px; box-sizing:border-box; border-radius:10px; color:#2a241b; background:linear-gradient(180deg,#f8f1dc,#efe5c8);
  box-shadow:0 2px 0 #d8cba6, 0 4px 0 #e9dfc1, 0 18px 34px rgba(0,0,0,.55); animation:bcdIn .45s cubic-bezier(.3,1.4,.5,1); }
@keyframes bcdIn { 0% { transform:translateY(40vh) rotate(5deg) scale(.8); } 100% { transform:none; } }
#rd .bcd .hd { display:flex; align-items:center; gap:6px; }
#rd .bcd .hd b { all:unset; flex:0 0 44px; height:44px; border-radius:12px; background:#e6d9b6; font:400 26px/44px var(--slab); text-align:center; color:#2a241b; cursor:pointer; }
#rd .bcd .hd b.off { opacity:.25; pointer-events:none; }
#rd .bcd .hd div { flex:1; text-align:center; min-width:0; }
#rd .bcd h3 { margin:0; font:400 min(24px,6.2vw)/1.05 var(--slab); color:#c8352f; letter-spacing:.02em; }
#rd .bcd .pen { margin-top:2px; font:400 min(24px,6.2vw)/1 'Permanent Marker',cursive; color:#2f55b0; transform:rotate(-4deg); }
#rd .bcd .tg { margin-top:4px; font:900 12px/1 'Nunito',sans-serif; letter-spacing:.18em; color:#7a6a5a; }
#rd .bcd .x { all:unset; position:absolute; right:-8px; top:-14px; width:44px; height:44px; border-radius:50%; background:#c8352f; color:#fff; font:900 22px/44px 'Nunito',sans-serif; text-align:center; box-shadow:0 3px 0 #7a1d18; cursor:pointer; }
/* the stand: a little lit box. Lights up = sky blue; GLOW on = the lights go down and the belly does the lighting */
#rd .bcd .st { position:relative; flex:1; min-height:200px; margin:10px 0 0; border-radius:14px; overflow:hidden; touch-action:none; cursor:grab;
  background:radial-gradient(ellipse 70% 55% at 50% 42%, #e9f4ff, #9cc9ee 70%, #6aa3d6); box-shadow:inset 0 0 0 3px rgba(42,36,27,.12), inset 0 -30px 40px rgba(0,0,0,.08); transition:background .5s; }
#rd .bcd .st::before { content:''; position:absolute; inset:0; background:radial-gradient(ellipse 60% 50% at 50% 45%, #1d2a4e, #0a0f22 75%); opacity:0; transition:opacity .5s; }
#rd .bcd.glow .st::before { opacity:1; }
#rd .bcd .st::after { content:''; position:absolute; left:22%; right:22%; bottom:9%; height:9%; border-radius:50%; background:radial-gradient(closest-side, rgba(10,14,30,.35), transparent); }
#rd .bcd .st canvas { position:absolute; inset:0; width:100%; height:100%; display:block; }
#rd .bcd .st .bsay { position:absolute; left:50%; top:9%; z-index:2; padding:8px 14px; border-radius:16px; background:#fffbea; color:#1d1a14; font:400 min(20px,5vw)/1 'Permanent Marker',cursive; box-shadow:0 3px 0 rgba(0,0,0,.25); white-space:nowrap; transform:translateX(-50%) scale(0); pointer-events:none; }
#rd .bcd .st .bsay.on { animation:bcdSay 1.3s cubic-bezier(.3,1.6,.5,1) forwards; }
@keyframes bcdSay { 0% { transform:translateX(-50%) scale(0); } 18% { transform:translateX(-50%) scale(1.08); } 26%,82% { transform:translateX(-50%) scale(1); opacity:1; } 100% { transform:translateX(-50%) scale(.9); opacity:0; } }
#rd .bcd .st .hn { position:absolute; left:0; right:0; bottom:10px; z-index:2; text-align:center; font:400 min(16px,4.2vw)/1 'Permanent Marker',cursive; color:#1d3a6a; opacity:.85; pointer-events:none; transition:opacity .4s; }
#rd .bcd.glow .st .hn { color:#c6d8ff; }
#rd .bcd .st .hn.gone { opacity:0; }
#rd .bcd .nt { margin:12px 4px 0; font:400 min(19px,4.9vw)/1.25 'Permanent Marker',cursive; color:#3a5ea8; transform:rotate(-1deg); }
#rd .bcd .ft { display:flex; align-items:center; gap:10px; margin:12px 2px 0; }
#rd .bcd .sw { all:unset; display:flex; align-items:center; gap:10px; padding:6px 12px 6px 6px; min-height:44px; box-sizing:border-box; border-radius:99px; background:#2a241b; color:#fffbea; font:900 14px/1 'Nunito',sans-serif; letter-spacing:.1em; cursor:pointer; }
#rd .bcd .sw i { position:relative; width:56px; height:32px; border-radius:99px; background:#5a5246; transition:background .25s; }
#rd .bcd .sw i::after { content:''; position:absolute; left:3px; top:3px; width:26px; height:26px; border-radius:50%; background:#d9d0bc; transition:transform .25s cubic-bezier(.3,1.5,.5,1), background .25s, box-shadow .25s; }
#rd .bcd .sw.on i { background:var(--goo); }
#rd .bcd .sw.on i::after { transform:translateX(24px); background:#fffbea; box-shadow:0 0 12px 3px var(--goo); }
#rd .bcd .ft .sq { flex:1; text-align:right; font:900 12px/1.3 'Nunito',sans-serif; letter-spacing:.08em; color:#7a6a5a; }
#rd .bcd .ft .sq b { display:block; font:400 22px/1 var(--slab); color:#c8352f; letter-spacing:0; }
`;
export const BUGCARD_HTML = `<div class="bcd" role="dialog" aria-label="Bug close-up"><div class="cd"><button class="x" aria-label="Close">✕</button>
<div class="hd"><b data-d="-1">‹</b><div><h3></h3><div class="pen"></div><div class="tg"></div></div><b data-d="1">›</b></div>
<div class="st"><span class="bsay"></span><span class="hn">swipe to spin · tap to poke</span></div>
<div class="nt"></div>
<div class="ft"><button class="sw on"><i></i>GLOW BELLY</button><div class="sq"></div></div></div></div>`;

/** the live bug the game hands over: its own copy of the body with its face and eyes, ready to animate */
export interface CardBug { body: THREE.Object3D; face?: { uBlink: { value: THREE.Vector3 }; uBulge: { value: number }; uJaw: { value: number }; uBeat: { value: number }; uGT: { value: number }; uGlow: { value: number } }; eyes?: EyeState; glow: number; beat: number; col: number; mats: THREE.Material[] }
export interface CardHost {
  /** the 3D bug for kind ci (null if its model isn't in yet) */
  bug(ci: number): CardBug | null;
  /** the kind's key, name, how many squished, where Dad met him */
  info(ci: number): { key: string; name: string; epic: string; sq: number; met?: string };
  poke(ci: number): void; click(): void; glow(on: boolean): void;
  toneMapping: THREE.ToneMapping;
}

export class BugCard {
  private el: HTMLElement; private st: HTMLElement; private say: HTMLElement; private hn: HTMLElement;
  private r: THREE.WebGLRenderer | null = null; private sc = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  private hemi = new THREE.HemisphereLight(0xffffff, 0x9a8f80, 1.5); private key = new THREE.DirectionalLight(0xffffff, 1.5);
  private spin = new THREE.Group(); private b: CardBug | null = null; private list: number[] = []; private at = 0; private ci = -1;
  private yaw = 0; private pitch = 0; private vy = 0; private idle = 9; private poke = 9; private t = 0; private glowOn = true; private glowK = 1;
  private raf = 0; private last = 0; private fx = 0; private fy = 0; private held = false; private lastSay = -1;
  open = false;
  constructor(root: HTMLElement, private h: CardHost) {
    this.el = root.querySelector('.bcd') as HTMLElement; this.st = this.el.querySelector('.st') as HTMLElement; this.say = this.el.querySelector('.bsay') as HTMLElement; this.hn = this.el.querySelector('.hn') as HTMLElement;
    for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchmove', 'click']) this.el.addEventListener(ev, (e) => e.stopPropagation(), { passive: ev !== 'touchmove' });
    this.el.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });   // no page bounce while spinning him on an iPhone
    this.el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t === this.el || t.closest('.x')) { this.h.click(); this.hide(); return; }
      const d = t.closest('[data-d]') as HTMLElement | null; if (d) { this.h.click(); this.go(this.at + +d.dataset.d!); return; }
      if (t.closest('.sw')) { this.setGlow(!this.glowOn); this.h.glow(this.glowOn); }
    });
    this.sc.add(this.hemi, this.key, this.spin); this.key.position.set(-3, 5, 8);
    this.cam.position.set(0, 0.15, 6.4); this.cam.lookAt(0, 0, 0);
    // the bug: drag = spin (with a throw), a quick tap = poke, the eyes follow the finger the whole time
    let sx = 0, px = 0, py = 0, t0 = 0, moved = false, lt = 0;
    const loc = (e: PointerEvent) => { const rc = this.st.getBoundingClientRect(); this.fx = ((e.clientX - rc.left) / rc.width) * 2 - 1; this.fy = -(((e.clientY - rc.top) / rc.height) * 2 - 1); };
    this.st.addEventListener('pointerdown', (e) => { this.held = true; moved = false; sx = px = e.clientX; py = e.clientY; t0 = lt = performance.now(); this.vy = 0; loc(e); try { this.st.setPointerCapture(e.pointerId); } catch { /* fine */ } });
    this.st.addEventListener('pointermove', (e) => {
      loc(e); if (!this.held) return;
      const dx = e.clientX - px, dy = e.clientY - py, now = performance.now(), dtm = Math.max(1, now - lt); px = e.clientX; py = e.clientY; lt = now;
      if (Math.abs(e.clientX - sx) > 7) moved = true; if (!moved) return;
      this.yaw += dx * 0.013; this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.006, -0.45, 0.45); this.vy = dx * 0.013 / (dtm / 1000) * 0.9; this.idle = 0; this.hn.classList.add('gone');
    });
    const up = () => { if (!this.held) return; this.held = false; if (!moved && performance.now() - t0 < 400) this.doPoke(); if (performance.now() - lt > 80) this.vy = 0; };
    this.st.addEventListener('pointerup', up); this.st.addEventListener('pointercancel', up);
    this.st.addEventListener('pointerleave', () => { if (!this.held) { this.fx = 0; this.fy = 0; } });
  }
  /** open on bug ci; the arrows step through the ones in list */
  show(ci: number, list: number[]) {
    if (!this.ensure()) return false;
    this.list = list; this.open = true; this.setGlow(this.glowOn); this.el.classList.remove('on'); void this.el.offsetWidth; this.el.classList.add('on');
    this.go(Math.max(0, list.indexOf(ci))); this.last = performance.now(); cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(this.frame);
    return true;
  }
  hide() { if (!this.open) return; this.open = false; this.el.classList.remove('on'); cancelAnimationFrame(this.raf); this.drop(); }
  private ensure() {
    if (this.r) return true;
    try {
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); r.setClearColor(0x000000, 0); r.toneMapping = this.h.toneMapping; r.toneMappingExposure = 1;
      const pm = new THREE.PMREMGenerator(r); this.sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); this.sc.environmentIntensity = 0.5;
      this.st.prepend(r.domElement); this.r = r; return true;
    } catch { return false; }   // no 3D to spare: the manual stays as it is
  }
  private drop() { if (!this.b) return; this.spin.remove(this.b.body); for (const m of this.b.mats) m.dispose(); this.b = null; }
  private go(i: number) {
    const n = this.list.length; if (!n) return; i = Math.max(0, Math.min(n - 1, i)); this.at = i; const ci = this.list[i];
    (this.el.querySelector('[data-d="-1"]') as HTMLElement).classList.toggle('off', i === 0); (this.el.querySelector('[data-d="1"]') as HTMLElement).classList.toggle('off', i === n - 1);
    if (ci === this.ci && this.b) return; this.ci = ci; this.drop();
    const inf = this.h.info(ci), nt = NOTES[inf.key] ?? ['', ''];
    (this.el.querySelector('h3') as HTMLElement).textContent = (inf.epic || inf.name).toUpperCase(); (this.el.querySelector('.pen') as HTMLElement).textContent = inf.epic ? `(${inf.name}.)` : ''; (this.el.querySelector('.tg') as HTMLElement).textContent = nt[0];
    (this.el.querySelector('.nt') as HTMLElement).textContent = nt[1];
    (this.el.querySelector('.sq') as HTMLElement).innerHTML = inf.sq > 0 ? `SQUISHED<b>${inf.sq}</b>` : inf.met ? `MET AT<b style="font-size:16px">${inf.met}</b>` : '';
    const b = this.h.bug(ci); this.b = b;
    if (b) { b.body.position.set(0, 0, 0); b.body.rotation.set(0, 0, 0); b.body.scale.setScalar(1); this.spin.add(b.body); (this.el.querySelector('.cd') as HTMLElement).style.setProperty('--goo', '#' + new THREE.Color(b.col).getHexString()); }
    this.yaw = -0.5; this.vy = 4.5; this.pitch = 0; this.idle = 0; this.poke = 9;   // comes in with a little twirl
    this.hn.classList.remove('gone');
  }
  private setGlow(on: boolean) { this.glowOn = on; this.el.classList.toggle('glow', on); (this.el.querySelector('.sw') as HTMLElement).classList.toggle('on', on); }
  private doPoke() {
    this.poke = 0; this.h.poke(this.ci); this.hn.classList.add('gone');
    let j = Math.floor(Math.random() * OW.length); if (j === this.lastSay) j = (j + 1) % OW.length; this.lastSay = j;
    this.say.textContent = OW[j]; this.say.classList.remove('on'); void this.say.offsetWidth; this.say.classList.add('on');
  }
  private frame = (now: number) => {
    if (!this.open || this.stepped) return; this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.step(dt);
  };
  /** tests: run the card by hand, dt at a time (the screenshot tools can't keep up in real time) */
  stepped = false;
  step(dt: number) {
    this.t += dt; this.poke += dt;
    const r = this.r!, w = this.st.clientWidth, hh = this.st.clientHeight; if (!w || !hh) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (r.domElement.width !== Math.round(w * dpr) || r.domElement.height !== Math.round(hh * dpr)) { r.setPixelRatio(dpr); r.setSize(w, hh, false); this.cam.aspect = w / hh; this.cam.updateProjectionMatrix(); }
    // fit the bug: his whole height in a tall box, his width in a wide one
    { const tn = Math.tan(THREE.MathUtils.degToRad(15)); this.cam.position.z = Math.max(1.12 / tn, 1.2 / (tn * this.cam.aspect)); }
    // the spin: thrown, slows down, and after a while he turns back to face you
    if (!this.held) { this.yaw += this.vy * dt; this.vy *= Math.exp(-dt * 2.2); if (Math.abs(this.vy) < 0.15) { this.idle += dt; if (this.idle > 1.8) { const tw = Math.round(this.yaw / (Math.PI * 2)) * Math.PI * 2; this.yaw += (tw + Math.sin(this.t * 0.7) * 0.25 - this.yaw) * Math.min(1, dt * 1.6); this.pitch *= Math.exp(-dt * 2); } } }
    // the poke: squash flat, spring back wobbling
    const p = this.poke, sq = p < 1.2 ? Math.exp(-p * 4) * Math.cos(p * 18) : 0, br = 1 + 0.03 * Math.sin(this.t * 3.1);
    this.spin.rotation.set(this.pitch + (p < 0.8 ? Math.sin(p * 30) * 0.08 * (1 - p / 0.8) : 0), this.yaw, p < 1.2 ? Math.sin(p * 22) * 0.12 * Math.exp(-p * 3) : 0);
    this.spin.scale.set((1 + 0.32 * sq) * br, (1 - 0.32 * sq) / br, 1 + 0.2 * sq); this.spin.position.y = 0.05 * Math.sin(this.t * 1.6);
    // the glow belly: fades in and out, beats like a heart while it's on
    this.glowK += ((this.glowOn ? 1 : 0) - this.glowK) * Math.min(1, dt * 5);
    const k = this.glowK; this.hemi.intensity = 1.5 - 0.95 * k; this.key.intensity = 1.5 - 0.9 * k; this.sc.environmentIntensity = 0.5 - 0.3 * k;
    const b = this.b;
    if (b?.face) {
      const f = b.face, hb = heart(this.t * b.beat * 0.9 + 0.2), pk = p < 1 ? 1 - p : 0;
      f.uBeat.value = (0.25 + 1.1 * hb) * k + pk * 2; f.uGlow.value = b.glow * (1.7 + 0.8 * hb) * k + pk * 1.5 * k; f.uGT.value += dt * (1 + k);
      f.uJaw.value += ((p < 0.9 ? 0.95 : 0.12 + 0.1 * Math.sin(this.t * 3.1)) - f.uJaw.value) * Math.min(1, dt * 18);
      f.uBulge.value += ((p < 0.6 ? 1.3 : this.held ? 0.5 : 0.05) - f.uBulge.value) * Math.min(1, dt * 12);
      if (!b.eyes) f.uBlink.value.setScalar(p < 0.5 ? 0 : Math.max(0, Math.sin(this.t * 2.6) > 0.985 ? 1 : 0));
    }
    if (b?.eyes) {
      // the eyes look at the finger (the box is about 3 bug-units each way); the poke knocks them silly for a second
      const yw = this.yaw - Math.round(this.yaw / (Math.PI * 2)) * Math.PI * 2, front = Math.abs(yw) < 1.2;
      driveEyes(b.body, b.eyes, { dt, flying: false, dizzy: p > 0.15 && p < 1.6 ? 1 - Math.max(0, (p - 1) / 0.6) : 0, cup: this.held && !front, near: this.held, dx: front ? this.fx * 3.2 - yw * 2 : 0, dy: front ? this.fy * 3.2 : 0, dv: 0 });
    }
    const hit = b?.body.getObjectByName('hit'), calm = b?.body.getObjectByName('calm'); if (hit && calm && !b?.eyes) { hit.visible = p < 0.9; calm.visible = !hit.visible; }
    r.render(this.sc, this.cam);
  }
}
