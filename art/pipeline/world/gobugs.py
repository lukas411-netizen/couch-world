"""gobugs.py: GO button bug art (Luke 2026-12-13). For each render: find the baked play icon on the goo dome, paint it out
(diffusion fill + a little grain), crop to the bug, save public/plunge/ui/go-<key>.webp, print where the icon sat (fractions
of the cropped picture) so gobtn.ts can draw its own tinted icons there."""
import sys, json
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
SRC = {'beetle': 'gob-b1', 'bee': 'gob-t2a', 'gord': 'gob-u3b', 'gus': 'gob-u4a', 'gail': 'gob-u5a'}
OUT = sys.argv[1] if len(sys.argv) > 1 else 'public/plunge/ui'
res = {}
for key, name in SRC.items():
    src = Image.open(f'art/pipeline/world/src/{name}.png').convert('RGBA'); im = np.array(src).astype(np.float32)
    r, g, b, a = [im[..., i] for i in range(4)]
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b); sat = (mx - mn) / (mx + 1)
    H, W = r.shape
    low = (((sat < 0.22) & (mx < 175)) if key == 'firefly' else (sat < 0.3)) & (a > 200)   # the firefly's baked icon came out dark grey
    # the icon: the biggest low-saturation blob in the upper middle (the goo around it is saturated lime)
    yy, xx = np.mgrid[0:H, 0:W]
    zone = low & (xx > W * .25) & (xx < W * .75) & (yy > H * .12) & (yy < H * .62)
    cy, cx = np.median(yy[zone]), np.median(xx[zone])
    zy, zx = np.where(zone); j = np.argmin((zy - cy) ** 2 + (zx - cx) ** 2)
    k = np.zeros_like(low); k[zy[j], zx[j]] = True
    box = low & (np.abs(yy - cy) < H * .16) & (np.abs(xx - cx) < W * .16)
    for _ in range(800):
        d = k.copy(); d[1:] |= k[:-1]; d[:-1] |= k[1:]; d[:, 1:] |= k[:, :-1]; d[:, :-1] |= k[:, 1:]; d &= box
        if (d == k).all(): break
        k = d
    if key == 'firefly':   # its baked icon is a pale glassy grey that the colour test can't pick out: drawn by hand
        hm = Image.new('L', (W, H), 0); ImageDraw.Draw(hm).polygon([(425, 315), (645, 345), (520, 515)], fill=255); k = np.array(hm) > 128
    ys, xs = np.where(k)
    # the whole baked triangle (its shaded sides aren't caught by the colour test): the play triangle over the found bbox, grown
    e = 22; tx0, tx1, ty0, ty1 = xs.min() - e, xs.max() + e, ys.min() - e, ys.max() + e
    hm = Image.fromarray((k * 255).astype(np.uint8)); ImageDraw.Draw(hm).polygon([(tx0, ty0), (tx1, (ty0 + ty1) / 2), (tx0, ty1)] if key != 'firefly' else [(410, 300), (670, 335), (680, 490), (515, 530)], fill=255)
    hole = np.array(hm.filter(ImageFilter.MaxFilter(21))) > 128
    bx0, bx1, by0, by1 = max(0, xs.min() - 60), min(W, xs.max() + 60), max(0, ys.min() - 60), min(H, ys.max() + 60)
    sub = im[by0:by1, bx0:bx1, :3].copy(); kn = ~hole[by0:by1, bx0:bx1]
    sub[~kn] = sub[kn].mean(0)
    for it in range(4000):
        avg = (np.roll(sub, 1, 0) + np.roll(sub, -1, 0) + np.roll(sub, 1, 1) + np.roll(sub, -1, 1)) / 4
        sub = np.where(kn[..., None], sub, avg)
    rng = np.random.default_rng(1)
    nz = np.array(Image.fromarray(rng.normal(128, 40, sub.shape[:2]).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32) - 128
    sub = np.where(kn[..., None], sub, sub + nz[..., None] * .25)
    im[by0:by1, bx0:bx1, :3] = sub
    out = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8))
    bb = out.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()
    c = out.crop(bb); cw, ch = c.size
    c.resize((cw // 2, ch // 2), Image.LANCZOS).save(f'{OUT}/go-{key}.webp', quality=88, method=6)
    c.save(f'/tmp/mk/bugs/{key}.png')
    res[key] = {'w': cw, 'h': ch, 'ix': round((xs.mean() - bb[0]) / cw, 4), 'iy': round((ys.mean() - bb[1]) / ch, 4), 'is': round((xs.max() - xs.min()) / cw, 4)}
print(json.dumps(res))
