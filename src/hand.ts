// Round 6: SOMEBODY IS FEELING AROUND DOWN THE BACK OF THE COUCH. A great big hand comes down from above, fingers
// first, groping for the remote. Touch it and it closes round you ("Got it!"), hauls you a long way up, has a look,
// and lets go ("That's not the remote."). Dad's hand in his flannel cuff; when Dad is the one down the couch it is Mom's.
// Built from plain shapes, palm toward the camera, fingers pointing down. It lives on the hero layer so its fingers can
// close in front of whoever it has hold of.
import * as THREE from 'three';

export interface Hand {
  g: THREE.Group;
  /** curl 0 (open, feeling about) to 1 (a loose fist); t is the clock for the wiggle */
  pose(curl: number, t: number): void;
  setWho(who: 'dad' | 'mom'): void;
  /** round 19: k 0 (open) to 1 (finger and thumb pinched together, the other three held out of the way) */
  pinch(k: number, t: number): void;
  /** where the pinch is, in the world */
  pinchAt(v: THREE.Vector3): THREE.Vector3;
  /** Luke 2026-12-06: Mom's hand is a real sculpted hand (red nails, wedding ring, gold bangle), held in a pinch */
  setSculpt(scene: THREE.Object3D): void;
}

function plaid(a: string, b: string, c: string) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d')!;
  x.fillStyle = a; x.fillRect(0, 0, 64, 64);
  x.globalAlpha = 0.55; x.fillStyle = b; x.fillRect(0, 0, 22, 64); x.fillRect(0, 0, 64, 22);
  x.globalAlpha = 0.5; x.fillStyle = c; x.fillRect(40, 0, 5, 64); x.fillRect(0, 40, 64, 5);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

