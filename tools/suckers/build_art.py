#!/usr/bin/env python3
# build_art.py : cut-outs (k_*.png, full frame, same size per family) -> game sprites + manifest
#   families keep every frame on ONE shared crop so frames line up; the hero also gets a separate head layer (bobblehead)
import sys, json, os, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ni
SRC, OUT, LOOK = sys.argv[1], sys.argv[2], sys.argv[3]     # folder of cut-outs, output folder, 'hero' | 'b' | 'a'
os.makedirs(OUT, exist_ok=True)

def load(name, green=False):
    im = Image.open(f'{SRC}/{name}.png').convert('RGBA'); a = np.array(im)
    m = a[..., 3] > 40; lab, n = ni.label(m)
    if n > 1:
        sz = ni.sum(m, lab, range(1, n + 1)); big = sz.max()
        ok = np.isin(lab, [i + 1 for i, s in enumerate(sz) if s >= big * 0.1]); a[..., 3] = np.where(ok, a[..., 3], 0)
    if green:
        r, g, b = [a[..., i].astype(np.int16) for i in range(3)]; a[..., 1] = np.minimum(g, np.maximum(r, b) + 12).astype(np.uint8)
    return a

def bbox(a):
    ys, xs = np.where(a[..., 3] > 20); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1

def shadow(im, pad):          # paper cut-out: a soft drop shadow baked in
    w, h = im.size; c = Image.new('RGBA', (w + 2 * pad, h + 2 * pad), (0, 0, 0, 0))
    sh = Image.new('RGBA', c.size, (0, 0, 0, 0)); al = im.getchannel('A').point(lambda v: int(v * 0.5))
    blk = Image.new('RGBA', im.size, (8, 30, 22, 255)); blk.putalpha(al); sh.paste(blk, (pad + pad // 3, pad + pad // 2)); sh = sh.filter(ImageFilter.GaussianBlur(pad / 3))
    c = Image.alpha_composite(c, sh); c.alpha_composite(im, (pad, pad)); return c

def split_head(a):
    m = a[..., 3] > 128; d = ni.distance_transform_edt(m); r = d.max() * 0.72
    core = d >= r; lab, n = ni.label(core); k = lab[np.unravel_index(d.argmax(), d.shape)]; core = lab == k
    head = (ni.distance_transform_edt(~core) <= r * 1.04) & (a[..., 3] > 0)
    lab, n = ni.label(head); head = lab == lab[np.unravel_index(d.argmax(), d.shape)]
    ys, xs = np.where(head); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    hd = a.copy(); soft = np.array(Image.fromarray((head * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32) / 255
    hd[..., 3] = (hd[..., 3] * np.clip(soft * 1.6 - 0.3, 0, 1)).astype(np.uint8)
    body = a.copy(); bm = (a[..., 3] > 128) & ~head
    hc = np.array([xs.mean(), ys.mean()]); R = (head.sum() / np.pi) ** 0.5
    if bm.any():
        by, bx = np.where(bm); u = np.array([bx.mean(), by.mean()]) - hc; u = u / (np.linalg.norm(u) + 1e-6)
        yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; toward = ((xx - hc[0]) * u[0] + (yy - hc[1]) * u[1]) > R * 0.15      # only the side of the head that faces the body
        dist, idx = ni.distance_transform_edt(~bm, return_indices=True); fill = head & (dist < r * 0.55) & toward
        body[fill] = a[idx[0][fill], idx[1][fill]]; body[head & ~fill, 3] = 0
        piv = (float(hc[0] + u[0] * R * 0.78), float(hc[1] + u[1] * R * 0.78))       # the neck: under the head, toward the body
    else: piv = (float(hc[0]), float(y1)); body[..., 3] = 0
    return hd, body, piv

def family(fam, frames, height, base_anchor=None, head=False):
    arrs = {f: load(f, green=(LOOK == 'hero')) for f in frames if os.path.exists(f'{SRC}/{f}.png')}
    if frames[0] not in arrs: print('MISSING base', frames[0]); return None
    H0, W0 = arrs[frames[0]].shape[:2]
    for f in list(arrs):
        if arrs[f].shape[:2] != (H0, W0): arrs[f] = np.array(Image.fromarray(arrs[f]).resize((W0, H0), Image.LANCZOS))
    bbs = {f: bbox(a) for f, a in arrs.items()}; bb0 = bbs[frames[0]]
    x0 = min(b[0] for b in bbs.values()); y0 = min(b[1] for b in bbs.values()); x1 = max(b[2] for b in bbs.values()); y1 = max(b[3] for b in bbs.values())
    cw, ch = x1 - x0, y1 - y0; k = height / (bb0[3] - bb0[1]); pad = 14 if LOOK == 'a' else 0
    ow, oh = round(cw * k), round(ch * k)
    man = {'w': ow + 2 * pad, 'h': oh + 2 * pad, 'k': (oh + 2 * pad) / height, 'frames': {}}
    if base_anchor:
        ax = ((bb0[0] - x0) + base_anchor[0] * (bb0[2] - bb0[0])) * k + pad; ay = ((bb0[1] - y0) + base_anchor[1] * (bb0[3] - bb0[1])) * k + pad
        man['ax'] = ax / man['w']; man['ay'] = ay / man['h']
    for f, a in arrs.items():
        im = Image.fromarray(a[y0:y1, x0:x1]).resize((ow, oh), Image.LANCZOS)
        if head:
            hd, body, piv = split_head(np.array(im)); Image.fromarray(hd).save(f'{OUT}/{f}_h.webp', quality=88, method=4); Image.fromarray(body).save(f'{OUT}/{f}_b.webp', quality=88, method=4)
            man['frames'][f] = [piv[0] / ow, piv[1] / oh]
        else:
            if pad: im = shadow(im, pad)
            im.save(f'{OUT}/{f}.webp', quality=86, method=4); man['frames'][f] = 1
    return man

if __name__ == '__main__':
    spec = json.load(open(sys.argv[4])); out = {}
    for fam, s in spec.items():
        m = family(fam, s['frames'], s['height'], s.get('anchor'), s.get('head', False))
        if m: out[fam] = m; print(fam, m['w'], m['h'], list(m['frames']))
    json.dump(out, open(f'{OUT}/manifest.json', 'w'))
