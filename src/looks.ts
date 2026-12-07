// Round 7 (2026-12-02): every floor of the standalone climb gets its own look. Before this the only thing that changed
// with height was the colour of one buttoned wall, and above 1,500 m the fog was nearly black, so it all looked alike.
// A look is: the cloth (or wood) the far wall is made of, what hangs in the air, what drifts far back, and the light.
// Everything here is background: greyed, far away and never the shape or colour of a seat or a pickup.
import * as THREE from 'three';
import { FLOORS } from './solo';

export type Pat = 'plainA' | 'plainB' | 'plainC' | 'plainF' | 'pine' | 'tuft' | 'weave' | 'cord' | 'knit' | 'quilt' | 'paisley' | 'lines' | 'wood' | 'tick' | 'stuff' | 'tacks' | 'plaid' | 'chevron' | 'felt' | 'seam' | 'button' | 'dawn';
export type Mote = 'dust' | 'crumb' | 'lint' | 'fluff' | 'glint' | 'draft' | 'warm' | 'thread' | 'static' | 'storm';
export interface Look { pat: Pat; mote: Mote; mix: Record<string, number>; tint: number; gain: number; every?: number }

const BASE = { spring: 2, jelly: 4, pencil: 1, card: 1, brick: 1, sock: 1, button: 1, thread: 1 };
// one per floor, in the order of FLOORS (solo.ts)
export const LOOKS: Look[] = [
  /* 0     Under the Cushions   */ { pat: 'tuft', mote: 'dust', mix: BASE, tint: 0xe8c8b0, gain: 1 },
  /* 50    The Crumb Layer      */ { pat: 'weave', mote: 'crumb', mix: { jelly: 3, pencil: 2, card: 2, brick: 2, button: 1 }, tint: 0xf0d0a0, gain: 1.25 },
  /* 100   The Springs          */ { pat: 'cord', mote: 'dust', mix: { spring: 8, jelly: 1, thread: 1 }, tint: 0xc8e0e0, gain: 1.2 },
  /* 160   Sock Country         */ { pat: 'knit', mote: 'lint', mix: { sock: 6, thread: 2, jelly: 2 }, tint: 0xc8d4f0, gain: 1.2 },
  /* 230   The Coin Seam        */ { pat: 'quilt', mote: 'glint', mix: { button: 3, thread: 2, jelly: 2, pencil: 1 }, tint: 0xf0e0a8, gain: 1.1 },
  /* 300   The Lining           */ { pat: 'paisley', mote: 'dust', mix: { thread: 3, card: 2, jelly: 2 }, tint: 0xd0c8f0, gain: 1.3 },
  /* 400   Channel 13           */ { pat: 'lines', mote: 'static', mix: { aerial: 4, card: 2, jelly: 2 }, tint: 0xc0f0dc, gain: 1.6 },
  /* 550   The Back of the Couch*/ { pat: 'wood', mote: 'dust', mix: { spring: 3, tack: 3, jelly: 2 }, tint: 0xf0d2a8, gain: 1.8 },
  /* 750   The Fold-Out Bed     */ { pat: 'tick', mote: 'fluff', mix: { spring: 4, puff: 3, sock: 1 }, tint: 0xf0d0e0, gain: 1.2 },
  /* 1000  Where the Light Stops*/ { pat: 'tuft', mote: 'dust', mix: { jelly: 1 }, tint: 0x9a98c0, gain: 1, every: 2.2 },
  /* 1500  The Stuffing         */ { pat: 'stuff', mote: 'fluff', mix: { puff: 8, thread: 1 }, tint: 0xfff0dc, gain: 1.3, every: 0.7 },
  /* 2000  The Lint Clouds      */ { pat: 'felt', mote: 'lint', mix: { jelly: 6, puff: 2 }, tint: 0xd0d4e8, gain: 1.9, every: 0.7 },
  /* 2500  The Loose Threads    */ { pat: 'weave', mote: 'thread', mix: { thread: 7, needle: 3 }, tint: 0xf0c8c0, gain: 2.0, every: 0.6 },
  /* 3000  The Old Coin Hoard   */ { pat: 'quilt', mote: 'glint', mix: { button: 4, brick: 2, jelly: 2 }, tint: 0xf4e4a0, gain: 1.3 },
  /* 3500  The Upholstery Tacks */ { pat: 'tacks', mote: 'dust', mix: { tack: 7, thread: 1 }, tint: 0xc8d8f0, gain: 2.0, every: 0.7 },
  /* 4000  The Draughty Gap     */ { pat: 'wood', mote: 'draft', mix: { thread: 3, card: 3, jelly: 2 }, tint: 0xc8ecec, gain: 2.1 },
  /* 4500  The Button Hollow    */ { pat: 'button', mote: 'dust', mix: { button: 8, thread: 1 }, tint: 0xf0c8e4, gain: 2.1, every: 0.7 },
  /* 5000  Halfway Up           */ { pat: 'plaid', mote: 'dust', mix: { sock: 2, pencil: 2, brick: 2, card: 2 }, tint: 0xd0f0c8, gain: 2.2 },
  /* 5500  The Crumb Mountains  */ { pat: 'weave', mote: 'crumb', mix: { jelly: 4, brick: 2, puff: 2 }, tint: 0xf0d8a8, gain: 1.6 },
  /* 6000  The Remote Graveyard */ { pat: 'lines', mote: 'static', mix: { aerial: 7, card: 1 }, tint: 0xb8f0e0, gain: 2.8, every: 0.7 },
  /* 6500  The Flickering Lamp  */ { pat: 'paisley', mote: 'warm', mix: { bulb: 4, thread: 3 }, tint: 0xffd890, gain: 1.9 },
  /* 7000  The Fading Fabric    */ { pat: 'chevron', mote: 'dust', mix: { thread: 3, jelly: 3 }, tint: 0xdcd4f0, gain: 1.9 },
  /* 7500  The Spring Forest    */ { pat: 'cord', mote: 'dust', mix: { spring: 10 }, tint: 0xc0e8e8, gain: 1.9, every: 0.45 },
  /* 8000  The Dust Storm       */ { pat: 'felt', mote: 'storm', mix: { jelly: 8 }, tint: 0xe4d8c8, gain: 2.0, every: 0.5 },
  /* 8500  The Seam             */ { pat: 'seam', mote: 'thread', mix: { needle: 5, thread: 4 }, tint: 0xf0c0c8, gain: 2.2, every: 0.7 },
  /* 9000  The Last Cushion     */ { pat: 'chevron', mote: 'fluff', mix: { puff: 4, spring: 2, button: 2 }, tint: 0xffe0b0, gain: 1.5 },
  /* 9500  The Way Out          */ { pat: 'dawn', mote: 'warm', mix: { thread: 2, puff: 2 }, tint: 0xfff0c8, gain: 1.7 },
];
export function lookAt(i: number) { return LOOKS[Math.min(i, LOOKS.length - 1)]; }

