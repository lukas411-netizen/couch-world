"""Luke's magenta-background clip set (2026-12-17, the green bug) -> sprite sheets for the game.
usage: python3 pack-acts.py <framesdir> <outprefix>     framesdir/<clip>/001.png ... (ffmpeg, 768 px, 24 fps)
Writes <outprefix>-0.webp, <outprefix>-1.webp (18 x 18 cells of 224 px each) and prints the clip table for road.ts SPRS:
name: [first cell, how many, step]   (step 2 = every other frame was kept, so it plays at 12 fps with the in-between blended)"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from key_magenta import key

src, out = sys.argv[1], sys.argv[2]
CELL, COLS, ROWS = 224, 18, 18
# name: (folder, first frame, last frame, step)
PLAN = {
    'flutter': ('flutter-loop', 1, 73, 2), 'brace': ('brace', 1, 41, 2),
    'pre': ('glass-hit', 1, 20, 1), 'hit': ('glass-hit', 21, 30, 1),      # curled up coming in / the splat itself (the rest of that clip is a still)
    'stuck': ('gstuck-loop', 1, 73, 2), 'peel': ('gpeel-off', 1, 73, 1),
    'sit': ('sitting-loop', 1, 107, 2), 'dizzy': ('dizzy-loop', 1, 107, 2),
    'tongue': ('fidget-a-tongue', 1, 73, 2), 'wink': ('fidget-b-wink', 1, 56, 2), 'cheeks': ('fidget-c-cheeks', 1, 73, 2),
    'spin': ('spin-360', 1, 73, 2), 'scoot': ('scoot-loop', 1, 73, 2), 'scared': ('scared', 1, 73, 2),
    'plunged': ('plunged', 31, 31, 1), 'wiped': ('wiped', 1, 73, 2), 'laugh': ('laugh', 1, 73, 2), 'away': ('fly-away', 1, 73, 2),
}
if os.environ.get('SET') == 'wacky':   # Luke's wacky-face redo (2026-12-17): no glass hit / stuck / peel (the game does the hit itself); land and take-off join flying and sitting
    PLAN = {
        'flutter': ('flutter-loop', 1, 72, 1), 'brace': ('brace', 11, 42, 1), 'sit': ('sitting-loop', 1, 106, 2), 'dizzy': ('dizzy-loop', 1, 106, 2),
        'tongue': ('fidget-a-tongue', 1, 73, 2), 'wink': ('fidget-b-wink', 1, 56, 2), 'cheeks': ('fidget-c-cheeks', 1, 73, 2),
        'spin': ('spin-360', 1, 73, 2), 'scoot': ('scoot-loop', 1, 72, 2), 'scared': ('scared', 1, 73, 2),
        'plunged': ('plunged', 21, 21, 1), 'wiped': ('wiped', 1, 73, 2), 'laugh': ('laugh', 1, 73, 2), 'away': ('fly-away', 1, 73, 2),
        'land': ('land', 13, 30, 1), 'takeoff': ('take-off', 5, 24, 1),
    }
def clean(k):
    """the bug only: the white impact puff and any stray specks are not joined to him"""
    lab, n = ndi.label(k[..., 3] > 24)
    if n > 1:
        sz = ndi.sum(np.ones(lab.shape), lab, range(1, n + 1)); keep = lab == (1 + int(np.argmax(sz)))
        keep = ndi.binary_dilation(keep, iterations=3); k[..., 3] = np.where(keep, k[..., 3], 0)
    return k
cells, table = [], {}
for name, (d, a, b, st) in PLAN.items():
    fr = list(range(a, b + 1, st)); table[name] = [len(cells), len(fr), st]
    for i in fr:
        k = clean(key(f'{src}/{d}/{i:03d}.png'))
        if d == 'glass-hit' and 23 <= i <= 26:   # the white impact ring is drawn into these four frames: keep only where he is one frame later, when it has gone
            k[..., 3] = np.where(ndi.binary_dilation(key(f'{src}/{d}/027.png')[..., 3] > 24, iterations=5), k[..., 3], 0)
        pm = k.astype(np.float32); pm[..., :3] *= pm[..., 3:] / 255          # shrink with the colour weighted by how solid it is: no dark or pink rims
        im = Image.fromarray(pm.astype(np.uint8), 'RGBa').convert('RGBA').resize((CELL, CELL), Image.LANCZOS)
        cells.append(im)
# his still pose pictures (2048 px) go in as one-frame clips, sized and placed like the clips: name=path on the command line
for arg in sys.argv[3:]:
    name, path = arg.split('=', 1); k = clean(key(path)); ys, xs = np.nonzero(k[..., 3] > 128)
    crop = Image.fromarray(k).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); h = int(CELL * 0.80); w = max(1, round(crop.width * h / crop.height))
    if w > CELL - 4: w = CELL - 4; h = round(crop.height * w / crop.width)
    cell = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0)); cell.alpha_composite(crop.resize((w, h), Image.LANCZOS), ((CELL - w) // 2, round(CELL * 0.53) - h // 2))
    table[name] = [len(cells), 1, 1]; cells.append(cell)
per = COLS * ROWS
for s in range((len(cells) + per - 1) // per):
    sh = Image.new('RGBA', (COLS * CELL, ROWS * CELL), (0, 0, 0, 0))
    for j, im in enumerate(cells[s * per:(s + 1) * per]): sh.paste(im, ((j % COLS) * CELL, (j // COLS) * CELL))
    sh.save(f'{out}-{s}.webp', quality=90, method=4); print(f'{out}-{s}.webp', os.path.getsize(f'{out}-{s}.webp') // 1024, 'KB')
print(len(cells), 'cells'); print(json.dumps(table))
