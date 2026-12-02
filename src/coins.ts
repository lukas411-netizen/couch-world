// Lost change. Everybody checks a couch for pennies, so pennies float back first; the silver
// ones (a dime, a quarter) sank deeper and are rarer the more they are worth.
import * as THREE from 'three';

export type CoinValue = 1 | 10 | 25;
interface Look { r: number; hi: string; mid: string; lo: string; ink: string; lite: string; edge: number; glow: number; label: string; font: number }
const LOOKS: Record<CoinValue, Look> = {
  1: { r: 0.25, hi: '#f0b383', mid: '#c8763f', lo: '#8f4a22', ink: '#74381a', lite: '#f8cfa8', edge: 0xb5683a, glow: 0x5a2a10, label: '1', font: 74 },
  10: { r: 0.215, hi: '#ffffff', mid: '#cfd6de', lo: '#8892a0', ink: '#5a6472', lite: '#ffffff', edge: 0xc4ccd6, glow: 0x4a5564, label: '10', font: 58 },
  25: { r: 0.36, hi: '#ffffff', mid: '#d6dce4', lo: '#8a94a2', ink: '#56606e', lite: '#ffffff', edge: 0xccd3dc, glow: 0x566274, label: '25', font: 62 },
};

function face(L: Look, silver: boolean) {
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
  } else for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; g.fillStyle = '#eeb98f'; g.beginPath(); g.arc(64 + Math.cos(a) * 49, 64 + Math.sin(a) * 49, 1.8, 0, 7); g.fill(); }
  g.font = `400 ${L.font}px 'Alfa Slab One', Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = L.ink; g.fillText(L.label, 66, 70); g.fillStyle = L.lite; g.fillText(L.label, 62, 66); g.fillStyle = silver ? '#7c8694' : '#d48a55'; g.fillText(L.label, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

const cache = new Map<CoinValue, { geo: THREE.BufferGeometry; mats: THREE.Material[] }>();
function kit(v: CoinValue) {
  if (!cache.has(v)) {
    const L = LOOKS[v], silver = v !== 1;
    // turned so the number stands upright on the face toward the camera; the other face gets its picture turned to match
    const geo = new THREE.CylinderGeometry(L.r, L.r, v === 25 ? 0.06 : 0.045, 32); geo.rotateY(Math.PI / 2); geo.rotateX(Math.PI / 2);
    const front = face(L, silver), back = front.clone(); back.center.set(0.5, 0.5); back.rotation = Math.PI; back.needsUpdate = true;
    const look = { metalness: silver ? 0.5 : 0.35, roughness: silver ? 0.3 : 0.4, emissive: L.glow, emissiveIntensity: silver ? 0.9 : 0.55 };
    const edgeM = new THREE.MeshStandardMaterial({ color: L.edge, metalness: 0.4, roughness: 0.4, emissive: L.glow, emissiveIntensity: 0.5 });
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
