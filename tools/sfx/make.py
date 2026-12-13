# Road Trip foley: renders every sound effect of the windshield game into public/sfx/road/ (mp3 + manifest.json).
# python3 tools/sfx/make.py [only-these-names...]      (needs numpy scipy soundfile, ffmpeg with libmp3lame)
# Each name gets several takes so nothing repeats; the game also nudges pitch and level a little per play.
# Each sound is real CC0 recordings from Freesound (tools/sfx/raw/, sources and authors in CREDITS.csv there) layered with
# physically modelled parts (bubbles, goo, rubber, glass) for length, juice and variety. No synth beeps.
import json, os, subprocess, sys, zlib
import numpy as np
import soundfile as sf
import scipy.signal as ss2
from dsp import *
import dsp

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'public', 'sfx', 'road')
WAV = os.environ.get('SFX_WAV', '/tmp/sfx/wav')
RAW = os.path.join(HERE, 'raw')
RECIPES = {}


def recipe(name, takes):
    def deco(fn):
        RECIPES[name] = (fn, takes)
        return fn
    return deco


def seg(name, t0=0.0, t1=None, rate=1.0, fade=0.004, hp=60):
    """a slice of a CC0 recording in tools/sfx/raw/<name>.mp3 (see CREDITS.csv), peak 1. rate > 1 = higher and shorter"""
    x, sr = sf.read(os.path.join(RAW, name + '.mp3'))
    if x.ndim > 1:
        x = x.mean(1)
    if sr != SR:
        x = ss2.resample_poly(x, SR, sr)
    a, b = int(t0 * SR), int((t1 if t1 is not None else len(x) / SR) * SR)
    x = x[a:b].copy()
    if rate != 1.0:
        x = ss2.resample(x, max(16, int(len(x) / rate)))
    x = hpf(x, hp, 2)
    n = min(len(x) // 2, int(fade * SR)); m = min(len(x) // 2, int(0.02 * SR))
    if n: x[:n] *= np.linspace(0, 1, n)
    if m: x[-m:] *= np.linspace(1, 0, m)
    return x / (np.abs(x).max() + 1e-9)


def onset(x, k=0.25):
    """seconds to the first loud bit"""
    a = np.abs(x); return np.argmax(a > a.max() * k) / SR


# =================================================================== THE PLUNGE (top priority)
def schloop(sz=1.0, wet=1.0, length=1.0, bright=1.0):
    """the cup comes down on a bug: wet slap, squelch, a long sucking 'oo', the seal pops, goo drips.
    sz > 1 = a fatter bug (lower, longer), wet = how juicy, length stretches the suck"""
    p = 1.0 / sz                       # pitch scale
    L = (0.85 + 0.25 * sz) * length    # total length of the suck
    d = L + 0.55
    y = buf(d)
    # 1. SLAP: rubber cup + wet body hitting glass
    sl = noise(0.03)
    sl = bpf(sl, 1300 * p * bright, 0.9) * env_ad(len(sl), 0.0008, 0.007)
    add(y, sl / np.abs(sl).max(), 0, 0.75)
    add(y, thump(140 * p, 52 * p, 0.16, 1.0, click=0.2), 0, 0.9)
    # 2. SCHL: a burst of wet crackle and squished bubbles as the goo spreads under the cup
    cr = grains(0.26 * sz, 260 * wet, 3200 * p * bright, 900 * p, q=3.5, amp=1.0, dens=lambda u: (1 - u) ** 1.4)
    add(y, cr, 0.004, 0.42)
    bb = bubbles(0.3 * sz, 140 * wet, 500 * p, 2200 * p, 1.0, dens=lambda u: (1 - u) ** 1.2)
    add(y, bb, 0.01, 0.55)
    # 3. OOO: air sucked through goo under the cup (voiced, sliding down, vowel ah -> oo)
    bl = blort(L * 0.62, 150 * p * rnd(0.9, 1.1), 72 * p * rnd(0.9, 1.1), F1=(700 * p, 300 * p), F2=(1600 * p * bright, 750 * p), jit=0.12, amp=1.0,
               env=lambda u: np.minimum(1, u * 6) ** 1.2 * (1 - u * 0.55) * (1 + 0.25 * np.sin(u * rnd(14, 22))), breath=0.5)
    add(y, bl, 0.05, 0.62)
    # gurgle under the 'oo': low bubbles
    add(y, bubbles(L * 0.6, 55 * wet, 180 * p, 520 * p, 1.0, rise=1.6), 0.1, 0.42)
    # suction hiss (thin air rushing past the rim)
    add(y, air(L * 0.55, 2400 * p, 900 * p, 2.2, 1.0, env=lambda u: np.sin(np.pi * u) ** 2), 0.08, 0.10)
    # 4. P: the seal lets go with a deep wet pop (a big bubble that shoots up)
    at = 0.05 + L * 0.6
    add(y, bubble(230 * p * rnd(0.9, 1.1), 1.0, rise=5.0, dmul=1.6), at, 0.95)
    add(y, thump(240 * p, 120 * p, 0.05, 1.0, click=0.6), at, 0.35)
    pf = hpf(noise(0.04), 1800) * env_ad(int(round(round(0.04 * SR))), 0.001, 0.009)
    add(y, pf, at + 0.002, 0.16)
    # 5. drip drip: goo strings snapping and falling back
    t = at + 0.08
    for i in range(int(rnd(3, 6) * wet)):
        add(y, bubble(rnd(700, 1900) * p, 1.0, rise=rnd(1, 3)), t, 0.32 * (0.75 ** i))
        if R.random() < 0.6:
            add(y, grains(0.04, 400, 2400 * p, 1400 * p, q=3, amp=1.0), t + rnd(0.0, 0.02), 0.13 * (0.75 ** i))
        t += rnd(0.05, 0.13)
    y = room(y, 0.06, 0.07)
    return finish(soft_clip(y * 1.25, 1.3))


@recipe('plunge_s', 5)          # little bugs: lighter, quicker, brighter
def _():
    return schloop(sz=rnd(0.78, 0.9), wet=rnd(0.8, 1.0), length=rnd(0.78, 0.9), bright=1.1)


@recipe('plunge_m', 6)          # the regular goo bugs
def _():
    return schloop(sz=rnd(0.95, 1.08), wet=rnd(0.95, 1.2), length=rnd(0.92, 1.08))


@recipe('plunge_l', 4)          # fat ones, gold, boss hits: deep, long, gloopy
def _():
    return schloop(sz=rnd(1.25, 1.45), wet=rnd(1.2, 1.4), length=rnd(1.05, 1.2), bright=0.9)


@recipe('squish', 6)            # a short squish for the extra bugs in a chain (puffer pop, colour blast, wiper squashes)
def _():
    p = rnd(0.85, 1.2)
    y = buf(0.45)
    add(y, thump(160 * p, 60 * p, 0.1, 1.0, 0.3), 0, 0.6)
    add(y, grains(0.16, 300, 3000 * p, 900 * p, q=3.2), 0.002, 0.5)
    add(y, bubbles(0.18, 150, 500 * p, 2000 * p, dens=lambda u: 1 - u), 0.005, 0.5)
    add(y, blort(0.16, 140 * p, 90 * p, F1=(650 * p, 420 * p), F2=(1500 * p, 1000 * p), jit=0.12), 0.02, 0.45)
    t = 0.18
    for i in range(int(rnd(1, 3))):
        add(y, bubble(rnd(800, 1800) * p), t, 0.25); t += rnd(0.04, 0.08)
    return finish(soft_clip(room(y, 0.05, 0.06) * 1.2, 1.2))


# =================================================================== Dad on the glass
@recipe('land_glass', 5)        # cup on bare glass: rubber thwop, the windshield's dull ring, a little suction tick
def _():
    p = rnd(0.9, 1.12)
    y = buf(0.5)
    add(y, thump(170 * p, 70 * p, 0.12, 1.0, 0.25), 0, 0.9)
    gl = modal([212 * p, 487 * p, 811 * p, 1290 * p, 2130 * p, 3270 * p], [0.18, 0.14, 0.1, 0.07, 0.05, 0.035], [0.5, 0.45, 0.35, 0.25, 0.15, 0.1], 0.4, jit=0.04)
    add(y, gl, 0, 0.45)
    s = noise(0.012); s = bpf(s, 2600, 1.2) * env_ad(len(s), 0.0005, 0.003)
    add(y, s / np.abs(s).max(), 0, 0.28)
    add(y, bubble(rnd(380, 480) * p, rise=3, dmul=3), 0.045, 0.3)      # the seal: 'tk'
    return finish(soft_clip(room(y, 0.08) * 1.1, 1.1))


@recipe('hop', 5)               # pull off the glass: suction 'thwock' + air
def _():
    p = rnd(0.9, 1.15)
    y = buf(0.35)
    add(y, bubble(rnd(240, 300) * p, rise=7, dmul=2.2), 0, 1.0)
    add(y, thump(300 * p, 150 * p, 0.05, 1.0, 0.8), 0, 0.35)
    add(y, air(0.09, 3500, 1500, 1.5, 1.0, env=lambda u: (1 - u) ** 2), 0.003, 0.18)
    add(y, squeak(0.05, 900 * p, 1300 * p, amp=1.0, bright=1.1), 0.0, 0.1)
    return finish(soft_clip(y, 1.1))


@recipe('peel', 6)              # the grip is going: little rubber squeaks
def _():
    f = rnd(560, 820)
    y = buf(0.2)
    add(y, squeak(rnd(0.06, 0.11), f, f * rnd(1.05, 1.25), jit=0.05, bright=rnd(0.9, 1.2), chatter=0.5), 0, 1.0)
    return finish(y)


@recipe('letgo', 3)             # grip gone: a long peel squeal and a soft pop
def _():
    f = rnd(620, 760)
    y = buf(0.6)
    add(y, squeak(0.32, f, f * 1.5, jit=0.04, chatter=0.35, env=lambda u: np.minimum(1, u * 6) * (1 - u) ** 0.4), 0, 0.8)
    add(y, bubble(rnd(260, 320), rise=7, dmul=2.2), 0.3, 0.8)
    add(y, air(0.12, 3000, 1200, 1.4, 1.0), 0.3, 0.12)
    return finish(y)


@recipe('flick', 6)             # Dad flies to the spot: air whoosh with a flannel flap
def _():
    d = rnd(0.24, 0.36)
    y = buf(d + 0.05)
    n = int(round(d * SR))
    w = air(d, rnd(500, 700), rnd(1900, 2600), 1.3, 1.0, env=lambda u: np.sin(np.pi * u ** 0.8) ** 2)
    add(y, w, 0, 0.8)
    flap = bpf(noise(d), 700, 0.8) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * rnd(26, 36) * np.arange(n) / SR))) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2
    add(y, flap / np.abs(flap).max(), 0, 0.22)
    return finish(y, -3)


