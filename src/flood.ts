// THE FONDUE FLOOD (Luke 2026-12-09 picked it for level 2: "Fondu flood sounds awesome"). Hot melted cheese rises from the
// bottom of the climb. It never lets Dad get far ahead (it waits just below the screen), so the moment he dawdles it comes up
// into view, and touching it ends the climb. Every level gets its own way to play; this is level 2's. Its numbers live in the
// level kit (src/levelkit.ts, `flood`); main.ts only calls reset() at the start of a climb and step() every frame.
import * as THREE from 'three';

const N = 48, W = 16, DEEP = 46, FOAM = 0.28;
const HOT = new THREE.Color(0xffc531), FOAMC = new THREE.Color(0xfff1a6), DEEPC = new THREE.Color(0xd9781a);

export class Flood {
  g = new THREE.Group(); top = -99; on = false; private t = 0; private geo: THREE.BufferGeometry; private pos: Float32Array;
  constructor(scene: THREE.Object3D) {
    // three rows of points: the foamy lip, just under it, and the deep bottom. Vertex colours fade gold to burnt orange
    this.pos = new Float32Array((N + 1) * 3 * 3); const col = new Float32Array(this.pos.length), idx: number[] = [];
    for (let i = 0; i <= N; i++) for (let r = 0; r < 3; r++) { const c = r === 0 ? FOAMC : r === 1 ? HOT : DEEPC; c.toArray(col, (i * 3 + r) * 3); }
    for (let i = 0; i < N; i++) for (let r = 0; r < 2; r++) { const a = i * 3 + r, b = a + 1, c = a + 3, d = a + 4; idx.push(a, b, c, b, d, c); }
    this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); this.geo.setIndex(idx);
    const m = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide, depthTest: false, transparent: true, depthWrite: false }));
    m.frustumCulled = false; m.renderOrder = 41; m.position.z = 1.1; this.g.add(m);
    // a soft heat glow just above the surface
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(W, 2.2), new THREE.MeshBasicMaterial({ color: 0xffa030, transparent: true, opacity: 0.22, depthWrite: false, depthTest: false, fog: false, toneMapped: false }));
    glow.name = 'glow'; glow.visible = false; glow.renderOrder = 39; glow.position.z = 1.05; this.g.add(glow);
    this.g.visible = false; scene.add(this.g);
  }
  reset(y: number, on: boolean) { this.on = on; this.top = y; this.t = 0; this.g.visible = on; this.shape(0); }
  /** rate in world units a second; it is pulled up to `low` (just under the screen) if it falls behind, never past `ceil` */
  step(dt: number, rate: number, low: number, ceil: number, time: number) {
    if (!this.on) return this.top;
    dt = Math.min(dt, 0.05);   // a stalled frame (loading, a hiccup) must not jump it up the screen
    if (rate > 0) this.t += dt;
    if (this.t > 3) this.top = Math.min(ceil, Math.max(this.top + rate * dt, low));
    this.shape(time); return this.top;
  }
  /** where the surface actually is at this x, waves included */
  at(x: number, time: number) { return this.top + this.wave(x, time); }
  private wave(x: number, t: number) { return Math.sin(x * 1.3 + t * 1.9) * 0.12 + Math.sin(x * 2.9 - t * 2.6) * 0.06; }
  private shape(t: number) {
    for (let i = 0; i <= N; i++) {
      const x = -W / 2 + (W * i) / N, y = this.top + this.wave(x, t), o = i * 9;
      this.pos[o] = x; this.pos[o + 1] = y; this.pos[o + 2] = 0;
      this.pos[o + 3] = x; this.pos[o + 4] = y - FOAM; this.pos[o + 5] = 0;
      this.pos[o + 6] = x; this.pos[o + 7] = this.top - DEEP; this.pos[o + 8] = 0;
    }
    (this.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    const glow = this.g.getObjectByName('glow')!; glow.position.y = this.top + 0.9; ((glow as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.16 + 0.06 * Math.sin(t * 3);
  }
}
