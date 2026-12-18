// The effects on the glass (effects pass, 2026-12-12): one pool of particles drawn in two draw calls (soft and glowing),
// no meshes or materials made per particle. Soft lit look like the bugs: every sprite is a shade + a white highlight,
// tinted per particle, never an outline.
import * as THREE from 'three';

/** atlas cells (4 x 2): R = body shade (times the tint), G = white highlight, A = coverage */
export const C = { DROP: 0, GLOW: 1, SPARK: 2, ICE: 3, RING: 4, MIST: 5, STREAK: 6, CHIP: 7 } as const;

function atlas() {
  const S = 128, cv = document.createElement('canvas'); cv.width = S * 4; cv.height = S * 2;
  const g = cv.getContext('2d')!; g.clearRect(0, 0, cv.width, cv.height);
  // each cell is drawn three times into channels: shade (R), highlight (G), coverage (A). Built from three greyscale passes
  const pass = (draw: (g: CanvasRenderingContext2D, cell: number) => void) => {
    const c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const q = c.getContext('2d')!;
    for (let i = 0; i < 8; i++) { q.save(); q.translate((i % 4) * S, Math.floor(i / 4) * S); q.beginPath(); q.rect(0, 0, S, S); q.clip(); draw(q, i); q.restore(); }
    return q.getImageData(0, 0, c.width, c.height).data;
  };
  const rad = (q: CanvasRenderingContext2D, x: number, y: number, r0: number, r1: number, stops: [number, string][]) => { const gr = q.createRadialGradient(x, y, r0, x, y, r1); for (const [o, c] of stops) gr.addColorStop(o, c); q.fillStyle = gr; q.fillRect(0, 0, S, S); };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const shard = (q: CanvasRenderingContext2D) => { q.beginPath(); q.moveTo(64, 12); q.lineTo(104, 46); q.lineTo(94, 98); q.lineTo(46, 114); q.lineTo(20, 70); q.lineTo(34, 30); q.closePath(); };
  const cover = pass((q, i) => {
    q.fillStyle = '#fff';
    if (i === C.DROP) { q.beginPath(); q.arc(64, 64, 56, 0, 7); q.fill(); }
    else if (i === C.GLOW) rad(q, 64, 64, 0, 62, [[0, '#fff'], [0.35, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]);
    else if (i === C.SPARK) { rad(q, 64, 64, 0, 40, [[0, '#fff'], [0.4, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]); for (const [w, l] of [[7, 62], [4, 40]] as [number, number][]) for (let k = 0; k < 4; k++) { q.save(); q.translate(64, 64); q.rotate(k * Math.PI / 2 + (l < 50 ? Math.PI / 4 : 0)); const gr = q.createLinearGradient(0, 0, l, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.beginPath(); q.moveTo(0, -w); q.lineTo(l, 0); q.lineTo(0, w); q.fill(); q.restore(); } }
    else if (i === C.ICE) { shard(q); q.fill(); }
    else if (i === C.RING) { q.lineWidth = 10; for (let k = 0; k < 6; k++) { q.strokeStyle = `rgba(255,255,255,${0.16 + k * 0.14})`; q.lineWidth = 16 - k * 2.4; q.beginPath(); q.arc(64, 64, 52, 0, 7); q.stroke(); } }
    else if (i === C.MIST) { for (let k = 0; k < 9; k++) { const a = rnd() * 6.28, d = rnd() * 22, r = 26 + rnd() * 18; const gr = q.createRadialGradient(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 0, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r); gr.addColorStop(0, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, S, S); } }
    else if (i === C.STREAK) { const gr = q.createLinearGradient(0, 64, 128, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.75, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); q.fillStyle = gr; q.beginPath(); q.ellipse(64, 64, 62, 9, 0, 0, 7); q.fill(); }
    else if (i === C.CHIP) { q.beginPath(); q.ellipse(64, 64, 58, 34, 0, 0, 7); q.fill(); }
  });
  const shade = pass((q, i) => {
    q.fillStyle = '#fff'; q.fillRect(0, 0, S, S);
    if (i === C.DROP) rad(q, 50, 46, 4, 66, [[0, '#fff'], [0.55, '#e6e6e6'], [0.85, '#9a9a9a'], [1, '#7a7a7a']]);
    else if (i === C.ICE) { const gr = q.createLinearGradient(20, 10, 100, 120); gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, '#cfd8e0'); gr.addColorStop(1, '#8ea2b4'); q.fillStyle = gr; q.fillRect(0, 0, S, S); }
    else if (i === C.CHIP) { const gr = q.createLinearGradient(0, 30, 0, 100); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#9c9c9c'); q.fillStyle = gr; q.fillRect(0, 0, S, S); }
  });
  const hi = pass((q, i) => {
    q.fillStyle = '#000'; q.fillRect(0, 0, S, S);
    if (i === C.DROP) { q.fillStyle = 'rgba(255,255,255,.95)'; q.beginPath(); q.ellipse(44, 40, 16, 10, -0.7, 0, 7); q.fill(); q.fillStyle = 'rgba(255,255,255,.45)'; q.beginPath(); q.arc(84, 88, 6, 0, 7); q.fill(); }
    else if (i === C.GLOW) rad(q, 64, 64, 0, 26, [[0, 'rgba(255,255,255,.8)'], [1, 'rgba(255,255,255,0)']]);
    else if (i === C.SPARK) rad(q, 64, 64, 0, 18, [[0, '#fff'], [1, 'rgba(255,255,255,0)']]);
    else if (i === C.ICE) { q.fillStyle = 'rgba(255,255,255,.9)'; q.beginPath(); q.moveTo(60, 20); q.lineTo(92, 46); q.lineTo(70, 50); q.closePath(); q.fill(); q.strokeStyle = 'rgba(255,255,255,.6)'; q.lineWidth = 3; shard(q); q.stroke(); }
    else if (i === C.STREAK) { q.fillStyle = 'rgba(255,255,255,.5)'; q.beginPath(); q.ellipse(100, 62, 26, 3, 0, 0, 7); q.fill(); }
    else if (i === C.CHIP) { q.fillStyle = 'rgba(255,255,255,.35)'; q.beginPath(); q.ellipse(54, 50, 30, 10, 0, 0, 7); q.fill(); }
  });
  const im = g.createImageData(cv.width, cv.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) { d[i] = shade[i]; d[i + 1] = hi[i]; d[i + 2] = 0; d[i + 3] = cover[i + 3]; }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.premultiplyAlpha = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t;
}

const VS = `
attribute vec4 iCol; attribute float iCell;
varying vec2 vUv; varying vec4 vCol;
void main() {
  vUv = (uv + vec2(mod(iCell, 4.0), 1.0 - floor(iCell / 4.0))) * vec2(0.25, 0.5);
  vCol = iCol;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}`;
const FS = `
uniform sampler2D map; uniform float add;
varying vec2 vUv; varying vec4 vCol;
void main() {
  vec4 t = texture2D(map, vUv);
  vec3 c = vCol.rgb * t.r + t.g;
  float a = t.a * vCol.a;
  if (a < 0.004) discard;
  gl_FragColor = add > 0.5 ? vec4(c * a, 1.0) : vec4(c, a);
}`;

/** one particle. Flags: stick = lands on the glass after `land` s and runs down like a drip; spin; stretch = longer the faster it goes */
const OLD_DROPS = typeof location !== 'undefined' && /[?&]oldsplat\b/.test(location.search);
interface P { on: boolean; x: number; y: number; z: number; vx: number; vy: number; g: number; drag: number; age: number; life: number; s0: number; s1: number; ar: number; rot: number; vr: number; st: number; r: number; gC: number; b: number; a0: number; fadeIn: number; cell: number; add: boolean; land: number; stuck: boolean; rr: number; gg: number; bb: number; r2: number; g2: number; b2: number; flip: number }

export class Fx {
  readonly norm: THREE.InstancedMesh; readonly add: THREE.InstancedMesh;
  private ps: P[] = []; private free: number[] = [];
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private v = new THREE.Vector3(); private s = new THREE.Vector3(); private zAx = new THREE.Vector3(0, 0, 1);
  private colN: THREE.InstancedBufferAttribute; private colA: THREE.InstancedBufferAttribute; private celN: THREE.InstancedBufferAttribute; private celA: THREE.InstancedBufferAttribute;
  /** where the glass is (stuck drops sit just on it) */
  constructor(parent: THREE.Object3D, private gz: number, readonly max = 700) {
    const tex = atlas(), geo = () => new THREE.PlaneGeometry(1, 1);
    const mat = (add: boolean) => new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, add: { value: add ? 1 : 0 } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, depthTest: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false });
    const mk = (add: boolean) => { const g = geo(); const im = new THREE.InstancedMesh(g, mat(add), max); im.frustumCulled = false; im.count = 0; im.renderOrder = add ? 9 : 8; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(im); return im; };
    this.norm = mk(false); this.add = mk(true);
    const attr = (im: THREE.InstancedMesh, n: string, k: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k); a.setUsage(THREE.DynamicDrawUsage); im.geometry.setAttribute(n, a); return a; };
    this.colN = attr(this.norm, 'iCol', 4); this.colA = attr(this.add, 'iCol', 4); this.celN = attr(this.norm, 'iCell', 1); this.celA = attr(this.add, 'iCell', 1);
  }
  get live() { return this.ps.length - this.free.length; }
  clear() { this.ps = []; this.free = []; this.norm.count = 0; this.add.count = 0; }
  /** start one particle. col/col2 = colour at birth and at death */
  spawn(o: Partial<P> & { x: number; y: number; col?: number; col2?: number }) {
    if (this.live >= this.max * 2 - 4) return null;
    const c = new THREE.Color(o.col ?? 0xffffff), c2 = new THREE.Color(o.col2 ?? o.col ?? 0xffffff);
    const p: P = { on: true, x: o.x, y: o.y, z: o.z ?? this.gz + 0.4, vx: o.vx ?? 0, vy: o.vy ?? 0, g: o.g ?? 0, drag: o.drag ?? 0, age: o.age ?? 0, life: o.life ?? 0.5, s0: o.s0 ?? 0.2, s1: o.s1 ?? o.s0 ?? 0.2, ar: o.ar ?? 1, rot: o.rot ?? Math.random() * 6.28, vr: o.vr ?? 0, st: o.st ?? 0, r: 0, gC: 0, b: 0, a0: o.a0 ?? 1, fadeIn: o.fadeIn ?? 0, cell: o.cell ?? C.DROP, add: o.add ?? false, land: o.land ?? -1, stuck: false, rr: c.r, gg: c.g, bb: c.b, r2: c2.r, g2: c2.g, b2: c2.b, flip: o.flip ?? 0 };
    const i = this.free.pop(); if (i !== undefined) this.ps[i] = p; else this.ps.push(p);
    return p;
  }
  step(dt: number) {
    let nN = 0, nA = 0;
    for (let i = 0; i < this.ps.length; i++) {
      const p = this.ps[i]; if (!p.on) continue;
      p.age += dt; if (p.age >= p.life) { p.on = false; this.free.push(i); continue; }
      if (p.age < 0) continue;
      if (p.land >= 0 && !p.stuck && p.age >= p.land) {   // it hits the glass and stays, then runs
        p.stuck = true; p.z = this.gz - 0.015; p.vx *= 0.04; p.vy = -0.05 - Math.random() * 0.12; p.g = 0; p.drag = 0; p.st = 0; p.s0 = p.s1 = p.s0 * 1.25; p.rot = 0; p.vr = 0; p.age = 0; p.life = 1.4 + Math.random() * 1.6; p.land = -1; p.fadeIn = 0;
      }
      if (p.stuck) { p.vy = Math.max(-0.55, p.vy - 0.18 * dt); }
      else { p.vy -= p.g * dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const u = p.age / p.life, sz = p.s0 + (p.s1 - p.s0) * (1 - (1 - u) * (1 - u));
      let sx = sz * p.ar, sy = sz, rot = p.rot;
      if (p.st) { const sp = Math.hypot(p.vx, p.vy); rot = Math.atan2(p.vy, p.vx); sx = sz * (1 + sp * p.st); sy = sz * Math.max(0.55, 1 - sp * p.st * 0.25); }
      if (p.stuck) { const run = Math.min(1, p.age / 1.2); sx = sz * (1 - 0.3 * run); sy = sz * (1 + 1.4 * run); rot = 0; this.v.set(p.x, p.y + sy * 0.3, p.z); }
      else this.v.set(p.x, p.y, p.z);
      if (p.flip) sy *= Math.cos(p.age * p.flip);   // paper turning over
      this.q.setFromAxisAngle(this.zAx, rot); this.s.set(sx, sy, 1); this.m.compose(this.v, this.q, this.s);
      const fi = p.fadeIn > 0 ? Math.min(1, p.age / p.fadeIn) : 1, fo = p.stuck ? Math.min(1, (1 - u) / 0.4) : (1 - u) ** 1.3;
      const a = p.a0 * fi * fo, w = u;
      const im = p.add ? this.add : this.norm, n = p.add ? nA++ : nN++; if (n >= this.max) { if (p.add) nA--; else nN--; continue; }
      im.setMatrixAt(n, this.m);
      const ca = p.add ? this.colA : this.colN, ce = p.add ? this.celA : this.celN, cc = ca.array as Float32Array;
      cc[n * 4] = p.rr + (p.r2 - p.rr) * w; cc[n * 4 + 1] = p.gg + (p.g2 - p.gg) * w; cc[n * 4 + 2] = p.bb + (p.b2 - p.bb) * w; cc[n * 4 + 3] = a;
      (ce.array as Float32Array)[n] = p.cell;
    }
    // drop the dead from the end so the list stays short
    while (this.ps.length && !this.ps[this.ps.length - 1].on) { this.ps.pop(); const j = this.free.indexOf(this.ps.length); if (j >= 0) this.free.splice(j, 1); }
    this.norm.count = nN; this.add.count = nA;
    for (const [im, ca, ce] of [[this.norm, this.colN, this.celN], [this.add, this.colA, this.celA]] as [THREE.InstancedMesh, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute][]) {
      if (!im.count) continue; im.instanceMatrix.needsUpdate = true; ca.needsUpdate = true; ce.needsUpdate = true;
      ca.clearUpdateRanges(); ca.addUpdateRange(0, im.count * 4); ce.clearUpdateRanges(); ce.addUpdateRange(0, im.count); im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, im.count * 16);
    }
  }

  // ---------------------------------------------------------------- the effects themselves
  private lite(col: number, k: number) { return new THREE.Color(col).lerp(new THREE.Color(0xffffff), k).getHex(); }
  private deep(col: number, k: number) { return new THREE.Color(col).multiplyScalar(k).getHex(); }

  /** a bug plunged: hot core, a ring of its own colour, goo thrown out (some sticks to the glass and runs), a puff of mist */
  burst(x: number, y: number, col: number, big = 1) {
    const L = this.lite(col, 0.35), D = this.deep(col, 0.8);
    this.spawn({ x, y, cell: C.GLOW, add: true, col: 0xffffff, col2: L, life: 0.18, s0: 1.2 * big, s1: 2.4 * big, a0: 0.6 });
    this.spawn({ x, y, cell: C.GLOW, add: true, col: col, life: 0.4, s0: 1.8 * big, s1: 3.6 * big, a0: 0.35 });
    this.spawn({ x, y, cell: C.RING, col: this.lite(col, 0.55), life: 0.38, s0: 0.8 * big, s1: 4.4 * big, a0: 0.85 });
    this.spawn({ x, y, cell: C.RING, col: 0xffffff, life: 0.26, s0: 0.6 * big, s1: 3.0 * big, a0: 0.6, add: true });
    this.spray(x, y, col, L, big);
    for (let i = 0; i < 5; i++) { const a = Math.random() * 6.283, v = 1 + Math.random() * 2; this.spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2, cell: C.MIST, col: L, life: 0.6 + Math.random() * 0.3, s0: 0.9, s1: 2.4 * big, a0: 0.45, fadeIn: 0.05 }); }
    for (let i = 0; i < 6; i++) { const a = Math.random() * 6.283, v = 3 + Math.random() * 4; this.spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1, g: 4, drag: 3, cell: C.SPARK, add: true, col: 0xffffff, col2: L, life: 0.35 + Math.random() * 0.25, s0: 0.45, s1: 0.1, vr: 6 }); }
  }
  /** a fine spray of its goo that is gone in half a second: no beads left hanging in the air (Luke's pick C, 2026-12-14) */
  spray(x: number, y: number, col: number, lite = col, big = 1) {
    const n = Math.round(46 * big);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = 5 + Math.random() * 10 * big, r = 0.03 + Math.random() * 0.05;
      this.spawn({ x: x + Math.cos(a) * 0.3, y: y + Math.sin(a) * 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1, g: 7, drag: 4, life: 0.32 + Math.random() * 0.3, s0: r, s1: r * 0.5, st: 0.03, cell: C.DROP, col: i % 5 === 4 ? lite : col, a0: 0.9 });
    }
  }
  /** a sprite bug smacks the glass (Luke 2026-12-17): his goo jumps out round him in a quick splash, a wet ring, no pop */
  gooSplash(x: number, y: number, col: number) {
    const L = this.lite(col, 0.4);
    this.spawn({ x, y, cell: C.RING, col: L, life: 0.34, s0: 0.9, s1: 3.6, a0: 0.7 });
    this.spawn({ x, y, cell: C.GLOW, add: true, col, life: 0.3, s0: 1.4, s1: 2.6, a0: 0.3 });
    this.spray(x, y, col, L, 0.6);
    for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283, v = 1 + Math.random() * 1.5; this.spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.5, cell: C.MIST, col: L, life: 0.5, s0: 0.7, s1: 1.9, a0: 0.35, fadeIn: 0.05 }); }
  }
  /** he lands on the hood: a low puff of dust rolling out to both sides */
  puff(x: number, y: number) {
    for (let i = 0; i < 9; i++) { const d = i % 2 ? 1 : -1, v = 1.2 + Math.random() * 2.4; this.spawn({ x: x + d * 0.2, y: y - 0.05 + Math.random() * 0.15, vx: d * v, vy: 0.3 + Math.random() * 0.9, drag: 3, cell: C.MIST, col: 0xfff4e0, life: 0.55 + Math.random() * 0.35, s0: 0.45, s1: 1.5 + Math.random() * 0.7, a0: 0.5, fadeIn: 0.04 }); }
    this.spawn({ x, y, cell: C.RING, col: 0xffffff, life: 0.25, s0: 0.4, s1: 1.8, a0: 0.4 });
  }
  /** something hits the glass: a soft thump of dust and a few drops */
  thump(x: number, y: number, col: number, big = 1) {
    this.spawn({ x, y, cell: C.RING, col: 0xffffff, life: 0.3, s0: 0.5 * big, s1: 2.4 * big, a0: 0.55 });
    for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283, v = 0.5 + Math.random(); this.spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 3, cell: C.MIST, col: 0xffffff, life: 0.45, s0: 0.6 * big, s1: 1.6 * big, a0: 0.35 }); }
    this.spray(x, y, col, col, 0.25 * big);
  }
  /** hail lands: chunks of ice bounce off, a puff of white powder, a glint */
  ice(x: number, y: number, r: number) {
    const big = Math.min(2.4, r / 0.9);
    this.spawn({ x, y, cell: C.GLOW, add: true, col: 0xdff2ff, life: 0.2, s0: 1.2 * big, s1: 2.6 * big, a0: 0.8 });
    this.spawn({ x, y, cell: C.RING, col: 0xeaf6ff, life: 0.34, s0: r, s1: r * 3.2, a0: 0.8 });
    for (let i = 0; i < Math.round(12 * big); i++) { const a = Math.random() * 6.283, v = 3 + Math.random() * 6 * big, s = 0.1 + Math.random() * 0.16 * big; this.spawn({ x: x + Math.cos(a) * r * 0.3, y: y + Math.sin(a) * r * 0.3, z: this.gz + 0.3 + Math.random() * 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 3, g: 22, drag: 1, cell: C.ICE, col: 0xe4f0fa, col2: 0xc6dcee, life: 0.55 + Math.random() * 0.3, s0: s, s1: s * 0.8, vr: (Math.random() - 0.5) * 22 }); }
    for (let i = 0; i < 6; i++) { const a = Math.random() * 6.283, v = 0.6 + Math.random() * 1.4; this.spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 0.4, drag: 2, cell: C.MIST, col: 0xffffff, life: 0.7 + Math.random() * 0.4, s0: 0.6 * big, s1: 2.0 * big, a0: 0.55, fadeIn: 0.04 }); }
    for (let i = 0; i < 3; i++) this.spawn({ x: x + (Math.random() - 0.5) * r, y: y + (Math.random() - 0.5) * r, cell: C.SPARK, add: true, col: 0xffffff, life: 0.4, age: -i * 0.06, s0: 0.6, s1: 0.1, vr: 4 });
  }
  /** the power plunge: two shock rings, light, lines flying out, gold sparks everywhere */
  blast(x: number, y: number) {
    this.spawn({ x, y, cell: C.GLOW, add: true, col: 0xffd890, col2: 0xff9a20, life: 0.26, s0: 2, s1: 6, a0: 0.4 });
    this.spawn({ x, y, cell: C.RING, col: 0xfff2b0, life: 0.6, s0: 1, s1: 18, a0: 0.95 });
    this.spawn({ x, y, cell: C.RING, col: 0xffe8a0, add: true, life: 0.45, s0: 0.8, s1: 11, a0: 0.5, age: -0.07 });
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283 + Math.random() * 0.1, v = 22 + Math.random() * 16; this.spawn({ x: x + Math.cos(a) * 0.6, y: y + Math.sin(a) * 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 3.5, cell: C.STREAK, add: true, col: 0xfff6d0, col2: 0xffb020, life: 0.42, s0: 0.22, st: 0.12, a0: 0.9 }); }
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, v = 5 + Math.random() * 10; this.spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 2, g: 6, drag: 2, cell: C.SPARK, add: true, col: 0xffffff, col2: 0xffc93c, life: 0.6 + Math.random() * 0.5, s0: 0.5 + Math.random() * 0.3, s1: 0.08, vr: 8 }); }
    for (let i = 0; i < 8; i++) { const a = Math.random() * 6.283, v = 2 + Math.random() * 3; this.spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.5, cell: C.MIST, col: 0xfff4d6, life: 0.8, s0: 1.5, s1: 4, a0: 0.4 }); }
  }
  /** a jagged lightning bolt from (x0, y0) to (x1, y1): a wide blue glow round a white-hot core, flickered twice, with a fork or two */
  bolt(x0: number, y0: number, x1: number, y1: number, col = 0x6fe6ff, w = 1, segs = 9, fork = 2) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 0.01, nx = -dy / len, ny = dx / len;
    for (let pass = 0; pass < 2; pass++) {
      let px = x0, py = y0; const pts: [number, number][] = [[x0, y0]];
      for (let i = 1; i <= segs; i++) {
        const u = i / segs, j = i === segs ? 0 : (Math.random() - 0.5) * Math.min(1.6, len * 0.22) * Math.sin(Math.PI * u) * 1.6;
        const qx = x0 + dx * u + nx * j, qy = y0 + dy * u + ny * j, sl = Math.hypot(qx - px, qy - py), a = Math.atan2(qy - py, qx - px), mx = (px + qx) / 2, my = (py + qy) / 2, age = -pass * 0.05;
        this.spawn({ x: mx, y: my, cell: C.GLOW, add: true, col, col2: 0x7a6bff, life: 0.17, s0: 0.55 * w, ar: sl / (0.55 * w) * 1.35, rot: a, a0: 0.75, age });
        this.spawn({ x: mx, y: my, cell: C.GLOW, add: true, col: 0xffffff, col2: col, life: 0.13, s0: 0.16 * w, ar: sl / (0.16 * w) * 1.2, rot: a, a0: 1, age });
        pts.push([qx, qy]); px = qx; py = qy;
      }
      if (pass === 0) for (let f = 0; f < fork; f++) {   // a branch off the side
        const [fx, fy] = pts[1 + Math.floor(Math.random() * (pts.length - 2))], fa = Math.atan2(dy, dx) + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6), fl = len * (0.15 + Math.random() * 0.2);
        this.bolt(fx, fy, fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl, col, w * 0.55, 4, 0);
      }
    }
    if (fork) { this.spawn({ x: x1, y: y1, cell: C.GLOW, add: true, col: 0xffffff, col2: col, life: 0.18, s0: 1.2 * w, s1: 2.2 * w, a0: 0.8 }); this.spawn({ x: x0, y: y0, cell: C.GLOW, add: true, col, life: 0.16, s0: 0.9 * w, s1: 1.4 * w, a0: 0.6 }); }
  }
  /** little arcs crawling round something charged up */
  arcs(x: number, y: number, r: number, n = 2, col = 0x6fe6ff) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = a + (Math.random() - 0.5) * 2.2, r0 = r * (0.3 + Math.random() * 0.4), r1 = r * (0.8 + Math.random() * 0.5); this.bolt(x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(b) * r1, y + Math.sin(b) * r1, col, 0.45, 4, 0); }
    if (Math.random() < 0.5) { const a = Math.random() * 6.283, v = 2 + Math.random() * 3; this.spawn({ x: x + Math.cos(a) * r * 0.7, y: y + Math.sin(a) * r * 0.7, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1, g: 6, drag: 2, cell: C.SPARK, add: true, col: 0xffffff, col2: col, life: 0.3 + Math.random() * 0.2, s0: 0.3, s1: 0.05, vr: 9 }); }
  }
  /** zapped: the bug goes like an exploding star. A white-hot flash, long rays, a shower of sparks in its own colour, and a crackle of little pops after. No goo */
  star(x: number, y: number, col: number, big = 1) {
    const L = this.lite(col, 0.45);
    this.spawn({ x, y, cell: C.GLOW, add: true, col: 0xffffff, col2: 0xbff4ff, life: 0.22, s0: 1.6 * big, s1: 4.6 * big, a0: 0.7 });
    this.spawn({ x, y, cell: C.GLOW, add: true, col: L, col2: col, life: 0.5, s0: 2 * big, s1: 5.5 * big, a0: 0.42 });
    this.spawn({ x, y, cell: C.RING, add: true, col: 0xffffff, col2: 0x8fe8ff, life: 0.34, s0: 0.5 * big, s1: 6.5 * big, a0: 0.7 });
    this.spawn({ x, y, cell: C.RING, col: L, life: 0.55, s0: 0.6 * big, s1: 9 * big, a0: 0.7, age: -0.04 });
    const nr = Math.round(18 * big), o = Math.random() * 6.283;
    for (let i = 0; i < nr; i++) { const a = o + i / nr * 6.283, v = (i % 2 ? 13 : 22) * big + Math.random() * 4; this.spawn({ x: x + Math.cos(a) * 0.3, y: y + Math.sin(a) * 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 3.2, cell: C.STREAK, add: true, col: 0xffffff, col2: L, life: 0.65, s0: 0.24 * big, st: 0.13, a0: 0.95 }); }
    for (let i = 0; i < Math.round(42 * big); i++) { const a = Math.random() * 6.283, v = 3 + Math.random() * 12 * big; this.spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1.5, g: 5, drag: 1.5, cell: C.SPARK, add: true, col: 0xffffff, col2: i % 3 ? L : 0x8fe8ff, life: 0.8 + Math.random() * 0.8, s0: 0.38 + Math.random() * 0.38, s1: 0.04, vr: 8 }); }
    for (let i = 0; i < Math.round(14 * big); i++) {   // the crackle: little stars that go off a beat later where the sparks have flown to
      const a = Math.random() * 6.283, d = (1.2 + Math.random() * 2.6) * big, age = -(0.14 + Math.random() * 0.4), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d - 0.3;
      this.spawn({ x: px, y: py, cell: C.SPARK, add: true, col: 0xffffff, col2: L, life: 0.28, s0: 0.75, s1: 0.1, vr: 6, age });
      this.spawn({ x: px, y: py, cell: C.GLOW, add: true, col: L, life: 0.22, s0: 0.5, s1: 1.1, a0: 0.5, age });
    }
    for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283, v = 1 + Math.random() * 1.6; this.spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2, cell: C.MIST, col: L, life: 0.6, s0: 0.8, s1: 2.6 * big, a0: 0.3, add: true }); }
  }
  /** picked something up: a bright ring, sparkles that swirl up, a glow */
  pickup(x: number, y: number, col: number) {
    const L = this.lite(col, 0.4);
    this.spawn({ x, y, cell: C.GLOW, add: true, col: L, life: 0.5, s0: 1.2, s1: 3.4, a0: 0.75 });
    this.spawn({ x, y, cell: C.RING, col: L, add: true, life: 0.45, s0: 0.6, s1: 3.6, a0: 0.9 });
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, v = 3 + Math.random() * 2; this.spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 2.5, g: -2, drag: 3, cell: C.SPARK, add: true, col: 0xffffff, col2: L, life: 0.6 + Math.random() * 0.4, s0: 0.42, s1: 0.06, vr: 7, age: -Math.random() * 0.08 }); }
  }
  /** paper confetti: pieces that flutter and turn over as they fall. From a spot (up and out), or blown up from the bottom corners */
  confetti(x: number, y: number, n: number, up = 12, spread = 1, dir = 0) {
    const cols = [0xffd23c, 0xe8452f, 0x3f8fd9, 0x7cc23a, 0xff7aa8, 0xfbf8f0];
    for (let i = 0; i < n; i++) { const a = dir ? Math.PI / 2 - dir * (0.25 + Math.random() * 0.5) : Math.random() * 6.283, v = up * (0.5 + Math.random() * 0.7) * spread, s = 0.13 + Math.random() * 0.1, c = cols[i % cols.length];
      this.spawn({ x: x + (Math.random() - 0.5) * 0.4, y, z: this.gz + 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v + (dir ? 0 : 4), g: 9, drag: 2.6, cell: C.CHIP, col: c, col2: this.deep(c, 0.85), life: 2.2 + Math.random() * 1.2, s0: s, ar: 0.7, vr: (Math.random() - 0.5) * 12, flip: 6 + Math.random() * 10, age: -Math.random() * 0.12 }); }
  }
  /** sparkles and a puff for when a bug gets knocked about (replaces the outlined cartoon stars) */
  twinkles(x: number, y: number, n = 6, col = 0xffe680) {
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random(), v = 3 + Math.random() * 2.5; this.spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 2, g: 9, drag: 1.5, cell: C.SPARK, add: true, col: 0xffffff, col2: col, life: 0.55 + Math.random() * 0.2, s0: 0.55, s1: 0.12, vr: 9 }); }
  }
  /** washer fluid and water thrown off the wiper blade as it goes (one call a frame, with the blade from p along (bx, by)) */
  wiperSpray(px: number, py: number, bx: number, by: number, len: number, dir: number, dt: number) {
    const n = Math.min(7, Math.floor(dt * 200 + Math.random()));
    const nx = -by * dir, ny = bx * dir;   // the way the blade is moving
    for (let i = 0; i < n; i++) {
      const t = 0.3 + Math.random() * 0.7, x = px + bx * len * t, y = py + by * len * t, v = 3 + Math.random() * 7 * t, r = 0.11 + Math.random() * 0.12, stick = OLD_DROPS && Math.random() < 0.5;   // Luke 2026-12-15: the wiper leaves no beads stuck on the glass (?oldsplat = old)
      this.spawn({ x, y, vx: nx * v + bx * (Math.random() - 0.3) * 3, vy: ny * v + by * (Math.random() - 0.3) * 3 + 1, g: 12, drag: 2, cell: C.DROP, col: 0x8fc4ea, col2: 0x7fb4dc, a0: 0.85, life: stick ? 9 : 0.5, land: stick ? 0.08 + Math.random() * 0.15 : -1, s0: r, st: 0.05 });
    }
    if (Math.random() < dt * 40) { const t = 0.4 + Math.random() * 0.6; this.spawn({ x: px + bx * len * t, y: py + by * len * t, vx: nx * 2, vy: ny * 2, drag: 2, cell: C.MIST, col: 0xeef7ff, life: 0.55, s0: 0.8, s1: 1.8, a0: 0.45 }); }
  }
  /** washer fluid (Luke 2026-12-14): two jets squirt up the glass from the hood just before a wipe, then the drops stick and run */
  washer(xs: number[], y: number) {
    for (const x0 of xs) for (let i = 0; i < 34; i++) {
      const a = Math.PI / 2 + (x0 > 0 ? 0.08 : -0.08) + (Math.random() - 0.5) * 0.3, v = 8 + Math.random() * 11, stick = Math.random() < (OLD_DROPS ? 0.6 : 0.25), r = 0.1 + Math.random() * 0.14;
      this.spawn({ x: x0 + (Math.random() - 0.5) * 0.2, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 9, drag: 1.4, cell: C.DROP, col: 0x7fd8ff, col2: 0x5bb8f0, a0: 0.95, life: stick ? (OLD_DROPS ? 3.5 : 1.4) : 0.7, land: stick ? 0.25 + Math.random() * 0.45 : -1, s0: r, st: 0.06, age: Math.random() * 0.08 });
    }
    for (const x0 of xs) for (let i = 0; i < 4; i++) this.spawn({ x: x0, y: y + 1 + i * 1.2, vx: (x0 > 0 ? -1 : 1) * 0.6, vy: 2.5, drag: 2, cell: C.MIST, col: 0xe8f8ff, life: 0.7, s0: 0.8, s1: 2.2, a0: 0.5, age: i * 0.04 });
  }
  /** weather on the glass, every frame: rain beads that run down, and hail streaking in from the sky behind */
  weather(dt: number, gw: number, gh: number, floor: number, hail: boolean, k = 1) {
    if (Math.random() < dt * 9 * k) { const x = (Math.random() * 2 - 1) * gw, y = floor + Math.random() * (gh - floor), r = 0.04 + Math.random() * 0.08; this.spawn({ x, y, z: this.gz - 0.015, cell: C.DROP, col: 0xd8e8f6, a0: 0.55, s0: r, life: 9, land: 0, fadeIn: 0.08 }); }
    if (hail) for (let i = Math.floor(dt * 34 * k + Math.random()); i > 0; i--) { const x = (Math.random() * 2 - 1) * gw * 1.3, y = gh + Math.random() * 2; this.spawn({ x, y, z: this.gz - 6 - Math.random() * 10, vx: -6, vy: -26 - Math.random() * 8, cell: C.STREAK, col: 0xf2f8ff, a0: 0.5, life: 0.55, s0: 0.13, st: 0.09 }); }
  }
}
