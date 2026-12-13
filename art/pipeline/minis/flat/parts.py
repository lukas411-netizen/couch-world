# Level 1 minis as FLAT PICTURES cut into moving parts (Luke 2026-12-07: "yeah flat" + "animate them quite a bit ... scaling up
# and down, arms and legs and eyes moving and blinking"). Input: the cut-outs here (cut.py made them from level1/*B,C.png).
# Output: public/minis/<name>/<part>.png + parts.json. Every part is a rectangle of the picture with its own pivot; whatever the
# part covered in the body is painted over (OpenCV inpaint) so it can move without leaving a hole.
import json, os, sys, numpy as np, cv2
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', '..', '..', '..', 'public', 'minis'); SCALE = 0.6

def ell(W, H, cx, cy, rx, ry):
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=255); return np.asarray(m) > 0
def poly(W, H, pts):
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon(pts, fill=255); return np.asarray(m) > 0
def rect(W, H, x0, y0, x1, y1):
    m = np.zeros((H, W), bool); m[y0:y1, x0:x1] = True; return m

SPEC = {
 'hamper': dict(
   eyes=[(322, 412, 54, 59, 355, 412, 24), (455, 412, 49, 59, 447, 410, 23)],
   brows=[(292, 326, 394, 392), (403, 320, 492, 384)], mouth=(318, 474, 452, 532),
   legs=[(178, 722, 302, 862, 245), (333, 722, 457, 862, 385)], legTop=724,
   extra=[('arm', 'poly', [(134, 500), (176, 500), (196, 548), (240, 582), (330, 598), (465, 594), (488, 536), (526, 450), (664, 450), (684, 515), (684, 648), (630, 672), (560, 674), (470, 668), (340, 668), (240, 660), (170, 630), (128, 580), (122, 530)], (150, 530)),
          ('lid', 'poly', [(30, 160), (40, 95), (130, 40), (300, 5), (470, 0), (525, 30), (522, 70), (430, 98), (300, 118), (200, 140), (110, 165), (60, 175)], (500, 70))]),
 'can': dict(
   eyes=[(452, 272, 50, 52, 472, 268, 22), (563, 272, 42, 50, 562, 268, 21)],
   brows=[(412, 188, 508, 252), (519, 188, 615, 250)], mouth=(422, 330, 565, 378),
   legs=[(300, 576, 432, 722, 350), (436, 576, 570, 722, 488)], legTop=578,
   extra=[('lid', 'poly', [(0, 120), (100, 92), (222, 96), (222, 262), (250, 262), (250, 350), (222, 350), (222, 500), (110, 505), (0, 470)], (120, 300)),
          ('banana', 'peel', (596, 0, 727, 215), (640, 70))]),
 # level 2 (2026-12-07): the locked Meshy olive, pepperoni nib and pickle, redrawn flat by Meshy picture-to-picture on blue
 # (level2/*H.png) and cut by key.py
 'olive': dict(
   eyes=[(368, 271, 42, 30, 380, 275, 22), (535, 262, 46, 38, 520, 265, 26)],
   brows=[(300, 180, 450, 262), (452, 168, 592, 238)], mouth=(405, 340, 525, 372),
   legs=[(290, 595, 430, 740, 370), (480, 595, 620, 740, 530)], legTop=595,
   extra=[('armL', 'poly', [(0, 325), (150, 325), (298, 350), (298, 420), (150, 430), (0, 440)], (292, 385)),
          ('armR', 'poly', [(605, 345), (800, 330), (815, 0), (885, 0), (885, 738), (815, 738), (800, 440), (605, 420)], (612, 385)),
          ('pimento', 'poly', [(360, 70), (560, 70), (560, 124), (360, 124)], (460, 124))]),
 'nib': dict(
   eyes=[(286, 140, 34, 32, 287, 145, 15), (390, 143, 38, 30, 385, 142, 15)],
   brows=[], mouth=(255, 200, 418, 278), mouthKind='light',
   legs=[(130, 420, 300, 656, 235), (380, 420, 550, 656, 445)], legTop=420,
   extra=[('armL', 'poly', [(0, 40), (140, 40), (140, 240), (188, 260), (192, 348), (100, 352), (40, 322), (0, 250)], (182, 300)),
          ('armR', 'poly', [(540, 70), (674, 70), (674, 260), (610, 300), (560, 348), (490, 348), (486, 265), (540, 240)], (492, 300))]),
 'pickle': dict(
   eyes=[(341, 216, 30, 22, 347, 220, 11), (423, 217, 28, 19, 412, 220, 11)],
   brows=[(302, 150, 392, 194), (387, 153, 467, 192)], mouth=(320, 270, 465, 310), mouthKind='all',
   legs=[(245, 835, 348, 902, 300), (405, 835, 510, 902, 455)], legTop=835,
   extra=[('armL', 'poly', [(0, 415), (278, 428), (278, 472), (0, 495)], (272, 450)),
          ('armR', 'poly', [(482, 428), (760, 418), (760, 495), (482, 472)], (488, 450))]),
 'rack': dict(
   eyes=[(477, 457, 55, 59, 507, 455, 23), (592, 455, 52, 59, 590, 453, 23)],
   brows=[(437, 374, 543, 442), (537, 371, 643, 438)], mouth=(462, 526, 613, 592),
   legs=[(330, 694, 445, 829, 380), (474, 694, 590, 829, 522)], legTop=698,
   extra=[('sponge', 'poly', [(482, 108), (488, 80), (520, 48), (580, 42), (640, 72), (700, 106), (750, 148), (752, 218), (705, 258), (640, 254), (588, 234), (545, 198), (500, 152)], (560, 245))]),
}

