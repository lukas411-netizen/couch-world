# ZAP button try-outs for Luke (2026-12-14): "i never hear a sfx when you press the zapper button. it should be front and
# center and loud." Each one is what plays the moment you press ZAP and covers the 0.75 s shock while the bolts hold the bugs;
# the bugs bursting after it is the game's 'zap' sound. Built for a PHONE SPEAKER: the body sits at 300 Hz - 5 kHz (an iPhone
# speaker drops almost everything under ~250 Hz, which is where the old thunder lived) and is squashed loud.
# Renders public/sfx/zap/<name>.mp3 (board: public/sfx/zap.html). The winner is copied into make.py as 'zap_press'.
# python3 tools/sfx/zap.py [names...]    (same kit as make.py: numpy scipy soundfile, ffmpeg with libmp3lame)
import os, subprocess, sys, zlib
import numpy as np
import soundfile as sf
from dsp import *
import dsp
from make import seg, arc

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'public', 'sfx', 'zap')
WAV = '/tmp/sfx/zap'
G = {}
SHOCK = 0.75


def snd(name):
    def deco(fn):
        G[name] = fn
        return fn
    return deco


def crack(d=0.04, lo=1800, amp=1.0):
    """the white snap at the front of a bolt"""
    c = hpf(noise(d), lo) * env_ad(int(round(d * SR)), 0.0001, d / 6)
    return c / (np.abs(c).max() + 1e-9) * amp


def buzz(d, f=120.0, wob=0.0, wob_f=7.0, kind='sq', bright=2600, q=0.6):
    """mains buzz: a square/saw at f with all its harmonics, pushed into the band a phone speaker plays loud"""
    n = int(round(d * SR)); t = np.arange(n) / SR
    fr = f * (1 + wob * np.sin(2 * np.pi * wob_f * t))
    y = osc(fr, kind) + 0.6 * osc(fr * 2.01, 'saw') + 0.3 * osc(fr * 3.02, 'sq')
    y = bpf(y, bright, q) + 0.5 * bpf(y, bright * 0.35, 0.8)
    return y / (np.abs(y).max() + 1e-9)


