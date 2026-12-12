"""prep2.py [1|2|3 ...]: bakes the ground art for stops 2-4 from the painted tiles in src/ -> public/plunge/world/
   streetN.jpg  64 x 64 units at 32 px a unit (x from -38 to 26, the road from -14 to 6), the same frame as street0
   groundN.jpg  the plain ground beyond the street art      skyN.jpg  the painted sky
   1 = the edge of town at sunset, 2 = wheat country at noon, 3 = the storm.  Where things stand must match roadart.ts"""
import numpy as np, os, math, sys
from PIL import Image, ImageDraw, ImageFilter
here = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(here, '..', '..', '..', 'public', 'plunge', 'world')
def seamless(name, size):
    a = np.asarray(Image.open(os.path.join(here, 'src', name + '.png')).convert('RGB').resize((size, size), Image.LANCZOS)).astype(np.float32)
    b = np.roll(a, (size // 2, size // 2), (0, 1)); y, x = np.mgrid[0:size, 0:size] / size
    m = np.clip(1 - np.minimum(np.abs(x - 0.5), np.abs(y - 0.5)) * 6, 0, 1)[..., None]; m = m * m * (3 - 2 * m)
    return b * (1 - m) + a * m
def tile(t, w, h):
    s = t.shape[0]; yy, xx = np.mgrid[0:h, 0:w]; return t[yy % s, xx % s]
def noise(w, h, f, seed=0):
    r = np.random.default_rng(seed).random((max(2, h // f), max(2, w // f))).astype(np.float32); r = np.tile(r, (3, 3))
    big = np.asarray(Image.fromarray((r * 255).astype(np.uint8)).resize((w * 3, h * 3), Image.BICUBIC)).astype(np.float32) / 255
    return big[h:2 * h, w:2 * w]
PX = 32; XMIN = -38; W = 64 * PX; H = 64 * PX
X = lambda x: (x - XMIN) * PX
Y = lambda a: (H * (1 - ((a + 22) / 64) % 1)) % H
xs = (np.arange(W) + 0.5) / PX + XMIN; col = lambda a, b: (xs >= a) & (xs < b)
arow = ((1 - (np.arange(H) + 0.5) / H) * 64 - 22) % 64            # how far along the road each row of the picture is
rows = lambda a0, a1: ((arow - a0) % 64) < (a1 - a0)
def toned(t, mean, contrast=1.0):          # pull a tile to a wanted average colour, and flatten or deepen it
    m = t.reshape(-1, 3).mean(0); return (t - m) * contrast + np.array(mean, np.float32)
class Paint:
    """drawing in road units; anything that crosses the tile's seam is drawn on both sides of it"""
    def __init__(self, arr): self.im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)); self.d = ImageDraw.Draw(self.im, 'RGBA')
    def rect(self, x0, x1, a0, a1, fill):
        y0, y1 = Y(a1), Y(a0)
        if a1 - a0 >= 64: self.d.rectangle([X(x0), 0, X(x1), H], fill=fill)
        elif y1 < y0: self.d.rectangle([X(x0), y0, X(x1), H], fill=fill); self.d.rectangle([X(x0), 0, X(x1), y1], fill=fill)
        else: self.d.rectangle([X(x0), y0, X(x1), y1], fill=fill)
    def oval(self, x, a, rx, ra, fill=None, outline=None, width=1):
        for o in (-H, 0, H): self.d.ellipse([X(x - rx), Y(a) + o - ra * PX, X(x + rx), Y(a) + o + ra * PX], fill=fill, outline=outline, width=width)
    def line(self, pts, fill, width):
        for o in (-H, 0, H): self.d.line([(X(x), Y(a) + o) if True else 0 for x, a in pts], fill=fill, width=width, joint='curve')
    def arr(self): return np.asarray(self.im).astype(np.float32)
def yline(pts):       # a polyline given in (x, a) that may run past the seam: unwrap a so it draws straight
    return pts
def cracks(p, rng, n, x0, x1, fill=(16, 16, 20, 105), width=3):
    for i in range(n):
        x = x0 + rng.random() * (x1 - x0); a = rng.random() * 64; pts = []
        for j in range(14): x += rng.normal(0, 0.35); a += 0.9; pts.append((X(x), Y(0) - a * PX))
        for o in (-H, 0, H, 2 * H): p.d.line([(px, py + o) for px, py in pts], fill=fill, width=width, joint='curve')
def mask(draw):       # a soft grey mask drawn in road units
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    def oval(x, a, rx, ra, v=255):
        for o in (-H, 0, H): d.ellipse([X(x - rx), Y(a) + o - ra * PX, X(x + rx), Y(a) + o + ra * PX], fill=v)
    def poly(pts, v=255):
        for o in (-H, 0, H): d.polygon([(X(x), Y(0) - a * PX + o) for x, a in pts], fill=v)
    draw(oval, poly); return m
def save(name, im, q=86):
    f = os.path.join(OUT, name); im.save(f, quality=q); print(name, im.size, os.path.getsize(f) // 1024, 'KB')
def sky(n):
    s = Image.open(os.path.join(here, 'src', 'sky%d.png' % n)).convert('RGB'); save('sky%d.jpg' % n, s, 90)
    a = np.asarray(s); print('  horizon #%02x%02x%02x  top #%02x%02x%02x' % (tuple(int(v) for v in a[-12:].reshape(-1, 3).mean(0)) + tuple(int(v) for v in a[:12].reshape(-1, 3).mean(0))))
def curbs(p):
    for a, b, s in ((6, 6.55, 1), (-14.55, -14, -1)):
        full = lambda x0, x1, fill: p.d.rectangle([X(x0), 0, X(x1), H], fill=fill)
        full(a, b, (206, 200, 186, 255)); e = b if s > 0 else a
        full(e - 0.12 if s > 0 else e, e if s > 0 else e + 0.12, (150, 144, 132, 255))
        g0 = a - 0.5 if s > 0 else b; full(g0, g0 + 0.5, (12, 12, 16, 70))
        full(a + (0.06 if s > 0 else 0.3), a + (0.2 if s > 0 else 0.44), (246, 242, 230, 255))
        for k in range(0, 64, 4): p.rect(a, b, k, k + 0.07, (120, 114, 104, 200))
def manhole(p, x, a):
    mx, my = X(x), Y(a)
    p.d.ellipse([mx - 30, my - 30, mx + 30, my + 30], fill=(38, 38, 44, 255), outline=(18, 18, 22, 255), width=3)
    for r in (22, 14, 6): p.d.ellipse([mx - r, my - r, mx + r, my + r], outline=(70, 70, 78, 255), width=3)
def worn(arr, base, m, seed, cut=0.74):          # paint that has broken up with age
    nz = noise(W, H, 6, seed); k = ((nz > cut) & m[None, :])[..., None] if m.ndim == 1 else ((nz > cut) & m)[..., None]
    return np.where(k, base * 0.6 + arr * 0.4, arr)

def town():
    """the edge of town at sunset: a gravel verge, a filling station forecourt, a parking lot, long low shadows"""
    rng = np.random.default_rng(11)
    asph, conc, gravel = seamless('asphalt', 256), seamless('concrete', 256), seamless('gravel', 128)
    save('ground1.jpg', Image.fromarray(gravel.astype(np.uint8)), 88)
    img = tile(gravel, W, H).copy(); img *= (0.93 + 0.14 * noise(W, H, 200, 1))[..., None]
    lot = tile(asph, W, H) * 0.98 * (0.92 + 0.16 * noise(W, H, 140, 4))[..., None]; pad = tile(conc, W, H) * (0.95 + 0.08 * noise(W, H, 90, 2))[..., None]
    def area(x0, x1, a0, a1, src):
        r = rows(a0, a1); m = col(x0, x1); img[np.ix_(r, m)] = src[np.ix_(r, m)]
    area(9.5, 26, 2, 28, pad)                # the forecourt on the right
    area(-38, -17, 32, 60, lot)              # the lot on the left
    area(9.5, 26, 42, 62, lot)               # a smaller lot further up on the right
    for a, b in ((6.55, 9.5), (-17, -14.55)):
        m = col(a, b); img[:, m] = pad[:, m] * 0.96
        for k in range(0, 128, 5): y = int(Y(k / 2)); img[max(0, y - 1):y + 2, m] *= 0.72
        x0, x1 = int(X(a)), int(X(b)); img[:, x0:x0 + 2] *= 0.8; img[:, x1 - 2:x1] *= 0.8
    road = tile(asph, W, H) * 1.12; m = col(-14, 6); rx = xs[m]; wear = np.ones_like(rx)
    for lane in (-9, 1):
        for tr in (-1.7, 1.7): wear += 0.07 * np.exp(-((rx - lane - tr) / 0.75) ** 2)
        wear -= 0.06 * np.exp(-((rx - lane) / 0.5) ** 2)
    img[:, m] = road[:, m] * wear[None, :, None] * (0.94 + 0.12 * noise(W, H, 160, 3)[:, m])[..., None]
    base = np.clip(img, 0, 255); p = Paint(img)
    p.rect(-2.5, 4.5, 12, 26, (20, 20, 24, 55)); cracks(p, rng, 8, -13, 5)
    curbs(p)
    # the forecourt: slab joints, oil under the pumps; the lots: stalls, a worn arrow
    for xx in np.arange(13.5, 26, 6): p.rect(xx - 0.05, xx + 0.05, 2, 28, (128, 122, 112, 200))
    for aa in np.arange(8.5, 28, 6.5): p.rect(9.5, 26, aa - 0.05, aa + 0.05, (128, 122, 112, 200))
    for x, a in ((13.5, 12), (13.8, 16.5), (15, 14)): p.oval(x, a, 1.1 + rng.random(), 0.9 + rng.random() * 0.6, fill=(40, 34, 32, 70))
    for a0 in np.arange(35, 60, 3.6): p.rect(-30, -24, a0 - 0.09, a0 + 0.09, (240, 236, 224, 235))
    p.rect(-24.1, -23.9, 35, 59.5, (240, 236, 224, 235))
    for a0 in np.arange(44.5, 62, 3.6): p.rect(15, 21, a0 - 0.09, a0 + 0.09, (240, 236, 224, 235))
    for x, a in ((-27, 40.5), (-27, 51.5), (18, 50)): p.oval(x, a, 0.9, 1.2, fill=(26, 24, 26, 80))
    # the road paint: a double yellow, white edges, a crosswalk, a manhole
    p.rect(-4.32, -4.08, 0, 64, (238, 184, 40, 255)); p.rect(-3.92, -3.68, 0, 64, (238, 184, 40, 255))
    p.rect(5.2, 5.4, 0, 64, (236, 232, 222, 240)); p.rect(-13.4, -13.2, 0, 64, (236, 232, 222, 240))
    for xx in np.arange(-13, 5.6, 1.6): p.rect(xx, xx + 0.9, 30.2, 33.2, (238, 234, 224, 245))
    manhole(p, 1.2, 47); p.rect(5.2, 6.0, 20, 22, (26, 26, 30, 255))
    for k in range(6): p.rect(5.2, 6.0, 20.1 + k * 0.32, 20.25 + k * 0.32, (70, 70, 76, 255))
    arr = p.arr(); paint = col(-13.5, 5.5)
    arr = worn(arr, base, paint, 5, 0.7)
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
    # sunset: the sun is low, ahead and to the right. Everything throws a long shadow to the left and back toward us
    def sh(oval, poly):
        long = lambda x, a, w, L, v=255: poly([(x - w, a + w * 0.4), (x + w, a - w * 0.4), (x + w - L, a - w * 0.4 - L * 0.42), (x - w - L, a + w * 0.4 - L * 0.42)], v)
        def cast(x, a, wx, wa, L, v=225): d_ = L * 0.42; poly([(x + wx, a + wa), (x + wx, a - wa), (x + wx - L, a - wa - d_), (x - wx - L, a - wa - d_), (x - wx - L, a + wa - d_), (x - wx, a + wa)], v)
        for a in (4, 36): long(7.6, a, 0.28, 26); oval(7.6, a, 0.8, 0.8)                       # the street lamps
        for a in (8, 40): long(-16, a, 0.32, 24); oval(-16, a, 0.8, 0.8)                       # the poles
        cast(19.5, 15, 6.5, 5.5, 11); cast(-28, 46, 6, 5, 9); cast(20, 53, 5, 4.5, 9, 215)    # the big buildings
        cast(15.8, 36.5, 3.2, 0.5, 12, 200);   # the billboard, the motel sign, the pickup
    s1 = mask(sh).filter(ImageFilter.GaussianBlur(7)); s = np.asarray(s1).astype(np.float32)[..., None] / 255
    arr = np.asarray(im).astype(np.float32) * (1 - s * np.array([0.5, 0.47, 0.32], np.float32))
    # and the lamps are already on: a warm pool under each
    def pool(oval, poly):
        for a in (4, 36): oval(5.4, a, 5.5, 5.5)
        oval(14.5, 14.5, 7, 8, 200); oval(-24.5, 46, 5, 9, 150); oval(16, 53, 4, 7, 150)       # under the canopy, in front of the windows
    g = np.asarray(mask(pool).filter(ImageFilter.GaussianBlur(70))).astype(np.float32)[..., None] / 255
    arr = arr * (1 + g * np.array([0.3, 0.2, 0.04], np.float32)) + g * np.array([16, 9, 0], np.float32)
    save('street1.jpg', Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))); sky(1)
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).resize((1024, 1024)).save('/tmp/cl/street1-view.png')

def farm():
    """wheat country at noon: a two-lane highway, gravel shoulders, a mown verge, wheat to the horizon, a farmyard"""
    rng = np.random.default_rng(12)
    asph, grass, gravel, wheat = seamless('asphalt', 256), seamless('grass', 128), seamless('gravel', 128), toned(seamless('wheat', 256), (216, 166, 62), 0.9)
    save('ground2.jpg', Image.fromarray(np.clip(wheat, 0, 255).astype(np.uint8)), 88)
    img = tile(wheat, W, H).copy()
    # the wind has laid the wheat in soft bands; tractor tramlines cross it in pairs
    edge = np.clip(np.minimum(xs - XMIN, XMIN + 64 - xs) / 6, 0, 1)
    img *= (1 + (0.3 * noise(W, H, 260, 1) - 0.15) * edge[None, :])[..., None]; img *= (1 + (0.14 * noise(W, H, 40, 7) - 0.07) * edge[None, :])[..., None]
    for a0 in (5, 37):
        for off in (0, 1.9):
            r = rows(a0 + off, a0 + off + 0.42); k = (edge * 0.3)[None, :, None]; img[r] = img[r] * (1 - k) + np.array([120, 92, 40], np.float32) * k
    dry = tile(toned(grass, (146, 150, 70), 0.8), W, H) * (0.92 + 0.16 * noise(W, H, 120, 2))[..., None]
    grv = tile(gravel, W, H) * (0.9 + 0.2 * noise(W, H, 100, 3))[..., None]
    def area(x0, x1, a0, a1, src, k=1.0):
        r = rows(a0, a1); m = col(x0, x1); img[np.ix_(r, m)] = src[np.ix_(r, m)] * k
    for a, b in ((8.5, 12), (-20, -16.5)): m = col(a, b); img[:, m] = dry[:, m]
    for a, b in ((6, 8.5), (-16.5, -14)): m = col(a, b); img[:, m] = grv[:, m] * 1.04
    road = tile(asph, W, H) * 1.34 * np.array([1.0, 0.99, 0.96], np.float32); m = col(-14, 6); rx = xs[m]; wear = np.ones_like(rx)
    for lane in (-9, 1):
        for tr in (-1.7, 1.7): wear += 0.06 * np.exp(-((rx - lane - tr) / 0.75) ** 2)
        wear -= 0.05 * np.exp(-((rx - lane) / 0.5) ** 2)
    img[:, m] = road[:, m] * wear[None, :, None] * (0.94 + 0.12 * noise(W, H, 160, 3)[:, m])[..., None]
    for e in (6, -14):                          # gravel creeps onto the edge of the tar
        k = np.clip(1 - np.abs(xs - e) / 0.7, 0, 1) * 0.6; kk = (k[None, :] * (noise(W, H, 5, 9) > 0.45))[..., None]; img[:] = img * (1 - kk) + grv * kk
    base = np.clip(img, 0, 255); p = Paint(img)
    cracks(p, rng, 7, -13, 5, (20, 20, 22, 110), 3)                    # tar snakes
    for a0 in range(0, 64, 4): p.rect(-13.7, 5.7, a0, a0 + 0.07, (30, 30, 34, 60))   # the joints between pours
    p.rect(5.1, 5.38, 0, 64, (244, 242, 236, 245)); p.rect(-13.38, -13.1, 0, 64, (244, 242, 236, 245))
    for a in range(0, 64, 16): p.rect(-4.2, -3.8, a, a + 6.5, (246, 196, 44, 255))
    for a in np.arange(0, 64, 0.8): p.rect(5.6, 5.95, a, a + 0.28, (40, 40, 44, 90)); p.rect(-13.95, -13.6, a, a + 0.28, (40, 40, 44, 90))   # rumble strips
    arr = worn(p.arr(), base, col(-13.5, 5.5), 5, 0.76)
    for i in range(300):                                                 # straw blown to the edges
        s = 1 if rng.random() < 0.5 else -1; x = (5.6 - abs(rng.normal(0, 0.5))) if s > 0 else (-13.6 + abs(rng.normal(0, 0.5))); a = rng.random() * 64
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im, 'RGBA')
    for i in range(320):
        s = 1 if rng.random() < 0.5 else -1; x = (5.7 - abs(rng.normal(0, 0.6))) if s > 0 else (-13.7 + abs(rng.normal(0, 0.6))); a = rng.random() * 64; an = rng.random() * 3.14; L = 5 + rng.random() * 7
        d.line([X(x) - math.cos(an) * L, Y(a) - math.sin(an) * L, X(x) + math.cos(an) * L, Y(a) + math.sin(an) * L], fill=(226, 190, 96, 210), width=2)
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    # noon: short shadows, almost straight down
    def sh(oval, poly):
        oval(-17.4, 30, 0.9, 0.8, 200); oval(-17.4, 62, 0.9, 0.8, 200)        # the poles (everything else comes and goes, so it carries its own shadow)
    s = np.asarray(mask(sh).filter(ImageFilter.GaussianBlur(11))).astype(np.float32)[..., None] / 255
    arr = np.asarray(im).astype(np.float32) * (1 - s * np.array([0.5, 0.45, 0.3], np.float32))
    save('street2.jpg', Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))); sky(2)
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).resize((1024, 1024)).save('/tmp/cl/street2-view.png')

