// The standalone's living room: the couch the family was given, and the family on it (Luke 2026-12-01).
// Dad sunk into one end with a can of pop, dazed at the TV; Mom at the other end, blissfully happy; the two girls
// bouncing in the middle like they were told not to; George asleep on the arm. The camera is where the TV is.
// The crack between the seat and the back hums and glows a little now and then. Nobody has noticed. That is where
// things go, and where whoever is picked dives in.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CAST_SCALE, CastHero } from './cast';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// the couch model is 2.5 m wide with a 0.6 m seat: drawn a little lower and tighter so grown-up feet reach the floor
const SX = CAST_SCALE * 0.92, SY = CAST_SCALE * 0.78, SZ = CAST_SCALE * 0.92;
export const SEAT_Y = 0.6 * SY;                 // top of the seat cushions
/** how far Dad's hips sit above the seat top (he is sunk into it, but his feet must still reach the floor) */
export const DAD_SIT = 0.07;
/** Mom sits up on the cushion, her feet on the floor (the clash check measures both) */
export const MOM_SIT = 0.1;
export const SEAT_FRONT = 0.53 * SZ;            // front edge of the seat
export const BACK_Y = 0.99 * SY;                // top of the back
export const ARM_Y = 0.75 * SY, ARM_X = 1.11 * SX;   // top and middle of an arm
export const COUCH_HALF = 1.262 * SX;
/** where things go: the middle of the crack between the seat and the back */
export const CRACK = new THREE.Vector3(0, SEAT_Y + 0.02, 0.06);
export const SPOT = {
  // round 14: moved by the clash check (tools/solo14/clash.cjs): Dad's side went 7 cm into the arm and his feet 10 cm
  // under the floor; the hem of Mom's dress went into the arm at her end
  // 2026-12-06 (Luke: "sitting a little too forward ... you can see his red shirt under his bum"): Dad back from 0.4 to 0.22
  dad: new THREE.Vector3(-0.73, 0, 0.22), mom: new THREE.Vector3(0.76, 0, 0.27),
  kids: [new THREE.Vector3(-0.25, SEAT_Y, 0.15), new THREE.Vector3(0.15, SEAT_Y, 0.38)],
  george: new THREE.Vector3(ARM_X + 0.02, ARM_Y, 0.2),
};

function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
}
function glow(inner: string, outer: string) {
  return tex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, inner); r.addColorStop(1, outer); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
}
const std = (c: number, rough = 0.85, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, ...extra });

export async function loadCouch(url: string): Promise<THREE.Object3D> {
  const bin = atob(url.slice(url.indexOf(',') + 1)), buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  const gltf = await new GLTFLoader().parseAsync(buf.buffer, './');
  const g = gltf.scene; g.scale.set(SX, SY, SZ);
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.frustumCulled = false; const mt = m.material as THREE.MeshStandardMaterial; if (mt.map) mt.map.anisotropy = 4; if (mt.name === 'fabric') { const c20 = new URLSearchParams(location.search).get('couch'); mt.color.set(c20 ? parseInt(c20, 16) : 0xb5713a).multiplyScalar(1.12); } /* ?couch=hex: round 20 picture option */ } });
  // the middle cushion's ring pull and hinges belong to the house's story, not this one
  g.getObjectByName('lid')?.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).name === 'brass') m.visible = false; });   // the old rust corduroy, as in the family's house
  plainBack(g);
  return g;
}

/** round 18 (Luke: "can we change the back rest of the couch. Too many cushions right now"). The model's back was six
 *  narrow rolls, two behind each seat. Now it is three plain back cushions, one a seat, in the same corduroy. The old
 *  rolls are part of the couch's one fused shell, so they are not cut out: they are drawn in, and the new cushions sit
 *  over them. Sizes are in the model's own metres (it is scaled afterwards). */
