# grade.py in.png out.png size : the shared finish for AI textures. Pulls each colour family the AI painted (red paint,
# cream paint, honey wood) onto the game's palette in HSV, keeping the grain and the light and dark inside each family,
# then shrinks the map. Families are found by hue and saturation with soft edges, so seams between them do not band.
import sys, numpy as np
from PIL import Image
PALETTE = {  # name: (source mean hex in the AI map, target hex in the game, how to recognise it)
  'red':   ('5f0b10', '9b3a2c'),
  'cream': ('d9d0b0', 'e9e1cc'),
  'wood':  ('916e4f', 'a47a4e'),
}
def hsv(a):
  r, g, b = a[..., 0], a[..., 1], a[..., 2]; mx = a.max(-1); mn = a.min(-1); d = mx - mn + 1e-6
  h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6
  return np.stack([h, np.where(mx > 0, d / (mx + 1e-6), 0), mx], -1)
def rgb(x):
  h, s, v = x[..., 0] * 6, x[..., 1], x[..., 2]; i = np.floor(h) % 6; f = h - np.floor(h)
  p, q, t = v * (1 - s), v * (1 - s * f), v * (1 - s * (1 - f))
  c = [np.select([i == k for k in range(6)], o) for o in ([v, q, p, p, t, v], [t, v, v, q, p, p], [p, p, t, v, v, q])]
  return np.stack(c, -1)
def H(hx): return hsv(np.array([[int(hx[i:i+2], 16) / 255 for i in (0, 2, 4)]]))[0]
src, out, size = sys.argv[1], sys.argv[2], int(sys.argv[3])
im = Image.open(src).convert('RGB').resize((size, size), Image.LANCZOS); a = np.asarray(im).astype(np.float32) / 255; x = hsv(a)
hd = lambda h0: np.minimum(abs(x[..., 0] - h0), 1 - abs(x[..., 0] - h0))
w = {'red': np.clip((0.07 - hd(0.98)) / 0.04, 0, 1) * np.clip((x[..., 1] - 0.35) / 0.2, 0, 1),
     'cream': np.clip((0.28 - x[..., 1]) / 0.1, 0, 1) * np.clip((x[..., 2] - 0.62) / 0.1, 0, 1)}
w['wood'] = np.clip(1 - w['red'] - w['cream'], 0, 1) * np.clip((x[..., 1] - 0.12) / 0.1, 0, 1)
y = x.copy()
for k, (s_hex, t_hex) in PALETTE.items():
  s, t = H(s_hex), H(t_hex); m = w[k][..., None]
  z = x.copy(); dh = (t[0] - s[0] + 0.5) % 1 - 0.5; z[..., 0] = (x[..., 0] + dh) % 1
  z[..., 1] = np.clip(x[..., 1] * t[1] / max(s[1], 1e-3), 0, 1); z[..., 2] = np.clip(x[..., 2] * t[2] / max(s[2], 1e-3), 0, 1)
  y = y * (1 - m) + z * m   # (hue blend is safe: the weights are near 0 or 1 except at the soft edges)
Image.fromarray((np.clip(rgb(y), 0, 1) * 255).astype(np.uint8)).save(out)
