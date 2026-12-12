"""prep.py: bakes the ground art for a stop from the painted tiles in src/ -> public/plunge/world/
   street0.jpg  the Driveway street, 64 x 64 units at 32 px a unit (x from -38 to 26, the road from -14 to 6)
   grass0.jpg   the lawn tile on its own (4 units), for the ground beyond the street
   sky0.jpg     the painted sky"""
import numpy as np, os, math
from PIL import Image, ImageDraw, ImageFilter
here = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(here, '..', '..', '..', 'public', 'plunge', 'world')
rng = np.random.default_rng(7)
def seamless(name, size):
    a = np.asarray(Image.open(os.path.join(here, 'src', name + '.png')).convert('RGB').resize((size, size), Image.LANCZOS)).astype(np.float32)
    b = np.roll(a, (size // 2, size // 2), (0, 1)); y, x = np.mgrid[0:size, 0:size] / size
    m = np.clip(1 - np.minimum(np.abs(x - 0.5), np.abs(y - 0.5)) * 6, 0, 1)[..., None]; m = m * m * (3 - 2 * m)   # the middle cross of b holds a's old edges: cover it with a
    return b * (1 - m) + a * m
def tile(t, w, h, ox=0, oy=0):
    s = t.shape[0]; yy, xx = np.mgrid[0:h, 0:w]; return t[(yy + oy) % s, (xx + ox) % s]
def noise(w, h, f, seed=0):          # soft noise that wraps, so the tile has no seam
    r = np.random.default_rng(seed).random((max(2, h // f), max(2, w // f))).astype(np.float32); r = np.tile(r, (3, 3))
    big = np.asarray(Image.fromarray((r * 255).astype(np.uint8)).resize((w * 3, h * 3), Image.BICUBIC)).astype(np.float32) / 255
    return big[h:2 * h, w:2 * w]
PX = 32; XMIN = -38; W = 64 * PX; H = 64 * PX
X = lambda x: (x - XMIN) * PX
Y = lambda a: (H * (1 - ((a + 22) / 64) % 1)) % H        # how far along the road -> the row (the game keeps props in step with this)
asph, grass, conc = seamless('asphalt', 256), seamless('grass', 128), seamless('concrete', 256)
Image.fromarray(grass.astype(np.uint8)).save(os.path.join(OUT, 'grass0.jpg'), quality=88)
img = tile(grass, W, H).copy()
xs = (np.arange(W) + 0.5) / PX + XMIN; col = lambda a, b: (xs >= a) & (xs < b)
# lawns: mowing stripes that run with the road, a little sun-bleached variation
stripe = (np.floor(xs / 2.4) % 2) * 2 - 1; lawn = ~col(-19.5, 11.5)
edge = np.clip(np.minimum(xs - XMIN, XMIN + 64 - xs) / 5, 0, 1)        # the stripes and the patchiness fade out where the street art meets the plain ground
img[:, lawn] *= (1 + 0.055 * stripe[lawn] * edge[lawn])[None, :, None]
img *= (1 + (0.14 * noise(W, H, 220, 1) - 0.07) * edge[None, :])[..., None]
# sidewalks
side = tile(conc, W, H) * (0.97 + 0.06 * noise(W, H, 90, 2))[..., None]
for a, b in ((9, 11.5), (-19.5, -17)):
    m = col(a, b); img[:, m] = side[:, m]
    for k in range(0, 64 * 2, 5):        # the joints between slabs, every 2.5
        y = int(Y(k / 2)); img[y - 1:y + 2, m] *= 0.72
    x0, x1 = int(X(a)), int(X(b)); img[:, x0:x0 + 2] *= 0.8; img[:, x1 - 2:x1] *= 0.8
# the road
road = tile(asph, W, H) * 1.18
m = col(-14, 6); rx = xs[m]
wear = np.ones_like(rx)
for lane in (-9, 1):
    for tr in (-1.7, 1.7): wear += 0.07 * np.exp(-((rx - lane - tr) / 0.75) ** 2)      # where the tyres run it is paler
    wear -= 0.05 * np.exp(-((rx - lane) / 0.5) ** 2)                                   # and a darker drip line down the middle
img[:, m] = road[:, m] * wear[None, :, None] * (0.94 + 0.12 * noise(W, H, 160, 3)[:, m])[..., None]
im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im, 'RGBA')
def rect(x0, x1, a0, a1, fill):
    y0, y1 = Y(a1), Y(a0)
    if y1 < y0: d.rectangle([X(x0), y0, X(x1), H], fill=fill); d.rectangle([X(x0), 0, X(x1), y1], fill=fill)
    else: d.rectangle([X(x0), y0, X(x1), y1], fill=fill)
# a repaved patch, tar seams, a seam down the middle of each lane
rect(-13, -7.5, 30, 41, (20, 20, 24, 60)); rect(-13, -7.5, 30, 30.25, (10, 10, 12, 120)); rect(-13, -7.5, 40.75, 41, (10, 10, 12, 120)); rect(-7.75, -7.5, 30, 41, (10, 10, 12, 120))
for i in range(9):
    x = -13 + rng.random() * 18; a = rng.random() * 64; pts = []
    for j in range(14): x += rng.normal(0, 0.35); a += 0.9; pts.append((X(x), Y(a % 64)))
    seg = [pts[0]]
    for p in pts[1:]:
        if abs(p[1] - seg[-1][1]) > H / 2: d.line(seg, fill=(16, 16, 20, 105), width=3); seg = [p]
        else: seg.append(p)
    d.line(seg, fill=(16, 16, 20, 105), width=3, joint='curve')
# curbs: pale concrete, a bright top edge, a dark wet gutter on the road side
for a, b, s in ((6, 6.55, 1), (-14.55, -14, -1)):
    full = lambda x0, x1, fill: d.rectangle([X(x0), 0, X(x1), H], fill=fill)
    full(a, b, (206, 200, 186, 255)); e = b if s > 0 else a
    full(e - 0.12 if s > 0 else e, e if s > 0 else e + 0.12, (150, 144, 132, 255))
    g0 = a - 0.5 if s > 0 else b; full(g0, g0 + 0.5, (12, 12, 16, 70))
    full(a + (0.06 if s > 0 else 0.3), a + (0.2 if s > 0 else 0.44), (246, 242, 230, 255))
    for k in range(0, 64, 4): rect(a, b, k, k + 0.07, (120, 114, 104, 200))
# driveways: house on the right at 10 and 42, on the left at 26 and 58. Concrete from the lawn to the road, the curb dips
DR = [(1, 10), (1, 42), (-1, 26), (-1, 58)]
for s, a in DR:
    x0, x1 = (6.0, 26) if s > 0 else (-38, -14)
    rect(x0, x1, a - 2.6, a + 2.6, (214, 208, 196, 255))
    for xx in np.arange(math.ceil(x0 / 3) * 3, x1, 3): rect(xx - 0.05, xx + 0.05, a - 2.6, a + 2.6, (150, 144, 134, 255))
    rect(x0, x1, a - 2.6, a - 2.5, (150, 144, 134, 255)); rect(x0, x1, a + 2.5, a + 2.6, (150, 144, 134, 255))
    rect(x0 + (0 if s > 0 else 23.5), x0 + (0.5 if s > 0 else 24), a - 2.6, a + 2.6, (176, 170, 158, 255))                    # the dip in the curb
    cx = 16 if s > 0 else -25; d.ellipse([X(cx - 0.9), Y(a + 0.4) - 20, X(cx + 0.9), Y(a + 0.4) + 22], fill=(60, 56, 54, 70))   # where the car drips
# front paths from the sidewalk to each front door
for s, a in DR:
    p = a + 7 * s; x0, x1 = (11.5, 26) if s > 0 else (-38, -19.5)
    rect(x0, x1, p - 0.7, p + 0.7, (222, 214, 198, 255))
    for xx in np.arange(math.ceil(x0 / 1.5) * 1.5, x1, 1.5): rect(xx - 0.04, xx + 0.04, p - 0.7, p + 0.7, (160, 152, 140, 255))
# the yellow line down the middle, worn; a manhole; a storm drain; a chalk hopscotch
for a in range(0, 64, 16): rect(-4.2, -3.8, a, a + 6.5, (242, 190, 44, 255))
mx, my = X(-9), Y(17)
d.ellipse([mx - 30, my - 30, mx + 30, my + 30], fill=(38, 38, 44, 255), outline=(18, 18, 22, 255), width=3)
for r in (22, 14, 6): d.ellipse([mx - r, my - r, mx + r, my + r], outline=(70, 70, 78, 255), width=3)
for k in range(8): d.line([mx, my, mx + 28 * math.cos(k * math.pi / 4), my + 28 * math.sin(k * math.pi / 4)], fill=(60, 60, 68, 255), width=2)
rect(5.2, 6.0, 51, 53, (26, 26, 30, 255))
for k in range(6): rect(5.2, 6.0, 51.1 + k * 0.32, 51.25 + k * 0.32, (70, 70, 76, 255))
hx = 9.5
for k, c in enumerate([(250, 250, 250), (255, 170, 200), (150, 200, 255), (255, 240, 150), (250, 250, 250), (190, 240, 180)]):
    a0 = 33.6 + k * 0.72
    for dx in ((0, 0.7),) if k % 3 != 2 else ((-0.36, 0.34), (0.36, 1.06)):
        x0 = hx + 0.55 + dx[0]; y0, y1 = Y(a0 + 0.66), Y(a0); d.rectangle([X(x0), y0, X(x0 + 0.66), y1], outline=c + (230,), width=3)
arr = np.asarray(im).astype(np.float32)
# wear on the paint: the yellow breaks up; then the whole thing gets a touch of grit and fallen leaves by the curbs
yl = col(-4.25, -3.75); nz = noise(W, H, 6, 5); base = np.clip(img, 0, 255)
k = (nz[:, yl] > 0.74)[..., None]; arr[:, yl] = np.where(k, base[:, yl] * 0.6 + arr[:, yl] * 0.4, arr[:, yl])
im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im, 'RGBA')
for i in range(260):
    s = 1 if rng.random() < 0.5 else -1; x = (5.5 - abs(rng.normal(0, 0.45))) if s > 0 else (-13.5 + abs(rng.normal(0, 0.45))); a = rng.random() * 64; r = 3 + rng.random() * 4
    c = [(196, 120, 40), (214, 160, 50), (150, 90, 40), (120, 150, 60)][int(rng.random() * 4)]
    d.ellipse([X(x) - r, Y(a) - r * 0.6, X(x) + r, Y(a) + r * 0.6], fill=c + (220,))
im = im.filter(ImageFilter.GaussianBlur(0.6))
# shadows, baked: the sun is up on the left, so shade falls to the right. Houses and street trees stand at the same
# place in every tile (roadart.ts), so their shade can live in the paint
sh = Image.new('L', (W, H), 0); sd = ImageDraw.Draw(sh)
def blob(x, a, rx, ra, v=255):
    for o in (-H, 0, H): sd.ellipse([X(x - rx), Y(a) + o - ra * PX, X(x + rx), Y(a) + o + ra * PX], fill=v)
for a in (10, 42):                                   # right side: only a soft dark foot, the long shadow falls behind
    blob(21.5, a + 9, 3.2, 13, 150); blob(13.8, a + 2.4, 1.9, 1.7); blob(14, a + 16, 1.9, 1.7); blob(8.1, a + 3.6, 0.9, 0.8)
for a in (26, 58):                                   # left side: the house's shadow lies on its own front lawn
    blob(-27.5, a - 4, 7.5, 15, 235); blob(-20.6, a + 3.4, 1.9, 1.7); blob(-20.8, a - 15, 1.9, 1.7); blob(-14.9, a - 3.6, 0.9, 0.8)
sh = sh.filter(ImageFilter.GaussianBlur(26))
dp = Image.new('L', (W, H), 0); dd = ImageDraw.Draw(dp)
for x, a, r in ((7.8 + 3.4, 31, 5.2), (-15.8 + 4.2, 14, 5.6), (-15.8 + 4.2, 46, 6.0)):      # broken shade under the street trees, out over the road
    for i in range(170):
        an = rng.random() * 6.283; dist = math.sqrt(rng.random()) * r; cx = x + math.cos(an) * dist * 1.15; ca = a + math.sin(an) * dist; rr_ = 0.5 + rng.random() * 0.9
        for o in (-H, 0, H): dd.ellipse([X(cx - rr_), Y(ca) + o - rr_ * PX * 0.8, X(cx + rr_), Y(ca) + o + rr_ * PX * 0.8], fill=255)
dp = dp.filter(ImageFilter.GaussianBlur(9))
m = np.clip(np.asarray(sh).astype(np.float32) / 255 * 0.9 + np.asarray(dp).astype(np.float32) / 255 * 0.8, 0, 1)[..., None]
arr = np.asarray(im).astype(np.float32) * (1 - m * np.array([0.46, 0.41, 0.3], np.float32))
im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
im.save(os.path.join(OUT, 'street0.jpg'), quality=86); print('street0', im.size, os.path.getsize(os.path.join(OUT, 'street0.jpg')) // 1024, 'KB')
sky = Image.open(os.path.join(here, 'src', 'sky0.png')).convert('RGB'); sky.save(os.path.join(OUT, 'sky0.jpg'), quality=90)
b = np.asarray(sky)[-10:, :, :].reshape(-1, 3).mean(0); print('sky0 horizon colour', '#%02x%02x%02x' % tuple(int(v) for v in b))
im.resize((1024, 1024)).save('/tmp/cl/street0-view.png')
