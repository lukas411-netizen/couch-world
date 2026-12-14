"""mainstreet.py : the baked street for stop 2's Main Street in the shiny toy finish -> public/plunge/world/street1-toy.jpg.
No AI. 1024 px = 64 units across (x -38..26) and 64 along. Road x -14..6 (centre line -4), sidewalks to -19.5 and 13.5
(the shop fronts stand there), warm paving behind. Flat toy colours, soft edges, a few slab lines, bricked kerb strips."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
S = 1024; px = lambda x: int(round((x + 38) * S / 64))
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'public', 'plunge', 'world')
im = Image.new('RGB', (S, S), (214, 170, 128)); d = ImageDraw.Draw(im)
road, walk, kerb, back = (92, 106, 140), (238, 228, 212), (255, 255, 255), (206, 160, 120)
d.rectangle([0, 0, px(-19.5), S], fill=back); d.rectangle([px(13.5), 0, S, S], fill=back)
d.rectangle([px(-19.5), 0, px(-14), S], fill=walk); d.rectangle([px(6), 0, px(13.5), S], fill=walk)
d.rectangle([px(-14), 0, px(6), S], fill=road)
for x in (-14.2, 6.2): d.rectangle([px(x) - 5, 0, px(x) + 5, S], fill=kerb)       # kerbs
for x0, x1 in ((-19.5, -14.4), (6.4, 13.5)):                                     # slab lines across the sidewalks
    for y in range(0, S, 64): d.line([px(x0), y, px(x1), y], fill=(214, 204, 188), width=3)
# brick-red strip of paving along the shop fronts, a planter-strip feel
d.rectangle([px(-19.5), 0, px(-18.6), S], fill=(196, 104, 84)); d.rectangle([px(12.6), 0, px(13.5), S], fill=(196, 104, 84))
for y in range(40, S, 128): d.rounded_rectangle([px(-4) - 7, y, px(-4) + 7, y + 64], 7, fill=(255, 208, 30))   # centre dashes
for x in (-13.2, 5.2): d.rectangle([px(x) - 4, 0, px(x) + 4, S], fill=(250, 250, 250))                         # edge lines
# parking ticks along the far (left) kerb
for y in range(0, S, 176): d.line([px(-13.2), y, px(-10.6), y], fill=(250, 250, 250), width=7)
im = im.filter(ImageFilter.GaussianBlur(1.6))
a = np.asarray(im).astype(np.float32); rng = np.random.default_rng(3)
n = np.asarray(Image.fromarray((rng.random((64, 64)) * 255).astype(np.uint8)).resize((S, S), Image.BICUBIC)).astype(np.float32) / 255
a = a * (0.96 + 0.06 * n[..., None])   # a soft mottle, like a moulded toy base
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(D, 'street1-toy.jpg'), quality=90)
print('ok')
