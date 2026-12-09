# Level 2 bosses as flat pictures (2026-12-08): Don Camembert (fondue pot / puddle / firm), Chad Cheddar, the cheese pick,
# and the level 2 climb hassles (sweet onion, pig in a blanket). Meshy picture-to-picture on blue -> ../flat/key.py -> cut/
# -> here: the pot's candle flame is lifted off into its own picture so it can be kicked out. Writes public/boss2/.
import json, os, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', '..', '..', '..', 'public', 'boss2'); os.makedirs(OUT, exist_ok=True)
info = {}
def put(name, im, maxd=560):
    s = min(1, maxd / max(im.size)); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); im.save(os.path.join(OUT, name + '.png'), optimize=True)
    info[name] = dict(w=im.width, h=im.height); return s
for n in ['donMelt', 'donStand', 'chad', 'onion', 'pig']: put(n, Image.open(os.path.join(HERE, 'cut', n + '.png')))
put('pick', Image.open(os.path.join(HERE, 'cut', 'pick.png')), 300)
pot = np.asarray(Image.open(os.path.join(HERE, 'cut', 'donPot.png'))).copy(); H, W = pot.shape[:2]
x0, y0, x1, y1 = 400, 728, 460, 806
fl = pot[y0:y1, x0:x1].copy(); pot[y0:y1, x0:x1, 3] = 0
put('donPot', Image.fromarray(pot)); put('flame', Image.fromarray(fl), 200)
info['donPot']['flame'] = [(x0 + x1) / 2 / W, (y0 + y1) / 2 / H, (x1 - x0) / W, (y1 - y0) / H]
json.dump(info, open(os.path.join(OUT, 'info.json'), 'w'), indent=1); print(info)
