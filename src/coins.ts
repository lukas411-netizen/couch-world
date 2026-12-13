// Lost change. Everybody checks a couch for pennies, so pennies float back first; the silver
// ones (a dime, a quarter) sank deeper and are rarer the more they are worth.
import * as THREE from 'three';

export type CoinValue = 1 | 10 | 25;
interface Look { r: number; hi: string; mid: string; lo: string; ink: string; lite: string; edge: number; glow: number; label: string; font: number }
const LOOKS: Record<CoinValue, Look> = {
  // round 17 (Luke: "an image on the face that helps to identify them as pennies and not cheesecake pie crust"): a bright
  // new copper penny with a big 1¢ struck on it
  1: { r: 0.28, hi: '#ffd9a8', mid: '#e8894a', lo: '#b4551f', ink: '#7a3410', lite: '#fff0d8', edge: 0xe9dcb8, glow: 0x6a5a30, label: '1¢', font: 62 },
  10: { r: 0.215, hi: '#ffffff', mid: '#cfd6de', lo: '#8892a0', ink: '#5a6472', lite: '#ffffff', edge: 0xc4ccd6, glow: 0x4a5564, label: '10', font: 58 },
  25: { r: 0.36, hi: '#ffffff', mid: '#d6dce4', lo: '#8a94a2', ink: '#56606e', lite: '#ffffff', edge: 0xccd3dc, glow: 0x566274, label: '25', font: 62 },
};

/** Luke 2026-12-05: buttons are the money. Luke 2026-12-07: "we have two buttons, the cream colour and the red. lets go with the
 *  red": a classic red four-hole shirt button (the red of Dad's flannel): a raised rim, a dished middle, a bar of shine */