def sputter(n, rate=40, duty=0.55, smooth=600):
    """the arc catching and dropping out"""
    k = max(1, int(SR / rate))
    g = (np.repeat(R.random(n // k + 1), k)[:n] < duty).astype(float)
    return np.clip(lpf(g, smooth) * 1.1, 0, 1)


def loud(y, drive=2.4, wet=0.12):
    """squash it so it is loud on a little speaker, not just peaky"""
    y = room(y, wet, 0.18, 6000)
    y = hpf(y, 180, 2)                       # nothing a phone can't play eating the headroom
    return finish(soft_clip(y / (np.abs(y).max() + 1e-9) * drive, drive), -0.5)


@snd('bug_zapper')
def _():  # the backyard bug zapper, giant: ZZZZZT with a crack, sputtering the whole shock, a fat snap at the end
    d = SHOCK; n = int(round(d * SR)); y = buf(d + 0.3)
    add(y, crack(0.05), 0, 1.0)
    bz = buzz(d, 120, 0.02, 9, 'sq', 2400) * sputter(n, 30, 0.7) * env_pts(n, [(0, 1), (0.6, 0.85), (d, 0.6)])
    add(y, bz, 0.005, 0.9)
    add(y, arc(d, dens=lambda u: 1.0, f0=2500, f1=5000, rate=2200), 0.005, 0.7)
    add(y, crack(0.06, 1200), d - 0.04, 0.9)
    return loud(y, 2.6)


@snd('tesla_coil')
def _():  # a Tesla coil: a screaming singing arc (it has a pitch) over a wall of crackle
    d = SHOCK; n = int(round(d * SR)); y = buf(d + 0.35); t = np.arange(n) / SR
    add(y, crack(0.03), 0, 1.0)
    f = 220 * (1 + 0.04 * np.sin(2 * np.pi * 6 * t)) * (1 + 0.15 * np.exp(-t / 0.08))
    sing = osc(f, 'saw') + 0.7 * osc(f * 2, 'saw') + 0.5 * osc(f * 3, 'saw')
    sing = (bpf(sing, 1500, 0.7) + bpf(sing, 3200, 1.2) * 0.6) * sputter(n, 60, 0.8, 900)
    add(y, sing / np.abs(sing).max() * env_pts(n, [(0, 1), (d * 0.8, 0.9), (d, 0)]), 0.005, 0.8)
    add(y, grains(d, 3200, 2200, 6000, q=0.7, glen=(0.0002, 0.0012)), 0, 0.8)
    add(y, crack(0.05, 1500), d - 0.02, 0.8)
    return loud(y, 2.4)


@snd('cartoon_bzzt')
def _():  # the cartoon electrocution: BZZT-BZZT-BZZT-BZZT, pulsing on and off like the bugs flashing
    d = SHOCK; n = int(round(d * SR)); y = buf(d + 0.25); t = np.arange(n) / SR
    add(y, crack(0.04), 0, 1.0)
    pulse = (np.sin(2 * np.pi * 9.5 * t) > -0.35).astype(float); pulse = lpf(pulse, 250)
    fm = 160 * (1 + 0.5 * np.sin(2 * np.pi * 75 * t))      # the rasp: a fast wobble on the buzz
    raw = osc(fm, 'saw') + 0.8 * osc(fm * 1.5, 'sq')
    raw = bpf(raw, 1900, 0.5) + 0.6 * bpf(raw, 700, 0.9)
    add(y, raw / np.abs(raw).max() * pulse, 0.005, 1.0)
    add(y, arc(d, dens=lambda u: 0.8), 0.005, 0.45)
    return loud(y, 2.8)


@snd('lightning_crack')
def _():  # a lightning bolt right beside you: a split-second CRACK that tears, a mid boom you can hear on a phone, a sizzle
    d = SHOCK; y = buf(d + 0.6)
    add(y, crack(0.03, 1500), 0, 1.0)
    n = int(round(0.4 * SR)); tear = hpf(noise(0.4), 800) * env_pts(n, [(0, 1), (0.05, 0.7), (0.12, 0.85), (0.4, 0)])
    add(y, tear / np.abs(tear).max(), 0.004, 0.85)
    add(y, grains(0.4, 2800, 6000, 2500, q=0.6, glen=(0.0002, 0.0012)), 0, 0.7)
    add(y, seg('punch-impact__841274', 0, 0.6, rate=0.9), 0.01, 0.9)
    m = int(round(0.9 * SR)); boom = bpf(pink(0.9), 420, 0.7) * env_pts(m, [(0, 0), (0.02, 1), (0.3, 0.5), (0.9, 0)])
    add(y, boom / np.abs(boom).max(), 0.02, 0.8)
    add(y, arc(d - 0.2, dens=lambda u: 1 - 0.6 * u), 0.2, 0.5)
    return loud(y, 2.2, 0.2)


@snd('power_surge')
def _():  # a quick whine as it charges, then KA-ZAP: crack, punch and a fat buzz holding them
    d = SHOCK; y = buf(d + 0.3)
    c = 0.14; n = int(round(c * SR))
    wh = osc(sweep(n, 500, 2600), 'saw') * np.linspace(0.2, 1, n) ** 2
    add(y, bpf(wh, 1800, 0.5) / np.abs(bpf(wh, 1800, 0.5)).max(), 0, 0.6)
    add(y, crack(0.05), c, 1.0)
    add(y, seg('punch-impact__773739', 0, 0.45, rate=1.0), c, 0.8)
    m = int(round((d - c) * SR))
    add(y, buzz(d - c, 100, 0.03, 11, 'sq', 2200) * sputter(m, 45, 0.75) * env_pts(m, [(0, 1), (d - c, 0.5)]), c + 0.01, 0.85)
    add(y, arc(d - c, dens=lambda u: 1.0), c, 0.6)
    return loud(y, 2.5)


@snd('taser')
def _():  # a stun gun: hard fast clicks, tk-tk-tk-tk, every one a tiny crack, mean and bright
    d = SHOCK; n = int(round(d * SR)); y = buf(d + 0.2)
    add(y, crack(0.04), 0, 1.0)
    t = 0.0
    while t < d:
        g = hpf(noise(0.004), 1600) * np.hanning(int(round(0.004 * SR)))
        add(y, g / (np.abs(g).max() + 1e-9) * rnd(0.6, 1.0), t, 1.0)
        t += 1 / rnd(38, 52)
    add(y, buzz(d, 50, 0, 0, 'sq', 3000, 0.9) * env_pts(n, [(0, 1), (d, 0.8)]), 0, 0.5)
    add(y, arc(d, dens=lambda u: 0.6, f0=3500, f1=6000), 0, 0.4)
    return loud(y, 2.6)


GAME = 'power_surge'   # the one the game plays for now (public/sfx/road/zap_press_0.mp3); try the others in game with plunger.html?zap&zapsfx=<name>


def main(only):
    os.makedirs(OUT, exist_ok=True); os.makedirs(WAV, exist_ok=True)
    road = os.path.join(HERE, '..', '..', 'public', 'sfx', 'road')
    for name, fn in G.items():
        if only and name not in only:
            continue
        seed(zlib.crc32(name.encode())); dsp.TAKE = 0
        x = fn().astype(np.float32)
        w = os.path.join(WAV, name + '.wav'); sf.write(w, x, SR)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '112k', os.path.join(OUT, name + '.mp3')], check=True)
        rms = 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
        if name == GAME:
            import json, shutil
            shutil.copy(os.path.join(OUT, name + '.mp3'), os.path.join(road, 'zap_press_0.mp3'))
            mp = os.path.join(road, 'manifest.json'); man = json.load(open(mp)); man['zap_press'] = 1
            json.dump(dict(sorted(man.items())), open(mp, 'w'), indent=0)
        print(f'{name:16s} {len(x) / SR:.2f}s  rms {rms:.1f} dB', flush=True)


if __name__ == '__main__':
    main(set(sys.argv[1:]))