@recipe('slip', 4)              # landed on a splat: the cup skids on goo and won't hold
def _():
    p = rnd(0.9, 1.1)
    y = buf(0.7)
    add(y, thump(150 * p, 60 * p, 0.1, 1.0, 0.2), 0, 0.7)
    add(y, blort(0.35, 110 * p, 210 * p, F1=(420, 700), F2=(1000, 1800), jit=0.1, env=lambda u: np.minimum(1, u * 8) * (1 - u) ** 0.8), 0.02, 0.6)
    add(y, squeak(0.3, 700 * p, 1100 * p, chatter=0.4), 0.08, 0.35)
    add(y, grains(0.3, 200, 2500, 1200, q=3), 0.02, 0.3)
    return finish(soft_clip(y, 1.2))


@recipe('fall', 3)              # off the glass: a squealing slide down, then gone
def _():
    y = buf(0.8)
    add(y, squeak(0.5, rnd(900, 1050), rnd(380, 460), jit=0.05, chatter=0.6, env=lambda u: np.minimum(1, u * 10) * (1 - u) ** 0.5), 0, 0.7)
    add(y, air(0.6, 1800, 400, 1.0, 1.0, env=lambda u: np.minimum(1, u * 3) * (1 - u)), 0.15, 0.35)
    return finish(y, -2)


@recipe('oof', 3)               # a body thump (knocked off, flung)
def _():
    y = buf(0.4)
    add(y, thump(120, 45, 0.25, 1.0, 0.4), 0, 1.0)
    add(y, lpf(noise(0.12), 600) * env_ad(int(round(round(0.12 * SR))), 0.002, 0.03), 0, 0.5)
    fab = bpf(noise(0.15), 1200, 0.8) * env_ad(int(round(round(0.15 * SR))), 0.003, 0.04)
    add(y, fab / np.abs(fab).max(), 0.005, 0.3)
    return finish(soft_clip(y, 1.4))


# =================================================================== bugs arriving and acting
@recipe('bug_splat', 5)         # a goo bug hits the glass
def _():
    p = rnd(0.9, 1.25)
    y = buf(0.4)
    add(y, thump(200 * p, 80 * p, 0.08, 1.0, 0.5), 0, 0.7)
    add(y, grains(0.1, 400, 3000 * p, 1500 * p, q=3), 0, 0.5)
    add(y, bubbles(0.12, 120, 800 * p, 2400 * p, dens=lambda u: 1 - u), 0.004, 0.45)
    return finish(room(y, 0.05))


@recipe('bug_tap', 4)           # a light one: a tick on the glass
def _():
    p = rnd(0.9, 1.2)
    y = modal([1650 * p, 2900 * p, 4700 * p], [0.05, 0.04, 0.02], [1, 0.6, 0.3], 0.12, jit=0.05)
    y += bpf(noise(len(y) / SR), 4000, 1) * env_ad(len(y), 0.0003, 0.002) * 0.4
    return finish(y, -4)


@recipe('bug_thunk', 4)         # a heavy one: a dull thunk and the glass shudders
def _():
    p = rnd(0.85, 1.05)
    y = buf(0.6)
    add(y, thump(110 * p, 40 * p, 0.3, 1.0, 0.4), 0, 1.0)
    add(y, modal([160 * p, 390 * p, 700 * p], [0.3, 0.2, 0.1], [0.6, 0.4, 0.2], 0.4), 0, 0.4)
    add(y, bubbles(0.12, 80, 300, 900), 0.01, 0.3)
    return finish(soft_clip(y, 1.3))


@recipe('bug_boing', 4)         # a springy one bounces on the glass
def _():
    p = rnd(0.9, 1.15)
    n = int(round(0.5 * SR))
    tt = np.arange(n) / SR
    f = 230 * p * (1 + 0.35 * np.exp(-tt * 9) * np.sin(2 * np.pi * 14 * tt))
    y = osc(f, 'sine') * np.exp(-tt * 7) + 0.3 * osc(f * 2.02, 'sine') * np.exp(-tt * 11)
    add(y, thump(180 * p, 80 * p, 0.06, 1.0, 0.4), 0, 0.5)
    return finish(y, -3)


@recipe('bug_stab', 3)          # pointy one: a sharp tik
def _():
    y = modal([3100, 5200, 7300], [0.03, 0.02, 0.015], [1, 0.6, 0.4], 0.06, jit=0.05)
    return finish(y, -6)


@recipe('bug_roll', 3)          # it rolls a little: grainy rumble on glass
def _():
    d = rnd(0.35, 0.5)
    y = grains(d, 90, 900, 600, q=5, glen=(0.002, 0.005), dens=lambda u: 1 - u * 0.6)
    add(y, lpf(noise(d), 300), 0, 0.05)
    return finish(y, -6)


@recipe('tox_splat', 3)         # the toxic green goo arrives: thick, gloopy, a little gross
def _():
    y = buf(0.6)
    add(y, thump(120, 50, 0.12, 1.0, 0.3), 0, 0.7)
    add(y, blort(0.3, 95, 70, F1=(520, 360), F2=(1200, 900), jit=0.14), 0.01, 0.7)
    add(y, bubbles(0.35, 90, 220, 800, rise=1.8), 0.02, 0.5)
    return finish(soft_clip(y, 1.3))