def run(name):
    S = SPEC[name]; src = np.asarray(Image.open(os.path.join(HERE, name + '.png')).convert('RGBA')).copy(); H, W = src.shape[:2]
    rgb = src[..., :3].copy(); a = src[..., 3].copy(); lum = rgb.mean(2); hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    # where he is solid (for touching and stomping): 8 slices top to toe, each as wide as the picture really is there
    A0 = src[..., 3] > 60; ys0 = np.where(A0.any(1))[0]; top, bot = int(ys0.min()), int(ys0.max()) + 1; bands = []
    for i in range(8):
        y0b = top + (bot - top) * i // 8; y1b = top + (bot - top) * (i + 1) // 8; cols = np.where(A0[y0b:y1b].any(0))[0]
        if len(cols): c0, c1 = int(cols.min()), int(cols.max()) + 1; cm, hw = (c0 + c1) / 2, (c1 - c0) / 2 * 0.85; bands.append([cm - hw, y0b, cm + hw, y1b])
    out = os.path.join(OUT, name); os.makedirs(out, exist_ok=True); parts = []; hole = np.zeros((H, W), bool); a0 = a.copy(); L2 = name in ('olive', 'nib', 'pickle')
    def save(pname, mask, piv, rgbx=None, z=0.0, ax=None):
        aa = a if ax is None else ax; m = mask & (aa > 10); ys, xs = np.where(m)
        if not len(xs): print('EMPTY', name, pname); return
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        im = np.zeros((y1 - y0, x1 - x0, 4), np.uint8); im[..., :3] = (rgbx if rgbx is not None else rgb)[y0:y1, x0:x1]; im[..., 3] = np.where(m[y0:y1, x0:x1], aa[y0:y1, x0:x1], 0)
        p = Image.fromarray(im); p = p.resize((max(1, round(p.width * SCALE)), max(1, round(p.height * SCALE))), Image.LANCZOS); p.save(os.path.join(out, pname + '.png'), optimize=True)
        parts.append(dict(id=pname, x=int(x0), y=int(y0), w=int(x1 - x0), h=int(y1 - y0), px=float(piv[0]), py=float(piv[1]), z=z))
    # legs: below the body there is only air, so they come away clean
    for i, (x0, y0, x1, y1, px) in enumerate(S['legs']):
        m = rect(W, H, x0, y0, x1, y1); m[:S['legTop']] = False
        if name == 'can': m &= ~((lum > 150) & (hsv[..., 1] < 40))   # the white floor shadow left between his legs
        save('leg' + 'LR'[i], m, (px, S['legTop']), z=-0.002); a[m] = 0
    a[S['legTop'] + 4:, :] = 0
    # the extras: an arm, a lid, a banana skin, a sponge
    for pname, kind, geo, piv in S['extra']:
        if kind == 'poly': m = poly(W, H, geo)
        if name == 'hamper' and pname == 'arm':   # only the arm and the socks in his hand, not the wicker behind them
            wick = (hsv[..., 0] >= 8) & (hsv[..., 0] <= 24) & (hsv[..., 1] > 70) & (lum > 95); m &= ~(wick & (np.arange(W)[None, :] < 492))
            wick2 = (hsv[..., 0] >= 4) & (hsv[..., 0] <= 30) & (hsv[..., 1] > 45); m &= ~(wick2 & (np.arange(W)[None, :] < 470))
            m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)).astype(bool)
            from scipy import ndimage
            lab, k = ndimage.label(m); sz = ndimage.sum(m, lab, range(1, k + 1)); m = np.isin(lab, [i + 1 for i, v in enumerate(sz) if v > 3000])
        if kind != 'poly': x0, y0, x1, y1 = geo; m = rect(W, H, x0, y0, x1, y1) & (hsv[..., 0] > 15) & (hsv[..., 0] < 38) & (hsv[..., 1] > 90) & (lum > 110)
        if kind == 'peel': m = rect(W, H, *geo) & ((hsv[..., 1] > 45) | (lum < 90)); m = cv2.dilate(m.astype(np.uint8), np.ones((11, 11), np.uint8)).astype(bool) & rect(W, H, *geo) & (a > 10)
        if kind == 'yellow':
            from scipy import ndimage
            lab, k = ndimage.label(m); m = lab == (1 + int(np.argmax(ndimage.sum(m, lab, range(1, k + 1)))))
            m = ndimage.binary_fill_holes(cv2.dilate(m.astype(np.uint8), np.ones((9, 9), np.uint8))) & rect(W, H, *geo)
        rx = rgb
        if name == 'can' and pname == 'lid':
            # the lid flies off without his hand: fill the hand from the lid turned half way round its middle
            rx = rgb.copy(); cx, cy = 112, 300; E = ell(W, H, cx, cy, 112, 204); hand = ell(W, H, 205, 302, 60, 60)
            fill = E & (hand | ~m | (a < 200)); ys, xs = np.where(fill); xs2 = np.clip(2 * cx - xs, 0, W - 1); ys2 = np.clip(2 * cy - ys, 0, H - 1); rx[ys, xs] = rgb[ys2, xs2]
            save('lidFly', E, piv, rx, z=0.004, ax=np.where(E, 255, 0).astype(np.uint8)); rx = rgb
        save(pname, m, piv, rx, z=0.004 if pname != 'lid' or name != 'hamper' else -0.001, ax=a0 if L2 else None)
        hole |= m
    for i, (cx, cy, rx_, ry_, px, py, pr) in enumerate(S['eyes']):
        em = ell(W, H, cx, cy, rx_ + 3, ry_ + 3); pm = ell(W, H, px, py, pr + 3, pr + 3) & em
        er = rgb.copy(); dark = (pm & (lum < 120)).astype(np.uint8) * 255; dark = cv2.dilate(dark, np.ones((5, 5), np.uint8))
        er = cv2.inpaint(er, dark, 6, cv2.INPAINT_TELEA)   # the white of the eye without its pupil
        save('eye' + 'LR'[i], em, (cx, cy), er, z=0.006); save('pupil' + 'LR'[i], pm, (px, py), z=0.008)
        hole |= ell(W, H, cx, cy, rx_ + 7, ry_ + 7)
    for i, (x0, y0, x1, y1) in enumerate(S['brows']):
        m = rect(W, H, x0, y0, x1, y1) & (lum < 95); m = cv2.dilate(m.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & rect(W, H, x0, y0, x1, y1)
        save('brow' + 'LR'[i], m, ((x0 + x1) / 2, (y0 + y1) / 2), z=0.01); hole |= m
    x0, y0, x1, y1 = S['mouth']; mk = S.get('mouthKind', 'dark')
    m = rect(W, H, x0, y0, x1, y1) & ((lum < 95) if mk == 'dark' else (lum > 150) if mk == 'light' else (a > 10)); m = cv2.dilate(m.astype(np.uint8), np.ones((7, 7), np.uint8)).astype(bool) & rect(W, H, x0, y0, x1, y1)
    save('mouth', m, ((x0 + x1) / 2, (y0 + y1) / 2), z=0.006); hole |= m
    # the body with every moving part painted out
    h8 = cv2.dilate(hole.astype(np.uint8) * 255, np.ones((7, 7), np.uint8))
    body = cv2.inpaint(rgb, h8, 9, cv2.INPAINT_TELEA)
    if name == 'hamper': a[poly(W, H, SPEC['hamper']['extra'][1][2]) & (np.arange(H)[:, None] < 118)] = 0   # air above the socks once the lid lifts
    if name == 'can': a[poly(W, H, SPEC['can']['extra'][0][2]) & (np.arange(W)[None, :] < 218)] = 0   # the lid was all there was out there
    if name == 'hamper': a[poly(W, H, SPEC['hamper']['extra'][0][2]) & (np.arange(W)[None, :] > 505)] = 0   # the socks in his hand stick out past the basket
    if name == 'can': a[poly(W, H, [(596, 0), (727, 0), (727, 215), (642, 215), (642, 60), (596, 40)]) & hole] = 0   # the peel hangs out past the rim
    if name == 'olive': a[(poly(W, H, SPEC['olive']['extra'][0][2]) & (np.arange(W)[None, :] < 285)) | (poly(W, H, SPEC['olive']['extra'][1][2]) & (np.arange(W)[None, :] > 625)) | (rect(W, H, 0, 0, W, 112) & poly(W, H, SPEC['olive']['extra'][2][2]))] = 0
    if name == 'nib': a[(poly(W, H, SPEC['nib']['extra'][0][2]) & (np.arange(W)[None, :] < 182)) | (poly(W, H, SPEC['nib']['extra'][1][2]) & (np.arange(W)[None, :] > 500))] = 0
    if name == 'pickle': a[(poly(W, H, SPEC['pickle']['extra'][0][2]) & (np.arange(W)[None, :] < 262)) | (poly(W, H, SPEC['pickle']['extra'][1][2]) & (np.arange(W)[None, :] > 500))] = 0
    if name == 'rack': sp = rect(W, H, 555, 0, W, 150) & hole; a[sp] = 0   # air above the rack once the sponge lifts
    if L2:   # bits left out past the cut lines: keep only the one big body
        from scipy import ndimage
        lab, k = ndimage.label(a > 10); sz = ndimage.sum(a > 10, lab, range(1, k + 1)); a[lab != 1 + int(np.argmax(sz))] = 0
    bm = np.ones((H, W), bool); save('body', bm, (W / 2, H), body, z=0)
    json.dump(dict(w=W, h=H, scale=SCALE, legTop=S['legTop'], bands=bands, parts=parts), open(os.path.join(out, 'parts.json'), 'w'), indent=0)
    print(name, [p['id'] for p in parts])

for n in (sys.argv[1:] or SPEC): run(n)
