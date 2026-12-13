"""dog.py: lifts the bobblehead dog's head off the dashboard picture so it can nod (run once, straight after dash.py)
   public/plunge/world/doghead.webp  the head by itself; prints where its neck sits, for road.ts
   public/plunge/world/dash.webp     the dashboard with the dog's body and spring, no head, and no box of hood round it
   public/plunge/world/hood.webp     the hood with the gap behind the dog filled in"""
import numpy as np, os, cv2
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(here, '..', '..', '..', 'public', 'plunge', 'world')
im = np.asarray(Image.open(os.path.join(OUT, 'dash.webp')).convert('RGBA')).copy(); H, W = im.shape[:2]
hood = np.asarray(Image.open(os.path.join(OUT, 'hood.webp')).convert('RGBA')).astype(np.float32)
assert hood[230, 130, 3] < 8, 'run dash.py first: the hood already has its gap filled'
X0, X1, Y0, Y1 = 60, 210, 160, 340; NECK = 251          # a box round the dog; the head is everything above the spring
crop = cv2.cvtColor(im[Y0:Y1, X0:X1, :3], cv2.COLOR_RGB2BGR); mask = np.zeros(crop.shape[:2], np.uint8)
bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
cv2.grabCut(crop, mask, (22, 14, 108, 164), bgd, fgd, 8, cv2.GC_INIT_WITH_RECT)
for cx, cy, rx, ry, tilt in ((92, 224, 4, 25, 8), (176, 214, 4, 21, -10)): cv2.ellipse(mask, (cx - X0, cy - Y0), (rx, ry), tilt, 0, 360, 1, -1)      # the ears are as dark as the hood behind them: say so
cv2.grabCut(crop, mask, None, bgd, fgd, 4, cv2.GC_INIT_WITH_MASK)
dog = ((mask == 1) | (mask == 3)).astype(np.uint8)
def big(m): n, lab, st, _ = cv2.connectedComponentsWithStats(m); return (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
dog = big(dog); cy, cx = np.mgrid[0:Y1 - Y0, 0:X1 - X0]; rgbc = im[Y0:Y1, X0:X1, :3].astype(np.float32)
low = (cy >= NECK - Y0) & (cy < NECK - Y0 + 14); red = (rgbc[..., 0] > 1.7 * rgbc[..., 1]) & (rgbc[..., 0] > 120)      # just under the chin: the ear tips and the tongue go with the head, the spring stays
fg = dog.copy(); fg[NECK - Y0:] = 0; fg[low & (dog > 0) & (((cx < 118 - X0) | (cx > 158 - X0)) | red)] = 1; fg = big(cv2.morphologyEx(fg, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)))
body = dog.copy(); body[:NECK - Y0 - 6] = 0; body[(cy < NECK - Y0 + 14) & ((cx < 122 - X0) | (cx > 154 - X0))] = 0; body[(fg > 0) & (cy >= NECK - Y0)] = 0      # the spring keeps a stub of chin under the head, so no gap opens when it nods
ys, xs = np.where(fg); x0, x1, y0, y1 = xs.min() - 3, xs.max() + 4, ys.min() - 3, ys.max() + 3
feather = lambda m: np.clip((cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.9) - 0.3) / 0.5, 0, 1)
head = np.dstack([im[Y0:Y1, X0:X1, :3], (feather(fg) * 255).astype(np.uint8)])[y0:y1, x0:x1]
Image.fromarray(head, 'RGBA').save(os.path.join(OUT, 'doghead.webp'), 'WEBP', quality=92, method=6)
nk = (ys > NECK - Y0 - 5) & (ys < NECK - Y0) & (xs > 118 - X0) & (xs < 158 - X0); nx = xs[nk].mean()
print('doghead', head.shape[1], 'x', head.shape[0], 'px; neck at', round(float((X0 + nx) / W), 4), round(float(NECK / H), 4), 'of the dash picture; head wide', round(head.shape[1] / W, 4), 'tall', round(head.shape[0] / H, 4), '; neck is', round(float((nx - x0) / head.shape[1]), 3), 'across and', round(float((y1 - (NECK - Y0)) / head.shape[0]), 3), 'up the head picture')

# what was behind the dog is the hood, whose stripes run straight across: join the picture left of the dog to the picture right of it, stripe to stripe
d = im.astype(np.float32); a = d[..., 3:] / 255
both = np.concatenate([d[..., :3] * a + hood[..., :3] * (1 - a), np.where(d[..., 3:] + hood[..., 3:] > 200, 255, np.maximum(d[..., 3:], hood[..., 3:]))], -1)      # the two layers as one picture
pmul = lambda c: np.concatenate([c[..., :3] * c[..., 3:] / 255, c[..., 3:]], -1); P = pmul(both)
XL, XR, T0, T1 = 66, 201, 90, 300                              # a clean column each side of the dog, and the rows that matter
L = P[T0:T1, XL - 2:XL + 1].mean(1); R = P[T0:T1, XR:XR + 3].mean(1); n = len(L)
C = np.abs(L[:, None] - R[None]).sum(-1); D = np.full((n + 1, n + 1), 1e18); D[0, 0] = 0      # match the rows of the two columns (time warp)
for i in range(1, n + 1):
    for j in range(1, n + 1): D[i, j] = C[i - 1, j - 1] + min(D[i - 1, j - 1], D[i - 1, j] + 6, D[i, j - 1] + 6)
