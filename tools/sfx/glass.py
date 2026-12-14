# Glass-hit try-outs for Luke (2026-12-13): "things hitting glass at high speed but not breaking it", hunting the funny harmonic ring
# he heard once when a big bug hit the windshield. Renders public/sfx/glass/<name>.mp3; the board is public/sfx/glass.html.
# python3 tools/sfx/glass.py [names...]    (same kit as make.py: numpy scipy soundfile, ffmpeg with libmp3lame)
import os, subprocess, sys, zlib
import numpy as np
import soundfile as sf
from dsp import *
import dsp
from make import seg, chime

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'public', 'sfx', 'glass')
WAV = '/tmp/sfx/glass'
G = {}


def snd(name):
    def deco(fn):
        G[name] = fn
        return fn
    return deco


def ring(freqs, decays, amps, d, beat=0.0, bend=0.0, bend_t=0.08, vib=0.0, vib_f=0.0, vib_t=0.3):
    """struck glass/metal: damped sines. beat = each mode is a pair this many Hz apart (the 'wah-wah' of a big pane),
    bend = pitch starts this much higher and settles (the hit bends the glass), vib = pitch wobble depth that dies away in vib_t"""
    t = t_(d)
    y = np.zeros(len(t))
    for f, dc, a in zip(freqs, decays, amps):
        fm = f * (1 + bend * np.exp(-t / bend_t)) * (1 + vib * np.exp(-t / vib_t) * np.sin(2 * np.pi * vib_f * t))
        ph = 2 * np.pi * np.cumsum(fm) / SR
        e = np.exp(-6.9 * t / dc)
        y += a * e * np.sin(ph + rnd(0, 6.28))
        if beat:
            y += a * 0.85 * e * np.sin(ph * (1 + beat / f) + rnd(0, 6.28))
    return y * np.clip(t / 0.0012, 0, 1)


def fo(x, d=0.04):
    """fade the last bit out so nothing ends in a click"""
    n = min(len(x), int(d * SR)); x = x.copy(); x[-n:] *= np.linspace(1, 0, n) ** 2; return x


def knock(f=180, d=0.1, amp=1.0):
    """the body of the hit: a low thump and a little click"""
    return fo(thump(f, f * 0.4, d, amp, 0.6), d * 0.5)


def tail(y, wet=0.1):
    return room(y, wet, 0.12, 4000)


# ---------------------------------------------------------------- harmonic rings (whole-number partials: sounds like a note)
@snd('wine_glass')
def _():  # wet finger on a wine glass, but struck: one clear note with its octave and fifth
    y = buf(2.2); add(y, ring([740, 1480, 2220, 2960], [1.9, 1.2, 0.7, 0.4], [1, 0.35, 0.18, 0.08], 2.2, beat=1.2), 0.004, 0.8)
    add(y, knock(220, 0.06), 0, 0.5); return finish(tail(y))


@snd('harmonic_bwong')
def _():  # a big pane struck dead centre: low note with its harmonics, slow 'wah-wah' beating
    y = buf(2.6); add(y, ring([196, 392, 588, 784, 980], [2.4, 1.6, 1.0, 0.7, 0.4], [1, 0.6, 0.35, 0.2, 0.1], 2.6, beat=2.6, bend=0.05), 0.004, 0.9)
    add(y, knock(150, 0.12), 0, 0.8); return finish(soft_clip(tail(y), 1.2))


@snd('harmonic_chord')
def _():  # rings as a major chord, like a glass xylophone
    y = buf(2.4)
    for f, a in [(523.25, 1), (659.25, 0.7), (783.99, 0.6), (1046.5, 0.35)]:
        add(y, ring([f, 2 * f, 3 * f], [1.8, 1.0, 0.5], [1, 0.3, 0.12], 2.4, beat=0.9), 0.004, a * 0.5)
    add(y, knock(200, 0.07), 0, 0.6); return finish(tail(y))


@snd('singing_bowl')
def _():  # a deep singing bowl: two close tones wobbling against each other
    y = buf(3.2); add(y, ring([262, 263.8, 700, 703, 1300], [3.0, 3.0, 1.6, 1.6, 0.7], [1, 0.9, 0.4, 0.35, 0.15], 3.2), 0.004, 0.8)
    add(y, knock(160, 0.1), 0, 0.6); return finish(tail(y, 0.15))


