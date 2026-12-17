"""ttstreet.py: street0-toy.jpg -> street0-tt.jpg for the chunky toy-town Driveway (?tt): no yellow centre line
(Luke 2026-12-15: residential streets don't have them), warm grey asphalt, cream sidewalks, warmer lawns."""
import numpy as np, os
from PIL import Image, ImageFilter
here = os.path.dirname(os.path.abspath(__file__)); pub = os.path.join(here, '../../../public/plunge/world/')
a = np.asarray(Image.open(pub + 'street0-toy.jpg').convert('RGB')).astype(np.int16)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
yellow = (r > 170) & (g > 130) & (b < 110)
asphalt = (b > r + 15) & (b > 80) & (r < 160) & ~yellow
grass = (g > r + 40) & (g > b + 40)
out = a.astype(np.float32)
# the yellow dashes: filled with the asphalt beside them (row-wise median of asphalt)
m = Image.fromarray(yellow.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(9)); yel = np.asarray(m) > 0
for y in range(a.shape[0]):
    row = asphalt[y] & ~yel[y]
    if row.any(): out[y, yel[y]] = np.median(a[y, row], axis=0)
asphalt2 = asphalt | yel
# the road runs straight down the tile: every row of it the same, so no ghost of a dash is left
cols = (asphalt2 | yellow).mean(axis=0) > 0.5
cols = np.asarray(Image.fromarray(np.tile(cols, (3, 1)).astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5)))[1] > 0
cols &= asphalt.mean(axis=0) > 0.3
prof = np.nanmedian(np.where(asphalt[..., None], a, np.nan).astype(np.float32), axis=0)
for x in np.where(cols)[0]:
    if not np.isnan(prof[x]).any(): out[:, x] = prof[x]
asphalt2[:, cols] = True
# warm grey asphalt keeping its sheen (luma), cream sidewalks, warmer greens
lum = (0.3 * out[..., 0] + 0.59 * out[..., 1] + 0.11 * out[..., 2])[..., None]
out = np.where(asphalt2[..., None], lum * np.array([1.0, 0.98, 1.02]) * 0.95 + np.array([6, 4, 2]), out)
side = ~asphalt2 & ~grass
out = np.where(side[..., None], out * np.array([1.0, 0.97, 0.88]), out)
out = np.where(grass[..., None], out * np.array([1.05, 0.95, 0.75]) + np.array([12, 8, 0]), out)
# a little asphalt grain on the road (the mock-up's road has it): fine speckle, a few lighter chips
rng = np.random.default_rng(7); n = rng.normal(0, 7, a.shape[:2]); chips = rng.random(a.shape[:2]) > 0.992
g = np.asarray(Image.fromarray(np.clip(n * 8 + 128, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))).astype(np.float32) - 128
out = np.where(asphalt2[..., None], out + (g / 8)[..., None] + chips[..., None] * 18, out)
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(pub + 'street0-tt.jpg', quality=92)
# the sky: the toy sky with its clouds gone soft and undefined (Luke: "the clouds arent defined in the mock up which i like better")
sk = Image.open(pub + 'sky0-toy.jpg').convert('RGB'); w, h = sk.size
soft = sk.resize((w // 6, h // 6), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3)).resize((w, h), Image.BICUBIC)
sa = np.asarray(soft).astype(np.float32); y = np.linspace(0, 1, h)[:, None, None]
sa = sa * (1 - 0.35 * y ** 2) + np.array([250, 236, 215]) * 0.35 * y ** 2   # paler and warmer toward the horizon
Image.fromarray(np.clip(sa, 0, 255).astype(np.uint8)).save(pub + 'sky0-tt.jpg', quality=90)
print('ok')