@recipe('bee_buzz', 3)          # the bee winds up
def _():
    d = 1.3
    n = int(round(d * SR))
    tt = np.arange(n) / SR
    f = 205 * (1 + 0.18 * tt / d) * (1 + 0.015 * np.sin(2 * np.pi * 7 * tt) + 0.01 * R.standard_normal(n).cumsum() / np.sqrt(n))
    s = osc(f, 'saw') * (1 + 0.5 * np.sin(2 * np.pi * f * 0.5 / 1 * tt * 0))
    s = bpf(s, 1100, 0.7) + bpf(s, 2600, 1.5) * 0.4 + lpf(s, 500) * 0.3
    s *= (0.75 + 0.25 * np.sin(2 * np.pi * rnd(3, 5) * tt)) * np.minimum(1, tt / 0.15) * np.minimum(1, (d - tt) / 0.1)
    return finish(s, -3)


@recipe('bee_dart', 3)          # ...and goes for him: buzz rising past, then a 'tsk'
def _():
    d = 0.42
    n = int(round(d * SR))
    tt = np.arange(n) / SR
    f = sweep(n, 230, 420)
    s = osc(f, 'saw')
    s = bpf(s, 1500, 0.8) + bpf(s, 3000, 1.5) * 0.4
    s *= np.minimum(1, tt / 0.03) * (0.5 + tt / d)
    y = buf(0.55)
    add(y, s / np.abs(s).max(), 0, 0.8)
    add(y, hpf(noise(0.02), 3000) * env_ad(int(round(round(0.02 * SR))), 0.0005, 0.004), d - 0.02, 0.4)
    return finish(y, -2)


@recipe('frog_croak', 4)        # ribbit
def _():
    y = buf(0.6)
    t = 0.0
    for part, (d, f) in enumerate([(rnd(0.09, 0.12), rnd(48, 60)), (rnd(0.14, 0.2), rnd(36, 46))]):
        y_ = blort(d, f, f * 0.92, F1=(rnd(480, 560), 430), F2=(1200, 1050), jit=0.05, env=lambda u: np.minimum(1, u * 10) * (1 - u) ** 0.5, breath=0.1)
        add(y, y_, t, 1.0)
        t += d + rnd(0.03, 0.06)
    return finish(y, -2)


@recipe('frog_tongue', 3)       # the tongue shoots out: thwip + wet slap
def _():
    y = buf(0.5)
    add(y, air(0.12, 900, 3500, 2.0, 1.0, env=lambda u: np.minimum(1, u * 5) * (1 - u)), 0, 0.5)
    add(y, squeak(0.08, 700, 1400, chatter=0.2), 0.02, 0.25)
    add(y, thump(220, 90, 0.08, 1.0, 0.6), 0.12, 0.6)
    add(y, grains(0.08, 400, 2800, 1500, q=3), 0.12, 0.45)
    return finish(y)


@recipe('spider_web', 3)        # stuck in the web: sticky stretch and creak
def _():
    y = buf(0.7)
    add(y, squeak(0.45, 260, 340, jit=0.08, chatter=0.7, bright=0.6, env=lambda u: np.minimum(1, u * 6) * (1 - u) ** 0.6), 0, 0.6)
    add(y, grains(0.5, 120, 1800, 1200, q=6, glen=(0.002, 0.006)), 0, 0.35)
    return finish(y, -2)


@recipe('spider_skitter', 3)    # little legs ticking
def _():
    y = buf(0.4)
    t = 0.0
    while t < 0.3:
        add(y, modal([rnd(2500, 4200)], [0.012], [1], 0.02), t, rnd(0.3, 0.8)); t += rnd(0.012, 0.03)
    return finish(y, -8)


@recipe('fuse', 2)              # the hothead is about to go: a sizzling fuse
def _():
    d = 0.7
    y = buf(d + 0.1)
    add(y, hpf(noise(d), 2500) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 9 * t_(d)))) * np.minimum(1, t_(d) / 0.05), 0)
    add(y, grains(d, 160, 5000, 4000, q=3, glen=(0.001, 0.003)), 0, 0.6)
    return finish(y, -8)


@recipe('puff_tick', 2)         # the puffer is about to burst: a tight, wet heartbeat
def _():
    y = buf(0.18)
    add(y, thump(95, 60, 0.1, 1.0, 0.1), 0, 1.0)
    add(y, bubble(520, rise=3), 0.01, 0.25)
    return finish(y, -4)


@recipe('puff_pop', 3)          # the puffer bursts: a big wet BLAM
def _():
    y = buf(1.0)
    add(y, thump(120, 32, 0.5, 1.0, 0.8), 0, 1.0)
    br = hpf(noise(0.25), 400) * env_ad(int(round(round(0.25 * SR))), 0.001, 0.05)
    add(y, br / np.abs(br).max(), 0, 0.55)
    add(y, grains(0.35, 500, 3000, 700, q=2.5), 0, 0.6)
    add(y, bubbles(0.5, 200, 300, 2200, dens=lambda u: (1 - u) ** 1.5), 0.01, 0.6)
    t = 0.3
    for i in range(5):
        add(y, bubble(rnd(600, 1800)), t, 0.25 * 0.8 ** i); t += rnd(0.05, 0.1)
    return finish(soft_clip(room(y, 0.1, 0.12) * 1.3, 1.5))


# =================================================================== the wiper
@recipe('wiper_warn', 2)        # the switch clicks, the motor whines up, the blade shudders on dry spots
def _():
    d = 1.4
    y = buf(d + 0.1)
    add(y, modal([1800, 3400], [0.02, 0.015], [1, 0.5], 0.03), 0, 0.5)         # relay 'tk'
    add(y, modal([900, 2100], [0.03, 0.02], [1, 0.5], 0.04), 0.03, 0.4)        # '-chk'
    n = int(round((d - 0.1) * SR))
    tt = np.arange(n) / SR
    f = 55 + 55 * np.minimum(1, tt / 0.9) ** 0.6
    m = sum(osc(f * h, 'sine') / h ** 0.8 for h in range(1, 9)) + 0.3 * bpf(noise(n / SR), 900, 2)
    m = lpf(m, 1500) * np.minimum(1, tt / 0.5) * (0.8 + 0.2 * np.minimum(1, tt / 1.2))
    add(y, m / np.abs(m).max(), 0.08, 0.32)
    add(y, squeak(0.22, 340, 420, jit=0.06, chatter=0.8, bright=0.7), 0.45, 0.5)
    add(y, squeak(0.18, 380, 470, jit=0.06, chatter=0.8, bright=0.7), 1.0, 0.55)
    return finish(y, -2)


@recipe('wiper_sweep', 3)       # the blade goes across: a wet rubber swoosh with a squeak where it turns
def _():
    d = 0.62
    y = buf(d + 0.3)
    n = int(round(d * SR))
    tt = np.arange(n) / SR
    sw = tv_svf(noise(d), 900 + 2200 * np.sin(np.pi * tt / d), 1.1) * np.sin(np.pi * tt / d) ** 1.2
    sw = lpf(sw, 5000, 2)
    add(y, sw / np.abs(sw).max(), 0, 0.6)
    wet = grains(d, 260, 3500, 2200, q=2.5, glen=(0.002, 0.006), dens=lambda u: np.sin(np.pi * u))
    add(y, wet, 0, 0.3)
    add(y, thump(90, 55, 0.12, 1.0, 0.1), 0, 0.35)
    add(y, squeak(0.14, rnd(820, 980), rnd(1050, 1250), jit=0.04, chatter=0.3), d - 0.08, 0.45)
    add(y, modal([210, 520], [0.12, 0.06], [1, 0.4], 0.2), d + 0.04, 0.3)     # the arm stops: 'thunk'
    return finish(y, -1)


@recipe('wiper_squash', 3)      # the blade catches a bug: squeak-squish
def _():
    y = buf(0.4)
    add(y, squeak(0.1, rnd(700, 900), rnd(1000, 1200), chatter=0.4), 0, 0.5)
    add(y, grains(0.15, 350, 2600, 1100, q=3), 0.02, 0.5)
    add(y, bubbles(0.15, 150, 600, 2000, dens=lambda u: 1 - u), 0.02, 0.45)
    return finish(y)


@recipe('wiped', 2)             # Dad gets swept off: a heavy rubber THWACK
def _():
    y = buf(0.6)
    add(y, thump(140, 45, 0.3, 1.0, 1.0), 0, 1.0)
    add(y, modal([180, 430, 760], [0.25, 0.15, 0.08], [0.6, 0.4, 0.2], 0.3), 0, 0.4)
    add(y, squeak(0.25, 900, 600, chatter=0.4), 0.02, 0.4)
    return finish(soft_clip(y, 1.6))


