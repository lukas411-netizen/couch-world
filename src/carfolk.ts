// The family in the car, seen only as their faint reflection in the bottom of the windshield (animation pass, 2026-12-12).
// Their faces came out of the bubbles (Luke), so they live in the scene instead: soft dark shapes on the glass, never more than a hint,
// so the eye stays on Dad and the bugs. Mom drives (left), the two kids lean between the front seats, Dad's seat (right) is empty.
// Mom is calm with the cracks showing: steady, a sip of coffee, a hand to her forehead when he goes. The kids are all bounce.
import * as THREE from 'three';

type Part = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
type Kid = { g: THREE.Group; head: Part; body: Part; aL: Part; aR: Part; ph: number; x: number; s: number; pop: number; popV: number };
const INK = '#141b26';

function blob(w: number, h: number, paint: (g: CanvasRenderingContext2D, W: number, H: number) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!;
  g.filter = `blur(${Math.round(Math.min(w, h) * 0.045)}px)`; g.fillStyle = INK; paint(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** a plane whose pivot is at its bottom middle (or wherever py says, 0 bottom .. 1 top) */
function part(tex: THREE.Texture, w: number, h: number, py = 0): Part {
  const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h * (0.5 - py), 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity: 1 }));
  m.renderOrder = 5.5; return m;
}
const ell = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };

export class CarFolk {
  root = new THREE.Group();
  private mom: { g: THREE.Group; head: Part; body: Part; arm: Part };
  private kids: Kid[] = [];
  private seat: Part;
  private mats: THREE.MeshBasicMaterial[] = [];
  private t = 0; private a = 0;
  private ev: Record<string, number> = {};   // reaction -> seconds since it started
  private talkWho = ''; private talkT = 9; private sipT = 6;
  lean = 0;     // 0..1: Dad is peeling off, the kids lean in to watch