function plainBack(g: THREE.Object3D) {
  const body = g.getObjectByName('body_1') as THREE.Mesh | undefined; if (!body?.isMesh) return;
  const X = 1.09, Y0 = 0.52, Y1 = 1.0, Z0 = -0.52, Z1 = -0.05;
  const p = body.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (Math.abs(x) < 1.088 && ((y > 0.6 && z < 0.03) || (y > 0.67 && z < 0.2))) p.setXYZ(i, x * 0.95, Math.min(y, 0.9), Math.min(z, -0.2));
  }
  p.needsUpdate = true; body.geometry.computeVertexNormals();
  const w = (X * 2) / 3, geo = new RoundedBoxGeometry(w - 0.012, Y1 - Y0, Z1 - Z0, 5, 0.085);
  // the couch's corduroy runs by position, so the new cushions' ribs line up with the seats under them
  const gp = geo.attributes.position as THREE.BufferAttribute, uv = geo.attributes.uv as THREE.BufferAttribute;
  for (const [k, cx] of [-w, 0, w].entries()) {
    const gk = geo.clone(), kp = gk.attributes.position as THREE.BufferAttribute, ku = gk.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < kp.count; i++) ku.setXY(i, (kp.getX(i) + cx) * 1.62, (kp.getY(i) + (Y0 + Y1) / 2 - kp.getZ(i) * 0.6) * 1.62);
    const m = new THREE.Mesh(gk, body.material); m.name = 'back_' + k; m.position.set(cx, (Y0 + Y1) / 2, (Z0 + Z1) / 2); m.frustumCulled = false;
    m.castShadow = body.castShadow; m.receiveShadow = body.receiveShadow;
    body.parent!.add(m);
  }
  void gp; void uv; geo.dispose();
}

/** a can of pop, nobody's brand: forest green with a silver band (Luke 2026-12-06, was orange and cream). Sits in Dad's hand. */
export function makeCan() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.115, 18), std(0x2c5a37, 0.32, { metalness: 0.55 }));
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0316, 0.0316, 0.034, 18), std(0xc9cdd3, 0.3, { metalness: 0.85 })); band.position.y = 0.006;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.031, 0.008, 18), std(0xc9cdd3, 0.28, { metalness: 0.9 })); top.position.y = 0.061;
  const bot = top.clone(); bot.position.y = -0.061; bot.rotation.x = Math.PI;
  g.add(body, band, top, bot);
  return g;
}

export interface Room {
  group: THREE.Group; couch: THREE.Object3D; frames: THREE.Group[]; lamp: THREE.PointLight; tv: THREE.PointLight; crack: THREE.Mesh; sign: THREE.Group; curb: THREE.Group; indoors: THREE.Group;
  /** t = the clock; hum 0..1 = how awake the couch is */
  update(dt: number, t: number, hum: number): void;
}

