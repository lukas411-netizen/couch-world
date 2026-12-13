"""Cut the 2D Dad pose pictures out of their white backgrounds at full size (round 2D-2).
python3 tools/dadrig/cut2d.py <style prefix: spA> <out prefix: 2> ; writes src/dad2d/<out>-<pose>.webp"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC, OUT = sys.argv[1], sys.argv[2]; TH = int(sys.argv[3]) if len(sys.argv) > 3 else 9
POSES = ['stand', 'up', 'top', 'down', 'land', 'sit', 'sitrest', 'kick', 'hit', 'dive']
def cut(p, CAPFILL=False):
    im = Image.open(p).convert('RGB'); a = np.asarray(im).astype(int); W, H = im.size
    # the backdrop: a soft light grey, a little different across the picture and from picture to picture. Anything about as
    # light and grey as the backdrop round the edge and joined to the edge is backdrop.
    edge = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]); lo = np.percentile(edge.min(1), 5) - TH
    hi = np.percentile(edge.max(1), 99) + 4   # his cap's white is a shade brighter than a grey backdrop: keep it
    light = (a.min(2) > lo) & (a.max(2) <= hi) & ((a.max(2) - a.min(2)) < 14)
    mm = Image.fromarray((light * 255).astype('uint8')).copy()
    for i in range(24):
        for x, y in [(int(i * (W - 1) / 23), 0), (int(i * (W - 1) / 23), H - 1), (0, int(i * (H - 1) / 23)), (W - 1, int(i * (H - 1) / 23))]:
            if mm.getpixel((x, y)) == 255: ImageDraw.floodfill(mm, (x, y), 128)
    fg = np.asarray(mm) != 128
    # keep only Dad (the biggest piece), with no holes in him
    from scipy import ndimage
    lab, n = ndimage.label(fg); 
    if n > 1: sz = ndimage.sum(fg, lab, range(1, n + 1)); fg = lab == (1 + int(np.argmax(sz)))
    fg = ndimage.binary_fill_holes(fg)
    if CAPFILL:
        # cap crown: across the top few rows of him (only his cap is up there in these poses), fill side to side
        ys = np.where(fg.any(1))[0]; t0 = ys[0]
        for y in range(t0, t0 + int((ys[-1] - t0) * 0.06)):
            xs = np.where(fg[y])[0]
            if len(xs): fg[y, xs[0]:xs[-1] + 1] = True
        fg = ndimage.binary_fill_holes(fg)
    bg = ~fg
    al = Image.fromarray(((~bg) * 255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    A = np.asarray(al).astype(float) / 255
    # take the white back out of the soft edge, so no pale halo round him on a dark background
    c = np.asarray(im).astype(float); k = np.clip(A, 0.05, 1)[..., None]
    c = np.clip((c - (1 - k) * 255) / k, 0, 255)
    rgba = Image.fromarray(np.dstack([c, A * 255]).astype('uint8'), 'RGBA')
    return rgba.crop(rgba.getbbox())
ims = {k: cut(f'art/pipeline/minis/meshy/{SRC}-{k}-ref.png', k in ('stand', 'sit', 'sitrest', 'land', 'kick')) for k in POSES}
# one colour for all of them (each picture came out a shade lighter or darker): match each to the standing one
ref = np.asarray(ims['stand']).astype(float); rm = ref[..., 3] > 200; mu = ref[..., :3][rm].mean(0); sd = ref[..., :3][rm].std(0)
for k, im in ims.items():
    a = np.asarray(im).astype(float).copy(); m = a[..., 3] > 200
    a[..., :3] = np.clip((a[..., :3] - a[..., :3][m].mean(0)) / a[..., :3][m].std(0) * sd + mu, 0, 255)
    im = Image.fromarray(a.astype('uint8'), 'RGBA')
    if im.height > 1024: im = im.resize((round(im.width * 1024 / im.height), 1024), Image.LANCZOS)
    im.save(f'src/dad2d/{OUT}-{k}.webp', quality=88, method=6); print(k, im.size)
