// Bob: loads the rigged GLB (bob_v1 from the character thread), recolours it
// from a palette, plays its animation clips, and drives the rocket flames and
// the squash-and-stretch on the Root bone.
//
// The model contract (see /mnt/project-files/bob/):
//   materials  bob_shell, bob_pod, bob_joint, bob_accent, bob_accent2, bob_glow,
//              bob_col, bob_cam, bob_btn, bob_visor, bob_eyes, bob_hot, bob_flame
//   bones      Root (squash channel), Flame_L / Flame_R (exhaust scale 0.001 .. 1.9)
//   clips      idle, crouch, jump, boost, fall, land, wave
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ALL_PALETTES, Palette } from './palettes';

export const BOB_HEIGHT = 1.5;
export type Pose = 'idle' | 'crouch' | 'jump' | 'boost' | 'fall' | 'land' | 'wave' | 'flip' | 'cheer';

const loader = new GLTFLoader();

export class Bob {
  root = new THREE.Group();     // feet at y = 0
  model!: THREE.Object3D;
  nodes: Record<string, THREE.Object3D> = {};
  mats: Record<string, THREE.Material> = {};
  mixer!: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction> = {};
  pose: Pose = 'idle';
  flameL?: THREE.Object3D; flameR?: THREE.Object3D;
  flameBaseL = new THREE.Vector3(1, 1, 1);
  flameBaseR = new THREE.Vector3(1, 1, 1);
  flameLight = new THREE.PointLight(0xff8a2a, 0, 4, 2);

  // state the game drives
  squash = 0; squashV = 0;
  thrust = 0;      // 0..1 flame size
  lean = 0;        // -1..1 steer tilt
  spin = 0;        // front flip, radians
  twirl = 0;       // turn, radians
  idle = true;
  showRockets = true;
  time = 0;

  static async load(url: string): Promise<Bob> {
    // A data: URL is decoded here rather than fetched: the published page's
    // security policy blocks fetch() of data: URLs, which broke loading.
    let gltf;
    if (url.startsWith('data:')) {
      const bin = atob(url.slice(url.indexOf(',') + 1));
      const buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      gltf = await loader.parseAsync(buf.buffer, './');
    } else gltf = await loader.loadAsync(url);
    const b = new Bob();
    b.setup(gltf.scene, gltf.animations);
    return b;
  }