  constructor() {
    const headT = blob(128, 128, (g, W, H) => { ell(g, W / 2, H * 0.52, W * 0.34, H * 0.4); });
    const momHead = blob(160, 160, (g, W, H) => { ell(g, W / 2, H * 0.55, W * 0.28, H * 0.33); ell(g, W * 0.5, H * 0.32, W * 0.3, H * 0.2); ell(g, W * 0.72, H * 0.3, W * 0.12, H * 0.12); });   // hair up in a clip
    const shT = blob(256, 160, (g, W, H) => { g.beginPath(); g.moveTo(W * 0.08, H); g.quadraticCurveTo(W * 0.1, H * 0.3, W * 0.4, H * 0.18); g.lineTo(W * 0.6, H * 0.18); g.quadraticCurveTo(W * 0.9, H * 0.3, W * 0.92, H); g.fill(); });
    const armT = blob(64, 192, (g, W, H) => { g.beginPath(); g.roundRect(W * 0.26, H * 0.12, W * 0.48, H * 0.8, W * 0.24); g.fill(); ell(g, W / 2, H * 0.13, W * 0.36, W * 0.38); });
    const cupT = blob(96, 224, (g, W, H) => { g.beginPath(); g.roundRect(W * 0.38, H * 0.25, W * 0.26, H * 0.7, W * 0.12); g.fill(); g.beginPath(); g.roundRect(W * 0.2, H * 0.04, W * 0.42, H * 0.26, W * 0.06); g.fill(); });   // forearm up, a travel mug in the hand
    const kidA = blob(128, 128, (g, W, H) => { ell(g, W / 2, H * 0.55, W * 0.3, H * 0.34); ell(g, W * 0.2, H * 0.42, W * 0.1, H * 0.14); ell(g, W * 0.8, H * 0.42, W * 0.1, H * 0.14); });   // pigtails
    const kidB = blob(128, 128, (g, W, H) => { ell(g, W / 2, H * 0.55, W * 0.3, H * 0.34); ell(g, W * 0.62, H * 0.22, W * 0.12, H * 0.1); ell(g, W * 0.86, H * 0.5, W * 0.12, H * 0.22); });   // ponytail
    const seatT = blob(160, 128, (g, W, H) => { g.beginPath(); g.roundRect(W * 0.16, H * 0.2, W * 0.68, H * 0.55, W * 0.16); g.fill(); g.fillRect(W * 0.36, H * 0.7, W * 0.08, H * 0.3); g.fillRect(W * 0.56, H * 0.7, W * 0.08, H * 0.3); });
    void headT;

    { const g = new THREE.Group(), body = part(shT, 2.6, 1.6), head = part(momHead, 1.5, 1.5, 0.12), arm = part(cupT, 0.55, 1.3, 0.05);
      head.position.y = 1.15; arm.position.set(0.75, 0.55, 0.002); g.add(body, head, arm); this.mom = { g, head, body, arm }; g.position.x = -1.7; this.root.add(g); }
    const kt = [kidA, kidB];
    for (let i = 0; i < 2; i++) {
      const g = new THREE.Group(), s = i ? 0.8 : 0.72, body = part(shT, 1.5, 0.95), head = part(kt[i], 1.0, 1.0, 0.12), aL = part(armT, 0.5, 0.95, 0.08), aR = part(armT, 0.5, 0.95, 0.08);
      head.position.y = 0.7; aL.position.set(-0.5, 0.55, -0.002); aR.position.set(0.5, 0.55, -0.002); g.add(aL, aR, body, head);
      g.scale.setScalar(s); const x = i ? 0.95 : 0.15; g.position.x = x; this.kids.push({ g, head, body, aL, aR, ph: i * 2.1, x, s, pop: 0, popV: 0 }); this.root.add(g);
    }
    this.seat = part(seatT, 1.3, 1.05); this.seat.position.set(2.2, 1.0, -0.003); this.root.add(this.seat);   // Dad's seat, empty
    this.root.traverse((o) => { const m = (o as Part).material; if (m && !this.mats.includes(m)) this.mats.push(m); });
  }
  /** cheer, gasp, wince, talk (who MOM / KIDS) */
  react(k: string, who = '') {
    this.ev[k] = 0;
    if (k === 'talk') { this.talkWho = who; this.talkT = 0; }
    if (k === 'cheer') for (const kd of this.kids) kd.popV += 5 + Math.random() * 2;
    if (k === 'gasp') for (const kd of this.kids) kd.popV += 3;
  }
  private age(k: string) { return this.ev[k] ?? 99; }
  /** gw/gh = half the glass, base = where the dash top is, on = whether they show, g = the curve's sway */
  step(dt: number, gw: number, base: number, z: number, on: boolean, g: number, alpha = 0.24) {
    this.t += dt; const T = this.t; for (const k in this.ev) this.ev[k] += dt; this.talkT += dt;
    this.a += ((on ? 1 : 0) - this.a) * Math.min(1, dt * 3); this.root.visible = this.a > 0.01;
    if (!this.root.visible) return;
    for (const m of this.mats) m.opacity = alpha * this.a;
    const sc = THREE.MathUtils.clamp(gw / 3.1, 0.75, 1.5);   // a wide screen spreads them out a little, never huge
    this.root.scale.setScalar(sc); this.root.position.set(0, base - 0.35, z);
    const bump = Math.sin(T * 9.3) * 0.02 + Math.sin(T * 5.1) * 0.015;
    const cheer = this.age('cheer'), wince = this.age('wince'), gasp = this.age('gasp');
    // MOM: steady. A slow sip now and then; when he goes, a hand to her forehead and a slow shake of the head
    { const m = this.mom; m.g.position.x = -1.7 * (gw / 3.1) / sc + g * 0.25; m.g.position.y = bump * 0.6; m.g.rotation.z = -g * 0.06;
      this.sipT -= dt; if (this.sipT < -1.6) this.sipT = 7 + Math.random() * 6;
      const sip = this.sipT < 0 ? Math.sin(Math.PI * Math.min(1, -this.sipT / 1.6)) : 0;
      const face = wince < 2.2 ? Math.sin(Math.PI * Math.min(1, wince / 2.2)) : 0;
      const up = Math.max(sip * 0.8, face);
      m.arm.visible = up > 0.04; m.arm.position.set(0.55 - up * 0.3, 0.2, 0.002); m.arm.scale.set(1, 0.3 + 0.7 * up, 1); m.arm.rotation.z = up * 0.35;
      const talk = this.talkWho === 'MOM' && this.talkT < 1.4 ? Math.abs(Math.sin(this.talkT * 11)) * 0.03 : 0;
      m.head.rotation.z = face * 0.12 * Math.sin(T * 5) + sip * 0.18 + (cheer < 1 ? 0.06 * Math.sin(cheer * 9) * (1 - cheer) : 0);
      m.head.position.y = 1.15 + talk - sip * 0.04; }
    // THE KIDS: bouncing in the back, popping up when something happens, arms up for a combo, hands over the eyes when he goes
    for (const kd of this.kids) {
      kd.popV += (-60 * kd.pop - 7 * kd.popV) * Math.min(dt, 0.05); kd.pop += kd.popV * Math.min(dt, 0.05);
      const bob = Math.abs(Math.sin(T * 3.4 + kd.ph)) * 0.09, lean = this.lean * 0.3 + (gasp < 0.8 ? 0.2 * Math.sin(Math.PI * gasp / 0.8) : 0);
      kd.g.position.set(kd.x * (gw / 3.1) / sc + g * 0.45 + Math.sin(T * 0.7 + kd.ph) * 0.06, 0.75 + bump + bob + Math.max(0, kd.pop) * 0.35 + lean, -0.001);
      kd.g.scale.setScalar(kd.s * (1 + lean * 0.25)); kd.g.rotation.z = -g * 0.15 + Math.sin(T * 1.9 + kd.ph) * 0.05;
      const talk = this.talkWho === 'KIDS' && this.talkT < 1.4 ? Math.abs(Math.sin(this.talkT * 13 + kd.ph)) * 0.06 : 0;
      kd.head.position.y = 0.7 + talk; kd.head.rotation.z = Math.sin(T * 2.6 + kd.ph) * 0.08;
      // arms: down at the sides, straight up waving on a cheer, up over the face on a wince
      const ch = cheer < 1.3 ? Math.sin(Math.PI * Math.min(1, cheer / 1.3)) : 0, wi = wince < 1.8 ? Math.sin(Math.PI * Math.min(1, wince / 1.8)) : 0;
      const w = Math.sin(T * 16 + kd.ph) * 0.35 * ch;
      kd.aL.rotation.z = ch * (0.45 + w) - wi * 0.55; kd.aR.rotation.z = -ch * (0.45 - w) + wi * 0.55; kd.aL.scale.y = kd.aR.scale.y = Math.min(1, (ch + wi) * 1.5);
      kd.aL.visible = kd.aR.visible = ch + wi > 0.05;
    }
  }
}