# =================================================================== streak, blast, fever, power
def chime(f, d=0.9, glass=1.0):
    """a struck glass/marimba bar (inharmonic partials, soft mallet)"""
    parts = [1, 2.76, 5.4, 8.9] if glass else [1, 3.93, 9.5]
    decs = [d, d * 0.45, d * 0.22, d * 0.12]
    amps = [1, 0.35, 0.16, 0.06]
    y = modal([f * p for p in parts], decs, amps, d + 0.05, strike=0.002)
    return y


@recipe('tick', 1)              # streak counter: a wooden-glass 'tok' (pitched up per streak at play time)
def _():
    y = buf(0.45)
    add(y, chime(523.25, 0.35, glass=0), 0, 0.8)
    add(y, chime(523.25 * 2, 0.25, glass=1), 0, 0.25)
    y[:int(round(0.004 * SR))] += hpf(noise(0.004), 2000) * 0.2
    return finish(y, -3)


@recipe('tier', 3)              # x2 / x3 / x4: a bright rising chord of chimes and a soft whomp
def _():
    i = dsp.TAKE
    base = 523.25 * 2 ** ([0, 2, 5][i] / 12)
    y = buf(1.6)
    for j, s in enumerate([0, 4, 7, 12] + ([16] if i >= 1 else []) + ([19] if i >= 2 else [])):
        add(y, chime(base * 2 ** (s / 12), 1.0), j * 0.055, 0.55)
    add(y, thump(110, 55, 0.3, 1.0, 0.1), 0, 0.5)
    add(y, air(0.35, 800, 5000, 1, 1.0, env=lambda u: np.minimum(1, u * 3) * (1 - u)), 0, 0.12)
    return finish(room(y, 0.15, 0.25, 6000), -1)


@recipe('chain_break', 2)       # streak lost: a rubbery deflating 'bwoww'
def _():
    d = 0.45
    y = blort(d, 140, 70, F1=(600, 320), F2=(1300, 700), jit=0.05, env=lambda u: np.minimum(1, u * 10) * (1 - u) ** 0.6, breath=0.15)
    return finish(y, -4)


@recipe('blast', 2)             # COLOUR BLAST: a big splorch with a sparkle on top
def _():
    y = buf(1.4)
    add(y, thump(130, 36, 0.5, 1.0, 0.6), 0, 0.9)
    add(y, grains(0.4, 600, 3500, 800, q=2.5), 0, 0.6)
    add(y, bubbles(0.6, 260, 300, 2600, dens=lambda u: (1 - u) ** 1.3), 0, 0.6)
    add(y, blort(0.4, 120, 65, F1=(700, 300), F2=(1700, 800), jit=0.12), 0.03, 0.5)
    for j, s in enumerate([0, 7, 12, 16, 19, 24]):
        add(y, chime(1046.5 * 2 ** (s / 12), 0.6), 0.08 + j * 0.04, 0.12)
    return finish(soft_clip(room(y, 0.12, 0.2) * 1.2, 1.3))


@recipe('fever_on', 1)          # FEVER: rush of air rising into a shimmer
def _():
    y = buf(1.6)
    add(y, air(0.7, 300, 6000, 1.4, 1.0, env=lambda u: u ** 2), 0, 0.5)
    for j, s in enumerate([0, 4, 7, 12, 16, 19, 24]):
        add(y, chime(784 * 2 ** (s / 12), 0.9), 0.55 + j * 0.035, 0.22)
    add(y, thump(100, 45, 0.5, 1.0, 0.3), 0.6, 0.6)
    return finish(room(y, 0.15, 0.25, 7000), -1)


@recipe('fever_off', 1)
def _():
    y = air(0.5, 4000, 500, 1.4, 1.0, env=lambda u: (1 - u) ** 1.5 * np.minimum(1, u * 20))
    return finish(y, -6)


@recipe('power_ready', 1)       # the power plunge is charged
def _():
    y = buf(1.2)
    add(y, air(0.3, 600, 4000, 1.5, 1.0, env=lambda u: u ** 1.5), 0, 0.3)
    for j, s in enumerate([0, 7, 12, 19]):
        add(y, chime(659.25 * 2 ** (s / 12), 0.8), 0.25 + j * 0.06, 0.3)
    return finish(room(y, 0.12, 0.2, 7000), -2)


@recipe('power_wind', 1)        # wind-up: a big rubber cup bending back, tension rising (0.6 s)
def _():
    d = 0.62
    y = buf(d + 0.1)
    add(y, squeak(d, 160, 420, jit=0.05, chatter=0.85, bright=0.55, env=lambda u: np.minimum(1, u * 4) * (0.5 + 0.5 * u)), 0, 0.5)
    add(y, air(d, 200, 3000, 1.8, 1.0, env=lambda u: u ** 2), 0, 0.45)
    n = int(round(d * SR))
    hum = osc(sweep(n, 60, 140), 'saw')
    add(y, lpf(hum, 400) * np.linspace(0.2, 1, n), 0, 0.3)
    return finish(y, -1)


@recipe('power_freeze', 1)      # time stops: a deep 'vwmm' and a ringing hush
def _():
    y = buf(0.9)
    n = int(round(0.8 * SR))
    add(y, osc(sweep(n, 220, 55), 'sine') * env_ad(n, 0.01, 0.25), 0, 0.7)
    add(y, chime(1318.5, 1.0), 0, 0.2)
    add(y, chime(1975.5, 0.8), 0, 0.12)
    add(y, air(0.3, 5000, 800, 1.2, 1.0, env=lambda u: (1 - u) ** 2), 0, 0.25)
    return finish(room(y, 0.2, 0.3, 5000), -2)


@recipe('power_go', 1)          # he launches: a big whoosh
def _():
    y = air(0.3, 2600, 500, 1.1, 1.0, env=lambda u: np.minimum(1, u * 12) * (1 - u) ** 1.2)
    return finish(y, -1)


@recipe('power_bam', 2)         # BAM: the cup hits the glass like a truck, a wave of goo goes out
def _():
    y = buf(2.0)
    add(y, thump(150, 26, 1.2, 1.0, 1.0), 0, 1.0)
    add(y, modal([120, 260, 470, 790, 1250], [0.9, 0.6, 0.4, 0.25, 0.15], [0.7, 0.5, 0.35, 0.25, 0.15], 1.2), 0, 0.45)
    br = hpf(noise(0.3), 300) * env_ad(int(round(round(0.3 * SR))), 0.0008, 0.06)
    add(y, br / np.abs(br).max(), 0, 0.5)
    add(y, grains(0.6, 700, 3200, 600, q=2.2), 0.01, 0.55)
    add(y, bubbles(0.9, 220, 250, 2400, dens=lambda u: (1 - u) ** 1.2), 0.02, 0.55)
    add(y, blort(0.5, 110, 55, F1=(650, 280), F2=(1500, 700), jit=0.15), 0.04, 0.45)
    return finish(soft_clip(room(y, 0.25, 0.35, 3000) * 1.5, 1.8))


# =================================================================== the curve
@recipe('horn', 2)              # a real two-note car horn: HONK HONK
def _():
    y = buf(0.75)
    for at, d in [(0.0, 0.16), (0.24, 0.34)]:
        n = int(round(d * SR))
        tt = np.arange(n) / SR
        s = 0
        for f in (rnd(405, 425), rnd(505, 520)):
            ff = f * (1 + 0.004 * np.sin(2 * np.pi * 6 * tt))
            s = s + soft_clip(osc(ff, 'saw') * 0.8 + osc(ff, 'sq') * 0.4, 2.5)
        s = bpf(s, 1600, 0.6) + bpf(s, 3000, 1.5) * 0.4 + lpf(s, 700) * 0.3
        s *= np.minimum(1, tt / 0.01) * np.minimum(1, (d - tt) / 0.02)
        add(y, s / np.abs(s).max(), at, 1.0)
    return finish(room(y, 0.1, 0.15, 4000), -2)


