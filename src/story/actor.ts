// A rigged toy person for STORY MODE: the Tripo sculpt on Meshy's skeleton, with Meshy's motion-capture moves as bones-only files
// (public/story/cast/<name>.glb + <name>-<move>.glb, packed by tools/story/packchar.mjs).
import * as THREE from 'three';
import { gltfLoader } from '../gltf';

const load = (u: string) => new Promise<any>((ok) => gltfLoader().load(u, ok, undefined, () => ok(null)));

export class Actor {
  root = new THREE.Group(); body!: THREE.Object3D; mixer!: THREE.AnimationMixer; acts: Record<string, THREE.AnimationAction> = {}; cur = '';
  bones: Record<string, THREE.Object3D> = {}; height = 1.5; yaw = 0; wantYaw = 0; x = 0; z = 0; y = 0; bounce = 0; private t = Math.random() * 9;
  arm = 1; head = 1; path: [number, number][] = []; speed = 2.2; moving = false; walkClip = 'walk'; onArrive: (() => void) | null = null;
  static async make(name: string, moves: string[], scale = 1, arm = 1, head = 1) {
    const a = new Actor(); const [g, ...cl] = await Promise.all([load(`story/cast/${name}.glb`), ...moves.map((m) => load(`story/cast/${name}-${m}.glb`))]);
    a.body = g.scene; a.root.add(g.scene); a.root.scale.setScalar(scale); a.height = 1.5 * scale;
    g.scene.traverse((o: any) => { if (o.isBone) a.bones[o.name] = o; if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; if (o.material) { o.material.metalness = 0; o.material.roughness = 0.74; } } });
    a.arm = arm; a.head = head; a.mixer = new THREE.AnimationMixer(g.scene);
    cl.forEach((c, i) => {
      const clip: THREE.AnimationClip | undefined = c?.animations?.[0]; if (!clip) return;
      // the moves walk off on their own: hold the hips over the feet (keep the up-down bob) so the game does the travelling
      clip.tracks = clip.tracks.filter((t) => !t.name.endsWith('.scale') && (!t.name.endsWith('.position') || t.name.startsWith('Hips')));
      for (const t of clip.tracks) if (t.name === 'Hips.position') { const v = t.values; for (let k = 3; k < v.length; k += 3) { v[k] = v[0]; v[k + 2] = v[2]; } }
      // Luke 2026-12-23: standing still looked like "one of those blow up things outside of a gas station": keep only a third of the idle sway, and slow it
      if (moves[i] === 'idle') { const q0 = new THREE.Quaternion(), q = new THREE.Quaternion(); for (const t of clip.tracks) { const v = t.values; if (t.name.endsWith('.quaternion')) { q0.fromArray(v, 0); for (let k = 4; k < v.length; k += 4) { q.fromArray(v, k); q.copy(q0.clone().slerp(q, 0.3)); q.toArray(v, k); } } else if (t.name === 'Hips.position') for (let k = 3; k < v.length; k++) v[k] = v[k % 3] + (v[k] - v[k % 3]) * 0.3; } }
      a.acts[moves[i]] = a.mixer.clipAction(clip); if (moves[i] === 'idle') a.acts.idle.timeScale = 0.7;
    });
    a.play('idle', 0); return a;
  }
  play(n: string, fade = 0.22, once = false) {
    if (!this.acts[n] || (this.cur === n && !once)) return; const to = this.acts[n], from = this.acts[this.cur];
    to.reset(); to.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); to.clampWhenFinished = once; to.play();
    if (from && from !== to && fade > 0) to.crossFadeFrom(from, fade, false); else if (from && from !== to) from.stop(); this.cur = n;
  }
  place(x: number, z: number, yaw = this.yaw) { this.x = x; this.z = z; this.yaw = this.wantYaw = yaw; }
  face(x: number, z: number) { this.wantYaw = Math.atan2(x - this.x, z - this.z); }
  go(path: [number, number][], then: (() => void) | null = null) { this.path = path; this.onArrive = then; if (!path.length) { then?.(); this.onArrive = null; } }
  update(dt: number) {
    this.t += dt;
    if (this.path.length) {
      const [tx, tz] = this.path[0], dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz), step = this.speed * dt;
      if (d <= step) { this.x = tx; this.z = tz; this.path.shift(); if (!this.path.length) { const f = this.onArrive; this.onArrive = null; f?.(); } }
      else { this.x += (dx / d) * step; this.z += (dz / d) * step; this.wantYaw = Math.atan2(dx, dz); }
      this.moving = true;
    }
    let dy = this.wantYaw - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += dy * Math.min(1, dt * 12);
    this.root.position.set(this.x, this.y + (this.bounce ? Math.abs(Math.sin(this.t * 5.2)) * this.bounce : 0), this.z); this.root.rotation.y = this.yaw;
    this.mixer.update(dt);
    if (this.arm !== 1) for (const n of ['LeftArm', 'RightArm']) this.bones[n]?.scale.setScalar(this.arm);
    if (this.head !== 1) this.bones.Head?.scale.setScalar(this.head);   // toy arms sculpted long for the T-pose: pulled in a little for walking about
  }
}
