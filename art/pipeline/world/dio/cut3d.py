import sys, os, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
out = '/home/user/couch-world/public/plunge/world/dio'
SIZE = {'houses': 640, 'props': 384, 'sky': 640}
idx = []
NAMES = {'houses': ['h1','h2','h3','h4','h5','h6'], 'trees': ['t1','t2','t3','t4','t5','t6','t7','t8'], 'props': ['fence','bush','hedge','mailbox','gnome','shed','flamingo','hydrant','lemon','bins','bins2','hoop','rv'], 'sky': ['cloud1','cloud2','cloud3','sun','hill1','hill2']}
SIZE['trees'] = 512
for st in ['r']:
    for sheet in ['houses', 'trees', 'props', 'sky']:
        im = np.asarray(Image.open(f'r/{sheet}.png').convert('RGB')).astype(np.int16)
        r, g, b = im[..., 0], im[..., 1], im[..., 2]
        mag = np.minimum(r, b) - g
        a = np.clip(1 - (mag - 70) / 90, 0, 1)
        solid = ndi.binary_opening(a > 0.5, iterations=2)
        lab, n = ndi.label(ndi.binary_dilation(solid, iterations=6))
        H, W = solid.shape; boxes = []
        for i, sl in enumerate(ndi.find_objects(lab), 1):
            h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
            if h < 90 or w < 50 or w > W * 0.7 or (h < 150 and w < 150): continue
            boxes.append((sl, i))
        boxes.sort(key=lambda t: (round((t[0][0].start + t[0][0].stop) / 2 / H * (3.2 if sheet == 'props' else 2.2) - (0 if sheet == 'props' else 0.6)), t[0][1].start))
        for k, (sl, i) in enumerate(boxes):
            m = (lab[sl] == i); al = (a[sl] * m * 255).astype(np.uint8)
            rgb = im[sl].astype(np.float32); edge = (al < 250)[..., None]
            al = (ndi.binary_erosion(al > 128, iterations=2) * al).astype(np.uint8)   # shave the outer 2 px, where the magenta bled into the cream edge
            gg = rgb[..., 1:2]; soft = (~ndi.binary_erosion(al > 128, iterations=4))[..., None]; rgb = np.where(soft, np.concatenate([np.minimum(rgb[..., 0:1], gg + 60), gg, np.minimum(rgb[..., 2:3], gg + 40)], -1), rgb)   # 3D toy pieces: no cream rim; only pull the magenta out of the edge
            o = Image.fromarray(np.dstack([rgb.clip(0, 255).astype(np.uint8), al]), 'RGBA'); o = o.crop(o.getbbox()); o.thumbnail((SIZE[sheet], SIZE[sheet]), Image.LANCZOS)
            assert len(boxes) == len(NAMES[sheet]), (sheet, len(boxes)); name = NAMES[sheet][k]; o.save(f'{out}/{name}.webp', quality=90, method=4); idx.append((name, o))
        print(st, sheet, len(boxes))
C = 10; R = (len(idx) + C - 1) // C; sh = Image.new('RGB', (C * 190, R * 200), (90, 90, 110)); d = ImageDraw.Draw(sh)
for k, (name, o) in enumerate(idx):
    t = o.copy(); t.thumbnail((180, 170)); x, y = (k % C) * 190 + 5, (k // C) * 200 + 5; sh.paste(t, (x, y), t); d.text((x, y + 178), f'{name} {o.size[0]}x{o.size[1]}', fill=(255, 255, 255))
sh.save('cut-index-d.jpg', quality=85)