def storm():
    """the storm: a wet black road through the pines, puddles holding the last green light of the sky"""
    rng = np.random.default_rng(13)
    asph, gravel, forest = seamless('asphalt', 256), seamless('gravel', 128), seamless('forest', 256)
    forest = toned(forest, (44, 62, 40), 0.55)
    save('ground3.jpg', Image.fromarray(np.clip(forest, 0, 255).astype(np.uint8)), 88)
    img = tile(forest, W, H).copy(); edge = np.clip(np.minimum(xs - XMIN, XMIN + 64 - xs) / 6, 0, 1)
    img *= (1 + (0.5 * noise(W, H, 200, 1) - 0.25) * edge[None, :])[..., None]; img *= (1 + (0.3 * noise(W, H, 60, 6) - 0.15) * edge[None, :])[..., None]
    grv = tile(gravel, W, H) * np.array([0.5, 0.52, 0.55], np.float32) * (0.85 + 0.3 * noise(W, H, 60, 3))[..., None]
    for a, b in ((6, 8.6), (-16.6, -14)):
        k = np.clip(np.minimum(xs - a, b - xs) / 0.5, 0, 1)[None, :, None]; img[:] = img * (1 - k) + grv * k
    road = tile(asph, W, H) * np.array([0.62, 0.66, 0.74], np.float32); m = col(-14, 6); rx = xs[m]
    sheen = np.ones_like(rx)
    for lane in (-9, 1): sheen += 0.5 * np.exp(-((rx - lane) / 2.6) ** 2)          # where the tyres have polished it the wet road shines
    img[:, m] = road[:, m] * (0.86 + 0.3 * noise(W, H, 180, 3)[:, m])[..., None] * sheen[None, :, None] ** 0.6
    base = np.clip(img, 0, 255); p = Paint(img)
    cracks(p, rng, 9, -13, 5, (6, 8, 10, 140), 3)
    p.rect(-4.32, -4.08, 0, 64, (206, 164, 46, 255)); p.rect(-3.92, -3.68, 0, 64, (206, 164, 46, 255))
    p.rect(5.1, 5.36, 0, 64, (206, 210, 208, 240)); p.rect(-13.36, -13.1, 0, 64, (206, 210, 208, 240))
    arr = worn(p.arr(), base, col(-13.5, 5.5), 5, 0.72)
    # puddles: dark water with the sky's green light lying in it, a pale rim
    def pud(oval, poly):
        for x, a, rx_, ra in ((3.6, 9, 2.2, 3.4), (-11.5, 22, 2.0, 4.2), (4.4, 38, 1.6, 5), (-6.5, 50, 2.6, 2.2), (-12.2, 58, 1.5, 3), (7, 27, 1.4, 3.2), (-15.2, 6, 1.2, 4), (0.5, 24.5, 1.5, 1.2)):
            for j in range(5): oval(x + rng.normal(0, rx_ * 0.3), a + rng.normal(0, ra * 0.3), rx_ * (0.35 + rng.random() * 0.35), ra * (0.35 + rng.random() * 0.35))
    pm = mask(pud); soft = np.asarray(pm.filter(ImageFilter.GaussianBlur(5))).astype(np.float32) / 255
    water = np.clip((soft - 0.42) * 7, 0, 1)[..., None]; rim = np.clip(1 - np.abs(soft - 0.42) * 14, 0, 1)[..., None]
    refl = np.array([58, 80, 70], np.float32) * (0.55 + 0.9 * noise(W, H, 40, 8))[..., None]
    arr = arr * (1 - water * 0.7) + refl * water * 0.7; arr = arr + rim * np.array([18, 24, 20], np.float32)
    # a long streak of that light down each lane, like wet tar gives back
    streak = np.zeros(W, np.float32)
    for lane in (-9, 1): streak += np.exp(-((xs - lane) / 1.5) ** 2)
    arr += (streak[None, :] * (0.4 + 0.6 * noise(W, H, 30, 4)))[..., None] * np.array([16, 26, 20], np.float32)
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im, 'RGBA')
    for i in range(420):                                                     # needles, twigs and leaves the wind has thrown down
        x = -15 + rng.random() * 23; a = rng.random() * 64; an = rng.random() * 3.14; L = 3 + rng.random() * 7
        c = [(70, 50, 30), (42, 60, 34), (96, 76, 40), (30, 40, 26)][int(rng.random() * 4)]
        d.line([X(x) - math.cos(an) * L, Y(a) - math.sin(an) * L, X(x) + math.cos(an) * L, Y(a) + math.sin(an) * L], fill=c + (200,), width=2)
    for x, a, L in ((-2, 14, 2.6), (2.5, 44, 1.8)):                           # a couple of real branches
        pts = [(X(x + j * L / 6), Y(a) + math.sin(j * 1.3) * 9) for j in range(7)]; d.line(pts, fill=(44, 32, 22, 255), width=6, joint='curve')
        for j in (2, 4): d.line([pts[j], (pts[j][0] + 22, pts[j][1] - 30 + j * 12)], fill=(44, 32, 22, 255), width=4)
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    # no sun, so no cast shadows: just the dark under the trees
    def sh(oval, poly):
        for x, a, r in PINES: oval(x, a, r, r, 235)
        oval(23.5, 20, 6.5, 6.5, 225); oval(-22, 44, 4, 3, 215); oval(12.5, 50, 3.4, 2.6, 215)
    s = np.asarray(mask(sh).filter(ImageFilter.GaussianBlur(20))).astype(np.float32)[..., None] / 255
    arr = np.asarray(im).astype(np.float32) * (1 - s * 0.55)
    save('street3.jpg', Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))); sky(3)
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).resize((1024, 1024)).save('/tmp/cl/street3-view.png')
# the pines of the storm road: (x, how far along, how wide the dark under it). roadart.ts stands a pine on each
PINES = [(11.5, 3, 3.6), (14.5, 12, 4), (10.8, 31, 3.4), (13.5, 40, 4), (11.8, 58, 3.6), (19, 6, 4.4), (22, 34, 4.4), (18.5, 47, 4.2), (25, 56, 4.4),
         (-19.5, 8, 3.6), (-22, 17, 4), (-19, 27, 3.4), (-23.5, 36, 4.2), (-19.8, 52, 3.6), (-21, 61, 3.8), (-28, 4, 4.4), (-30, 24, 4.4), (-29, 55, 4.4), (-34, 40, 4.4)]
if __name__ == '__main__':
    todo = sys.argv[1:] or ['1', '2', '3']
    for n in todo: {'1': town, '2': farm, '3': storm}[n]()
