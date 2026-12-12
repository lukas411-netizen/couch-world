"""dash.py: the car's own nose, from the painted picture src/dashB.png (magenta = see-through)
   -> public/plunge/world/hood.webp (beyond the glass: hood, cowl, parked wipers) and dash.webp (this side of it: dashboard, dog, map)"""
import numpy as np, os
from PIL import Image, ImageFilter
here = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(here, '..', '..', '..', 'public', 'plunge', 'world')
a = np.asarray(Image.open(os.path.join(here, 'src', 'dashB.png')).convert('RGB')).astype(np.float32); H, W = a.shape[:2]
R, G, B = a[..., 0], a[..., 1], a[..., 2]
m = np.minimum(R, B) - G                                   # how magenta
alpha = 1 - np.clip((m - 40) / 90, 0, 1)
alpha = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32) / 255
alpha = np.clip((alpha - 0.35) / 0.5, 0, 1)                # pull the edge in a touch so no pink rim is left
spill = np.clip(m, 0, None) * (alpha < 1)[...] ; R2 = R - spill * 0.9; B2 = B - spill * 0.9
rgb = np.stack([np.where(alpha < 1, R2, R), G, np.where(alpha < 1, B2, B)], -1)
top = (yy_ := np.mgrid[0:H, 0:W][0]) < H * 0.47; g2 = rgb[..., 1]                    # the chrome ornament caught the pink: back to grey
rgb[..., 0] = np.where(top, np.minimum(rgb[..., 0], g2 + 12), rgb[..., 0]); rgb[..., 2] = np.where(top, np.minimum(rgb[..., 2], g2 + 12), rgb[..., 2])
y0, y1 = int(H * 0.40), int(H * 0.88)                      # the band that is used
yy, xx = np.mgrid[0:H, 0:W]; fx = xx / W; fy = yy / H
front = fy > 0.713 + 0.052 * (2 * fx - 1) ** 2             # below the top edge of the dashboard
front |= (fx > 0.052) & (fx < 0.142) & (fy > 0.628)        # the bobblehead dog stands up above it
def save(mask, name):
    al = alpha * mask
    al = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))).astype(np.float32)
    im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), al]).astype(np.uint8)[y0:y1], 'RGBA')
    im.save(os.path.join(OUT, name), 'WEBP', quality=90, method=6); print(name, im.size, os.path.getsize(os.path.join(OUT, name)) // 1024, 'KB')
save(front.astype(np.float32), 'dash.webp'); save((~front).astype(np.float32), 'hood.webp')
# a look at it over a road-ish grey
for n in ('hood', 'dash'):
    pass
bg = Image.new('RGBA', (W, y1 - y0), (90, 96, 104, 255)); bg.alpha_composite(Image.open(os.path.join(OUT, 'hood.webp'))); bg.alpha_composite(Image.open(os.path.join(OUT, 'dash.webp'))); bg.convert('RGB').save('/tmp/cl/dash-view.png')
bg = Image.new('RGBA', (W, y1 - y0), (90, 160, 104, 255)); bg.alpha_composite(Image.open(os.path.join(OUT, 'dash.webp'))); bg.convert('RGB').save('/tmp/cl/dash-front.png')
