import sys, numpy as np
from PIL import Image, ImageFilter, ImageChops
ref_p, ren_p, out_p = sys.argv[1:4]
ref = Image.open(ref_p).convert('RGBA'); a = np.asarray(ref)[:,:,3] > 40
ys, xs = np.where(a); rb = (xs.min(), ys.min(), xs.max(), ys.max())
ren = Image.open(ren_p).convert('RGB'); R = np.asarray(ren).astype(int)
bgcol = R[:, 60:61, :]  # background per row from the far left column
d = np.abs(R - bgcol).sum(2) > 60
d[:, :250] = False; d[:, 700:] = False
# drop the shadow: keep columns with a tall run
ys2, xs2 = np.where(d)
top = ys2.min(); bot = ys2.max(); cx = (np.percentile(xs2, 2) + np.percentile(xs2, 98)) / 2
H = bot - top; s = H / (rb[3] - rb[1])
refc = ref.crop(rb); refc = refc.resize((int(refc.width * s), int(refc.height * s)))
ox = int(cx - refc.width / 2); oy = top
base = ren.convert('RGBA')
ghost = refc.copy(); al = np.asarray(ghost).copy(); al[:,:,3] = (al[:,:,3] * 0.5).astype(np.uint8); ghost = Image.fromarray(al)
ov = base.copy(); ov.alpha_composite(ghost, (ox, oy))
# yellow outline of the picture
edge = refc.split()[3].point(lambda v: 255 if v > 40 else 0).filter(ImageFilter.FIND_EDGES).filter(ImageFilter.MaxFilter(3))
yl = Image.new('RGBA', refc.size, (255, 230, 0, 255)); line = base.copy(); line.alpha_composite(Image.composite(yl, Image.new('RGBA', refc.size, (0,0,0,0)), edge), (ox, oy))
L = ox - 30; T = max(0, oy - 20); Rr = ox + refc.width + 30; B = min(base.height, oy + refc.height + 20)
side = Image.new('RGBA', (refc.width + 60, B - T), (42, 36, 72, 255)); side.alpha_composite(refc, (30, oy - T))
out = Image.new('RGB', (3 * (Rr - L) + 20, B - T), (20, 18, 30))
out.paste(side.convert('RGB'), (0, 0)); out.paste(ov.crop((L, T, Rr, B)).convert('RGB'), (Rr - L + 10, 0)); out.paste(line.crop((L, T, Rr, B)).convert('RGB'), (2 * (Rr - L) + 20, 0))
out.save(out_p); print('scale', round(s, 3), 'top', top, 'bot', bot)
