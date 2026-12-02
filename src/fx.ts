import * as THREE from 'three';

// ---------- particles: one instanced mesh, a few hundred bits ----------
interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; size: number; grow: number; g: number; }

export class Particles {
  mesh: THREE.InstancedMesh;
  ps: P[] = [];
  max = 400;
  private m4 = new THREE.Matrix4();
  private col = new THREE.Color();
  private q = new THREE.Quaternion();
  private v = new THREE.Vector3();
  private s = new THREE.Vector3();
  constructor() {
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0, emissive: 0x222222 });
    this.mesh = new THREE.InstancedMesh(geo, mat, this.max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    for (let i = 0; i < this.max; i++) this.mesh.setColorAt(i, this.col.set(0xffffff));
  }
  emit(x: number, y: number, z: number, n: number, opt: { color: number | number[]; speed?: number; up?: number; size?: number; life?: number; grow?: number; g?: number; spread?: number; vx?: number }) {
    for (let i = 0; i < n; i++) {
      if (this.ps.length >= this.max) this.ps.shift();
      const sp = opt.speed ?? 3;
      const a = Math.random() * Math.PI * 2;
      const spread = opt.spread ?? 1;
      const p: P = {
        x, y, z,
        vx: Math.cos(a) * sp * Math.random() * spread + (opt.vx ?? 0),
        vy: (opt.up ?? 0) + (Math.random() - 0.5) * sp,
        vz: Math.sin(a) * sp * Math.random() * spread,
        life: 0, max: (opt.life ?? 0.6) * (0.7 + Math.random() * 0.6),
        size: (opt.size ?? 0.12) * (0.6 + Math.random() * 0.8), grow: opt.grow ?? 0, g: opt.g ?? 0,
      };
      this.ps.push(p);
      const c = Array.isArray(opt.color) ? opt.color[(Math.random() * opt.color.length) | 0] : opt.color;
      (p as any).c = c;
    }
  }
  update(dt: number) {
    let n = 0;
    this.ps = this.ps.filter((p) => (p.life += dt) < p.max);
    for (const p of this.ps) {
      p.vy -= p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.vx *= 0.96; p.vz *= 0.96;
      const t = p.life / p.max;
      const sz = p.size * (1 + p.grow * t) * (1 - t * t);
      this.m4.compose(this.v.set(p.x, p.y, p.z), this.q, this.s.set(sz, sz, sz));
      this.mesh.setMatrixAt(n, this.m4);
      this.mesh.setColorAt(n, this.col.set((p as any).c));
      n++;
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  clear() { this.ps = []; }
}

// ---------- sky dome: gradient that shifts with altitude ----------
export const SKY_STAGES = [
  { h: 0,    top: '#2f8cff', mid: '#8fdcff', bot: '#ffd6f2' },   // bright day
  { h: 220,  top: '#5b3cff', mid: '#ff7ccf', bot: '#ffc27a' },   // candy sunset
  { h: 500,  top: '#130a45', mid: '#4a1f9e', bot: '#ff4fa3' },   // dusk
  { h: 850,  top: '#02010f', mid: '#140a3a', bot: '#3b1a7a' },   // space
];

// Up to No Good: dusk haze, then a green-aurora night, a deep crimson rift, then the void
export const WEIRD_STAGES = [
  { h: 0,    top: '#141a3a', mid: '#3d5a78', bot: '#c9906a' },
  { h: 250,  top: '#0c0820', mid: '#2a1d4a', bot: '#2c6b62' },
  { h: 600,  top: '#06030e', mid: '#1c0d2a', bot: '#5c1f3c' },
  { h: 1000, top: '#000000', mid: '#05040c', bot: '#1a1030' },
];
export function makeSky(STAGES = SKY_STAGES) {
  const SKY_STAGES = STAGES;
  const uniforms = {
    top: { value: new THREE.Color(SKY_STAGES[0].top) },
    mid: { value: new THREE.Color(SKY_STAGES[0].mid) },
    bot: { value: new THREE.Color(SKY_STAGES[0].bot) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vDir;
      void main(){ float h = vDir.y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.6, h)) : mix(mid, bot, smoothstep(0.0, 0.5, -h));
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), mat);
  mesh.renderOrder = -10;
  const a = new THREE.Color(), b = new THREE.Color();
  const setAltitude = (h: number) => {
    let i = 0;
    while (i < SKY_STAGES.length - 2 && h > SKY_STAGES[i + 1].h) i++;
    const s0 = SKY_STAGES[i], s1 = SKY_STAGES[i + 1];
    const t = THREE.MathUtils.clamp((h - s0.h) / (s1.h - s0.h), 0, 1);
    for (const k of ['top', 'mid', 'bot'] as const) uniforms[k].value.copy(a.set(s0[k])).lerp(b.set(s1[k]), t);
  };
  return { mesh, setAltitude };
}

export function makeStars() {
  const n = 600, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = 250;
    const s = Math.sqrt(1 - u * u);
    pos[i * 3] = s * Math.cos(th) * r; pos[i * 3 + 1] = Math.abs(u) * r * 0.9 + 20; pos[i * 3 + 2] = -Math.abs(s * Math.sin(th) * r);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, transparent: true, opacity: 0, depthWrite: false });
  return new THREE.Points(g, m);
}

// ---------- puffy clouds ----------
export const cloudMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0, clearcoat: 0.3, sheen: 1, sheenColor: new THREE.Color(0xffd6f5), emissive: 0x6a7fb0, emissiveIntensity: 0.18 });
const puff = new THREE.SphereGeometry(1, 20, 14);

export function makeCloud(scale = 1, seed = Math.random()): THREE.Group {
  const g = new THREE.Group();
  let r = seed;
  const rnd = () => { r = (r * 9301 + 49297) % 233280 / 233280; return r; };
  const n = 6 + Math.floor(rnd() * 4);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(puff, cloudMat);
    const t = i / (n - 1) - 0.5;
    const s = (0.55 + rnd() * 0.5) * (1 - Math.abs(t) * 0.8);
    m.position.set(t * 2.6, (rnd() - 0.3) * 0.35 + s * 0.3, (rnd() - 0.5) * 0.6);
    m.scale.set(s, s * 0.85, s * 0.9);
    g.add(m);
  }
  // flat-ish base
  const base = new THREE.Mesh(puff, cloudMat);
  base.scale.set(1.5, 0.35, 0.65); base.position.y = -0.1;
  g.add(base);
  g.scale.setScalar(scale);
  return g;
}

// ---------- floating text that pops in screen space ----------
export function popText(layer: HTMLElement, text: string, x: number, y: number, cls = '') {
  const el = document.createElement('div');
  el.className = 'pop ' + cls;
  el.textContent = text;
  el.style.left = x + 'px'; el.style.top = y + 'px';
  layer.appendChild(el);
  if (!cls.includes('talk')) setTimeout(() => el.remove(), 1100);   // a line of banter is taken away by whoever said it
  return el;
}
