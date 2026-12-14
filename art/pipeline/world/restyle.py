"""restyle.py <clay|toy> [w=0] : the baked top-down street of a stop (public/plunge/world/street<w>.jpg) redrawn in a toy finish ->
street<w>-<style>.jpg. No AI: the picture is sorted into road / paint / grass / concrete by colour, each gets one flat toy colour,
the fine detail (cracks, leaves, slab lines, blades of grass) goes, the big soft tree shadows stay, the centre dashes come back fat and round."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
style = sys.argv[1]; w = int(sys.argv[2]) if len(sys.argv) > 2 else 0
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'public', 'plunge', 'world')
PAL = {'clay': dict(road=(134, 132, 150), dash=(243, 222, 118), grass=(166, 208, 158), walk=(232, 225, 212), kerb=(246, 241, 232), shade=0.4, soft=2.4),
       'toy': dict(road=(96, 112, 142), dash=(255, 208, 30), grass=(104, 206, 96), walk=(240, 243, 248), kerb=(255, 255, 255), shade=0.3, soft=2)}[style]
im = Image.open(os.path.join(D, 'street%d.jpg' % w)).convert('RGB'); S = 1024; im = im.resize((S, S), Image.LANCZOS)
med = im.filter(ImageFilter.MedianFilter(9)); a = np.asarray(med).astype(np.float32) / 255
r, g, b = a[..., 0], a[..., 1], a[..., 2]; mx = a.max(2); mn = a.min(2); sat = (mx - mn) / np.maximum(mx, 1e-3)
grass = (g > r * 1.15) & (g > b * 1.15) & (sat > 0.25)
dash = (r > 0.6) & (g > 0.5) & (b < 0.4) & (sat > 0.45)
road = ~grass & ~dash & (sat < 0.22) & (mx < 0.42)
walk = ~grass & ~road
# the road is one band down the middle: whatever the sorting missed inside it (manhole, leaves, dashes) is road too
cols = road.mean(0); xs = np.where(cols > 0.5)[0]; x0, x1 = xs.min(), xs.max(); band = np.zeros_like(road); band[:, x0:x1 + 1] = True
road = band; grass &= ~band; walk &= ~band
out = np.zeros_like(a)
for m, c in ((road, PAL['road']), (grass, PAL['grass']), (walk, PAL['walk'])): out[m] = np.array(c) / 255
# the big soft shadows: how dark each spot is against its own kind's usual brightness, blurred wide
lum = np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(14))).astype(np.float32) / 255; sh = np.ones_like(lum)
for m in (grass, walk):
    if m.any(): sh[m] = np.clip(lum[m] / np.percentile(lum[m], 75), 0.55, 1.0)
out *= (1 - PAL['shade'] * (1 - sh))[..., None]
o = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(PAL['soft'] * 0.5))
d = ImageDraw.Draw(o)
# kerbs: a pale lip each side of the road
kw = 9
for x in (x0 - kw, x1 + 1): d.rectangle([x, 0, x + kw - 1, S], fill=PAL['kerb'])
# the centre dashes, where the old ones were, fat and round
cx = int(np.where(dash.any(0))[0].mean()) if dash.any() else (x0 + x1) // 2
runs = []; s0 = None
for y in range(S + 1):
    on = y < S and dash[y, x0:x1].any()
    if on and s0 is None: s0 = y
    if not on and s0 is not None:
        if runs and s0 - runs[-1][1] < 24: runs[-1] = (runs[-1][0], y)     # one dash the leaves had cut in two
        elif y - s0 > 12: runs.append((s0, y))
        s0 = None
dw = 10 if style == 'clay' else 9
for (ya, yb) in runs: d.rounded_rectangle([cx - dw, ya, cx + dw, yb], radius=dw, fill=PAL['dash'])
if style == 'toy':   # a wet-plastic sheen down the road
    arr = np.asarray(o).astype(np.float32); xx = np.arange(S); k = np.exp(-((xx - (x0 + (x1 - x0) * 0.3)) / ((x1 - x0) * 0.16)) ** 2) * 26
    arr[:, x0:x1 + 1] += k[None, x0:x1 + 1, None]; o = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(o)
    for (ya, yb) in runs: d.rounded_rectangle([cx - dw, ya, cx + dw, yb], radius=dw, fill=PAL['dash'])
o.save(os.path.join(D, 'street%d-%s.jpg' % (w, style)), quality=88); print('wrote', style, w, 'road x', x0, x1, 'dashes', len(runs))
