// ?boom test (Luke 2026-12-13): a bug left too long blows, and its goo covers the whole windshield. Game over.
// A 2D overlay over the glass: a lit metaball field (blobs fly out of the burst point, splat, merge into one glossy sheet,
// then lumps keep sliding down it). Drawn at a third of the screen size and scaled up, so it is cheap on a phone.

interface Blob { x0: number; y0: number; x: number; y: number; r: number; t0: number; fl: number; vy: number }

export class GooCover {
  readonly el: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  private blobs: Blob[] = [];
  private t = 0; private on = false; private raf = 0; private last = 0;
  private col: [number, number, number] = [120, 214, 42];
  private W = 0; private H = 0; private img: ImageData | null = null;
  private static S = 3;   // one field sample per 3 screen pixels

  constructor(parent: HTMLElement, before?: Element | null) {
    this.el = document.createElement('canvas'); this.el.className = 'boomgoo';
    this.el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none;';
    parent.insertBefore(this.el, before ?? null);
    this.g = this.el.getContext('2d')!;
  }

  /** blow at (px, py) in CSS pixels inside the parent, in this goo colour */
  blow(px: number, py: number, col: number) {
    const r = this.el.parentElement!.getBoundingClientRect(), S = GooCover.S;
    this.W = Math.max(8, Math.ceil(r.width / S)); this.H = Math.max(8, Math.ceil(r.height / S));
    this.el.width = this.W; this.el.height = this.H; this.img = this.g.createImageData(this.W, this.H);
    this.col = [(col >> 16) & 255, (col >> 8) & 255, col & 255];
    const bx = px / S, by = py / S, D = Math.hypot(this.W, this.H);
    this.blobs = [{ x0: bx, y0: by, x: bx, y: by, r: D * 0.1, t0: 0, fl: 0.1, vy: 0.8 }];
    for (let i = 0; i < 22; i++) {   // the throw: big gobs first and nearest, then the far splatter
      const a = Math.random() * 6.283, rr = D * (0.04 + 0.2 * Math.random() ** 1.5), tx = bx + Math.cos(a) * rr, ty = by + Math.sin(a) * rr * 0.9, d = rr / D;   // a big splat round the bug, not the whole glass (Luke: too big)
      this.blobs.push({ x0: bx, y0: by, x: tx, y: ty, r: D * (0.025 + Math.random() * 0.045), t0: d * 0.16 + Math.random() * 0.05, fl: 0.07 + d * 0.12, vy: (0.6 + Math.random() * 2.2) * (Math.random() < 0.45 ? 1 : 0.25) });
    }
    this.t = 0; this.on = true; this.el.style.display = 'block'; this.last = performance.now();
    cancelAnimationFrame(this.raf); const tick = () => { if (!this.on) return; const n = performance.now(); this.step(Math.min(0.05, (n - this.last) / 1000)); this.last = n; this.raf = requestAnimationFrame(tick); }; tick();
  }

  clear() { this.on = false; cancelAnimationFrame(this.raf); this.el.style.display = 'none'; }
  get showing() { return this.on; }

  private step(dt: number) {
    this.t += dt; const t = this.t, W = this.W, H = this.H, img = this.img!, px = img.data;
    if (t > 9) { return; }   // it has settled: keep the last frame
    // where each gob is now: flying out (ease-out), splatting (over-wide then settling), then a slow slide down the glass
    const live: { x: number; y: number; rr: number }[] = [];
    for (const b of this.blobs) {
      const u = (t - b.t0) / b.fl; if (u <= 0) continue;
      const e = Math.min(1, u), f = 1 - (1 - e) ** 3, x = b.x0 + (b.x - b.x0) * f;
      let y = b.y0 + (b.y - b.y0) * f; const land = u - 1;
      let s = e < 1 ? 0.35 + 0.65 * e : 1 + 0.35 * Math.exp(-land * 7) * Math.cos(land * 14);   // smack: it spreads past its size and wobbles back
      if (land > 0) { y += b.vy * Math.max(0, t - b.t0 - b.fl - 0.25) * 0.8; s *= 1 + Math.min(0.25, land * 0.02); }
      live.push({ x, y, rr: (b.r * s) ** 2 });
    }
    // the sheet: after the throw the whole glass fills in, thinner between the gobs
    const sheet = 0;
    const [cr, cg, cb] = this.col, T = 1;
    // light from up-left like the bugs
    const lx = -0.5, ly = -0.65, lz = 0.58;
    const F = new Float32Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      let f = sheet * (0.88 + 0.12 * Math.sin(i * 0.21 + j * 0.13) * Math.sin(j * 0.17 - i * 0.07 + t * 0.6));
      for (const b of live) { const dx = i - b.x, dy = j - b.y, d2 = dx * dx + dy * dy; if (d2 < b.rr * 9) f += b.rr / (d2 + 1) * 0.5; }
      F[j * W + i] = f;
    }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, f = F[k], o = k * 4;
      if (f < T * 0.9) { px[o + 3] = 0; continue; }
      const edge = Math.min(1, (f - T * 0.9) / (T * 0.2));   // soft edge
      const fx = F[k + (i < W - 1 ? 1 : 0)] - F[k - (i > 0 ? 1 : 0)], fy = F[k + (j < H - 1 ? W : 0)] - F[k - (j > 0 ? W : 0)];
      const h = Math.min(3, f) ; let nx = -fx * 1.6, ny = -fy * 1.6; const nl = Math.hypot(nx, ny, 1); nx /= nl; ny /= nl; const nz = 1 / nl;
      const dif = Math.max(0, nx * lx + ny * ly + nz * lz), hx = lx, hy = ly, hz = lz + 1, hl = Math.hypot(hx, hy, hz), sp = Math.max(0, (nx * hx + ny * hy + nz * hz) / hl) ** 40;
      const thick = Math.min(1, (h - T) / 1.8), sh = 0.55 + 0.55 * dif - 0.25 * thick;   // thicker = deeper colour
      const rim = (1 - nz) * 0.35;
      px[o] = Math.min(255, cr * sh + 255 * sp * 0.9 + cr * rim);
      px[o + 1] = Math.min(255, cg * sh + 255 * sp * 0.9 + cg * rim);
      px[o + 2] = Math.min(255, cb * sh + 255 * sp * 0.9 + cb * rim);
      px[o + 3] = Math.round(255 * edge * (0.8 + 0.2 * thick + 0.15 * sp));
    }
    this.g.putImageData(img, 0, 0);
  }
}