@recipe('tyres', 2)             # tyre squeal through the curve (about 2 s)
def _():
    d = 2.0
    n = int(round(d * SR))
    tt = np.arange(n) / SR
    f = rnd(880, 980) * (1 + 0.035 * np.sin(2 * np.pi * rnd(2, 3) * tt) + 0.02 * np.sin(2 * np.pi * rnd(11, 15) * tt))
    s = osc(f, 'saw') * 0.5 + 0.5 * tv_svf(noise(d), f * 1.0, 30)
    s = bpf(s, 1300, 0.7) + bpf(s, 2600, 1.4) * 0.3
    s *= (0.85 + 0.15 * R.standard_normal(n).cumsum() / np.sqrt(n) * 0)
    e = np.minimum(1, tt / 0.12) * np.minimum(1, (d - tt) / 0.5) * (0.85 + 0.15 * np.sin(2 * np.pi * 1.3 * tt))
    s *= e
    rumble = lpf(noise(d), 160) * e * 0.6
    return finish(s / np.abs(s).max() + rumble / (np.abs(rumble).max() + 1e-9) * 0.25, -2)


@recipe('brace', 2)             # holding on hard: the cup creaks
def _():
    y = squeak(0.35, 190, 230, jit=0.08, chatter=0.9, bright=0.5, env=lambda u: np.minimum(1, u * 8) * (1 - u) ** 0.5)
    return finish(y, -4)


# =================================================================== hail
@recipe('hail', 6)              # an ice stone hits the glass
def _():
    p = rnd(0.85, 1.3)
    y = buf(0.3)
    add(y, modal([2300 * p, 3900 * p, 6100 * p, 1150 * p], [0.05, 0.03, 0.02, 0.08], [1, 0.6, 0.35, 0.5], 0.2, jit=0.05), 0, 0.8)
    add(y, thump(260 * p, 120 * p, 0.04, 1.0, 1.0), 0, 0.4)
    return finish(y, -3)


@recipe('hail_big', 3)          # golf ball size: CLACK and a crack in the glass
def _():
    y = buf(0.7)
    add(y, modal([1300, 2600, 4100, 640], [0.12, 0.07, 0.04, 0.2], [1, 0.6, 0.35, 0.6], 0.5, jit=0.04), 0, 0.8)
    add(y, thump(160, 60, 0.15, 1.0, 1.0), 0, 0.8)
    cr = grains(0.18, 900, 5000, 2500, q=4, glen=(0.0008, 0.002))     # the crack spreading
    add(y, cr, 0.005, 0.4)
    return finish(soft_clip(y, 1.4))


@recipe('hail_warn', 1)         # dink dink dink on the roof before it comes
def _():
    y = buf(0.6)
    for i in range(3):
        add(y, modal([1900, 3300, 5100], [0.05, 0.03, 0.02], [1, 0.5, 0.3], 0.1, jit=0.08), i * 0.16, 0.5)
    return finish(y, -6)


@recipe('thunder', 2)
def _():
    d = 2.2
    y = lpf(pink(d), 500) * env_pts(int(round(d * SR)), [(0, 0), (0.03, 1), (0.25, 0.5), (0.6, 0.8), (d, 0)])
    crack = hpf(noise(0.15), 800) * env_ad(int(round(round(0.15 * SR))), 0.001, 0.03)
    add(y, crack / np.abs(crack).max(), 0, 0.25)
    return finish(y, -3)


# =================================================================== pickups, jar, cards
@recipe('coin', 4)              # a bug into the jar: a glass jar clink
def _():
    p = rnd(0.95, 1.08)
    y = modal([1480 * p, 2620 * p, 3950 * p, 5600 * p], [0.25, 0.15, 0.1, 0.05], [1, 0.5, 0.35, 0.15], 0.35, jit=0.02)
    return finish(y, -4)


@recipe('gold', 1)              # a gold bug: coins and sparkle
def _():
    y = buf(1.0)
    for j in range(5):
        add(y, modal([2093 * 2 ** (rnd(-0.05, 0.05)) * (1 + j * 0.12), 3500, 5200], [0.3, 0.15, 0.08], [1, 0.4, 0.2], 0.35), j * 0.05, 0.4)
    add(y, chime(1568, 0.8), 0.18, 0.4)
    return finish(room(y, 0.15, 0.2, 8000), -2)


@recipe('slurp', 2)             # coffee
def _():
    y = buf(0.8)
    add(y, blort(0.4, 160, 240, F1=(350, 500), F2=(900, 1300), jit=0.15, breath=1.5), 0, 0.5)
    add(y, bubbles(0.45, 150, 300, 1100, rise=2), 0, 0.6)
    add(y, air(0.4, 900, 2600, 2, 1.0), 0, 0.2)
    add(y, thump(140, 90, 0.08, 1.0, 0.1), 0.48, 0.3)          # gulp
    add(y, bubble(300, rise=6), 0.5, 0.4)
    return finish(y, -1)


@recipe('tool', 1)              # a new tool: metal clink and a ta-da
def _():
    y = buf(1.2)
    add(y, modal([980, 2650, 4400], [0.5, 0.25, 0.12], [1, 0.5, 0.3], 0.6), 0, 0.5)
    add(y, modal([1240, 3100], [0.4, 0.2], [1, 0.4], 0.5), 0.09, 0.4)
    for j, s in enumerate([0, 4, 7, 12]):
        add(y, chime(784 * 2 ** (s / 12), 0.7), 0.25 + j * 0.07, 0.25)
    return finish(room(y, 0.15, 0.2, 7000), -1)


@recipe('sparkle', 2)           # a secret / a star
def _():
    y = buf(1.0)
    for j in range(7):
        add(y, chime(rnd(1800, 3600), 0.4), j * 0.045 + rnd(0, 0.02), 0.25)
    return finish(room(y, 0.15, 0.25, 9000), -3)


@recipe('spare', 1)             # a spare plunger: rubber pop and a chime
def _():
    y = buf(0.9)
    add(y, bubble(320, rise=7, dmul=2.2), 0, 0.8)
    add(y, chime(1046.5, 0.6), 0.06, 0.35)
    add(y, chime(1568, 0.6), 0.14, 0.35)
    return finish(y, -2)


@recipe('star', 3)              # a star pops in on the card (ding, a bit higher each)
def _():
    f = 784 * 2 ** ([0, 4, 7][dsp.TAKE] / 12)
    y = buf(1.0)
    add(y, chime(f, 0.9), 0, 0.6)
    add(y, chime(f * 1.5, 0.6), 0.03, 0.25)
    add(y, thump(180, 90, 0.08, 1.0, 0.2), 0, 0.25)
    return finish(room(y, 0.15, 0.25, 8000), -2)


@recipe('win', 1)               # made the stop: happy horn toot-toot, a popper, a rising chime run
def _():
    y = buf(2.0)
    for at, d in [(0.0, 0.1), (0.15, 0.22)]:
        n = int(round(d * SR)); tt = np.arange(n) / SR
        s = sum(soft_clip(osc(f * np.ones(n), 'saw'), 2) for f in (523, 659))
        s = bpf(s, 1800, 0.7) * np.minimum(1, tt / 0.008) * np.minimum(1, (d - tt) / 0.02)
        add(y, s / np.abs(s).max(), at, 0.55)
    pop = hpf(noise(0.06), 500) * env_ad(int(round(round(0.06 * SR))), 0.0005, 0.012)
    add(y, pop / np.abs(pop).max(), 0.42, 0.6)
    add(y, thump(200, 80, 0.06, 1.0, 0.5), 0.42, 0.4)
    add(y, grains(0.6, 120, 4500, 3000, q=2, glen=(0.004, 0.01), dens=lambda u: 1 - u), 0.45, 0.15)   # streamers
    for j, s in enumerate([0, 4, 7, 12, 16, 19, 24]):
        add(y, chime(523.25 * 2 ** (s / 12), 1.0), 0.5 + j * 0.06, 0.3)
    return finish(room(y, 0.15, 0.3, 7000), -1)