/** the living room, floor at y 0, the couch in the middle facing +z (toward the TV, which is the camera) */
export function makeRoom(couch: THREE.Object3D): Room {
  const group = new THREE.Group(), indoors = new THREE.Group();
  group.add(indoors, couch);

  // ---- wall: deep green paper with a thin stripe, wood panelling below the rail. Evening: the corners fall away dark.
  const paper = tex(64, 64, (g) => {
    g.fillStyle = '#31504a'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(214,190,130,.17)'; g.fillRect(14, 0, 2, 64); g.fillRect(46, 0, 2, 64);
    g.fillStyle = 'rgba(12,26,24,.2)'; g.fillRect(30, 0, 5, 64);
  }, 46, 1);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 9), std(0xffffff, 0.95, { map: paper }));
  wall.position.set(0, 4.5 + 1.05, -0.78); indoors.add(wall);
  const wood = tex(128, 128, (g) => {
    g.fillStyle = '#5a3a24'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#553622' : '#60402a'; g.fillRect(i * 32, 0, 32, 128); g.fillStyle = 'rgba(20,10,4,.55)'; g.fillRect(i * 32, 0, 1.5, 128); }
    g.strokeStyle = 'rgba(30,16,8,.25)'; g.lineWidth = 1;
    for (let i = 0; i < 26; i++) { const x = (i * 37) % 128; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 3, 40, x - 3, 90, x + 1, 128); g.stroke(); }
  }, 34, 1);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(40, 1.05), std(0xffffff, 0.7, { map: wood })); panel.position.set(0, 0.525, -0.775); indoors.add(panel);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(40, 0.06, 0.05), std(0x3a2416, 0.6)); rail.position.set(0, 1.06, -0.76); indoors.add(rail);
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(40, 0.1, 0.04), std(0x3a2416, 0.6)); skirt.position.set(0, 0.05, -0.76); indoors.add(skirt);

  // ---- floor: boards running toward the TV, and a braided rug under the couch
  const boards = tex(256, 256, (g) => {
    g.fillStyle = '#6b4a30'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) { g.fillStyle = ['#6b4a30', '#73512f', '#644329', '#6f4d33'][i % 4]; g.fillRect(i * 32, 0, 32, 256); g.fillStyle = 'rgba(25,12,4,.6)'; g.fillRect(i * 32, 0, 1.5, 256); g.fillRect(i * 32, (i * 71) % 256, 32, 1.5); }
  }, 16, 6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), std(0xffffff, 0.62, { map: boards })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 7.2); indoors.add(floor);
  const rugT = tex(256, 256, (g) => {
    const rings = ['#7a2e2a', '#d8c7a0', '#33524c', '#b9772e', '#7a2e2a', '#d8c7a0', '#5b2520'];
    rings.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.ellipse(128, 128, 126 - i * 17, 126 - i * 17, 0, 0, Math.PI * 2); g.fill(); });
    g.strokeStyle = 'rgba(20,10,6,.22)'; g.lineWidth = 1; for (let r = 8; r < 126; r += 4.2) { g.beginPath(); g.ellipse(128, 128, r, r, 0, 0, Math.PI * 2); g.stroke(); }
  });
  rugT.wrapS = rugT.wrapT = THREE.ClampToEdgeWrapping;
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ map: rugT, roughness: 1, transparent: true })); rug.rotation.x = -Math.PI / 2; rug.scale.set(2.25, 1.15, 1); rug.position.set(0, 0.012, 0.75); indoors.add(rug);

  // ---- the lamp at Mom's end, a plant at Dad's, and what hangs on the wall
  const lampG = new THREE.Group(); lampG.position.set(2.2, 0, -0.25);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.75, 10), std(0xb08a3e, 0.35, { metalness: 0.8 })); pole.position.y = 0.875;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.04, 20), std(0xb08a3e, 0.35, { metalness: 0.8 })); foot.position.y = 0.02;
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.33, 0.4, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xf0c888, emissive: 0xffb45a, emissiveIntensity: 0.9, roughness: 0.9, side: THREE.DoubleSide })); shade.position.y = 1.86;
  lampG.add(pole, foot, shade); indoors.add(lampG);
  const lampGlow = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), new THREE.MeshBasicMaterial({ map: glow('rgba(255,196,120,.55)', 'rgba(255,170,90,0)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  lampGlow.position.set(2.1, 1.95, -0.74); indoors.add(lampGlow);
  const lamp = new THREE.PointLight(0xffc27a, 5.5, 7, 1.6); lamp.position.set(2.05, 1.8, 0.35); indoors.add(lamp);

  const plant = new THREE.Group(); plant.position.set(-2.15, 0, -0.2);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.16, 0.34, 18), std(0xa5562f, 0.8)); pot.position.y = 0.17; plant.add(pot);
  const leafM = std(0x2f5a36, 0.6, { side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + 0.3, len = 0.62 + (i % 3) * 0.2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), leafM); leaf.scale.set(0.085, len * 0.5, 0.02);
    const st = new THREE.Group(); st.position.y = 0.34; st.rotation.set(0, a, 0); leaf.position.y = len * 0.5; const tip = new THREE.Group(); tip.rotation.z = 0.35 + (i % 4) * 0.17; tip.add(leaf); st.add(tip); plant.add(st);
  }
  indoors.add(plant);

  const frames: THREE.Group[] = [];
  const frame = (x: number, y: number, w: number, h: number, rz: number, paint: (g: CanvasRenderingContext2D) => void) => {
    // hung from a nail at the top middle, so a knock makes it swing about the nail (round 8)
    const f = new THREE.Group(); f.position.set(x, y + h / 2, -0.76); f.rotation.z = rz; f.userData.rz = rz; frames.push(f);
    const bx = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.04), std(0x8a6a34, 0.45, { metalness: 0.4 })); bx.position.y = -h / 2; f.add(bx);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std(0xffffff, 0.9, { map: tex(128, 96, paint) })); p.position.set(0, -h / 2, 0.022); f.add(p);
    indoors.add(f);
  };
  // a lake in the hills, the kind of print every house had
  frame(-0.55, 2.42, 1.0, 0.7, 0.012, (g) => {
    const s = g.createLinearGradient(0, 0, 0, 60); s.addColorStop(0, '#e8c58a'); s.addColorStop(1, '#d59a6a'); g.fillStyle = s; g.fillRect(0, 0, 128, 96);
    g.fillStyle = '#5d6f6a'; g.beginPath(); g.moveTo(0, 58); g.lineTo(30, 30); g.lineTo(52, 50); g.lineTo(78, 24); g.lineTo(128, 56); g.lineTo(128, 96); g.lineTo(0, 96); g.fill();
    g.fillStyle = '#3f5a58'; g.fillRect(0, 60, 128, 36); g.fillStyle = 'rgba(232,197,138,.5)'; g.fillRect(56, 62, 30, 2); g.fillRect(48, 68, 44, 1.5);
    g.fillStyle = '#26382f'; for (let i = 0; i < 9; i++) { const x = 4 + i * 5; g.beginPath(); g.moveTo(x, 62); g.lineTo(x + 3, 44 - (i % 3) * 4); g.lineTo(x + 6, 62); g.fill(); }
  });
  // and a small crooked one of the dog
  frame(0.62, 2.36, 0.4, 0.5, -0.07, (g) => {
    g.fillStyle = '#c9b48a'; g.fillRect(0, 0, 128, 96);
    g.fillStyle = '#d9b27c'; g.beginPath(); g.ellipse(64, 54, 30, 27, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2a211c'; g.beginPath(); g.ellipse(64, 62, 17, 13, 0, 0, Math.PI * 2); g.fill();
    for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(64 + sx * 27, 34, 9, 12, sx * 0.5, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(64 + sx * 12, 46, 4.5, 0, Math.PI * 2); g.fill(); }
  });

  // ---- the TV is where the camera is: its light flickers on everybody
  const tv = new THREE.PointLight(0x8fb4ff, 3.2, 12, 1.4); tv.position.set(0.2, 1.1, 4.6); indoors.add(tv);

  // ---- the crack between the seat and the back. It glows a little when the couch hums.
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 0.5), new THREE.MeshBasicMaterial({ map: glow('rgba(160,255,225,1)', 'rgba(120,255,220,0)'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  crack.position.set(0, SEAT_Y + 0.07, 0.07); group.add(crack);

  // ---- outside, the evening they found it: the curb, a lawn, a street light, and the sign
  const curb = new THREE.Group(); curb.visible = false; group.add(curb);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), std(0x2b2a30, 0.95)); road.rotation.x = -Math.PI / 2; road.position.set(0, -0.12, 7.1); curb.add(road);
  const walk = new THREE.Mesh(new THREE.BoxGeometry(40, 0.12, 2.6), std(0x8d8a84, 0.95)); walk.position.set(0, -0.06, 0.1); curb.add(walk);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(40, 8), std(0x2f4a2c, 1)); lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, 0.005, -5.2); curb.add(lawn);
  const skyT = tex(8, 128, (g) => { const s = g.createLinearGradient(0, 0, 0, 128); s.addColorStop(0, '#191a3a'); s.addColorStop(0.55, '#4a3560'); s.addColorStop(0.8, '#c8704e'); s.addColorStop(1, '#f0b060'); g.fillStyle = s; g.fillRect(0, 0, 8, 128); });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(70, 16), new THREE.MeshBasicMaterial({ map: skyT, fog: false })); sky.position.set(0, 6.4, -14); curb.add(sky);
  const dark = new THREE.MeshBasicMaterial({ color: 0x15131f, fog: false });
  // the street's houses and trees, black against the last of the light. The one right behind the couch has no lights on.
  const lit = new THREE.MeshBasicMaterial({ color: 0xffc97a, fog: false });
  for (const [x, w, h, wins] of [[-10.4, 3.0, 1.5, 2], [-6.9, 2.7, 1.75, 1], [-3.5, 3.1, 1.45, 2], [0.15, 3.3, 1.8, 0], [3.9, 2.8, 1.5, 1], [7.3, 3.2, 1.7, 2], [10.8, 2.8, 1.5, 1]] as const) {
    const sh = new THREE.Shape(); const e = w / 2 + 0.16, pk = h + w * 0.3;
    sh.moveTo(-w / 2, 0); sh.lineTo(-w / 2, h); sh.lineTo(-e, h); sh.lineTo(0, pk); sh.lineTo(e, h); sh.lineTo(w / 2, h); sh.lineTo(w / 2, 0); sh.closePath();
    const b = new THREE.Mesh(new THREE.ShapeGeometry(sh), dark); b.position.set(x, 0, -9); curb.add(b);
    const ch = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.75), dark); ch.position.set(x + w * 0.24, h + w * 0.2, -9); curb.add(ch);
    for (let i = 0; i < wins; i++) { const win = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.42), lit); win.position.set(x + (i ? -0.26 : 0.3) * w, h * 0.62, -8.98); curb.add(win); }
  }
  for (const [x, r] of [[-8.7, 1.25], [-5.2, 1.0], [-1.75, 1.2], [2.1, 0.95], [5.6, 1.3], [9.1, 1.05], [-12.4, 1.2], [12.6, 1.1]] as const) { const t = new THREE.Mesh(new THREE.CircleGeometry(r, 16), dark); t.scale.set(0.82, 1.15, 1); t.position.set(x, 1.0 + r, -8.6); curb.add(t); const tr = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 1.3), dark); tr.position.set(x, 0.6, -8.6); curb.add(tr); }
  const hedge = new THREE.Mesh(new THREE.PlaneGeometry(40, 0.62), dark); hedge.position.set(0, 0.31, -8.4); curb.add(hedge);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 3.9, 8), std(0x2a2c30, 0.6)); post.position.set(1.8, 1.95, -0.7); curb.add(post);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 0.05), std(0x2a2c30, 0.6)); arm.position.set(1.45, 3.88, -0.7); curb.add(arm);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a8, fog: false })); bulb.position.set(1.1, 3.8, -0.7); curb.add(bulb);
  const cone = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 4.4), new THREE.MeshBasicMaterial({ map: tex(128, 128, (g) => { const s = g.createLinearGradient(0, 0, 0, 128); s.addColorStop(0, 'rgba(255,214,150,.5)'); s.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = s; g.beginPath(); g.moveTo(58, 0); g.lineTo(70, 0); g.lineTo(128, 128); g.lineTo(0, 128); g.fill(); }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  cone.position.set(1.1, 1.62, -0.72); curb.add(cone);

  // the sign: a flap of cardboard propped on the seat. FREE, and under that, smaller, please.
  const sign = new THREE.Group(); sign.visible = false; group.add(sign);
  const card = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.66), new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide, map: tex(256, 184, (g) => {
    g.fillStyle = '#b9925c'; g.fillRect(0, 0, 256, 184);
    g.strokeStyle = 'rgba(90,60,25,.25)'; g.lineWidth = 1; for (let y = 6; y < 184; y += 7) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
    g.fillStyle = '#17120e'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = "92px 'Permanent Marker','Comic Sans MS',cursive"; g.fillText('FREE', 128, 74);
    g.font = "34px 'Permanent Marker','Comic Sans MS',cursive"; g.fillText('please', 150, 142);
  }) }));
  card.position.set(0, SEAT_Y + 0.335, 0.3); card.rotation.x = -0.24; card.rotation.z = -0.045; sign.add(card);

  function update(_dt: number, t: number, hum: number) {
    // the TV: a slow drift with the odd cut to a brighter scene
    const cut = Math.floor(t * 0.45), r = Math.abs(Math.sin(cut * 91.7)) % 1;
    tv.intensity = 2.2 + r * 1.9 + Math.sin(t * 13) * 0.12 + Math.sin(t * 2.1) * 0.25;
    tv.color.setHSL(0.58 + r * 0.1, 0.55, 0.72);
    // the hum: a breath every few seconds, stronger when the couch is waking up
    const breath = Math.pow(Math.max(0, Math.sin(t * 0.9)), 6);
    (crack.material as THREE.MeshBasicMaterial).opacity = Math.min(1, 0.05 + breath * 0.3 + hum * 0.95);
    crack.scale.set(1, 1 + hum * 2.2, 1);
    (shade.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.9 - hum * 0.35 * (0.5 + 0.5 * Math.sin(t * 40));
  }
  return { group, couch, frames, lamp, tv, crack, sign, curb, indoors, update };
}

