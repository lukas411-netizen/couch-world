"""cut.py <sheets dir> <out dir>: the painted ride-board sheets (magenta background, made with fal nano-banana-pro) -> one cut-out webp a board"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as ndi
src, out = sys.argv[1], sys.argv[2]
NAMES = {
    'houses': ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
    'trees': ['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8'],
    'props': ['fence', 'bush', 'hedge', 'flamingo', 'mailbox', 'gnome', 'shed', 'hydrant', 'lemon', 'bins', 'hoop', 'rv'],
    'sky': ['cloud1', 'cloud2', 'cloud3', 'sun', 'hill1', 'hill2'],
}
ROWS = {'houses': 2, 'trees': 2, 'props': 3, 'sky': 2}
SIZE = {'houses': 640, 'trees': 512, 'props': 384, 'sky': 640}
for sheet, names in NAMES.items():
    im = np.asarray(Image.open(f'{src}/{sheet}.png').convert('RGB')).astype(np.int16)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    mag = np.minimum(r, b) - g                       # how magenta a pixel is
    a = np.clip(1 - (mag - 70) / 90, 0, 1)
    solid = ndi.binary_opening(a > 0.5, iterations=2)
    lab, n = ndi.label(ndi.binary_dilation(solid, iterations=6))
    H, W = solid.shape; boxes = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if h < 90 or w < 60 or w > W * 0.7: continue   # specks, and the smeared band along the bottom of a sheet
        boxes.append((sl, i))
    rows = ROWS[sheet]; boxes.sort(key=lambda t: (min(rows - 1, int((t[0][0].start + t[0][0].stop) / 2 / H * rows)), t[0][1].start))
    print(sheet, len(boxes), 'of', len(names))
    for (sl, i), name in zip(boxes, names):
        m = (lab[sl] == i); al = (a[sl] * m * 255).astype(np.uint8)
        rgb = im[sl].astype(np.float32); edge = (al < 250)[..., None]
        # the magenta that bled into the soft edge: pull red and blue down to the green there
        gg = rgb[..., 1:2]; rgb = np.where(edge, np.concatenate([np.minimum(rgb[..., 0:1], gg + 60), gg, np.minimum(rgb[..., 2:3], gg + 40)], -1), rgb)
        o = Image.fromarray(np.dstack([rgb.clip(0, 255).astype(np.uint8), al]), 'RGBA'); o = o.crop(o.getbbox()); o.thumbnail((SIZE[sheet], SIZE[sheet]), Image.LANCZOS)
        o.save(f'{out}/{name}.webp', quality=90, method=4); print(' ', name, o.size)