function buttonFace() {
  const t = new THREE.CanvasTexture(buttonCanvas()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
/** Luke 2026-12-07: "make sure they look like that when spinning and in the tally": the flat buttons on the page (the counter,
 *  the one that flies, the ticket) are this same picture, with the shine and the soft edge the lit 3D one has */
export function buttonPicURL() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  g.save(); g.beginPath(); g.arc(64, 64, 63, 0, 7); g.clip(); g.drawImage(buttonCanvas(), 0, 0);
  const sh = g.createRadialGradient(44, 34, 4, 64, 64, 70); sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(60,0,0,.35)');
  g.fillStyle = sh; g.fillRect(0, 0, 128, 128); g.restore();
  return c.toDataURL('image/png');
}
function buttonCanvas() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const rg = g.createRadialGradient(48, 40, 6, 64, 64, 68);
  rg.addColorStop(0, '#ff8f7c'); rg.addColorStop(0.6, '#d63c2c'); rg.addColorStop(1, '#8a1a12');
  g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
  g.lineWidth = 9; g.strokeStyle = '#ec5a45'; g.beginPath(); g.arc(64, 64, 55, 0, 7); g.stroke();          // the rim
  g.lineWidth = 3; g.strokeStyle = '#6a120c'; g.beginPath(); g.arc(64, 64, 49, 0, 7); g.stroke(); g.beginPath(); g.arc(64, 64, 61, 0, 7); g.stroke();
  const dg = g.createRadialGradient(64, 70, 4, 64, 64, 46); dg.addColorStop(0, '#d84432'); dg.addColorStop(1, '#a82a1c');
  g.fillStyle = dg; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.fill();                                       // the dish
  for (const [x, y] of [[49, 49], [79, 49], [49, 79], [79, 79]]) {                                          // four holes
    g.fillStyle = '#4a0e08'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill();
    g.fillStyle = '#1e0604'; g.beginPath(); g.arc(x - 1, y - 1, 6.5, 0, 7); g.fill();
    g.strokeStyle = '#ff9a86'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 10, 0.6, 2.4); g.stroke();
  }
  g.save(); g.beginPath(); g.arc(64, 64, 58, 0, 7); g.clip(); g.globalAlpha = 0.45; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(40, 30, 30, 10, -0.7, 0, 7); g.fill(); g.restore();
  return c;
}
function face(L: Look, silver: boolean) {
  if (!silver) return buttonFace();
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const rg = g.createRadialGradient(50, 44, 6, 64, 64, 66);
  rg.addColorStop(0, L.hi); rg.addColorStop(0.55, L.mid); rg.addColorStop(1, L.lo);
  g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
  g.lineWidth = 5; g.strokeStyle = L.ink; g.beginPath(); g.arc(64, 64, 55, 0, 7); g.stroke();
  g.lineWidth = 2; g.strokeStyle = L.lite; g.beginPath(); g.arc(64, 64, 59, 0, 7); g.stroke();
  if (silver) {   // a milled edge: fine ticks all the way round
    g.strokeStyle = L.ink; g.lineWidth = 2;
    for (let i = 0; i < 56; i++) { const a = i / 56 * Math.PI * 2; g.beginPath(); g.moveTo(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58); g.lineTo(64 + Math.cos(a) * 64, 64 + Math.sin(a) * 64); g.stroke(); }
  } else {
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; g.fillStyle = '#ffe2bd'; g.beginPath(); g.arc(64 + Math.cos(a) * 49, 64 + Math.sin(a) * 49, 2, 0, 7); g.fill(); }
    // a bright crescent of shine across the top left, the way a new coin catches the light
    g.save(); g.beginPath(); g.arc(64, 64, 44, 0, 7); g.clip(); g.globalAlpha = 0.45; g.fillStyle = '#fff6e6'; g.beginPath(); g.ellipse(40, 34, 34, 15, -0.7, 0, 7); g.fill(); g.restore();
  }
  g.font = `400 ${L.font}px 'Alfa Slab One', Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = L.ink; g.fillText(L.label, 66, 70); g.fillStyle = L.lite; g.fillText(L.label, 62, 66); g.fillStyle = silver ? '#7c8694' : '#a8480f'; g.fillText(L.label, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

const cache = new Map<CoinValue, { geo: THREE.BufferGeometry; mats: THREE.Material[] }>();
function kit(v: CoinValue) {
  if (!cache.has(v)) {
    const L = LOOKS[v], silver = v !== 1;
    // turned so the number stands upright on the face toward the camera; the other face gets its picture turned to match
    const geo = new THREE.CylinderGeometry(L.r, L.r, v === 25 ? 0.06 : v === 1 ? 0.075 : 0.045, 32); geo.rotateY(Math.PI / 2); geo.rotateX(Math.PI / 2);
    const front = face(L, silver), back = front.clone(); back.center.set(0.5, 0.5); back.rotation = Math.PI; back.needsUpdate = true;
    const look = { metalness: silver ? 0.5 : 0.05, roughness: silver ? 0.3 : 0.18, emissive: L.glow, emissiveIntensity: silver ? 0.9 : 0.8, ...(silver ? {} : { emissiveMap: front }) };
    const edgeM = new THREE.MeshStandardMaterial({ color: L.edge, metalness: 0.4, roughness: 0.4, emissive: L.glow, emissiveIntensity: 0.5 });
    if (!silver) { (look as any).emissive = 0xffffff; (look as any).emissiveIntensity = 0.3; }
    cache.set(v, { geo, mats: [edgeM, new THREE.MeshStandardMaterial({ map: front, ...look }), new THREE.MeshStandardMaterial({ map: back, ...look })] });
  }
  return cache.get(v)!;
}
/** a flat struck coin, face to the camera */
export function coinMesh(v: CoinValue = 1) {
  const k = kit(v), g = new THREE.Group();
  g.add(new THREE.Mesh(k.geo, k.mats));
  return g;
}
export const coinR = (v: CoinValue) => LOOKS[v].r;

// ---- round 17 (Luke: "the pennies should have a shimmer or an aura or something that makes them look juicy to grab"):
// a soft warm glow behind every penny, and a four-point glint that winks across its face. Two tiny shared textures.
const dot = (draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = c.height = 64; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
let auraM: THREE.SpriteMaterial | undefined, glintT: THREE.Texture | undefined;
/** adds the glow and the glint to a penny; pennyShimmer() moves them each frame */
export function pennyAura(g: THREE.Group) {
  auraM ??= new THREE.SpriteMaterial({ map: dot((c) => { const r = c.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(255,214,140,.95)'); r.addColorStop(0.45, 'rgba(255,170,80,.4)'); r.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); }), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
  glintT ??= dot((c) => { c.translate(32, 32); c.fillStyle = '#fff'; for (let k = 0; k < 2; k++) { c.rotate(Math.PI / 2 * k); c.beginPath(); c.moveTo(0, -30); c.quadraticCurveTo(2.5, -2.5, 30, 0); c.quadraticCurveTo(2.5, 2.5, 0, 30); c.quadraticCurveTo(-2.5, 2.5, -30, 0); c.quadraticCurveTo(-2.5, -2.5, 0, -30); c.fill(); } });
  const aura = new THREE.Sprite(auraM); aura.name = 'aura'; aura.position.z = -0.12; aura.scale.setScalar(1.25); aura.renderOrder = -1;
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintT, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, fog: false, opacity: 0 })); glint.name = 'glint'; glint.position.z = 0.1;
  const hold = new THREE.Group(); hold.name = 'shim'; hold.add(aura, glint); g.add(hold);
}
export function pennyShimmer(g: THREE.Object3D, t: number) {
  const hold = g.getObjectByName('shim'); if (!hold) return;
  hold.rotation.y = -g.rotation.y;   // the glow faces the camera while the coin turns
  const aura = hold.children[0] as THREE.Sprite, glint = hold.children[1] as THREE.Sprite;
  aura.scale.setScalar(1.2 + 0.14 * Math.sin(t * 4.2));
  // a glint every 1.6 s: it flares, turns a little and is gone
  const u = (t % 1.6) / 0.42, on = u < 1 ? Math.sin(Math.PI * u) : 0;
  (glint.material as THREE.SpriteMaterial).opacity = on; glint.scale.setScalar(0.12 + on * 0.5); (glint.material as THREE.SpriteMaterial).rotation = t * 1.5;
  glint.position.set(-0.07 + 0.14 * ((Math.floor(t / 1.6) * 0.37) % 1), 0.07, 0.12);
}
