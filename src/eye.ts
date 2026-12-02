// The Eye in the Seam is Harold the Finder, looking for something very small. Every so often the
// fabric wall opens, he looks in and swings his lamp round. The thin line of light shows where he
// is looking; it settles a moment before the lamp opens wide, so keep moving and it lands where
// you were. It does not hurt anything. Whatever it finds, it carries back down, which is toward home.
// (phase names 'lock' and 'fire' are from an older version: read them as 'settle' and 'shine')
import * as THREE from 'three';

const beamMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uAlpha: { value: 0 }, uTime: { value: 0 }, uHot: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    varying vec2 vUv; uniform float uAlpha; uniform float uTime; uniform float uHot;
    void main() {
      float edge = 1.0 - abs(vUv.x - 0.5) * 2.0;           // brightest down the middle
      float core = pow(edge, mix(1.2, 1.7, uHot));
      float flow = 0.88 + 0.12 * sin(vUv.y * 14.0 - uTime * 5.0);   // slow motes drifting in lamplight
      vec3 col = mix(vec3(1.0, 0.72, 0.34), vec3(1.0, 0.82, 0.5), uHot) * core * flow + vec3(1.0, 0.96, 0.86) * pow(edge, 5.0) * uHot * 0.7;
      gl_FragColor = vec4(col * uAlpha, 1.0);
    }`,
});

export type GazePhase = 'idle' | 'warn' | 'lock' | 'fire';
export type GazeEvent = 'open' | 'lock' | 'fire' | 'end' | null;
export class Gaze {
  beam: THREE.Mesh;
  private pos: THREE.BufferAttribute;
  phase: GazePhase = 'idle';
  t = 0;
  next = 20;
  shots = 0;
  tx = 0; ty = 0;            // where it is aiming (locked just before it fires)
  readonly OPEN = 1.7;       // the rip tears open and the eye finds you
  readonly AIM = 0.9;        // between shots
  readonly LOCK = 0.42;      // the line stops following you: move now
  readonly FIRE = 0.28;
  constructor(scene: THREE.Object3D) {
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(12), 3);
    g.setAttribute('position', this.pos);
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    this.beam = new THREE.Mesh(g, beamMat);
    this.beam.visible = false; this.beam.renderOrder = 5; this.beam.frustumCulled = false;
    scene.add(this.beam);
  }

  reset(first = 16) { this.phase = 'idle'; this.t = 0; this.next = first + Math.random() * 8; this.beam.visible = false; }

  private line(from: THREE.Vector3, w0: number, w1: number) {
    // a ribbon from the eye (far back in the wall) to the aim point, flat to the camera
    const dx = this.tx - from.x, dy = this.ty - from.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    // run on past the target so the beam crosses the whole screen
    const ex = this.tx + (dx / d) * 30, ey = this.ty + (dy / d) * 30, ez = (0 - from.z) / d * 30;
    this.pos.setXYZ(0, from.x - nx * w0, from.y - ny * w0, from.z); this.pos.setXYZ(1, from.x + nx * w0, from.y + ny * w0, from.z);
    this.pos.setXYZ(2, ex - nx * w1, ey - ny * w1, ez); this.pos.setXYZ(3, ex + nx * w1, ey + ny * w1, ez);
    this.pos.needsUpdate = true;
  }

  /** from: where the eye is. (px, py): the player's middle. height in metres picks how many shots. */
  update(dt: number, active: boolean, from: THREE.Vector3, px: number, py: number, time: number, metres: number): GazeEvent {
    beamMat.uniforms.uTime.value = time;
    if (this.phase === 'idle') {
      if (!active) return null;
      this.next -= dt;
      if (this.next <= 0) { this.phase = 'warn'; this.t = -(this.OPEN - this.AIM); this.shots = metres > 400 ? 3 : 2; return 'open'; }
      return null;
    }
    this.t += dt;
    if (this.phase === 'warn') {
      // a thin flickering line follows you while it takes aim
      this.tx = px; this.ty = py;
      this.beam.visible = this.t > -0.5;
      beamMat.uniforms.uHot.value = 0;
      beamMat.uniforms.uAlpha.value = 0.3 + Math.sin(time * 30) * 0.1;
      this.line(from, 0.25, 0.05);
      if (this.t >= this.AIM) { this.phase = 'lock'; this.t = 0; return 'lock'; }
      return null;
    }
    if (this.phase === 'lock') {
      const u = this.t / this.LOCK;
      beamMat.uniforms.uHot.value = 0.3;
      beamMat.uniforms.uAlpha.value = 0.5 + u * 0.5 * (0.8 + 0.2 * Math.sin(time * 24));
      this.line(from, 0.3, 0.05 + u * 0.06);
      if (this.t >= this.LOCK) { this.phase = 'fire'; this.t = 0; return 'fire'; }
      return null;
    }
    // the lamp opens wide: a broad warm beam that fades
    const u = Math.min(1, this.t / this.FIRE);
    beamMat.uniforms.uHot.value = 1;
    beamMat.uniforms.uAlpha.value = 1.15 * (1 - u * u);
    this.line(from, 1.2, 0.5 * (1 - u * 0.5));
    if (u >= 1) {
      this.shots--;
      if (this.shots > 0) { this.phase = 'warn'; this.t = 0; return null; }
      this.phase = 'idle'; this.beam.visible = false; this.next = 22 + Math.random() * 14; return 'end';
    }
    return null;
  }
  /** how close a point is to the beam's line through the play area */
  missBy(from: THREE.Vector3, x: number, y: number) {
    const dx = this.tx - from.x, dy = this.ty - from.y, d = Math.hypot(dx, dy) || 1;
    return Math.abs((x - this.tx) * (-dy / d) + (y - this.ty) * (dx / d));
  }
  // how wide open the eye is (0 shut, 1 staring)
  get stare() { return this.phase === 'idle' ? 0 : this.phase === 'warn' && this.t < 0 ? Math.min(1, (this.t + this.OPEN - this.AIM) / 0.7) : 1; }
}
