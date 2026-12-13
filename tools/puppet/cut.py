"""Cut the puppet Dad into parts (Luke 2026-12-06 picked "Cut-out puppet Dad").
python3 tools/puppet/cut.py art/pipeline/minis/meshy/pupB-ref.png src/dad2d/pup
Writes <out>-<part>.png and <out>.json: per part its picture size, where its pivot (joint) sits in the picture, and where that
joint sits on the parent part, all in source pixels."""
import sys, json, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
SRC, OUT = sys.argv[1], sys.argv[2]
im = Image.open(SRC).convert('RGB')
if len(sys.argv) > 3 and sys.argv[3] == 'mirror': im = im.transpose(Image.FLIP_LEFT_RIGHT)   # the back view, turned round so his left arm is where it is in the front view
a = np.asarray(im).astype(int); H, W = a.shape[:2]
# ---- the figure (backdrop: light grey joined to the edge)
edge = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]); lo = np.percentile(edge.min(1), 5) - 10; hi = np.percentile(edge.max(1), 99) + 4
light = (a.min(2) > lo) & (a.max(2) <= hi) & ((a.max(2) - a.min(2)) < 14)
mm = Image.fromarray((light * 255).astype('uint8')).copy()
for i in range(24):
    for x, y in [(int(i * (W - 1) / 23), 0), (int(i * (W - 1) / 23), H - 1), (0, int(i * (H - 1) / 23)), (W - 1, int(i * (H - 1) / 23))]:
        if mm.getpixel((x, y)) == 255: ImageDraw.floodfill(mm, (x, y), 128)
fg = np.asarray(mm) != 128
lab, n = ndimage.label(fg); sz = ndimage.sum(fg, lab, range(1, n + 1)); fg = ndimage.binary_fill_holes(lab == 1 + int(np.argmax(sz)))
# cap crown: the white cap meets the white backdrop; fill his top rows side to side
ys = np.where(fg.any(1))[0]; t0 = ys[0]
for y in range(t0, t0 + 45):
    xs = np.where(fg[y])[0]
    if len(xs): fg[y, xs[0]:xs[-1] + 1] = True
fg = ndimage.binary_fill_holes(fg)
al = np.asarray(Image.fromarray((fg * 255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))).astype(float) / 255
c = a.astype(float); k = np.clip(al, 0.05, 1)[..., None]; c = np.clip((c - (1 - k) * 255) / k, 0, 255)
# ---- the skeleton, in picture pixels (a = his right, on the left of the picture; b = his left)
J = dict(neck=(450, 262), top=(450, 50), chest=(450, 300), pelvis=(450, 650),
         sh_a=(335, 315), el_a=(222, 478), wr_a=(128, 615), hand_a=(100, 690),
         sh_b=(562, 315), el_b=(672, 478), wr_b=(770, 615), hand_b=(800, 690),
         hip_a=(398, 665), kn_a=(338, 855), an_a=(292, 1065), toe_a=(255, 1170),
         hip_b=(502, 665), kn_b=(558, 855), an_b=(605, 1065), toe_b=(645, 1170))
# part: bone from, bone to, thickness, parent, joint it turns about
P = {'torso': ('chest', 'pelvis', 150, None, 'pelvis'), 'head': ('neck', 'top', 120, 'torso', 'neck'),
     'uarm_a': ('sh_a', 'el_a', 52, 'torso', 'sh_a'), 'farm_a': ('el_a', 'hand_a', 46, 'uarm_a', 'el_a'),
     'uarm_b': ('sh_b', 'el_b', 52, 'torso', 'sh_b'), 'farm_b': ('el_b', 'hand_b', 46, 'uarm_b', 'el_b'),
     'thigh_a': ('hip_a', 'kn_a', 62, 'torso', 'hip_a'), 'shin_a': ('kn_a', 'toe_a', 52, 'thigh_a', 'kn_a'),
     'thigh_b': ('hip_b', 'kn_b', 62, 'torso', 'hip_b'), 'shin_b': ('kn_b', 'toe_b', 52, 'thigh_b', 'kn_b')}
yy, xx = np.mgrid[0:H, 0:W].astype(float)
def segd(p, q):
    p = np.array(J[p], float); q = np.array(J[q], float); d = q - p; t = np.clip(((xx - p[0]) * d[0] + (yy - p[1]) * d[1]) / (d @ d), 0, 1)
    return np.hypot(xx - p[0] - t * d[0], yy - p[1] - t * d[1])
D = np.stack([segd(f, t) / w for (f, t, w, _, _) in P.values()]); names = list(P)
# hard lines: the head stops at his beard (the collar stays on his shirt), the shirt stops at its hem (the jeans go to the legs)
D[names.index('head')][yy > 266] = 1e9; D[names.index('torso')][(yy > 688) | ((yy > 600) & (a[..., 2] > a[..., 0] + 8))] = 1e9
for nm in ('thigh_a', 'thigh_b', 'shin_a', 'shin_b'): D[names.index(nm)][yy < 600] = 1e9
own = np.argmin(D, 0)
# the head and torso keep everything round them that is clearly theirs (the cap brim, the shirt tails)
out = {'W': W, 'H': H, 'parts': {}}
for i, nm in enumerate(names):
    f, t, w, par, jn = P[nm]
    m = (own == i) & (al > 0.01)
    # a round cap of the parent's picture under the joint, so the joint never opens a gap when it bends
    if par and nm != 'head':
        jx, jy = J[jn]; cap = np.hypot(xx - jx, yy - jy) < w * (0.75 if nm.startswith(('farm', 'shin')) else 0.62)
        m |= cap & (al > 0.01)
    m = ndimage.binary_dilation(m, iterations=2) & (al > 0.01)
    ys, xs = np.where(m); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    A = (al * m)[y0:y1, x0:x1]
    rgba = np.dstack([c[y0:y1, x0:x1], A * 255]).astype('uint8')
    Image.fromarray(rgba, 'RGBA').save(f'{OUT}-{nm}.png', optimize=True)
    out['parts'][nm] = {'x0': int(x0), 'y0': int(y0), 'w': int(x1 - x0), 'h': int(y1 - y0), 'parent': par, 'pivot': J[jn], 'end': J[t]}
json.dump(out, open(OUT + '.json', 'w'), indent=1)
print(json.dumps({k: (v['w'], v['h']) for k, v in out['parts'].items()}))
