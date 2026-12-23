// A rigged toy person for STORY MODE: the Tripo sculpt on Meshy's skeleton, with Meshy's motion-capture moves as bones-only files
// (public/story/cast/<name>.glb + <name>-<move>.glb, packed by tools/story/packchar.mjs).
import * as THREE from 'three';
import { gltfLoader } from '../gltf';

const load = (u: string) => new Promise<any>((ok) => gltfLoader().load(u, ok, undefined, () => ok(null)));

// idle only: the upper arms are swung in toward the body a little so the hands hang by the legs instead of out to the sides
const _at = (new URLSearchParams(location.search).get('arm') || 'z,-0.34,1,1,-1').split(','), ARMTUCK = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(+(_at[0] === 'x'), +(_at[0] === 'y'), +(_at[0] === 'z')), +_at[1]), ARMFLIP = [+_at[2], +_at[3], +_at[4]];
export class Actor {
  root = new THREE.Group(); body!: THREE.Object3D; mixer!: THREE.AnimationMixer; acts: Record<string, THREE.AnimationAction> = {}; cur = '';
  bones: Record<string, THREE.Object3D> = {}; height = 1.5; yaw = 0; wantYaw = 0; x = 0; z = 0; y = 0; bounce = 0; private t = Math.random() * 9;
  arm = 1; head = 1; path: [number, number][] = []; speed = 2.2; moving = false; walkClip = 'walk'; onArrive: (() => void) | null = null;
  // a separate piece worn on a bone (Sis's glasses): position, turn and size are in the bone's own space, measured in the rest pose
  async wear(file: string, bone: string, pos: number[], quat: number[], scale: number) { const b = this.bones[bone]; if (!b) return; const g: any = await load(file); if (!g) return;
    g.scene.position.fromArray(pos); g.scene.quaternion.fromArray(quat); g.scene.scale.setScalar(scale); g.scene.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); b.add(g.scene); }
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
      // Luke 2026-12-23 (2): a normal, square stance. The library idle stands with one foot forward and the body turned, so the legs and hips
      // are held in the sculpt's own straight stand, the spine keeps a quarter of the clip's breathing, and only the arms come from the clip.
      if (moves[i] === 'idle') { const q0 = new THREE.Quaternion(), q = new THREE.Quaternion(); for (const t of clip.tracks) { const v = t.values, bn = t.name.split('.')[0], b = a.bones[bn];
        if (t.name.endsWith('.quaternion')) { const legs = /Hips|UpLeg|Leg|Foot|Toe/.test(bn), spine = /Spine|Neck|Head/.test(bn);
          if (b && (legs || spine)) { q0.copy(b.quaternion); for (let k = 0; k < v.length; k += 4) { if (legs) q.copy(q0); else { q.fromArray(v, k); q.copy(q0.clone().slerp(q, 0.22)); } q.toArray(v, k); } }
          else { q0.fromArray(v, 0); const fore = /ForeArm/.test(bn) && b ? b.quaternion : null; if (fore) q0.slerp(fore, 0.45);   // elbows half straightened, so the hands hang by his sides instead of out in front
            const tuck = /^(Left|Right)Arm$/.test(bn) ? ARMTUCK.clone() : null; if (tuck && bn.startsWith('Right')) { tuck.x *= ARMFLIP[0]; tuck.y *= ARMFLIP[1]; tuck.z *= ARMFLIP[2]; }
            for (let k = 0; k < v.length; k += 4) { q.fromArray(v, k); q.copy(q0.clone().slerp(fore ? q.slerp(fore, 0.45) : q, 0.3)); if (tuck) q.premultiply(tuck); q.toArray(v, k); } } }
        else if (t.name === 'Hips.position' && b) for (let k = 0; k < v.length; k += 3) { v[k] = b.position.x; v[k + 1] = b.position.y; v[k + 2] = b.position.z; } } }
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
