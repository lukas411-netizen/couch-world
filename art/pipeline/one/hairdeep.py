# python3 art/pipeline/one/hairdeep.py in.jpg out.png : Dad's hair and beard paint to a deeper brown (Luke 2026-12-23), by colour in the texture
from PIL import Image, ImageFilter
import numpy as np, sys
im = Image.open(sys.argv[1]).convert('RGB'); a = np.asarray(im).astype(np.float32) / 255
r, g, b = a[..., 0], a[..., 1], a[..., 2]; mx = a.max(2); mn = a.min(2); v = mx; s = (mx - mn) / np.maximum(mx, 1e-3)
hue_ok = (r >= g - 0.01) & (g >= b - 0.05)   # brown or rose-brown (the shirt red is cut by its strong colour below)
ss = np.clip((s - 0.07) / 0.05, 0, 1) * np.clip((0.52 - s) / 0.08, 0, 1)        # not white, not the tan boots
vs = np.clip((float(sys.argv[3]) if len(sys.argv) > 3 else 0.84) - v, 0, 0.06) / 0.06 * np.clip((v - 0.12) / 0.08, 0, 1)   # not skin, not the black checks
m = (hue_ok * ss * vs).astype(np.float32)
mi = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.MinFilter(13)).filter(ImageFilter.MaxFilter(21)).filter(ImageFilter.GaussianBlur(4))
m = np.asarray(mi).astype(np.float32) / 255
l = 0.3 * r + 0.59 * g + 0.11 * b; br = np.array([0.36, 0.2, 0.125], np.float32)
lb = np.asarray(Image.fromarray((np.clip(l, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32) / 255
new = np.clip((0.78 + 0.9 * (np.clip(lb, 0.25, 0.65) - 0.45))[..., None] * br, 0, 1)   # flat deep brown, a little of the sculpt's shading kept
out = a * (1 - m[..., None]) + new * m[..., None]
Image.fromarray((out * 255).astype(np.uint8)).save(sys.argv[2])