@snd('tuning_fork')
def _():  # tuning fork whacked on the glass: pure 'eeeee'
    y = buf(2.4); add(y, ring([440, 2640], [2.3, 0.15], [1, 0.5], 2.4, beat=0.6), 0.003, 0.8)
    add(y, knock(250, 0.04, 0.6), 0, 0.5); return finish(y, -2)


# ---------------------------------------------------------------- windshield thunks (a car window: thick, damped, a short ring)
@snd('windshield_thunk')
def _():  # a fat bug at 100 km/h: THUNK and a short dull ring
    y = buf(0.9); add(y, knock(120, 0.25), 0, 1.0)
    add(y, ring([180, 430, 760, 1220], [0.4, 0.3, 0.2, 0.1], [1, 0.6, 0.35, 0.2], 0.9, bend=0.08), 0, 0.5)
    return finish(soft_clip(tail(y, 0.08), 1.4))


@snd('windshield_boom')
def _():  # the whole car booms: thunk, then the cabin hums low
    y = buf(1.6); add(y, knock(110, 0.3), 0, 1.0)
    add(y, ring([72, 144, 216], [1.4, 0.9, 0.5], [1, 0.5, 0.25], 1.6, bend=0.12, bend_t=0.12), 0.01, 0.8)
    add(y, ring([410, 820], [0.5, 0.3], [0.5, 0.2], 1.6, beat=3), 0, 0.3)
    return finish(soft_clip(y, 1.6))


@snd('real_knock_big')
def _():  # a real knock on a window, slowed right down so it sounds huge
    y = buf(1.4); add(y, seg('glass-tap-window__368680', 0.06, 0.4, rate=0.4), 0, 1.0)
    add(y, knock(120, 0.2), 0, 0.6)
    add(y, ring([210, 520, 930], [1.0, 0.6, 0.3], [1, 0.5, 0.25], 1.3, beat=2), 0.005, 0.35)
    return finish(soft_clip(y, 1.2))


@snd('real_knock_ring')
def _():  # the same real knock, with the glass left ringing on after it
    y = buf(2.0); add(y, seg('glass-tap-window__725663', 0.03, 0.3, rate=0.55), 0, 0.9)
    add(y, ring([330, 662, 995, 1330], [1.8, 1.2, 0.7, 0.4], [1, 0.45, 0.25, 0.12], 2.0, beat=1.8), 0.003, 0.6)
    return finish(tail(y))


@snd('thunk_hum')
def _():  # thunk, then a hum that slides down like a speaker cone settling
    y = buf(1.6); add(y, knock(140, 0.2), 0, 1.0)
    n = int(1.5 * SR); tt = np.arange(n) / SR
    f = 180 * (0.82 + 0.18 * np.exp(-tt * 3))
    add(y, fo((np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.exp(-tt * 3.2)), 0.01, 0.6)
    return finish(soft_clip(y, 1.3))


# ---------------------------------------------------------------- wobbly ones (the pitch swings)
@snd('wobble_board')
def _():  # the 'wubba-wubba' of a flexing sheet: the ring's pitch swings and settles
    y = buf(1.8); add(y, knock(150, 0.12), 0, 0.8)
    add(y, ring([240, 560, 980], [1.6, 0.9, 0.4], [1, 0.45, 0.2], 1.8, vib=0.12, vib_f=7, vib_t=0.6), 0.005, 0.85)
    return finish(soft_clip(tail(y), 1.2))


@snd('wobble_fast')
def _():  # quicker, higher wobble: 'bwibibibing'
    y = buf(1.4); add(y, knock(200, 0.07), 0, 0.7)
    add(y, ring([520, 1040, 1560], [1.2, 0.7, 0.4], [1, 0.35, 0.15], 1.4, vib=0.07, vib_f=13, vib_t=0.5), 0.004, 0.8)
    return finish(tail(y))


@snd('doorstop_spring')
def _():  # a doorstop spring flicked: 'dyoing-oing-oing'
    y = buf(1.3); n = int(1.2 * SR); tt = np.arange(n) / SR
    f = 330 * (1 + 0.25 * np.exp(-tt * 4) * np.sin(2 * np.pi * 22 * tt))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = (np.sin(ph) + 0.5 * np.sin(2.01 * ph) + 0.25 * np.sin(3.03 * ph)) * np.exp(-tt * 3.5) * np.clip(tt / 0.002, 0, 1)
    add(y, fo(s), 0, 0.8); add(y, knock(220, 0.05), 0, 0.5); return finish(y, -2)


@snd('cartoon_boing_low')
def _():  # the game's real cartoon boing, slowed down so it's a big one
    y = buf(1.8); add(y, seg('cartoon-boing__540790', 0.0, 0.8, rate=0.75), 0, 0.9)
    add(y, knock(140, 0.15), 0, 0.6); return finish(y, -2)


@snd('boing_plus_ring')
def _():  # the cartoon boing with the glass ringing a note under it
    y = buf(2.0); add(y, seg('cartoon-boing__540790', 0.0, 0.8, rate=1.0), 0, 0.7)
    add(y, ring([294, 588, 882], [1.8, 1.0, 0.5], [1, 0.4, 0.15], 2.0, beat=1.5), 0.004, 0.5)
    add(y, knock(160, 0.1), 0, 0.5); return finish(tail(y))


@snd('ruler_twang')
def _():  # a ruler twanged off the edge of a desk: buzzy 'brrrrung'
    y = buf(1.2); n = int(1.1 * SR); tt = np.arange(n) / SR
    f = 95 * (1 + 0.5 * np.exp(-tt * 6))
    ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1) - 1
    s = lpf(saw, 1400) * np.exp(-tt * 3.2) * (1 - 0.5 * (np.sin(2 * np.pi * 11 * tt) > 0.6))
    add(y, fo(s), 0, 0.8); add(y, knock(160, 0.06), 0, 0.5); return finish(soft_clip(y, 1.3))