@recipe('lose', 1)              # lost the stop: a rubbery sad slide down and a flat 'bwomp'
def _():
    y = buf(1.6)
    add(y, squeak(0.7, 520, 210, jit=0.04, chatter=0.5, bright=0.7, env=lambda u: np.minimum(1, u * 10) * (1 - u) ** 0.3), 0, 0.5)
    add(y, blort(0.55, 120, 62, F1=(560, 300), F2=(1200, 650), jit=0.06, env=lambda u: np.minimum(1, u * 8) * (1 - u) ** 0.5, breath=0.1), 0.7, 0.8)
    add(y, thump(90, 40, 0.3, 1.0, 0.3), 0.7, 0.5)
    return finish(y, -1)


@recipe('slam', 2)              # a card title lands
def _():
    y = buf(0.5)
    add(y, thump(120, 50, 0.25, 1.0, 0.5), 0, 1.0)
    add(y, bpf(noise(0.1), 1500, 0.7) * env_ad(int(round(round(0.1 * SR))), 0.001, 0.02), 0, 0.4)
    return finish(soft_clip(y, 1.4), -2)


@recipe('click', 3)             # buttons: a soft plastic click
def _():
    y = modal([rnd(1900, 2300), rnd(3800, 4600), 900], [0.025, 0.015, 0.03], [1, 0.4, 0.5], 0.05)
    y[:int(round(0.002 * SR))] += hpf(noise(0.002), 3000) * 0.4
    return finish(y, -8)


@recipe('tip', 1)               # a hint card appears: a paper flick
def _():
    y = air(0.12, 2500, 5000, 1.2, 1.0, env=lambda u: np.minimum(1, u * 10) * (1 - u) ** 2)
    return finish(y, -10)


@recipe('boss_in', 1)           # here comes the boss: a low rumble and a heavy hit
def _():
    y = buf(1.8)
    add(y, lpf(pink(1.6), 180) * env_pts(int(round(1.6 * SR)), [(0, 0), (0.6, 1), (1.6, 0)]), 0, 0.8)
    add(y, thump(80, 35, 0.8, 1.0, 0.4), 0.6, 1.0)
    return finish(y, -2)


@recipe('sprinkler', 1)         # the sprinkler gushes
def _():
    d = 1.1
    y = buf(d + 0.1)
    add(y, hpf(noise(d), 1800) * env_pts(int(round(d * SR)), [(0, 0), (0.06, 1), (0.9, 0.8), (d, 0)]), 0)
    add(y, grains(d, 400, 4000, 3000, q=2.5, glen=(0.002, 0.006)), 0, 0.6)
    return finish(y, -4)


@recipe('squeegee', 1)          # squeegee swipe: a long clean rubber squeak
def _():
    y = squeak(0.4, 980, 1250, jit=0.02, chatter=0.1, env=lambda u: np.minimum(1, u * 10) * (1 - u) ** 0.4)
    return finish(y, -3)


# =================================================================== REAL RECORDINGS (these replace the modelled-only takes above)
SLAPS = [('wet-slap__511645', 0.0, 0.14), ('wet-slap__495117', 0.0, 0.2), ('slime__751341', 0.0, 0.16), ('splat__460876', 0.0, 0.12), ('wet-slap__532139', 0.0, 0.18), ('slime__751340', 0.0, 0.14)]
CORES = [('plunger__320420', 0.0, 0.44), ('plunger__320419', 0.0, 0.57), ('squelch__649982', 0.12, 0.85), ('squish__686363', 0.04, 0.48),
         ('plunger__164683', 0.12, 0.6), ('mud-squelch__589614', 0.02, 0.25), ('squish__515620', 0.0, 0.2), ('plunger__766867', 0.0, 0.95)]
POPS = [('bubble-pop-water__221091', 0.0, 0.14), ('bubble-pop-water__839826', 0.0, 0.05), ('suction-cup__609207', 0.04, 0.16), ('cork-pop__622150', 0.09, 0.3)]


def real_plunge(core, sz=1.0, bright=1.0, oo=0.5):
    """the plunge: a real wet slap, a real plunger/squelch recording, the modelled 'oo' suck under it for length,
    a real suction pop, then modelled drips. sz > 1 = fatter bug: everything slower and lower"""
    rate = 1.0 / sz
    y = buf(2.2)
    sl = SLAPS[int(R.integers(len(SLAPS)))]
    add(y, seg(sl[0], sl[1], sl[2], rate * rnd(0.95, 1.08)), 0, 0.7)
    add(y, thump(140 / sz, 52 / sz, 0.16, 1.0, click=0.1), 0, 0.75)
    c = seg(core[0], core[1], core[2], rate * rnd(0.94, 1.06))
    at = 0.015
    add(y, c, at, 1.0)
    L = len(c) / SR
    # the long sucking 'oo' under it: makes every core long and juicy, and the same family
    ln = max(0.35, L * 0.9) * (0.9 + 0.2 * sz)
    bl = blort(ln, 150 / sz * rnd(0.9, 1.1), 72 / sz, F1=(700 / sz, 300 / sz), F2=(1600 / sz * bright, 750 / sz), jit=0.12,
               env=lambda u: np.minimum(1, u * 6) ** 1.2 * (1 - u * 0.6), breath=0.5)
    add(y, bl, 0.05, oo)
    add(y, bubbles(ln * 0.8, 70, 300 / sz, 1400 / sz, 1.0, dens=lambda u: (1 - u) ** 1.2), 0.03, 0.3)
    # the seal lets go
    end = at + max(L, ln + 0.05) - 0.02
    po = POPS[int(R.integers(len(POPS)))]
    add(y, seg(po[0], po[1], po[2], rate * rnd(0.9, 1.1)), end, 0.55)
    add(y, bubble(230 / sz * rnd(0.9, 1.1), 1.0, rise=5.0, dmul=1.6), end, 0.45)
    t = end + 0.07
    for i in range(int(rnd(2, 5))):
        add(y, bubble(rnd(700, 1900) / sz, 1.0, rise=rnd(1, 3)), t, 0.28 * (0.75 ** i)); t += rnd(0.05, 0.12)
    return finish(soft_clip(room(y, 0.05, 0.07) * 1.2, 1.25))


@recipe('plunge_m', 8)
def _():
    return real_plunge(CORES[dsp.TAKE % len(CORES)], sz=rnd(0.96, 1.06))


@recipe('plunge_s', 6)
def _():
    return real_plunge(CORES[(dsp.TAKE * 3 + 1) % len(CORES)], sz=rnd(0.78, 0.86), bright=1.1, oo=0.4)


@recipe('plunge_l', 5)
def _():
    return real_plunge([CORES[7], CORES[2], CORES[1], CORES[0], CORES[3]][dsp.TAKE], sz=rnd(1.25, 1.4), bright=0.9, oo=0.6)


@recipe('squish', 8)
def _():
    c = [('squish__515620', 0.0, 0.2), ('mud-squelch__589614', 0.02, 0.25), ('mud-squelch__589836', 0.0, 0.14), ('slime__751341', 0.0, 0.3),
         ('slime__530615', 0.02, 0.3), ('squish__411671', 0.08, 0.3), ('slime__751342', 0.0, 0.3), ('squelch__734835', 0.0, 0.25)][dsp.TAKE]
    y = buf(0.7)
    add(y, seg(*c, rate=rnd(0.9, 1.15)), 0, 1.0)
    add(y, thump(160, 60, 0.1, 1.0, 0.2), 0, 0.45)
    add(y, bubbles(0.15, 120, 600, 2000, dens=lambda u: 1 - u), 0.01, 0.3)
    return finish(soft_clip(y, 1.2))


@recipe('land_glass', 6)        # the cup on bare glass: a real knock on a window + rubber thwop + the seal 'tk'
def _():
    k = [('glass-tap-window__368680', 0.06, 0.4), ('glass-tap-window__368680', 0.45, 0.6), ('glass-tap-window__368682', 0.0, 0.28),
         ('glass-tap-window__368682', 0.29, 0.45), ('glass-tap-window__725663', 0.03, 0.3), ('glass-tap-window__725663', 0.3, 0.56)][dsp.TAKE]
    y = buf(0.6)
    add(y, seg(*k, rate=rnd(0.8, 0.9)), 0, 0.75)
    add(y, thump(170, 70, 0.12, 1.0, 0.15), 0, 0.8)
    add(y, seg('suction-cup__609207', 0.04, 0.16, rnd(0.9, 1.1)), 0.035, 0.35)
    return finish(soft_clip(y, 1.1))