i, j, pairs = n, n, []
while i > 0 and j > 0:
    pairs.append((i - 1, j - 1)); k = np.argmin([D[i - 1, j - 1], D[i - 1, j] + 6, D[i, j - 1] + 6]); i, j = (i - 1, j - 1) if k == 0 else (i - 1, j) if k == 1 else (i, j - 1)
pairs = np.array(pairs[::-1], np.float32) + T0; U = np.arange(len(pairs), dtype=np.float32)
gone = np.zeros((H, W), bool); gone[Y0:Y1, X0:X1] = cv2.dilate(dog, np.ones((15, 15), np.uint8)) > 0      # every pixel the dog hid
def line(x):                                                   # where each matched stripe crosses column x
    t = (x - XL) / (XR - XL); return pairs[:, 0] * (1 - t) + pairs[:, 1] * t
lines = {x: line(x) for x in range(XL, XR + 1)}
def at(x, u):                                                  # the picture on stripe u at column x, or None if the dog is there
    y = float(np.interp(u, U, lines[x])); yi = int(round(y))
    if yi < 0 or yi >= H or gone[yi, x]: return None
    f = y - np.floor(y); ya = int(np.floor(y)); yb = min(H - 1, ya + 1); return P[ya, x] * (1 - f) + P[yb, x] * f
fill = P.copy()
for y, x in zip(*np.where(gone)):
    if x <= XL or x >= XR: continue
    ly = lines[x]; o = np.argsort(ly, kind='stable'); u = float(np.interp(y, ly[o], U[o])); l = r = None; dl = dr = 0
    for xx in range(x - 1, XL - 1, -1):
        l = at(xx, u); dl = x - xx
        if l is not None: break
    for xx in range(x + 1, XR + 1):
        r = at(xx, u); dr = xx - x
        if r is not None: break
    if l is None and r is None: continue
    fill[y, x] = r if l is None else l if r is None else (l * dr + r * dl) / (dl + dr)
fill[..., :3] = fill[..., :3] / np.maximum(fill[..., 3:], 1) * 255
yy, xx = np.mgrid[0:H, 0:W]; top = 240.6 + 39.9 * (2 * xx / W - 1) ** 2      # the top edge of the dashboard (as dash.py has it)
box = (xx > 0.052 * W - 2) & (xx < 0.142 * W + 2) & (yy < top + 3)
soft = np.zeros((H, W), np.float32); soft[Y0:Y1, X0:X1] = feather(cv2.dilate(dog, np.ones((11, 11), np.uint8))); soft = soft[..., None]
h2 = hood.copy(); h2[box] = both[box]; h2 = h2 * (1 - soft) + fill * soft; h2[~box & (hood[..., 3] < 1)] = hood[~box & (hood[..., 3] < 1)]
h2[..., 3] = np.where(box, h2[..., 3], hood[..., 3])
Image.fromarray(np.clip(h2, 0, 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'hood.webp'), 'WEBP', quality=90, method=6)
bm = np.zeros((H, W), np.float32); bm[Y0:Y1, X0:X1] = feather(body)
d2 = d.copy(); d2[..., 3] = np.where(box & (yy < top - 1), d[..., 3] * bm, d[..., 3])
im = np.clip(d2, 0, 255).astype(np.uint8); Image.fromarray(im, 'RGBA').save(os.path.join(OUT, 'dash.webp'), 'WEBP', quality=90, method=6)
os.makedirs('/tmp/seg4', exist_ok=True)
bg = Image.new('RGBA', (300, 368), (40, 90, 160, 255)); bg.alpha_composite(Image.open(os.path.join(OUT, 'hood.webp')).convert('RGBA').crop((0, 0, 300, 368))); bg.alpha_composite(Image.fromarray(im, 'RGBA').crop((0, 0, 300, 368)))
b2 = bg.copy(); b2.alpha_composite(Image.fromarray(head, 'RGBA'), (X0 + x0 + 4, Y0 + y0 - 3))
out = Image.new('RGB', (2400, 900)); out.paste(bg.convert('RGB').crop((40, 150, 240, 300)).resize((1200, 900), Image.LANCZOS), (0, 0)); out.paste(b2.convert('RGB').crop((40, 150, 240, 300)).resize((1200, 900), Image.LANCZOS), (1200, 0)); out.save('/tmp/seg4/dog2.png')