/** How high a seated body's hips are above the soles of their feet when they stand, in game units. */
export function hipHeight(h: CastHero) {
  const hips = h.nodes.Hips; if (!hips) return 0.8;
  h.root.updateMatrixWorld(true);
  const p = new THREE.Vector3(); hips.getWorldPosition(p);
  return p.y - h.root.getWorldPosition(new THREE.Vector3()).y;
}

/** head-and-shoulders snapshots of the family for the picker: drawn once with the game's own renderer, under the loading screen */
export function snapFaces(renderer: THREE.WebGLRenderer, heroes: CastHero[], env: THREE.Texture | null): string[] {
  const S = 160, out: string[] = [];
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xe9dcc0);
  if (env) { scene.environment = env; (scene as any).environmentIntensity = 0.5; }
  const hemi = new THREE.HemisphereLight(0xfff0dc, 0x8a6a58, 1.5), key = new THREE.DirectionalLight(0xfff1d6, 2.4); key.position.set(1.5, 2.5, 4);
  scene.add(hemi, key);
  const cam = new THREE.PerspectiveCamera(24, 1, 0.05, 30); cam.layers.enableAll();
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g2 = cv.getContext('2d')!;
  const size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio();
  renderer.setPixelRatio(1); renderer.setSize(S, S, false);
  const head = new THREE.Vector3();
  for (const h of heroes) {
    const parent = h.root.parent, pos = h.root.position.clone(), rot = h.root.rotation.clone();
    scene.add(h.root); h.root.position.set(0, 0, 0); h.twirl = h.name === 'George' ? 0.45 : 0.22;
    h.update(0.001); h.twirl = 0; h.root.updateMatrixWorld(true);
    (h.nodes.Head ?? h.root).getWorldPosition(head);
    const dog = h.name === 'George', r = dog ? 0.34 : 0.4;
    cam.position.set(head.x + 0.1, head.y + (dog ? 0.1 : 0.14), head.z + r / Math.tan(THREE.MathUtils.degToRad(12)));
    cam.lookAt(head.x, head.y + (dog ? 0.02 : 0.1), head.z);
    renderer.render(scene, cam);
    g2.clearRect(0, 0, S, S); g2.drawImage(renderer.domElement, 0, 0, S, S);
    out.push(cv.toDataURL('image/jpeg', 0.86));
    scene.remove(h.root); h.root.position.copy(pos); h.root.rotation.copy(rot); if (parent) parent.add(h.root);
  }
  renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y, false);
  return out;
}