@recipe('bug_tap', 5)
def _():
    k = [('glass-tap-window__368680', 0.06, 0.4), ('glass-tap-window__368682', 0.0, 0.28), ('glass-tap-window__725663', 0.03, 0.3),
         ('glass-tap-window__725663', 0.55, 0.85), ('glass-tap-window__368682', 0.29, 0.45)][dsp.TAKE]
    return finish(seg(*k, rate=rnd(1.1, 1.4)), -3)


@recipe('hop', 6)               # pull off: a real suction pop + air
def _():
    k = [('suction-cup__609207', 0.04, 0.16), ('cork-pop__622150', 0.09, 0.3), ('bubble-pop-water__221091', 0.0, 0.14), ('suction-cup__386885', 0.19, 0.4),
         ('suction-cup__609207', 0.04, 0.16), ('bubble-pop-water__839826', 0.0, 0.05)][dsp.TAKE]
    y = buf(0.45)
    add(y, seg(*k, rate=rnd(0.85, 1.1)), 0, 1.0)
    add(y, bubble(rnd(240, 300), rise=7, dmul=2.2), 0, 0.4)
    add(y, air(0.09, 3500, 1500, 1.5, 1.0, env=lambda u: (1 - u) ** 2), 0.003, 0.12)
    return finish(y)


@recipe('peel', 6)              # the grip going: a real rubber squeak, chopped short
def _():
    a = rnd(0.1, 0.25)
    y = seg('rubber-squeak__187343', a, a + rnd(0.06, 0.11), rate=rnd(0.7, 1.2))
    return finish(y, -2)


@recipe('letgo', 4)
def _():
    y = buf(0.8)
    add(y, seg('rubber-squeak__187343', 0.06, 0.38, rate=rnd(0.85, 1.0)), 0, 0.7)
    add(y, seg('suction-cup__609207', 0.04, 0.16, rnd(0.8, 0.95)), 0.28, 0.8)
    add(y, air(0.12, 3000, 1200, 1.4, 1.0), 0.29, 0.1)
    return finish(y)


@recipe('flick', 6)             # a real stick swish
def _():
    k = [('swish-stick__850164', 0.0, 0.5), ('swish-stick__850165', 0.0, 0.5), ('swish-stick__850166', 0.0, 0.4),
         ('swish-stick__850167', 0.0, 0.5), ('swish-stick__850168', 0.0, 0.5), ('swish-stick__877976', 0.0, 0.6)][dsp.TAKE]
    y = seg(*k, rate=rnd(0.85, 1.0))
    return finish(lpf(y, 7000), -3)


@recipe('oof', 3)
def _():
    k = [('body-fall__82027', 0.0, 0.34), ('punch-impact__841274', 0.0, 0.33), ('punch-impact__773739', 0.0, 0.16)][dsp.TAKE]
    y = buf(0.5)
    add(y, seg(*k), 0, 1.0)
    add(y, thump(120, 45, 0.25, 1.0, 0.2), 0, 0.6)
    return finish(soft_clip(y, 1.3))


@recipe('bug_splat', 6)
def _():
    k = [('splat__460876', 0.0, 0.14), ('splat__147017', 0.0, 0.38), ('wet-slap__511645', 0.0, 0.2), ('slime__751341', 0.0, 0.2),
         ('splat__719131', 0.0, 0.5), ('wet-slap__495117', 0.0, 0.3)][dsp.TAKE]
    y = buf(0.6)
    add(y, seg(*k, rate=rnd(0.95, 1.2)), 0, 1.0)
    add(y, thump(200, 80, 0.08, 1.0, 0.2), 0, 0.4)
    return finish(y)


@recipe('bug_boing', 3)
def _():
    y = buf(0.9)
    add(y, seg('cartoon-boing__540790', 0.0, 0.8, rate=rnd(1.2, 1.5)), 0, 0.7)
    add(y, seg('splat__460876', 0.0, 0.12, rate=1.1), 0, 0.5)
    return finish(y, -2)


@recipe('bee_buzz', 3)
def _():
    a = rnd(0.05, 0.1)
    y = seg('bee-buzz__215364', a, a + 1.0, rate=rnd(0.95, 1.1))
    return finish(y, -2)


@recipe('frog_croak', 4)
def _():
    k = [('frog-croak__527528', 0.0, 0.27), ('frog-croak__377109', 0.45, 0.9), ('frog-croak__527528', 0.0, 0.27), ('frog-croak__716959', 0.1, 0.6)][dsp.TAKE]
    return finish(seg(*k, rate=rnd(0.8, 1.0)), -2)


@recipe('frog_tongue', 3)
def _():
    y = buf(0.7)
    add(y, seg('tongue-slurp__573583', 0.0, 0.3, rate=rnd(1.1, 1.3)), 0, 0.8)
    add(y, seg(*SLAPS[dsp.TAKE], rate=1.0), 0.13, 0.8)
    return finish(y)


@recipe('slurp', 3)
def _():
    k = [('slurp__617417', 0.0, 0.5), ('slurp__568043', 0.0, 1.0), ('tongue-slurp__426324', 0.0, 0.55)][dsp.TAKE]
    y = buf(1.3)
    add(y, seg(*k), 0, 1.0)
    return finish(y, -1)


@recipe('coin', 6)              # a bug drops in the glass jar: a real knuckle tap on a glass jar
def _():
    t0 = 0.43 + dsp.TAKE * 0.215
    y = seg('glass-jar__235496', t0, t0 + 0.2, rate=rnd(1.3, 1.5))
    return finish(y, -3)


@recipe('tyres', 2)
def _():
    k = [('tire-screech__104026', 0.0, 1.95), ('tire-screech__233558', 0.05, 1.08)][dsp.TAKE]
    y = seg(*k, rate=1.0)
    if dsp.TAKE == 1:   # stretch the short one by looping its middle with a crossfade
        y = np.concatenate([y[:int(0.8 * SR)], y[int(0.2 * SR):]])
    return finish(y, -2)


@recipe('horn', 2)
def _():
    if dsp.TAKE == 0:
        y = buf(0.95); add(y, seg('car-horn__571348', 0.0, 0.5), 0, 1.0); add(y, seg('car-horn__571348', 0.68, 0.95), 0.6, 1.0)
    else:
        y = buf(0.8); add(y, seg('car-horn__170243', 0.06, 0.3), 0, 1.0); add(y, seg('car-horn__170243', 0.06, 0.4), 0.3, 1.0)
    return finish(lpf(y, 6000), -2)


@recipe('wiper_sweep', 3)       # a real wiper stroke with the modelled wet swoosh under it
def _():
    k = [(0.15, 0.9), (0.85, 1.6), (1.55, 2.4)][dsp.TAKE]
    w = seg('windshield-wiper__134964', *k)
    y = buf(1.1)
    add(y, w, 0, 1.0)
    d = 0.62; n = int(round(d * SR)); tt = np.arange(n) / SR
    sw = tv_svf(noise(d), 900 + 2200 * np.sin(np.pi * tt / d), 1.1) * np.sin(np.pi * tt / d) ** 1.2
    add(y, lpf(sw, 5000) / np.abs(sw).max(), 0, 0.35)
    add(y, seg('rubber-squeak__187343', 0.1, 0.22, rate=rnd(1.0, 1.2)), d - 0.08, 0.3)
    return finish(y, -1)