  private setup(scene: THREE.Object3D, anims: THREE.AnimationClip[]) {
    this.model = scene;
    scene.traverse((o) => {
      if (o.name) this.nodes[o.name] = o;
      const m = o as THREE.Mesh;
      if ((m as any).isMesh) {
        m.frustumCulled = false;
        const list = Array.isArray(m.material) ? m.material : [m.material];
        const out = list.map((mat) => this.upgrade(mat));
        m.material = Array.isArray(m.material) ? out : out[0];
      }
    });

    // The model ships 1.3 m tall with its feet on y = 0 (bob_v1 contract).
    // A bounding box would include the flame cones, so use the known height.
    const MODEL_H = Number(this.nodes['Bob']?.userData?.height_m) || 1.3;
    scene.scale.multiplyScalar(BOB_HEIGHT / MODEL_H);
    this.root.add(scene);

    this.flameL = this.nodes['Flame_L'];
    this.flameR = this.nodes['Flame_R'];
    if (this.flameL) this.flameBaseL.copy(this.flameL.scale);
    if (this.flameR) this.flameBaseR.copy(this.flameR.scale);
    this.flameLight.position.set(0, -0.3, 0);
    this.root.add(this.flameLight);

    this.mixer = new THREE.AnimationMixer(scene);
    for (const clip of anims) {
      const a = this.mixer.clipAction(clip);
      if (['crouch', 'land', 'jump', 'wave', 'flip'].includes(clip.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
      this.actions[clip.name] = a;
    }
    this.actions['idle']?.play();
  }

  private upgrade(mat: THREE.Material): THREE.Material {
    const std = mat as THREE.MeshStandardMaterial;
    const name = mat.name || '';
    let out: THREE.Material = mat;
    if (std.isMeshStandardMaterial && !(mat as any).isMeshPhysicalMaterial) {
      const p = new THREE.MeshPhysicalMaterial({
        color: std.color.clone(), roughness: std.roughness, metalness: std.metalness,
        map: std.map, transparent: std.transparent, opacity: std.opacity, side: std.side,
        emissive: std.emissive.clone(), emissiveIntensity: std.emissiveIntensity,
        alphaTest: std.alphaTest, depthWrite: std.depthWrite,
      });
      p.name = name;
      out = p;
    }
    this.mats[name.replace(/^bob_/, '')] = out;
    return out;
  }

  setPalette(id: string) {
    const p: Palette = ALL_PALETTES[id];
    if (!p) return;
    const pod = p.pod ?? p.shell;
    const M = this.mats;
    const set = (k: string, hex: string, rough?: number, metal?: number, coat = 0.9) => {
      const m = M[k] as THREE.MeshPhysicalMaterial;
      if (!m) return;
      m.color?.set(hex);
      if (rough !== undefined && 'roughness' in m) m.roughness = rough;
      if (metal !== undefined && 'metalness' in m) m.metalness = metal;
      if ('clearcoat' in m) { m.clearcoat = coat; m.clearcoatRoughness = 0.06; }
      m.needsUpdate = true;
    };
    const rough = (gloss: number) => THREE.MathUtils.clamp(0.55 - gloss / 200, 0.1, 0.6);
    set('shell', p.shell[0], rough(p.shell[2]), Math.max(0.15, p.shell[3] / 100));
    set('pod', pod[0], rough(pod[2]), Math.max(0.15, pod[3] / 100));
    set('joint', p.joint[0], rough(p.joint[1]), p.joint[2] / 100);
    set('accent', p.accent, 0.35, 0.2);
    set('accent2', p.accent2, 0.3, 0.6);
    set('col', p.col, 0.3, 0.6);
    set('cam', p.cam, 0.3, 0.2);
    set('btn', p.btn, 0.3, 0.2);
    set('visor', p.visor, 0.05, 0.1, 1);
    // glowing bits are emissive, not lit
    const glows: [string, string][] = [['glow', p.glow[0]], ['eyes', p.glow[1]], ['hot', p.glow[2]]];
    for (const [k, hex] of glows) {
      const m = M[k] as any;
      if (!m) continue;
      m.color?.set(hex);
      if (m.emissive) { m.emissive.set(hex); m.emissiveIntensity = 1.4; }
      m.needsUpdate = true;
    }
  }

  // Cross-fade to a clip.
  play(name: Pose, fade = 0.15) {
    if (this.pose === name) return;
    const next = this.actions[name];
    if (!next) return;
    const prev = this.actions[this.pose];
    next.reset().setEffectiveWeight(1).play();
    if (prev && prev !== next) prev.crossFadeTo(next, fade, false);
    this.pose = name;
  }

  // true while a play-once clip (like the flip) is still running
  busy(name: Pose) { const a = this.actions[name]; return this.pose === name && !!a && a.isRunning(); }

  kick(amount: number) { this.squashV -= amount; }

  update(dt: number) {
    this.time += dt;
    this.mixer.update(dt);

    // squash & stretch spring, applied on top of the clip via the Root bone
    const k = 260, damp = 14;
    this.squashV += (-k * this.squash - damp * this.squashV) * dt;
    this.squash += this.squashV * dt;
    const sq = THREE.MathUtils.clamp(this.squash, -0.4, 0.55);
    const rootBone = this.nodes['Root'];
    if (rootBone) rootBone.scale.set(1 - sq * 0.4, 1 + sq, 1 - sq * 0.4);

    this.root.rotation.set(this.spin, this.twirl, -this.lean * 0.3);

    // rocket flames
    const on = this.showRockets && this.thrust > 0.03;
    const f = THREE.MathUtils.clamp(this.thrust, 0, 1.2);
    const pairs: [THREE.Object3D | undefined, THREE.Vector3][] = [[this.flameL, this.flameBaseL], [this.flameR, this.flameBaseR]];
    for (const [node, base] of pairs) {
      if (!node) continue;
      node.visible = on;
      const flick = 0.8 + Math.random() * 0.45;
      const s = on ? Math.max(0.001, f * 1.9 * flick) : 0.001;
      const side = Math.min(1.3, 0.6 + f * 0.6);
      node.scale.set(base.x * side, base.y * s, base.z * side);
    }
    this.flameLight.intensity = on ? f * 7 : 0;
    this.thrust = Math.max(0, this.thrust - dt * 2.2);
  }
}