@snd('saw_wobble')
def _():  # a hand saw bent and let go: 'wowowowow'
    y = buf(1.8)
    add(y, ring([620, 1240], [1.6, 0.8], [1, 0.3], 1.8, vib=0.18, vib_f=5.5, vib_t=0.9), 0.004, 0.8)
    add(y, knock(200, 0.06, 0.7), 0, 0.5); return finish(tail(y))


# ---------------------------------------------------------------- glass resonance (big, ringing, sometimes silly)
@snd('gong_glass')
def _():  # like hitting a glass gong: GONNNG with a shimmer
    y = buf(3.2); add(y, knock(110, 0.2), 0, 0.9)
    add(y, ring([98, 213, 349, 517, 702, 951, 1290], [3.0, 2.4, 2.0, 1.5, 1.1, 0.8, 0.5], [1, 0.8, 0.6, 0.45, 0.3, 0.2, 0.12], 3.2, beat=1.3, bend=0.04), 0.006, 0.7)
    return finish(soft_clip(tail(y, 0.2), 1.2))


@snd('bell_dong')
def _():  # a church-bell 'dong': lots of odd partials
    f = 220; y = buf(2.6)
    add(y, ring([f * 0.5, f, f * 1.19, f * 1.5, f * 2, f * 2.52, f * 3.01], [2.6, 2.0, 1.5, 1.1, 0.9, 0.6, 0.4], [0.6, 1, 0.5, 0.4, 0.35, 0.2, 0.12], 2.6), 0.003, 0.8)
    add(y, knock(170, 0.08), 0, 0.6); return finish(tail(y, 0.15))


@snd('glass_ping')
def _():  # a small, very bright 'PING' that hangs in the air
    y = buf(1.8); add(y, ring([1760, 4800, 9300], [1.6, 0.4, 0.15], [1, 0.4, 0.2], 1.8, beat=0.8), 0.002, 0.8)
    add(y, knock(260, 0.04, 0.5), 0, 0.4); return finish(y, -3)


@snd('fishbowl_bonk')
def _():  # a hollow fishbowl 'bonk' with the water ringing
    y = buf(1.4); add(y, knock(170, 0.12), 0, 0.8)
    add(y, ring([310, 760, 1280], [0.9, 0.5, 0.3], [1, 0.4, 0.2], 1.4, bend=-0.06, bend_t=0.25), 0.003, 0.6)
    add(y, bubbles(0.4, 25, 300, 900, dens=lambda u: 1 - u, amp=0.6), 0.05, 0.3)
    return finish(tail(y))