// ---------------------------------------------------------------- round 5: the living room fills up (Luke 2026-12-01)
// A full find jar puts something in the room, so the start screen shows how far the family has got before you even
// tap. Everything sits where a phone sees it: the wall either side of the pictures, a little shelf, the couch arms.
// Phone view at the wall reaches about x ±1.7; the couch is ±1.41 wide, its arms are at ±ARM_X, ARM_Y high.
export interface Rewards { group: THREE.Group; set(full: Set<string>): void }
export function makeRewards(): Rewards {
  const group = new THREE.Group(); const parts: Record<string, THREE.Object3D[]> = {};
  const put = (id: string, o: THREE.Object3D) => { (parts[id] ||= []).push(o); o.visible = false; group.add(o); };
  const wood = std(0x6a4426, 0.6);
  const shelf = (x: number, y: number, w: number) => {
    const g = new THREE.Group(); g.position.set(x, y, -0.68);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, 0.2), wood); g.add(b);
    for (const sx of [-1, 1]) { const br = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.12, 0.12), std(0x2a2a2e, 0.5, { metalness: 0.6 })); br.position.set(sx * (w / 2 - 0.08), -0.07, -0.03); g.add(br); }
    return g;
  };
  // Iris's drawing, taped to the wall: the couch from the inside, in purple crayon
  {
    const g = new THREE.Group(); g.position.set(1.24, 2.38, -0.755); g.rotation.z = 0.07;
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.34), std(0xc9c2b2, 0.95, { map: tex(256, 198, (x) => {
      x.fillStyle = '#fbf8f0'; x.fillRect(0, 0, 256, 198);
      x.strokeStyle = '#5a28a8'; x.lineWidth = 9; x.lineCap = 'round'; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(30, 150); x.lineTo(30, 95); x.quadraticCurveTo(30, 70, 60, 72); x.lineTo(196, 72); x.quadraticCurveTo(226, 70, 226, 95); x.lineTo(226, 150); x.lineTo(30, 150); x.stroke();
      x.beginPath(); x.moveTo(30, 118); x.lineTo(226, 118); x.stroke();
      for (const fx of [70, 105, 150, 185]) { x.beginPath(); x.arc(fx, 44, 13, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.moveTo(fx, 59); x.lineTo(fx, 80); x.stroke(); }
      x.strokeStyle = '#d23c30'; x.lineWidth = 8; x.beginPath(); x.moveTo(128, 175); x.lineTo(128, 150); x.stroke();
      x.fillStyle = '#f2c14e'; x.beginPath(); x.arc(220, 28, 16, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#5a28a8'; x.font = 'bold 30px Georgia'; x.fillText('IRIS', 14, 34);
    }) }));
    g.add(paper);
    for (const sx of [-1, 1]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.035), std(0xeee2be, 0.9)); t.position.set(sx * 0.17, 0.165, 0.003); t.rotation.z = sx * 0.5; g.add(t); }
    put('drawing', g);
  }
  // the right-hand shelf: the birthday cake and Game Night (the shelf comes with whichever is there first)
  const shelfR = shelf(1.32, 1.64, 0.62); put('cake', shelfR); put('game', shelfR);
  {
    const g = new THREE.Group(); g.position.set(1.17, 1.66, -0.66);
    const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 22), std(0xf6e9d8, 0.7)); cake.position.y = 0.05; g.add(cake);
    const icing = new THREE.Mesh(new THREE.CylinderGeometry(0.113, 0.113, 0.025, 22), std(0xe8608a, 0.5)); icing.position.y = 0.09; g.add(icing);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.01, 22), std(0xffffff, 0.3)); g.add(plate);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, c = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6), std(i % 2 ? 0xf4f1ea : 0xe8608a)); c.position.set(Math.cos(a) * 0.06, 0.13, Math.sin(a) * 0.06); g.add(c);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffd27a })); fl.scale.y = 1.7; fl.position.set(c.position.x, 0.172, c.position.z); g.add(fl); }
    put('cake', g);
  }
  {
    const g = new THREE.Group(); g.position.set(1.45, 1.66, -0.68); g.rotation.y = -0.25;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.17), std(0x2f6f9a, 0.6)); box.position.y = 0.025; g.add(box);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.262, 0.012, 0.172), std(0xe2574c, 0.6)); lid.position.y = 0.054; g.add(lid);
    const die = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.045), std(0xf6f1e6, 0.3)); die.position.set(0.05, 0.083, 0.02); die.rotation.y = 0.5; g.add(die);
    const mb = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 8), new THREE.MeshPhysicalMaterial({ color: 0x9fe0ff, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.8 })); mb.position.set(-0.06, 0.084, 0.03); g.add(mb);
    put('game', g);
  }
  // the left-hand shelf, high up: the brick castle
  put('castle', shelf(-1.36, 2.5, 0.5));
  {
    const g = new THREE.Group(); g.position.set(-1.36, 2.52, -0.66);
    const cols = [0xd8402f, 0x2f6fd8, 0xf2c14e, 0x3a9a4a];
    const brick = (x: number, y: number, w: number, c: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.08), std(c, 0.3)); b.position.set(x, y, 0); g.add(b);
      for (let k = 0; k < Math.round(w / 0.05); k++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.014, 8), std(c, 0.3)); st.position.set(x - w / 2 + 0.025 + k * 0.05, y + 0.032, 0); g.add(st); } };
    brick(-0.12, 0.025, 0.1, cols[0]); brick(0, 0.025, 0.1, cols[1]); brick(0.12, 0.025, 0.1, cols[2]);
    brick(-0.06, 0.075, 0.1, cols[3]); brick(0.06, 0.075, 0.1, cols[0]);
    brick(-0.12, 0.125, 0.05, cols[1]); brick(0.12, 0.125, 0.05, cols[3]); brick(0, 0.125, 0.05, cols[2]);
    brick(-0.12, 0.175, 0.05, cols[2]); brick(0.12, 0.175, 0.05, cols[1]);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.04), new THREE.MeshStandardMaterial({ color: 0xe2574c, side: THREE.DoubleSide })); flag.position.set(0.15, 0.27, 0); g.add(flag);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.1, 5), std(0x2a2420)); pole.position.set(0.12, 0.25, 0); g.add(pole);
    put('castle', g);
  }
  // Dad's old guitar, hanging on the wall behind his end of the couch
  {
    const g = new THREE.Group(); g.position.set(-1.42, 1.62, -0.69); g.rotation.z = 0.12;
    const s = new THREE.Shape(); s.moveTo(0, -0.3); s.bezierCurveTo(0.2, -0.3, 0.22, -0.12, 0.13, -0.02); s.bezierCurveTo(0.1, 0.02, 0.16, 0.09, 0.15, 0.13); s.bezierCurveTo(0.14, 0.22, -0.14, 0.22, -0.15, 0.13); s.bezierCurveTo(-0.16, 0.09, -0.1, 0.02, -0.13, -0.02); s.bezierCurveTo(-0.22, -0.12, -0.2, -0.3, 0, -0.3);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }), std(0xb8682a, 0.35, { metalness: 0.05 })); g.add(body);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.045, 18), std(0x1a120c, 1)); hole.position.set(0, -0.02, 0.072); g.add(hole);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.46, 0.03), std(0x4a2c18, 0.5)); neck.position.set(0, 0.4, 0.04); g.add(neck);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.03), std(0x2a1a10, 0.5)); head.position.set(0, 0.68, 0.04); g.add(head);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.02), std(0x2a1a10)); bridge.position.set(0, -0.18, 0.075); g.add(bridge);
    for (let k = -1.5; k <= 1.5; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.82, 0.002), std(0xdedede, 0.3, { metalness: 0.9 })); st.position.set(k * 0.01, 0.23, 0.085); g.add(st); }
    put('band', g);
  }
  // George's dog bed, on his arm of the couch
  {
    const g = new THREE.Group(); g.position.set(ARM_X + 0.02, ARM_Y - 0.005, 0.2);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 10, 28), std(0x7a3a3a, 0.95)); rim.rotation.x = Math.PI / 2; rim.scale.set(1.05, 1.2, 1); rim.position.y = 0.04; g.add(rim);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 24), std(0xd8c7a0, 0.95)); pad.scale.z = 1.2; pad.position.y = 0.02; g.add(pad);
    put('bed', g);
  }
  // the mouse who moved in: on the top of the couch back at Mom's end, with its cheese
  {
    const g = new THREE.Group(); g.position.set(0.98, BACK_Y + 0.005, -0.2); g.rotation.y = -0.5;
    const grey = std(0x8a8480, 0.85), pink = std(0xe8a0a8, 0.7);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), grey); body.scale.set(1, 0.85, 1.4); body.position.y = 0.04; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 9), grey); head.scale.z = 1.3; head.position.set(0, 0.06, 0.07); g.add(head);
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), pink); e.position.set(sx * 0.024, 0.095, 0.06); g.add(e);
      const ey = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 5), std(0x111111, 0.2)); ey.position.set(sx * 0.014, 0.07, 0.105); g.add(ey); }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 5), pink); nose.position.set(0, 0.058, 0.115); g.add(nose);
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.004, 4, 16, Math.PI), pink); tail.position.set(0.05, 0.02, -0.07); tail.rotation.set(Math.PI / 2, 0, 0.4); g.add(tail);
    const cheese = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 3, 1, false, 0, Math.PI / 3 * 2), std(0xf2c14e, 0.6)); cheese.position.set(-0.08, 0.02, 0.05); g.add(cheese);
    put('mouse', g);
  }
  // Mister Toes, the sock puppet, on Dad's arm of the couch
  {
    const g = new THREE.Group(); g.position.set(-ARM_X - 0.02, ARM_Y + 0.02, 0.22); g.rotation.set(0, 0.35, 0);
    const m = std(0x5a8a9a, 0.95);
    const sock = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.16, 4, 12), m); sock.rotation.z = Math.PI / 2 - 0.25; sock.position.y = 0.06; g.add(sock);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 6, 14), std(0xe8e0d0)); band.rotation.y = Math.PI / 2; band.rotation.x = 0.25; band.position.set(-0.11, 0.03, 0); g.add(band);
    for (const sz of [-1, 1]) { const ey = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), std(0xffffff, 0.4)); ey.position.set(0.08, 0.12, sz * 0.03); g.add(ey);
      const pu = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), std(0x111111, 0.3)); pu.position.set(0.095, 0.122, sz * 0.032 + 0.008); g.add(pu); }
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 5, 12, Math.PI), std(0xc8352f, 0.6)); mouth.position.set(0.13, 0.07, 0); mouth.rotation.set(0, Math.PI / 2, Math.PI); g.add(mouth);
    put('puppet', g);
  }
  // Mom's night out: her handbag, at her feet
  {
    const g = new THREE.Group(); g.position.set(1.18, 0, 0.62); g.rotation.y = -0.4;
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.1), std(0xa8303a, 0.45)); bag.position.y = 0.09; g.add(bag);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.262, 0.08, 0.102), std(0x8a2430, 0.45)); flap.position.y = 0.145; g.add(flap);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 0.01), std(0xe0b050, 0.3, { metalness: 0.9 })); clasp.position.set(0, 0.11, 0.053); g.add(clasp);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.008, 6, 20, Math.PI), std(0x8a2430, 0.5)); strap.position.y = 0.18; g.add(strap);
    put('night', g);
  }
  return {
    group,
    set(full) { for (const [id, list] of Object.entries(parts)) for (const o of list) o.visible = full.has(id); shelfR.visible = full.has('cake') || full.has('game'); },
  };
}
