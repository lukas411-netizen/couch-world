# level 2 minis: cut a character off a flat blue background (Meshy img2img "same picture on #0000ff"), soft edge, blue spill removed
import sys, numpy as np, cv2
from PIL import Image
from scipy import ndimage
src, dst = sys.argv[1], sys.argv[2]
a = np.asarray(Image.open(src).convert('RGB')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
blue = b - np.maximum(r, g)                        # how much bluer than anything else
al = np.clip(1 - (blue - 40) / 80, 0, 1)           # >120 bluer = background, <40 = him
m = al > 0.5; lab, k = ndimage.label(m); sz = ndimage.sum(m, lab, range(1, k + 1)); keep = np.isin(lab, [i + 1 for i, v in enumerate(sz) if v > 400])
al = al * ndimage.binary_dilation(keep, iterations=3)
sp = np.maximum(r, g); a[..., 2] = np.minimum(b, sp + 10)   # despill
al = cv2.GaussianBlur(al.astype(np.float32), (3, 3), 0.8)
out = np.dstack([a, al * 255]).clip(0, 255).astype(np.uint8); im = Image.fromarray(out, 'RGBA'); im = im.crop(im.getbbox()); im.save(dst); print(dst, im.size)