@snd('bottle_bonk')
def _():  # a pop bottle bonked on the glass: 'bonk' that drops in pitch
    y = buf(0.9); n = int(0.8 * SR); tt = np.arange(n) / SR
    f = 520 * (0.7 + 0.3 * np.exp(-tt * 9))
    add(y, fo(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 6)), 0, 0.8)
    add(y, ring([1180, 2600], [0.5, 0.25], [1, 0.4], 0.8), 0.003, 0.3); add(y, knock(200, 0.05), 0, 0.5)
    return finish(y, -2)


@snd('doink_up')
def _():  # the old cartoon 'doink': the note slides UP after the hit
    y = buf(0.9); n = int(0.6 * SR); tt = np.arange(n) / SR
    f = 300 * 3 ** np.clip(tt / 0.3, 0, 1)
    add(y, fo((np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.exp(-tt * 5)), 0.02, 0.7)
    add(y, knock(160, 0.08), 0, 0.8); return finish(y, -2)


@snd('slinky_spring')
def _():  # a spring-reverb 'tchwoooom': the hit runs round and round a coil
    y = buf(1.8)
    # a falling chirp that comes back round, each pass darker
    n = int(0.28 * SR); tt = np.arange(n) / SR
    c = np.sin(2 * np.pi * np.cumsum(3200 * np.exp(-tt * 14) + 120) / SR) * np.exp(-tt * 9)
    for k in range(6):
        add(y, lpf(c, 4000 / (1 + k * 0.6)), 0.005 + k * 0.17, 0.75 ** k)
    add(y, knock(160, 0.08), 0, 0.6); return finish(y, -2)


@snd('ring_wah')
def _():  # rings, then goes 'wah' like a trumpet mute
    y = buf(1.6); r = ring([233, 466, 699, 932, 1165, 1398], [1.5, 1.3, 1.1, 0.9, 0.7, 0.5], [1, 0.8, 0.6, 0.5, 0.4, 0.3], 1.6)
    n = len(r); fc = 300 + 1600 * (0.5 - 0.5 * np.cos(2 * np.pi * np.clip(np.arange(n) / SR / 0.6, 0, 1)))
    add(y, tv_svf(r, fc, 3.0, 'bp') + 0.2 * r, 0.004, 0.8); add(y, knock(160, 0.08), 0, 0.6)
    return finish(tail(y))


@snd('doppler_ring')
def _():  # it hits going full speed: the ring drops as it flies on past
    y = buf(1.6); n = int(1.5 * SR); tt = np.arange(n) / SR
    k = 1 + 0.25 * np.tanh((0.25 - tt) * 6)
    ph = 2 * np.pi * np.cumsum(560 * k) / SR
    add(y, fo((np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * np.exp(-tt * 2.6)), 0.004, 0.7)
    add(y, knock(180, 0.08), 0, 0.7); return finish(tail(y))


# Luke's picks (2026-12-13: 32, 34, 37-42 on the board) go into the game as two sounds, one take each pick:
# glass_big for the heavy and fat bugs and the boss, glass_mid for the rest (small bugs play it higher and quieter)
GAME = {'glass_big': ['harmonic_bwong', 'singing_bowl', 'windshield_boom', 'real_knock_ring', 'thunk_hum'],
        'glass_mid': ['windshield_thunk', 'real_knock_big', 'fishbowl_bonk']}


def to_game():
    import json, shutil
    road = os.path.join(HERE, '..', '..', 'public', 'sfx', 'road'); mp = os.path.join(road, 'manifest.json')
    man = json.load(open(mp))
    for name, picks in GAME.items():
        for i, k in enumerate(picks):
            shutil.copyfile(os.path.join(OUT, k + '.mp3'), os.path.join(road, f'{name}_{i}.mp3'))
        man[name] = len(picks)
    json.dump(dict(sorted(man.items())), open(mp, 'w'), indent=0)


def main(only):
    os.makedirs(OUT, exist_ok=True); os.makedirs(WAV, exist_ok=True)
    for name, fn in G.items():
        if only and name not in only:
            continue
        seed(zlib.crc32(name.encode())); dsp.TAKE = 0
        x = fn().astype(np.float32)
        w = os.path.join(WAV, name + '.wav'); sf.write(w, x, SR)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '96k', os.path.join(OUT, name + '.mp3')], check=True)
        print(name, round(len(x) / SR, 2), flush=True)


if __name__ == '__main__':
    main(set(sys.argv[1:]))
    to_game()
