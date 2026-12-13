"""truck.py <A|B>: Dad's truck nose (Luke 2026-12-13: an old 70s/80s pickup, our own, no badges) + a bobblehead that stands out
   in:  src/truck<A|B>-clean.png (Meshy image-to-image of the old dashB.png framing, magenta = see-through), src/bob<A|B>.png (bobblehead, no background)
   out: public/plunge/world/truck<a|b>/dash.webp (this side of the glass, with the bobblehead's spring and body), hood.webp (beyond it), doghead.webp (the head, it nods)
   prints the DOG numbers for road.ts (TRUCKS)"""
import numpy as np, os, sys
from PIL import Image, ImageFilter
K = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(here, '..', '..', '..', 'public', 'plunge', 'world', 'truck' + K.lower()); os.makedirs(OUT, exist_ok=True)
CFG = {'A': dict(split=492, scale=0.36, cx=150, base=648, mug=(0.925, 0.57)), 'B': dict(split=522, scale=0.41, cx=150, base=648, mug=(0.955, 0.6))}[K]
a = np.asarray(Image.open(os.path.join(here, 'src', f'truck{K}-clean.png')).convert('RGB')).astype(np.float32); H, W = a.shape[:2]
R, G, B = a[..., 0], a[..., 1], a[..., 2]
m = np.minimum(R, B) - G
alpha = 1 - np.clip((m - 40) / 90, 0, 1)
alpha = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32) / 255
alpha = np.clip((alpha - 0.35) / 0.5, 0, 1)
spill = np.clip(m, 0, None) * (alpha < 1); rgb = np.stack([np.where(alpha < 1, R - spill * 0.9, R), G, np.where(alpha < 1, B - spill * 0.9, B)], -1)
yy, xx = np.mgrid[0:H, 0:W]; fx = xx / W; fy = yy / H
front = fy > 0.713 + 0.052 * (2 * fx - 1) ** 2
front |= (fx > CFG['mug'][0]) & (fy > CFG['mug'][1])                 # the thermos stands up above the dash edge
# the bobblehead: body + spring painted onto the dash, the head on its own so it can nod
bob = Image.open(os.path.join(here, 'src', f'bob{K}.png')).convert('RGBA'); ba = np.asarray(bob)[..., 3]; ys, xs = np.where(ba > 20)
bob = bob.crop((xs.min() - 2, ys.min() - 2, xs.max() + 3, ys.max() + 3)); split = CFG['split'] - (ys.min() - 2)
s = CFG['scale']; bw, bh = round(bob.width * s), round(bob.height * s); bob = bob.resize((bw, bh), Image.LANCZOS); sp = round(split * s)
x0, y0 = CFG['cx'] - bw // 2, CFG['base'] - bh
img = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8), 'RGBA')
sh = Image.new('L', (W, H), 0); from PIL import ImageDraw; ImageDraw.Draw(sh).ellipse((CFG['cx'] - bw * 0.48, CFG['base'] - 16, CFG['cx'] + bw * 0.48, CFG['base'] + 12), fill=150); sh = sh.filter(ImageFilter.GaussianBlur(7))
shade = Image.new('RGBA', (W, H), (20, 10, 5, 255)); shade.putalpha(sh); img.alpha_composite(shade)
body = bob.copy(); bd = np.asarray(body).copy(); bd[:sp - 4, :, 3] = 0; body = Image.fromarray(bd)   # spring keeps a stub under the chin
img.alpha_composite(body, (x0, y0))
bf = np.zeros((H, W), bool); bf[y0:y0 + bh, x0:x0 + bw] = bd[..., 3] > 10; front |= bf
P = np.asarray(img).astype(np.float32)
y0c, y1c = int(H * 0.40), int(H * 0.88)
def save(mask, name):
    al = P[..., 3] * mask
    al = np.asarray(Image.fromarray(al.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))).astype(np.float32) if name == 'hood.webp' else al
    im = Image.fromarray(np.dstack([P[..., :3], al]).astype(np.uint8)[y0c:y1c], 'RGBA'); im.save(os.path.join(OUT, name), 'WEBP', quality=90, method=6); print(name, im.size, os.path.getsize(os.path.join(OUT, name)) // 1024, 'KB')
save(front.astype(np.float32), 'dash.webp'); save((~front).astype(np.float32), 'hood.webp')
hd = np.asarray(bob).copy(); hd[sp:, :, 3] = 0; ys2, xs2 = np.where(hd[..., 3] > 10); hx0, hx1, hy0, hy1 = xs2.min(), xs2.max() + 1, ys2.min(), ys2.max() + 1
head = Image.fromarray(hd[hy0:hy1, hx0:hx1]); head.save(os.path.join(OUT, 'doghead.webp'), 'WEBP', quality=92, method=6)
ch = H * 0.48; nx = x0 + bw / 2                    # the dash picture's used band is 48% of the full height
print('DOG', [round(nx / W, 4), round((y0 + sp - y0c) / ch, 4), round(head.width / W, 4), round(head.height / ch, 4), round((nx - x0 - hx0) / head.width, 3), round((hy1 - sp) / head.height, 3)])
bg = Image.new('RGBA', (W, y1c - y0c), (90, 96, 104, 255)); bg.alpha_composite(Image.open(os.path.join(OUT, 'hood.webp'))); bg.alpha_composite(Image.open(os.path.join(OUT, 'dash.webp'))); bg.alpha_composite(head, (x0 + hx0, y0 + hy0 - y0c)); bg.convert('RGB').save(f'/tmp/truck{K}-view.png')
