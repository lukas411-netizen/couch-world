"""restyle2.py <w = 1|2|3> : the baked top-down street of a stop (public/plunge/world/street<w>.jpg) redrawn as matte clay ->
street<w>-clay.jpg. For the stops whose ground is more than road + lawn (dirt lots, parking, wheat, wet road), so nothing is sorted by
kind (restyle.py does that for the Driveway). No AI: the fine detail (cracks, gravel, blades, slab lines) is smoothed away into flat
soft patches, the colours go pale and matte, the big soft shadows stay, and the painted lines come back fat, round and clean."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
w = int(sys.argv[1]); D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'public', 'plunge', 'world')
S = 1024; im = Image.open(os.path.join(D, 'street%d.jpg' % w)).convert('RGB').resize((S, S), Image.LANCZOS)
a = np.asarray(im).astype(np.float32) / 255; mx = a.max(2); mn = a.min(2); sat = (mx - mn) / np.maximum(mx, 1e-3)
# the road: the widest run of columns that are asphalt nearly all the way down
asph = (sat < (0.42 if w == 3 else 0.25)) & (mx < 0.5); cols = asph.mean(0) > 0.8; best = (0, 0); s0 = None
on = np.where(cols)[0]
for i in range(len(on) - 1):   # the centre line and the edge lines are not asphalt: bridge those gaps
    if 1 < on[i + 1] - on[i] < 28: cols[on[i]:on[i + 1]] = True
for x in range(S + 1):
    on = x < S and cols[x]
    if on and s0 is None: s0 = x
    if not on and s0 is not None:
        if x - s0 > best[1] - best[0]: best = (s0, x)
        s0 = None
x0, x1 = best[0] - 14, best[1] + 14; band = np.zeros((S, S), bool); band[:, x0:x1] = True
def thin(m, k=9):   # only the fine parts of a mask (lines), not big areas of the same colour
    M = Image.fromarray((m * 255).astype(np.uint8)); opened = M.filter(ImageFilter.MinFilter(k)).filter(ImageFilter.MaxFilter(k)); return m & ~(np.asarray(opened) > 127)
mid = np.zeros((S, S), bool); mid[:, x0 + (x1 - x0) // 4:x1 - (x1 - x0) // 4] = True   # the centre line is in the middle of the road (leaves on the verge are yellow too)
dark = np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(10))).astype(np.float32) / 255 < 0.5   # paint lines are on asphalt, not on pale paving
yellow = mid & (a[..., 0] > 0.55) & (a[..., 1] > 0.42) & (a[..., 2] < 0.42) & (sat > 0.4)
white = thin((mx > 0.72) & (sat < 0.16)) & dark
def fat(m, k, blur=1.2): return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(k)).filter(ImageFilter.GaussianBlur(blur))).astype(np.float32) / 255
# the ground without its detail: the lines taken out, then smoothed hard twice (flat soft patches, like pressed clay)
base = im.filter(ImageFilter.GaussianBlur(1.6)); med = base.filter(ImageFilter.MedianFilter(11)); lines = Image.fromarray(((fat(yellow | white, 7, 0) > 0.5) * 255).astype(np.uint8)); base.paste(med.filter(ImageFilter.MedianFilter(15)), (0, 0), lines)
flat = base.filter(ImageFilter.MedianFilter(13)).filter(ImageFilter.MedianFilter(13)).filter(ImageFilter.GaussianBlur(3.5 if w == 3 else 2.5))
f = np.asarray(flat).astype(np.float32) / 255
# the road itself: one flat colour, only the big soft shadows left on it
rb = band & ~(fat(yellow | white, 9, 0) > 0.5); rc = np.median(f[rb], axis=0); rc = rc + (np.array((134, 132, 150)) / 255 - rc) * (0.25 if w == 3 else 0.55);   # toward the Driveway's pale clay road
lum = np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(16))).astype(np.float32) / 255
sh = np.clip(lum / np.percentile(lum[rb], 70), 0.6, 1.0); f[band] = (rc[None, :] * sh[band][:, None])
# matte and pale: less colour, lifted toward white (the wet storm road stays darker)
g = f.mean(2, keepdims=True); SAT, LIFT = {1: (0.82, 0.10), 2: (0.80, 0.10), 3: (0.85, 0.06)}[w]; f = g + (f - g) * SAT; f = f + (1 - f) * LIFT
# the lines back on, fat and round
for m, c in ((white, (246, 241, 232)), (yellow, (243, 222, 118))):
    k = fat(m, 7)[..., None]; c = np.array(c) / 255 * (0.8 if w == 3 else 1); f = f * (1 - k) + c[None, None, :] * k
o = Image.fromarray((np.clip(f, 0, 1) * 255).astype(np.uint8)); o.save(os.path.join(D, 'street%d-clay.jpg' % w), quality=88)
print('wrote', w, 'road x', x0, x1, 'road colour', (rc * 255).astype(int))
