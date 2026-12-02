# grade2.py piece in.png out.png [size] : the shared palette finish (art/boat/tools/grade.py) made general for the furniture.
# Each piece has a list of colour families: a soft mask picked by hue / saturation / value, and the game colour that family
# is pulled onto (hue moved, saturation and value scaled so the family's mean lands on the target; grain and shading stay).
# Family 'neutral' instead turns the pixels grey around a mean value, for a piece the game tints in code (the couch's fabrics).
import sys, numpy as np
from PIL import Image

def hsv(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; mx = a.max(-1); mn = a.min(-1); d = mx - mn + 1e-6
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6
    return np.stack([h, np.where(mx > 0, d / (mx + 1e-6), 0), mx], -1)
def rgb(x):
    h, s, v = x[..., 0] * 6, x[..., 1], x[..., 2]; i = np.floor(h) % 6; f = h - np.floor(h)
    p, q, t = v * (1 - s), v * (1 - s * f), v * (1 - s * (1 - f))
    return np.stack([np.select([i == k for k in range(6)], o) for o in ([v, q, p, p, t, v], [t, v, v, q, p, p], [p, p, t, v, v, q])], -1)
def H(hx): return hsv(np.array([[int(hx[i:i + 2], 16) / 255 for i in (0, 2, 4)]], np.float32))[0]
ramp = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)          # 0 below a, 1 above b (a > b flips it)
def hue_near(h, h0, w): d = np.minimum(abs(h - h0), 1 - abs(h - h0)); return np.clip((w - d) / (w * 0.5), 0, 1)

# masks get (h, s, v) arrays; families are applied in order, each on what the ones before did not take
WARM = lambda h, s, v: hue_near(h, 0.07, 0.09)                    # browns, tans, oranges: wood and warm fabric
P = {
  'couch':    [('neutral', lambda h, s, v: np.ones_like(h), 0.86)],
  'armchairG':[('wood', lambda h, s, v: ramp(v, 0.42, 0.30) * WARM(h, s, v), '4a2f20'),
               ('cloth', lambda h, s, v: np.ones_like(h), '7d9068')],
  'armchairR':[('wood', lambda h, s, v: ramp(v, 0.42, 0.30) * WARM(h, s, v), '4a2f20'),
               ('cloth', lambda h, s, v: np.ones_like(h), 'b0703e')],
  'fridge':   [('mint', lambda h, s, v: hue_near(h, 0.42, 0.12) * ramp(s, 0.05, 0.12) * ramp(v, 0.5, 0.65), 'a9c7c0')],
  'piano':    [('wood', lambda h, s, v: WARM(h, s, v) * ramp(s, 0.25, 0.4) * ramp(v, 0.75, 0.6), '4b2b1e')],
  'bench':    [('velvet', lambda h, s, v: hue_near(h, 0.98, 0.06) * ramp(s, 0.4, 0.6), '7a2a33'),
               ('wood', lambda h, s, v: WARM(h, s, v) * ramp(s, 0.15, 0.3), '4b2b1e')],
  'ktable':   [('oak', lambda h, s, v: np.ones_like(h), 'c9a77a')],
  'stool':    [('oak', lambda h, s, v: np.ones_like(h), 'b08654')],
  'dentable': [('walnut', lambda h, s, v: WARM(h, s, v) * ramp(s, 0.2, 0.35), '6a4128')],
  'bedK':     [('plum', lambda h, s, v: hue_near(h, 0.85, 0.1) * ramp(s, 0.25, 0.4), '5a2a4a'),
               ('wood', lambda h, s, v: WARM(h, s, v) * ramp(s, 0.3, 0.45) * ramp(v, 0.85, 0.7), '5a3424'),
               ('sheet', lambda h, s, v: ramp(s, 0.25, 0.12) * ramp(v, 0.6, 0.75), 'ece4d2')],
  'bedM':     [('mustard', lambda h, s, v: hue_near(h, 0.11, 0.06) * ramp(s, 0.45, 0.6), 'd9a02c'),
               ('paint', lambda h, s, v: ramp(s, 0.3, 0.12) * ramp(v, 0.55, 0.7), 'e6dcc4')],
  'bookshelf':[('wood', lambda h, s, v: WARM(h, s, v) * ramp(s, 0.25, 0.4) * ramp(v, 0.6, 0.45), '4f3222')],
}

def grade(piece, src, out, size=1024, force=()):
    """force: (mask HxW 0..1, hex) painted after the families: the target colour, shaded by the pixel's own light and dark"""
    im = Image.open(src).convert('RGB').resize((size, size), Image.LANCZOS); a = np.asarray(im).astype(np.float32) / 255
    x = hsv(a); y = a.copy(); left = np.ones(x.shape[:2], np.float32)
    for name, sel, tgt in P[piece]:
        m = np.clip(sel(x[..., 0], x[..., 1], x[..., 2]), 0, 1) * left; left = left * (1 - m)
        w = m.sum()
        if w < 50: print(piece, name, 'empty'); continue
        if name == 'neutral':
            v = x[..., 2]; vm = (v * m).sum() / w; z = x.copy(); z[..., 1] = 0.02
            z[..., 2] = np.clip(tgt + (v - vm) * 1.6, 0, 1)                       # a touch more contrast: the weave reads
            y = y * (1 - m[..., None]) + rgb(z) * m[..., None]; print(piece, name, 'mean v', round(float(vm), 3)); continue
        # the family's mean colour, averaged as a vector so hues near red do not split
        ang = x[..., 0] * 2 * np.pi; hc = (np.cos(ang) * m).sum() / w; hs = (np.sin(ang) * m).sum() / w
        s0 = np.array([(np.arctan2(hs, hc) / (2 * np.pi)) % 1, (x[..., 1] * m).sum() / w, (x[..., 2] * m).sum() / w]); t = H(tgt)
        z = x.copy(); dh = (t[0] - s0[0] + 0.5) % 1 - 0.5; z[..., 0] = (x[..., 0] + dh) % 1
        z[..., 1] = np.clip(x[..., 1] * t[1] / max(s0[1], 1e-3), 0, 1); z[..., 2] = np.clip(x[..., 2] * t[2] / max(s0[2], 1e-3), 0, 1)
        y = y * (1 - m[..., None]) + rgb(z) * m[..., None]   # blended as colours: hues near red must not pass through green
        print(piece, name, 'share', round(float(w / m.size), 3), 'from', [round(float(v), 3) for v in s0], 'to', tgt)
    for m, tgt, grain in force:
        if m.shape != left.shape: m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((size, size))).astype(np.float32) / 255
        w = m.sum()
        if w < 20: continue
        v = x[..., 2]; vm = (v * m).sum() / w; c = np.array([int(tgt[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)
        z = np.clip(c[None, None, :] * (1 + (v - vm)[..., None] * grain), 0, 1)
        y = y * (1 - m[..., None]) + z * m[..., None]; print(piece, 'forced', tgt, 'share', round(float(w / m.size), 3))
    Image.fromarray((np.clip(y, 0, 1) * 255).astype(np.uint8)).save(out)

if __name__ == '__main__':
    grade(sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 1024)
