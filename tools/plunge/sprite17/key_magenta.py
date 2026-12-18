import numpy as np
from PIL import Image
def key(path, size=None):
    im = Image.open(path).convert('RGB')
    if size: im = im.resize((size, size), Image.LANCZOS)
    a = np.asarray(im).astype(np.int16)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    bg = np.median(a[:6, :6].reshape(-1, 3), axis=0)           # the clip's own magenta
    m = np.minimum(R, B) - G                                    # how magenta a pixel is
    mb = min(bg[0], bg[2]) - bg[1]
    al = 1 - np.clip((m - 0.10 * mb) / (0.78 * mb), 0, 1)
    al = np.where(al < 0.06, 0, al)
    af = np.maximum(al, 1e-3)[..., None]
    rgb = (a - (1 - al[..., None]) * bg) / af                   # take the magenta back out of see-through parts
    rgb = np.clip(rgb, 0, 255)
    # any magenta cast left on solid edges: pull R and B down to G-ish
    sp = np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1]
    sp = np.clip(sp, 0, None) * (al < 0.98)
    rgb[..., 0] -= sp; rgb[..., 2] -= sp
    out = np.dstack([rgb, al * 255]).astype(np.uint8)
    return out
