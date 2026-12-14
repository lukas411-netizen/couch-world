// Keeping the phone's graphics memory in check (Luke 2026-12-13: after playing a while Dad and the bugs went black).
// iPhones give a web page a fixed slice of graphics memory. Every bug kind came in twice (calm + hit) with a 768 px skin and
// Dad with a 2048 px one: once enough kinds had shown up the phone dropped the page's graphics and brought them back without
// the pictures, so everything wearing a model's skin came out black. Skins are drawn smaller here (a bug is a few hundred
// pixels on screen at most) and kept as a plain canvas, which the page can always upload again.
import * as THREE from 'three';

const KEYS = ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'alphaMap'] as const;
const done = new WeakSet<THREE.Texture>();

function shrinkTex(t: THREE.Texture, max: number) {
  if (done.has(t)) return; done.add(t);
  const im = t.image as { width?: number; height?: number } | undefined; const w = im?.width ?? 0, h = im?.height ?? 0; if (!w || !h) return;
  const k = Math.min(1, max / Math.max(w, h)), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const g = c.getContext('2d'); if (!g) return;
  try { g.drawImage(t.image as CanvasImageSource, 0, 0, cw, ch); } catch { return; }
  (t.image as { close?: () => void }).close?.();   // the full-size bitmap isn't needed any more
  t.image = c; t.needsUpdate = true;
}
/** every texture under `o` drawn at most `max` px on its long side, as a canvas */
export function shrinkTextures(o: THREE.Object3D, max: number) {
  o.traverse((m) => {
    const mats = (m as THREE.Mesh).material; if (!mats) return;
    for (const mt of Array.isArray(mats) ? mats : [mats]) for (const key of KEYS) { const t = (mt as unknown as Record<string, THREE.Texture | null>)[key]; if (t && (t as THREE.Texture).isTexture) shrinkTex(t, max); }
  });
}