// ---------------------------------------------------------------- the haze between the cushions, floor by floor
/** fog and far-haze colours for makeSky: each floor's own, blending over the last 40 m before the next */
export function skyStops() {
  const out: { h: number; top: string; mid: string; bot: string }[] = [];
  const c = new THREE.Color(), warm = new THREE.Color(0x4a3020);
  FLOORS.forEach((f, i) => {
    const g = lookAt(i).gain;
    const hex = (k: number, w = 0) => '#' + c.set(f.wall).multiplyScalar(k * g).lerp(warm, w).getHexString();
    const s = { top: hex(0.34), mid: hex(0.58), bot: hex(0.6, 0.3) };
    out.push({ h: f.m, ...s });
    const next = FLOORS[i + 1]; if (next) out.push({ h: next.m - 40, ...s });
  });
  out.push({ ...out[out.length - 1], h: 99999 });
  return out;
}

// ---------------------------------------------------------------- the far wall: sixteen cloths
const S = 512;
type G = CanvasRenderingContext2D;
/** draw something at every wrap of the tile so it tiles without a seam */
function wrap(fn: (ox: number, oy: number) => void) { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) fn(ox, oy); }
function fill(g: G, c: string) { g.fillStyle = c; g.fillRect(0, 0, S, S); }
function speckle(g: G, n: number, a: number) { for (let i = 0; i < n; i++) { g.fillStyle = Math.random() < 0.5 ? `rgba(255,245,235,${Math.random() * a})` : `rgba(0,0,0,${Math.random() * a})`; g.fillRect(Math.random() * S, Math.random() * S, 2, 2); } }
function tuft(g: G, n: number, btn: number) {
  const grad = g.createLinearGradient(0, 0, S, S); grad.addColorStop(0, '#8a8a8a'); grad.addColorStop(0.5, '#6c6c6c'); grad.addColorStop(1, '#8a8a8a');
  g.fillStyle = grad; g.fillRect(0, 0, S, S);
  const step = S / n;
  for (let i = -n; i <= n * 2; i++) for (const dir of [1, -1]) {
    g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.moveTo(i * step, 0); g.lineTo(i * step + dir * S, S); g.stroke();
    g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.moveTo(i * step + 6, 0); g.lineTo(i * step + 6 + dir * S, S); g.stroke();
  }
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) {
    const cx = (x + 0.5) * step, cy = (y + 0.5) * step, rg = g.createRadialGradient(cx - 10, cy - 14, 4, cx, cy, step * 0.55);
    rg.addColorStop(0, 'rgba(255,255,255,0.2)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(cx - step, cy - step, step * 2, step * 2);
  }
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) {
    const bx = x * step, by = y * step;
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.arc(bx, by + 3, btn + 2, 0, Math.PI * 2); g.fill();
    const bg = g.createRadialGradient(bx - btn / 3, by - btn / 3, 1, bx, by, btn); bg.addColorStop(0, '#c8c8c8'); bg.addColorStop(1, '#5a5a5a');
    g.fillStyle = bg; g.beginPath(); g.arc(bx, by, btn, 0, Math.PI * 2); g.fill();
    if (btn > 14) for (const [hx, hy] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.arc(bx + hx, by + hy, 2.4, 0, Math.PI * 2); g.fill(); }
  }
  speckle(g, 400, 0.05);
}
const DRAW: Record<Exclude<Pat, 'pine'>, (g: G) => void> = {
  tuft: (g) => tuft(g, 4, 9),
  button: (g) => tuft(g, 2, 22),
  dawn: (g) => { tuft(g, 4, 9); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, S, S); },
  // burlap: a loose basket weave
  weave: (g) => {
    fill(g, '#6e6e6e'); const c = 64;
    for (let y = 0; y < S; y += c) for (let x = 0; x < S; x += c) {
      const h = ((x / c + y / c) % 2) === 0, gr = h ? g.createLinearGradient(x, y, x, y + c) : g.createLinearGradient(x, y, x + c, y);
      gr.addColorStop(0, '#565656'); gr.addColorStop(0.5, h ? '#9a9a9a' : '#888'); gr.addColorStop(1, '#565656');
      g.fillStyle = gr; g.fillRect(x + 1, y + 1, c - 2, c - 2);
      g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1;
      for (let k = 6; k < c; k += 9) { g.beginPath(); if (h) { g.moveTo(x, y + k); g.lineTo(x + c, y + k); } else { g.moveTo(x + k, y); g.lineTo(x + k, y + c); } g.stroke(); }
    }
    speckle(g, 900, 0.08);
  },
  // corduroy: soft upright ribs
  cord: (g) => {
    const w = 32;
    for (let x = 0; x < S; x += w) { const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#4c4c4c'); gr.addColorStop(0.35, '#969696'); gr.addColorStop(0.6, '#8a8a8a'); gr.addColorStop(1, '#4c4c4c'); g.fillStyle = gr; g.fillRect(x, 0, w, S); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.07})`; g.fillRect(Math.random() * S, Math.random() * S, 1.5, 5); }
  },
  // a knitted sock, very close up: rows of V stitches
  knit: (g) => {
    fill(g, '#5c5c5c'); const w = 32, h = 32; g.lineCap = 'round';
    for (let y = -h; y < S + h; y += h) for (let x = 0; x < S; x += w) {
      for (const [dx, col, lw] of [[2, 'rgba(0,0,0,.35)', 9], [0, '#9c9c9c', 8]] as const) {
        g.strokeStyle = col; g.lineWidth = lw;
        g.beginPath(); g.moveTo(x + 5, y + 4 + dx); g.lineTo(x + w / 2, y + h - 2 + dx); g.lineTo(x + w - 5, y + 4 + dx); g.stroke();
      }
    }
    for (let y = 0; y < S; y += h * 4) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, y, S, h * 2); }   // the sock's stripes
    speckle(g, 600, 0.06);
  },
  // a quilt: stitched squares, each one a little pillow
  quilt: (g) => {
    fill(g, '#747474'); const c = 128;
    for (let y = 0; y < S; y += c) for (let x = 0; x < S; x += c) {
      const rg = g.createRadialGradient(x + c * 0.42, y + c * 0.38, 6, x + c / 2, y + c / 2, c * 0.72);
      rg.addColorStop(0, '#a4a4a4'); rg.addColorStop(1, '#585858'); g.fillStyle = rg; g.fillRect(x, y, c, c);
      if (((x + y) / c) % 2 === 0) { g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(x, y, c, c); }
    }
    g.setLineDash([9, 7]); g.lineWidth = 2.5; g.strokeStyle = 'rgba(235,235,235,.55)';
    for (let k = 0; k <= S; k += c) { for (const o of [-5, 5]) { g.beginPath(); g.moveTo(k + o, 0); g.lineTo(k + o, S); g.stroke(); g.beginPath(); g.moveTo(0, k + o); g.lineTo(S, k + o); g.stroke(); } }
    g.setLineDash([]); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.4)';
    for (let k = 0; k <= S; k += c) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, S); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(S, k); g.stroke(); }
    speckle(g, 500, 0.05);
  },
  // the lining: a shiny seventies teardrop print
  paisley: (g) => {
    fill(g, '#6a6a6a');
    for (let y = 0; y < S; y += 4) { g.fillStyle = `rgba(255,255,255,${0.025 + 0.02 * Math.sin(y * 0.35)})`; g.fillRect(0, y, S, 2); }
    const drop = (cx: number, cy: number, r: number, rot: number) => wrap((ox, oy) => {
      g.save(); g.translate(cx + ox, cy + oy); g.rotate(rot);
      const p = () => { g.beginPath(); g.moveTo(0, -r * 1.5); g.bezierCurveTo(r * 1.5, -r * 0.6, r * 1.1, r, 0, r); g.bezierCurveTo(-r * 1.0, r, -r * 0.9, -r * 0.2, -r * 0.2, -r * 0.7); g.bezierCurveTo(0, -r * 1.1, -r * 0.4, -r * 1.5, 0, -r * 1.5); };
      p(); g.fillStyle = 'rgba(0,0,0,.28)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(225,225,225,.5)'; g.stroke();
      g.scale(0.55, 0.55); g.translate(r * 0.1, r * 0.35); p(); g.fillStyle = 'rgba(255,255,255,.16)'; g.fill();
      g.fillStyle = 'rgba(235,235,235,.55)'; g.beginPath(); g.arc(0, r * 0.2, r * 0.22, 0, Math.PI * 2); g.fill();
      g.restore();
    });
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) drop(i * 128 + (j % 2 ? 64 : 0) + 34, j * 128 + 60, 30, (i + j) % 2 ? 0.5 : -0.7 + Math.PI * ((i * j) % 2));
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(230,230,230,.4)'; g.beginPath(); g.arc(i * 128 + (j % 2 ? 0 : 64) + 34, j * 128 + 124, 5, 0, Math.PI * 2); g.fill(); }
  },
  // the couch is on television: a picture made of lines
  lines: (g) => {
    fill(g, '#5e5e5e');
    for (let y = 0; y < S; y += 8) { g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(0, y, S, 3); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, y + 5, S, 2); }
    for (let x = 0; x < S; x += S / 8) { g.fillStyle = `rgba(${(x / (S / 8)) % 2 ? '255,255,255' : '0,0,0'},.07)`; g.fillRect(x, 0, S / 8, S); }
    for (let i = 0; i < 5; i++) { const y = (i * 103 + 30) % S; g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, y, S, 14); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, y + 14, S, 5); }
    speckle(g, 1800, 0.14);
  },
  // the frame: old boards, nailed
  wood: (g) => {
    const w = 128;
    for (let x = 0, n = 0; x < S; x += w, n++) {
      const gr = g.createLinearGradient(x, 0, x + w, 0); const b = 104 + (n % 2) * 16;
      gr.addColorStop(0, `rgb(${b - 26},${b - 26},${b - 26})`); gr.addColorStop(0.12, `rgb(${b},${b},${b})`); gr.addColorStop(0.9, `rgb(${b - 8},${b - 8},${b - 8})`); gr.addColorStop(1, `rgb(${b - 40},${b - 40},${b - 40})`);
      g.fillStyle = gr; g.fillRect(x, 0, w, S);
      g.lineWidth = 1.5;
      for (let k = 0; k < 9; k++) {   // grain: full sine periods down the tile, so it wraps
        const gx = x + 10 + k * 13, amp = 2 + (k * 7 % 5), ph = k * 1.7 + n;
        g.strokeStyle = `rgba(0,0,0,${0.1 + (k % 3) * 0.05})`; g.beginPath();
        for (let y = 0; y <= S; y += 8) { const px = gx + Math.sin((y / S) * Math.PI * 2 * (1 + (k % 2)) + ph) * amp; if (y === 0) g.moveTo(px, y); else g.lineTo(px, y); }
        g.stroke();
      }
      const ky = 90 + n * 137 % 330; g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x + 40 + (n * 31) % 50, ky, 9, 15, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x + 40 + (n * 31) % 50, ky, 15, 24, 0, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x - 2, 0, 5, S);
      for (const ny of [24, S / 2 + 24]) for (const nx of [22, w - 22]) { g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(x + nx, ny + 2, 6, 0, Math.PI * 2); g.fill(); g.fillStyle = '#b4b4b4'; g.beginPath(); g.arc(x + nx, ny, 5, 0, Math.PI * 2); g.fill(); }
    }
  },
  // climb background options (ship plan C, Luke 2026-12-06: "plain fabric, Doodle Jump-style contrast, nothing lost in the walls")
  // A: light cream linen. Only a fine even weave, so the seats and Dad stand out like on Doodle Jump's paper
  plainA: (g) => {
    fill(g, '#ece3cf');
    for (let y = 0; y < S; y += 4) { g.fillStyle = `rgba(120,96,60,${0.035 + 0.02 * ((y / 4) % 2)})`; g.fillRect(0, y, S, 2); }
    for (let x = 0; x < S; x += 4) { g.fillStyle = `rgba(120,96,60,${0.025 + 0.02 * ((x / 4) % 2)})`; g.fillRect(x, 0, 2, S); }
    for (let i = 0; i < 260; i++) { const y = Math.random() * S; g.fillStyle = `rgba(90,70,40,${0.03 + Math.random() * 0.04})`; g.fillRect(Math.random() * S, y, 8 + Math.random() * 40, 1); }   // slubs in the linen
  },
  // B: soft faded denim, a mid blue with a fine diagonal twill
  plainB: (g) => {
    fill(g, '#7b8ea3');
    g.lineWidth = 2; for (let k = -S; k < S * 2; k += 5) { g.strokeStyle = `rgba(255,255,255,${0.05 + 0.04 * ((k / 5) % 2)})`; g.beginPath(); g.moveTo(k, 0); g.lineTo(k - S, S); g.stroke(); }
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${0.03 + Math.random() * 0.05})`; g.fillRect(Math.random() * S, Math.random() * S, 1, 6 + Math.random() * 18); }
  },
  // C: deep brown corduroy, soft wide ribs, nothing else
  plainC: (g) => {
    fill(g, '#4a362a');
    for (let x = 0; x < S; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, 'rgba(0,0,0,.22)'); gr.addColorStop(0.5, 'rgba(255,230,200,.07)'); gr.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = gr; g.fillRect(x, 0, 16, S); }
    speckle(g, 500, 0.04);
  },
  // F: the family's own rust corduroy (the living room couch, 0xb5713a), as if you are inside that very couch
  plainF: (g) => {
    fill(g, '#8a5530');
    for (let x = 0; x < S; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, 'rgba(40,16,0,.28)'); gr.addColorStop(0.5, 'rgba(255,214,170,.10)'); gr.addColorStop(1, 'rgba(40,16,0,.28)'); g.fillStyle = gr; g.fillRect(x, 0, 16, S); }
    speckle(g, 500, 0.04);
  },
  // LEVEL 2: the couch lining at the Christmas party: pine green diamond quilting, a string of lights left behind from the
  // party swagged across it (Luke 2026-12-05 picture, "looking good"). Dark, so the pale crackers stand out.
  // mattress ticking: the fold-out bed
  tick: (g) => {
    fill(g, '#9a9a9a');
    for (let x = 0; x < S; x += 64) { g.fillStyle = '#5a5a5a'; g.fillRect(x + 22, 0, 9, S); g.fillRect(x + 37, 0, 3, S); g.fillRect(x + 14, 0, 3, S); }
    for (let y = 0; y < S; y += 3) { g.fillStyle = `rgba(0,0,0,${0.03 + 0.03 * (y % 2)})`; g.fillRect(0, y, S, 1); }
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {   // the buttons a mattress has
      const bx = i * 256 + (j ? 128 : 0) + 26, by = j * 256 + 128, rg = g.createRadialGradient(bx, by, 4, bx, by, 60);
      rg.addColorStop(0, 'rgba(0,0,0,.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(bx - 60, by - 60, 120, 120);
      g.fillStyle = '#c4c4c4'; g.beginPath(); g.arc(bx, by, 8, 0, Math.PI * 2); g.fill();
    }
    speckle(g, 500, 0.05);
  },
  // stuffing: nothing but soft white clumps
  stuff: (g) => {
    fill(g, '#666');
    for (let i = 0; i < 150; i++) {
      const x = Math.random() * S, y = Math.random() * S, r = 26 + Math.random() * 46, l = 120 + Math.random() * 70;
      wrap((ox, oy) => { const rg = g.createRadialGradient(x + ox - r * 0.25, y + oy - r * 0.3, 2, x + ox, y + oy, r); rg.addColorStop(0, `rgba(${l + 40},${l + 40},${l + 40},.95)`); rg.addColorStop(0.7, `rgba(${l - 20},${l - 20},${l - 20},.85)`); rg.addColorStop(1, 'rgba(60,60,60,0)'); g.fillStyle = rg; g.beginPath(); g.arc(x + ox, y + oy, r, 0, Math.PI * 2); g.fill(); });
    }
  },
  // leather held on with rows of round-headed tacks
  tacks: (g) => {
    fill(g, '#727272');
    for (let i = 0; i < 60; i++) { const x = Math.random() * S, y = Math.random() * S, r = 30 + Math.random() * 60; wrap((ox, oy) => { const rg = g.createRadialGradient(x + ox, y + oy, 2, x + ox, y + oy, r); rg.addColorStop(0, `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},.07)`); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); }); }
    for (let y = 0; y < S; y += 256) {
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y + 96, S, 64); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, y + 92, S, 4);
      for (let x = 32; x < S; x += 64) for (const ty of [128]) {
        g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(x + 1, y + ty + 4, 17, 0, Math.PI * 2); g.fill();
        const rg = g.createRadialGradient(x - 5, y + ty - 5, 1, x, y + ty, 16); rg.addColorStop(0, '#f4f4f4'); rg.addColorStop(1, '#7a7a7a'); g.fillStyle = rg; g.beginPath(); g.arc(x, y + ty, 16, 0, Math.PI * 2); g.fill();
      }
    }
    speckle(g, 500, 0.05);
  },
  // Dad's flannel
  plaid: (g) => {
    fill(g, '#6e6e6e'); const P = 256;
    const bands: [number, number, string][] = [[0, 70, 'rgba(0,0,0,.34)'], [96, 26, 'rgba(0,0,0,.34)'], [150, 8, 'rgba(255,255,255,.5)'], [190, 26, 'rgba(255,255,255,.2)']];
    for (let o = 0; o < S; o += P) for (const [a, w, c] of bands) { g.fillStyle = c; g.fillRect(o + a, 0, w, S); g.fillRect(0, o + a, S, w); }
    g.strokeStyle = 'rgba(0,0,0,.1)'; g.lineWidth = 1; for (let k = -S; k < S; k += 5) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + S, S); g.stroke(); }   // the twill
    speckle(g, 500, 0.05);
  },
  // a seventies zigzag, washed out
  chevron: (g) => {
    fill(g, '#787878'); const w = 128, h = 64;
    for (let y = -h, n = 0; y < S + h; y += h, n++) {
      g.fillStyle = ['rgba(0,0,0,.26)', 'rgba(255,255,255,.14)', 'rgba(0,0,0,.1)', 'rgba(255,255,255,.04)'][n % 4];
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= S; x += w / 2) g.lineTo(x, y + ((x / (w / 2)) % 2 ? h * 0.75 : 0));
      for (let x = S; x >= 0; x -= w / 2) g.lineTo(x, y + h + ((x / (w / 2)) % 2 ? h * 0.75 : 0));
      g.closePath(); g.fill();
    }
    speckle(g, 1400, 0.07);
  },
  // felted lint: short fibres going every way
  felt: (g) => {
    fill(g, '#707070'); g.lineWidth = 1.6;
    for (let i = 0; i < 2600; i++) {
      const x = Math.random() * S, y = Math.random() * S, a = Math.random() * Math.PI, l = 6 + Math.random() * 16;
      g.strokeStyle = `rgba(${Math.random() < 0.55 ? '255,255,255' : '0,0,0'},${0.05 + Math.random() * 0.14})`;
      wrap((ox, oy) => { if (Math.abs(x + ox - S / 2) > S / 2 + 20 || Math.abs(y + oy - S / 2) > S / 2 + 20) return; g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l * 0.5 + 3, y + oy + Math.sin(a) * l * 0.5 - 3, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); });
    }
    for (let i = 0; i < 26; i++) { const x = Math.random() * S, y = Math.random() * S, r = 40 + Math.random() * 60; wrap((ox, oy) => { const rg = g.createRadialGradient(x + ox, y + oy, 2, x + ox, y + oy, r); rg.addColorStop(0, 'rgba(255,255,255,.1)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); }); }
  },
  // the seam: two pieces of cloth and the big stitches holding the couch together
  seam: (g) => {
    fill(g, '#767676');
    for (let x = 0; x < S; x += 4) { g.fillStyle = `rgba(0,0,0,${0.04 + 0.04 * ((x / 4) % 2)})`; g.fillRect(x, 0, 2, S); }
    for (let y = 0; y < S; y += 256) {
      const gr = g.createLinearGradient(0, y + 80, 0, y + 176); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.45, 'rgba(0,0,0,.5)'); gr.addColorStop(0.55, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, y + 80, S, 96);
      g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, y + 84, S, 5); g.fillRect(0, y + 168, S, 5);
      g.lineCap = 'round';
      for (let x = 16; x < S; x += 64) for (const [dx, c, lw] of [[3, 'rgba(0,0,0,.5)', 9], [0, '#d2d2d2', 7]] as const) {
        g.strokeStyle = c; g.lineWidth = lw;
        g.beginPath(); g.moveTo(x, y + 100 + dx); g.lineTo(x + 34, y + 156 + dx); g.stroke();
        g.beginPath(); g.moveTo(x + 34, y + 100 + dx); g.lineTo(x, y + 156 + dx); g.stroke();
      }
    }
    speckle(g, 600, 0.05);
  },
};
function drawPine(g: G, Z: number) {
    g.fillStyle = '#15301f'; g.fillRect(0, 0, Z, Z); const T = 256;
    g.strokeStyle = '#0b1b12'; g.lineWidth = 5;
    for (let i = -Z; i <= 2 * Z; i += T) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + Z, Z); g.stroke(); g.beginPath(); g.moveTo(i, 0); g.lineTo(i - Z, Z); g.stroke(); }
    g.strokeStyle = 'rgba(110,170,130,.16)'; g.lineWidth = 2; g.setLineDash([8, 7]);
    for (let i = -Z; i <= 2 * Z; i += T) { g.beginPath(); g.moveTo(i + 7, 0); g.lineTo(i + 7 + Z, Z); g.stroke(); g.beginPath(); g.moveTo(i - 7, 0); g.lineTo(i - 7 - Z, Z); g.stroke(); }
    g.setLineDash([]);
    g.fillStyle = '#081510'; for (let y = 0; y <= Z; y += T / 2) for (let x = (Math.round(y / (T / 2)) % 2) * (T / 2); x <= Z; x += T) { g.beginPath(); g.arc(x, y, 9, 0, 6.283); g.fill(); }
    for (let i = 0; i < 4000; i++) { g.fillStyle = Math.random() < 0.5 ? `rgba(255,245,235,${Math.random() * 0.04})` : `rgba(0,0,0,${Math.random() * 0.04})`; g.fillRect(Math.random() * Z, Math.random() * Z, 2, 2); }
    // one swag of lights a tile, wrapping round so the tiles meet
    const cols = ['#ff4a3d', '#ffd23f', '#3ddc6a', '#4aa8ff', '#ff7ad1'], y0 = Z * 0.4, sag = 70;
    const yAt = (x: number) => y0 + Math.sin((x / Z) * Math.PI * 2) * sag;
    for (const off of [-Z, 0, Z]) { g.strokeStyle = '#050c08'; g.lineWidth = 5; g.beginPath(); for (let x = -10; x <= Z + 10; x += 8) { const y = yAt(x); x < 0 ? g.moveTo(x + off, y) : g.lineTo(x + off, y); } g.stroke(); }
    for (let k = 0; k < 10; k++) for (const off of [-Z, 0, Z]) {
      const x = k * (Z / 10) + Z / 20 + off, y = yAt(x - off) + 20, col = cols[k % 5];
      const gr = g.createRadialGradient(x, y, 0, x, y, 90); gr.addColorStop(0, col + '70'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(x - 90, y - 90, 180, 180);
      g.fillStyle = col; g.beginPath(); g.ellipse(x, y, 14, 21, 0, 0, 6.283); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(x - 4, y - 6, 3.5, 6, 0, 0, 6.283); g.fill();
      g.fillStyle = '#050c08'; g.fillRect(x - 7, y - 25, 14, 9);
    }
}
const texes = new Map<Pat, THREE.CanvasTexture>();
export const WALL_W = 140, WALL_TILE = 9;
export function wallTex(p: Pat) {
  let t = texes.get(p);
  if (!t) {
    const big = p === 'pine' ? 3 : 1;   // the pine lining is drawn three tiles big, so its lights come round once a screen or so
    const c = document.createElement('canvas'); c.width = c.height = S * big;
    if (p === 'pine') drawPine(c.getContext('2d')!, S * big); else DRAW[p as Exclude<Pat, 'pine'>](c.getContext('2d')!);
    t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    t.repeat.set(WALL_W / WALL_TILE / big, WALL_W / WALL_TILE / big);
    texes.set(p, t);
  }
  return t;
}

// ---------------------------------------------------------------- far things that belong to one floor or another
const M = (c: number, rough = 0.8, metal = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
const brass = M(0x9a7a3a, 0.5, 0.6), steel = M(0x8a8e96, 0.4, 0.7), white = M(0xd8d2c4, 1), red = M(0xa8443c, 0.9), glass = M(0x8a7a5a, 0.3);
/** a clump of white stuffing, bigger and paler than a dust clump */
export function stuffingPuff() {
  const g = new THREE.Group();
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7 + Math.random() * 0.8, 1), white); b.position.set((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.4); g.add(b); }
  return g;
}
/** an upholstery tack as tall as a lamp post: a domed head and a square nail */
export function giantTack() {
  const g = new THREE.Group();
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.5, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), brass); head.scale.y = 0.55;
  const under = new THREE.Mesh(new THREE.CircleGeometry(1.5, 20), brass); under.rotation.x = Math.PI / 2;
  const pin = new THREE.Mesh(new THREE.ConeGeometry(0.22, 4.6, 4), steel); pin.rotation.x = Math.PI; pin.position.y = -2.3;
  g.add(head, under, pin); g.rotation.set(0.5, 0, (Math.random() - 0.5) * 1.6);
  return g;
}
/** a darning needle with its thread still in it */
export function giantNeedle() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.02, 9, 8), steel);
  const eye = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 6, 14), steel); eye.scale.set(0.55, 1.5, 1); eye.position.y = 4.8;
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 12; i++) pts.push(new THREE.Vector3(Math.sin(i * 0.8) * 0.7 + i * 0.12, 4.8 - i * 0.75, Math.cos(i * 0.6) * 0.3));
  const th = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.06, 5), red);
  g.add(shaft, eye, th); g.rotation.z = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.7);
  return g;
}
/** the rabbit ears off an old television */
export function aerial() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), M(0x3a3a40, 0.6)); base.scale.y = 0.7;
  g.add(base);
  for (const s of [-1, 1]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 5.5, 6), steel); rod.geometry.translate(0, 2.75, 0); rod.rotation.z = s * -(0.35 + Math.random() * 0.4); rod.position.y = 0.3;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), steel); tip.position.y = 5.5; rod.add(tip); g.add(rod);
  }
  g.rotation.z = (Math.random() - 0.5) * 0.9;
  return g;
}
/** a bare bulb that fell out of the reading lamp, still warm */
export function oldBulb() {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.SphereGeometry(1.1, 18, 14), glass); b.scale.y = 1.15;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.9, 12), brass); neck.position.y = -1.5;
  const glow = new THREE.Mesh(new THREE.CircleGeometry(3.4, 28), new THREE.MeshBasicMaterial({ color: 0xffb860, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })); glow.position.z = -0.5; glow.name = 'glow';
  g.add(b, neck, glow); g.rotation.z = Math.PI + (Math.random() - 0.5) * 1.2;
  return g;
}
export const EXTRA: Record<string, () => THREE.Object3D> = { puff: stuffingPuff, tack: giantTack, needle: giantNeedle, aerial, bulb: oldBulb };

// ---------------------------------------------------------------- what hangs in the air
export interface MoteOpt { rate: number; color: number[]; size: number; life: number; up: number; speed: number; g?: number; vx?: number; grow?: number }
export const MOTES: Record<Mote, MoteOpt> = {
  dust: { rate: 3, color: [0xd9c3a0, 0xf2e6cf], size: 0.05, life: 5, up: 0.25, speed: 0.3 },
  crumb: { rate: 5, color: [0xd9a55a, 0xb9813c, 0xf2d9a0], size: 0.08, life: 4, up: -0.9, speed: 0.4 },
  lint: { rate: 7, color: [0xb8b4c4, 0x9a96a8, 0xd8d4e0], size: 0.13, life: 5, up: -0.5, speed: 0.5 },
  fluff: { rate: 6, color: [0xffffff, 0xf2ece0, 0xe4dccc], size: 0.2, life: 5, up: 0.5, speed: 0.4 },
  glint: { rate: 5, color: [0xffe08a, 0xfff3c8, 0xe8b84a], size: 0.045, life: 1.4, up: 0.1, speed: 0.2 },
  draft: { rate: 12, color: [0xd8f0f0, 0xffffff, 0xb8d8dc], size: 0.07, life: 1.8, up: 0.3, speed: 0.4, vx: 9 },
  warm: { rate: 6, color: [0xffc66b, 0xffe0a0, 0xff9a4a], size: 0.06, life: 4, up: 0.45, speed: 0.3 },
  thread: { rate: 5, color: [0xc8443c, 0x3c6ac8, 0xe8d8b8, 0x3ca070], size: 0.075, life: 5, up: -0.35, speed: 0.5 },
  static: { rate: 14, color: [0xffffff, 0xd0ffe8, 0xa8c8b8], size: 0.05, life: 0.35, up: 0, speed: 0.1 },
  storm: { rate: 22, color: [0xc8b8a0, 0xa89880, 0xe8dcc8, 0x8a8078], size: 0.12, life: 2.2, up: 0.6, speed: 1.2, vx: 7 },
};