// the pinch: index [knuckle, middle joint, sideways], thumb [z, x, tip], the other fingers [knuckle, step per finger, middle joint]
const PINCH = [0.5, 0.5, -0.25, 0.12, -0.45, -0.1, 0.15, 0, 0.2, -1.2, -0.1, 0.13];
const SCULPT_TIP = [-0.2, -0.6, 0.1], SCULPT_K = 2.9, SCULPT_ARM = [0.005, -0.03];   // SCULPT_ARM: the middle of the forearm's cut top (sculpt units)
export function makeHand(): Hand {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xb06c46, roughness: 0.95 });
  const crease = new THREE.MeshStandardMaterial({ color: 0x7e452a, roughness: 0.95 });
  const tex = plaid('#b3322c', '#5a1612', '#f1e2c4'); tex.repeat.set(3, 9);
  const sleeveM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 });
  const cuffM = new THREE.MeshStandardMaterial({ map: (() => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(3, 0.7); return t; })(), roughness: 0.95, color: 0xd8d0c8 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xe6b84a, metalness: 0.85, roughness: 0.3, emissive: 0x3a2800, emissiveIntensity: 0.5 });
  const btnM = new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.5 });

  // the palm: a soft slab, a little wider at the knuckles
  const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), skin); palm.scale.set(1.12, 1.0, 0.36); palm.position.y = 0.1; g.add(palm);
  const heel = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), skin); heel.scale.set(0.42, 0.56, 0.2); heel.position.set(-0.5, 0.3, 0.2); g.add(heel);   // the pad under the thumb
  for (const [x, y, r] of [[0.1, 0.05, 0.55], [0.05, -0.3, 0.5]] as const) {   // two creases, so it reads as a palm
    const c = new THREE.Mesh(new THREE.TorusGeometry(r, 0.018, 5, 18, 1.5), crease); c.position.set(x, y, 0.35); c.rotation.z = 2.4; c.scale.z = 0.4; g.add(c);
  }
  // wrist, cuff and the sleeve going up out of sight
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.9, 18), skin); wrist.scale.z = 0.5; wrist.position.y = 1.2; g.add(wrist);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.86, 0.62, 22), cuffM); cuff.scale.z = 0.62; cuff.position.y = 1.85; g.add(cuff);
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 12), btnM); button.rotation.x = Math.PI / 2; button.position.set(0.3, 1.8, 0.55); g.add(button);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.98, 26, 22, 1, true), sleeveM); sleeve.scale.z = 0.62; sleeve.position.y = 2.1 + 13; g.add(sleeve);
  const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.07, 8, 28), gold); bangle.rotation.x = Math.PI / 2; bangle.scale.z = 0.55; bangle.position.y = 1.3; bangle.visible = false; g.add(bangle);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.62, 26, 18), skin); arm.scale.z = 0.55; arm.position.y = 1.6 + 13; arm.visible = false; g.add(arm);

  // four fingers hanging from the bottom of the palm, two joints each, and a thumb out to the side
  interface Finger { a: THREE.Group; b: THREE.Group; ph: number; len: number }
  const fingers: Finger[] = [];
  const mk = (x: number, len: number, r: number, ph: number) => {
    const a = new THREE.Group(); a.position.set(x, -0.72, 0.02);
    const s1 = new THREE.Mesh(new THREE.CapsuleGeometry(r, len * 0.5, 6, 12), skin); s1.position.y = -len * 0.25 - r * 0.3; a.add(s1);
    const b = new THREE.Group(); b.position.y = -len * 0.5 - r * 0.6; a.add(b);
    const s2 = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.92, len * 0.42, 6, 12), skin); s2.position.y = -len * 0.21 - r * 0.2; b.add(s2);
    const k = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, 0.016, 5, 14, Math.PI), crease); k.rotation.x = Math.PI / 2; k.rotation.z = 0; k.position.set(0, 0.02, 0); b.add(k);
    g.add(a); const f = { a, b, ph, len }; fingers.push(f); return f;
  };
  const idx = mk(-0.78, 1.0, 0.23, 0.0); mk(-0.27, 1.2, 0.245, 1.3);
  const tip = new THREE.Object3D(); tip.position.set(0, -0.42 - 0.2, 0.1); idx.b.add(tip); const ringF = mk(0.26, 1.12, 0.24, 2.4); mk(0.76, 0.86, 0.21, 3.6);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.045, 8, 20), gold); ring.rotation.x = Math.PI / 2; ring.position.y = -0.2; ringF.a.add(ring);
  const thumbA = new THREE.Group(); thumbA.position.set(-0.98, 0.3, 0.1); thumbA.rotation.z = -0.9; g.add(thumbA);
  const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.5, 6, 12), skin); t1.position.y = -0.36; thumbA.add(t1);
  const thumbB = new THREE.Group(); thumbB.position.y = -0.72; thumbA.add(thumbB);
  const t2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.36, 6, 12), skin); t2.position.y = -0.3; thumbB.add(t2);

  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.frustumCulled = false; });
  // the sculpt (src/cast_glb MOMHAND_GLB, made from art/pipeline/minis/meshy/momhandA-ref.png): wrist top at y 0.95, the pinch
  // (thumb on index fingertip) at SCULPT_TIP. Scaled to the old hand's size; a forearm runs on up out of sight.
  const shapes: THREE.Object3D[] = []; g.traverse((o) => { if ((o as THREE.Mesh).isMesh) shapes.push(o); });
  const sculpt = new THREE.Group(); sculpt.visible = false; g.add(sculpt);
  const sTip = new THREE.Object3D(); let isMom = false;
  return {
    setSculpt(scene) {
      const k = SCULPT_K; scene.scale.setScalar(k); scene.position.set(-SCULPT_TIP[0] * k, -0.9 - SCULPT_TIP[1] * k, 0); sculpt.add(scene);
      sTip.position.set(SCULPT_TIP[0] * k + scene.position.x, SCULPT_TIP[1] * k + scene.position.y, SCULPT_TIP[2] * k); sculpt.add(sTip);
      let col = new THREE.Color(0xe8c6ae);
      scene.traverse((o: any) => { if (o.isMesh) { o.frustumCulled = false; const m = o.material as THREE.MeshStandardMaterial; m.metalness = 0; m.roughness = 0.62; m.envMapIntensity = 0.5;
        const img = m.map?.image as any; if (img && img.width) { try { const cv = document.createElement('canvas'); cv.width = cv.height = 8; const x = cv.getContext('2d')!; x.drawImage(img, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data; let r = 0, gg = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 150 && d[i] > d[i + 2]) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } if (n) col = new THREE.Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace); } catch { /* keep the guess */ } } } });
      const top = 0.95 * k + scene.position.y, fore = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * k, 0.2 * k, 30, 20), new THREE.MeshStandardMaterial({ color: col, roughness: 0.62 }));
      fore.scale.z = 0.92; fore.position.set(scene.position.x + SCULPT_ARM[0] * k, top + 15 - 0.02, SCULPT_ARM[1] * k); fore.frustumCulled = false; sculpt.add(fore);
      if (isMom) this.setWho('mom');
    },
    g,
    pose(curl, t) {
      for (const f of fingers) {
        const wig = (1 - curl) * (0.22 + 0.2 * Math.sin(t * 5.2 + f.ph) + 0.1 * Math.sin(t * 8.3 + f.ph * 2));
        f.a.rotation.x = -(wig + curl * 1.25); f.b.rotation.x = -(wig * 0.9 + curl * 1.45);
        f.a.rotation.z = (1 - curl) * Math.sin(t * 2.1 + f.ph) * 0.05;
      }
      thumbA.position.x = -0.98; thumbA.position.y = 0.3;
      thumbA.rotation.z = -0.9 + curl * 0.35 + (1 - curl) * Math.sin(t * 3.1) * 0.12; thumbA.rotation.x = -curl * 0.9;
      thumbB.rotation.x = -curl * 0.9 - (1 - curl) * 0.15;
    },
    pinch(k, t) {
      const P = (window as any).__pinch ?? PINCH;
      for (const [i, f] of fingers.entries()) {
        const wig = 0.06 * Math.sin(t * 3.1 + f.ph);
        if (f === idx) { f.a.rotation.x = -(0.3 + (P[0] - 0.3) * k); f.b.rotation.x = -(0.3 + (P[1] - 0.3) * k); f.a.rotation.z = P[2] * k; }
        else { f.a.rotation.x = -(0.3 + (P[6] - i * P[7] - 0.3) * k + wig); f.b.rotation.x = -(0.3 + (P[8] - 0.3) * k + wig); f.a.rotation.z = i * P[11] * k; }   // the other three lift out of the way, little finger highest
      }
      thumbA.position.x = -0.98 + (P[9] + 0.98) * k; thumbA.position.y = 0.3 + (P[10] - 0.3) * k;
      thumbA.rotation.z = -0.9 + (P[3] + 0.9) * k; thumbA.rotation.x = P[4] * k; thumbB.rotation.x = -0.15 + (P[5] + 0.15) * k;
    },
    pinchAt(v) { return (sculpt.visible ? sTip : tip).getWorldPosition(v); },
    setWho(who) {
      const mom = who === 'mom'; isMom = mom;
      const real = mom && sculpt.children.length > 0 && !new URLSearchParams(location.search).has('oldhand');
      for (const o of shapes) o.visible = !real; sculpt.visible = real;
      if (real) { g.scale.set(1, 1, 1); return; }
      sleeve.visible = cuff.visible = button.visible = !mom; bangle.visible = arm.visible = mom; ring.visible = true;
      skin.color.set(mom ? 0xc08260 : 0xb06c46); crease.color.set(mom ? 0x8e5438 : 0x7e452a);
      g.scale.set(mom ? 0.84 : 1, mom ? 0.92 : 1, 1);
    },
  };
}