# =================================================================== the zapper (?zap, 2026-12-13): electric, all modelled
def arc(d, dens=None, f0=3000, f1=6500, rate=1400, amp=1.0):
    """an electric arc: a fast crackle of tiny grains riding a mains buzz that sputters"""
    n = int(round(d * SR)); y = buf(d + 0.06)
    add(y, grains(d, rate, f0, f1, q=0.7, glen=(0.0003, 0.0018), dens=dens), 0, 1.0)
    bz = osc(np.full(n, 120.0) * (1 + 0.01 * np.sin(np.arange(n) / SR * 37)), 'saw') + 0.5 * osc(np.full(n, 240.0), 'sq')
    gate = (np.repeat(R.random(n // 220 + 1), 220)[:n] > 0.45).astype(float); gate = lpf(gate, 300)
    add(y, bpf(bz, 1800, 0.8) * gate * (np.linspace(1, 0.3, n) if dens is None else 1.0), 0, 0.35)
    return y / (np.abs(y).max() + 1e-9) * amp


@recipe('zap', 5)               # one bug zapped (Luke: the first ones were lacking): a hard white crack, a real punch, a deep boom, the star crackling out
def _():
    y = buf(1.6)
    cr = hpf(noise(0.05), 2500) * env_ad(int(round(0.05 * SR)), 0.0002, 0.008); add(y, cr / np.abs(cr).max(), 0, 1.0)   # the crack of the bolt
    add(y, arc(0.1, dens=lambda u: 1.0), 0, 0.8)
    n = int(round(0.14 * SR)); add(y, osc(sweep(n, rnd(3000, 3800), 300), 'saw') * env_ad(n, 0.001, 0.04), 0.005, 0.3)
    add(y, seg(['punch-impact__773739', 'punch-impact__841274'][dsp.TAKE % 2], 0, 0.5, rate=rnd(0.85, 1.05)), 0.03, 0.9)
    add(y, thump(rnd(120, 150), 28, 0.9, 1.0, 0.6), 0.03, 1.0)
    br = hpf(noise(0.3), 400) * env_ad(int(round(0.3 * SR)), 0.0005, 0.05); add(y, br / np.abs(br).max(), 0.04, 0.6)
    add(y, grains(0.8, 320, 3200, 1400, q=1.3, glen=(0.0008, 0.005), dens=lambda u: (1 - u) ** 1.4), 0.12, 0.6)   # the star's sparks crackling as they fly
    for j in range(6):
        add(y, chime(rnd(2200, 4800), 0.4), 0.1 + j * 0.05 + rnd(0, 0.03), 0.1)
    return finish(soft_clip(room(y, 0.2, 0.35, 6000) * 1.8, 2.2))


@recipe('zap_fire', 2)          # the ZAP button: a charge snapping off, a thunder clap, a long rolling crackle
def _():
    y = buf(2.6)
    n = int(round(0.16 * SR)); add(y, lpf(osc(sweep(n, 200, 1600), 'saw'), 4000) * np.linspace(0.3, 1, n), 0, 0.4)
    add(y, arc(0.16, dens=lambda u: 0.3 + 0.7 * u), 0, 0.6)
    cr = hpf(noise(0.08), 1800) * env_ad(int(round(0.08 * SR)), 0.0002, 0.012); add(y, cr / np.abs(cr).max(), 0.16, 1.0)
    add(y, seg('punch-impact__841274', 0, 0.6, rate=0.7), 0.16, 0.9)
    add(y, thump(160, 24, 1.6, 1.0, 1.0), 0.16, 1.0)
    add(y, lpf(pink(2.0), 380) * env_pts(int(round(2.0 * SR)), [(0, 0), (0.02, 1), (0.4, 0.6), (0.9, 0.7), (2.0, 0)]), 0.17, 0.75)   # thunder roll
    add(y, arc(1.4, dens=lambda u: (1 - u) ** 1.5), 0.2, 0.45)
    return finish(soft_clip(room(y, 0.25, 0.45, 4000) * 1.6, 2.0))


@recipe('zap_thunder', 2)       # the ZAP button (Luke 2026-12-13): ONE huge thunderbolt that shocks everyone. A white crack, the tear of the bolt, a body-blow boom, the shock buzzing, then the thunder rolling away
def _():
    y = buf(3.6)
    cr = hpf(noise(0.03), 1500) * env_ad(int(round(0.03 * SR)), 0.0001, 0.006); add(y, cr / np.abs(cr).max(), 0, 1.0)
    tear = hpf(noise(0.35), 900) * env_pts(int(round(0.35 * SR)), [(0, 1), (0.05, 0.8), (0.12, 0.9), (0.35, 0)]); add(y, tear / np.abs(tear).max(), 0.005, 0.7)
    add(y, grains(0.35, 2500, 6000, 2500, q=0.6, glen=(0.0002, 0.0012)), 0, 0.6)
    add(y, seg('punch-impact__841274', 0, 0.6, rate=0.6), 0.01, 1.0)
    add(y, seg('punch-impact__773739', 0, 0.5, rate=0.75), 0.02, 0.7)
    add(y, thump(140, 22, 2.0, 1.0, 1.0), 0.01, 1.0)
    add(y, arc(0.75, dens=lambda u: 1.0 - 0.3 * u, amp=1.0), 0.02, 0.4)   # the shock, while they light up
    roll = lpf(pink(3.3), 300) * env_pts(int(round(3.3 * SR)), [(0, 0), (0.04, 1), (0.5, 0.55), (0.9, 0.75), (1.6, 0.4), (3.3, 0)]); add(y, roll / np.abs(roll).max(), 0.05, 0.9)
    return finish(soft_clip(room(y, 0.3, 0.6, 3000) * 2.0, 2.4))


@recipe('zap_get', 1)           # ZAPPER! the power comes on: a big charge-up, a crack of thunder, a shimmer
def _():
    y = buf(2.2)
    n = int(round(0.55 * SR)); ch = osc(sweep(n, 70, 520), 'saw') * np.linspace(0.2, 1, n) ** 2
    add(y, lpf(ch, 2600), 0, 0.45)
    add(y, arc(0.55, dens=lambda u: 0.2 + 0.8 * u), 0, 0.6)
    add(y, thump(170, 28, 1.3, 1.0, 1.0), 0.55, 1.0)
    cr = hpf(noise(0.4), 700) * env_ad(int(round(0.4 * SR)), 0.0005, 0.07); add(y, cr / np.abs(cr).max(), 0.55, 0.7)
    add(y, lpf(pink(1.4), 400) * env_pts(int(round(1.4 * SR)), [(0, 0), (0.02, 1), (0.3, 0.45), (1.4, 0)]), 0.56, 0.6)
    for j, s in enumerate([0, 4, 7, 12, 16, 19, 24]):
        add(y, chime(1046.5 * 2 ** (s / 12), 0.7), 0.62 + j * 0.05, 0.14)
    return finish(soft_clip(room(y, 0.22, 0.35, 5000) * 1.4, 1.6))


@recipe('zap_crackle', 4)       # the zapper bug fizzing / the zapper in Dad's hand
def _():
    y = buf(0.3); add(y, arc(rnd(0.12, 0.2)), 0, 1.0)
    return finish(y, -6)


@recipe('zap_hop', 4)           # the zapper bug springs away: a boing with a spark
def _():
    y = buf(0.5)
    n = int(round(0.22 * SR)); add(y, osc(sweep(n, rnd(300, 360), rnd(900, 1100)), 'sine') * env_ad(n, 0.004, 0.08), 0, 0.5)
    add(y, arc(0.07), 0, 0.5)
    return finish(y, -4)


@recipe('zap_end', 1)           # the zapper runs out: power down and a last fizzle
def _():
    y = buf(1.2)
    n = int(round(0.8 * SR)); add(y, lpf(osc(sweep(n, 420, 45), 'saw'), 1500) * np.linspace(1, 0, n) ** 1.5, 0, 0.6)
    add(y, arc(0.5, dens=lambda u: (1 - u) ** 2), 0.05, 0.45)
    return finish(room(y, 0.15, 0.25), -3)


def main(only):
    os.makedirs(OUT, exist_ok=True); os.makedirs(WAV, exist_ok=True)
    man_path = os.path.join(OUT, 'manifest.json')
    man = json.load(open(man_path)) if os.path.exists(man_path) else {}
    for name, (fn, takes) in RECIPES.items():
        if only and name not in only:
            continue
        for i in range(takes):
            seed(zlib.crc32(f"{name}{i}".encode()))
            dsp.TAKE = i
            x = fn().astype(np.float32)
            w = os.path.join(WAV, f'{name}_{i}.wav')
            sf.write(w, x, SR)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '96k', os.path.join(OUT, f'{name}_{i}.mp3')], check=True)
        man[name] = takes
        print(name, takes, flush=True)
    json.dump(dict(sorted(man.items())), open(man_path, 'w'), indent=0)


if __name__ == '__main__':
    os.environ.setdefault('PYTHONHASHSEED', '0')
    main(set(sys.argv[1:]))
