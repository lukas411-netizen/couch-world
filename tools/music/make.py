# Road Trip music (bible pass 6, 2026-12-12): composed here, note by note, and played by the FluidR3 GM soundfont
# (Frank Wen, MIT licence: free for commercial use; Debian/Ubuntu package fluid-soundfont-gm). No outside tunes.
#   python3 tools/music/make.py [names...]     needs: pip mido numpy soundfile scipy; apt fluidsynth fluid-soundfont-gm; ffmpeg
# Each stop gets a BED (the theme, loops forever) and a LIFT (extra percussion + a counter line, played in sync on top when
# fever / power / a boss is on). Plus the map's theme and two stingers (win, lose).
# Loop files: 0.05 s silence, a 3 ms click (the marker), 0.05 s silence, then exactly one loop. The game finds the click,
# starts at click + 0.05 s and loops that span, so the loop is seamless whatever the mp3 decoder adds at the front.
# The loop is the middle of three passes rendered back to back, so tails ring over the seam just as they would live.
import os, re, subprocess, sys, json, random
import numpy as np
import soundfile as sf
import mido

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'public', 'music')
TMP = os.environ.get('MUSIC_TMP', '/tmp/music')
SF2 = os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2')
SR = 44100
TPB = 480

NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def pn(s):
    """'C#5' -> midi"""
    m = re.match(r'([A-G])([#b]?)(-?\d)$', s)
    n = NOTE[m.group(1)] + {'#': 1, 'b': -1, '': 0}[m.group(2)]
    return 12 * (int(m.group(3)) + 1) + n

QUAL = {'': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'maj7': [0, 4, 7, 11], 'm7': [0, 3, 7, 10], 'sus': [0, 5, 7], '6': [0, 4, 7, 9], 'dim': [0, 3, 6]}
def chord(name):
    m = re.match(r'([A-G][#b]?)(.*)$', name)
    r = NOTE[m.group(1)[0]] + {'#': 1, 'b': -1}.get(m.group(1)[1:], 0)
    return r % 12, QUAL[m.group(2)]

def voice(name, lo, n=4):
    """n chord tones going up from the first one at or above lo"""
    r, iv = chord(name); pcs = [(r + i) % 12 for i in iv]; out = []; p = lo
    while len(out) < n:
        if p % 12 in pcs: out.append(p)
        p += 1
    return out

def root(name, lo):
    r, _ = chord(name); p = lo
    while p % 12 != r: p += 1
    return p

def fifth(name, lo):
    r, iv = chord(name); p = lo
    while p % 12 != (r + 7) % 12: p += 1
    return p

def mel(s, bpb):
    """'E5/1 r/.5 C5/.5 | ...' -> [(beat, dur, midi)] ; checks every bar adds up"""
    out = []; t = 0.0
    for bi, bar in enumerate(s.split('|')):
        bt = 0.0
        for tok in bar.split():
            n, d = tok.split('/'); d = float(d)
            if n != 'r': out.append((t + bt, d, pn(n)))
            bt += d
        assert abs(bt - bpb) < 1e-6, f'bar {bi + 1} has {bt} beats: {bar}'
        t += bpb
    return out

class Part:
    def __init__(self, prog, bank=0, vol=100, pan=64, rev=40, cho=0, drum=False):
        self.prog, self.bank, self.vol, self.pan, self.rev, self.cho, self.drum = prog, bank, vol, pan, rev, cho, drum
        self.notes = []   # (beat, dur, midi, vel)
    def add(self, beat, dur, n, vel):
        self.notes.append((beat, dur, n, max(1, min(127, int(vel)))))
    def line(self, notes, vel, legato=0.95, shift=0.0):
        for b, d, n in notes: self.add(b + shift, d * legato, n, vel)

class Song:
    def __init__(self, bpm, bpb, bars, swing=0.0, seed=1):
        self.bpm, self.bpb, self.bars, self.swing = bpm, bpb, bars, swing
        self.parts = []; self.rng = random.Random(seed)
    def part(self, *a, **k):
        p = Part(*a, **k); self.parts.append(p); return p
    @property
    def beats(self): return self.bpb * self.bars
    @property
    def secs(self): return self.beats * 60 / self.bpm

    def midi(self, path, passes=3, only=None, hum=0.012):
        mf = mido.MidiFile(ticks_per_beat=TPB); tempo = mido.Message
        meta = mido.MidiTrack(); mf.tracks.append(meta)
        meta.append(mido.MetaMessage('set_tempo', tempo=int(60e6 / self.bpm)))
        ch_i = 0
        rng = random.Random(7)
        for p in self.parts:
            if only is not None and p not in only: continue
            ch = 9 if p.drum else ch_i
            if not p.drum: ch_i += 1; ch_i += ch_i == 9
            tr = mido.MidiTrack(); mf.tracks.append(tr)
            ev = [(0, 0, mido.Message('control_change', channel=ch, control=0, value=p.bank if not p.drum else 0)),
                  (0, 1, mido.Message('program_change', channel=ch, program=p.prog)),
                  (0, 2, mido.Message('control_change', channel=ch, control=7, value=p.vol)),
                  (0, 3, mido.Message('control_change', channel=ch, control=10, value=p.pan)),
                  (0, 4, mido.Message('control_change', channel=ch, control=91, value=p.rev)),
                  (0, 5, mido.Message('control_change', channel=ch, control=93, value=p.cho))]
            # the same small human push and pull on every pass, so the middle pass loops into itself
            jit = [(rng.gauss(0, hum), rng.gauss(0, 6)) for _ in p.notes]
            for k in range(passes):
                for (b, d, n, v), (j, vj) in zip(p.notes, jit):
                    if self.swing and abs((b % 1) - 0.5) < 1e-6: b += self.swing
                    sec = 60 / self.bpm
                    t0 = 1 + int(round(((k * self.beats + b) * sec + j + 0.6) / sec * TPB))   # 0.6 s lead-in so a pushed first note fits
                    t1 = t0 + max(10, int(round(d * TPB)))
                    vel = max(1, min(127, int(v + vj)))
                    ev.append((t0, 10, mido.Message('note_on', channel=ch, note=n, velocity=vel)))
                    ev.append((t1, 9, mido.Message('note_off', channel=ch, note=n, velocity=0)))
            ev.sort(key=lambda e: (e[0], e[1]))
            last = 0
            for t, _, m in ev: tr.append(m.copy(time=t - last)); last = t
        mf.save(path)

def render(mid, wav):
    subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.6', '-r', str(SR), '-o', 'synth.reverb.room-size=0.55', '-o', 'synth.reverb.width=0.8',
                    '-F', wav, SF2, mid], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    x, sr = sf.read(wav); assert sr == SR
    return x if x.ndim == 2 else np.stack([x, x], 1)

def loop_cut(song, x):
    sec = 60 / song.bpm
    a = int(round((0.6 + song.beats * sec) * SR)); L = int(round(song.secs * SR))
    y = x[a:a + L].copy()
    if len(y) < L: y = np.pad(y, ((0, L - len(y)), (0, 0)))
    # the synth's reverb and chorus don't repeat exactly, so the last 25 ms fade into what came just before the loop's start:
    # the sample played before the wrap is then the one that really led into it (no click)
    n = int(0.025 * SR); w = (0.5 - 0.5 * np.cos(np.linspace(0, np.pi, n)))[:, None]
    y[L - n:] = y[L - n:] * (1 - w) + x[a - n:a] * w
    return y

def hpf(x, f):
    from scipy.signal import butter, sosfilt
    return sosfilt(butter(2, f, 'highpass', fs=SR, output='sos'), x, axis=0)

def level(y, loop=True, k=0.5, win=0.6):
    """even out loud and quiet stretches (half the swing in dB), so the bed sits steady under the game. A loop wraps around
    for the measuring, so the seam gets the same gain on both sides"""
    from scipy.ndimage import uniform_filter1d
    p = (y ** 2).mean(1)
    env = np.sqrt(uniform_filter1d(p, int(win * SR), mode='wrap' if loop else 'nearest')) + 1e-6
    ref = np.median(env)
    g = np.clip((env / ref) ** (-k), 0.5, 2.0)
    g = uniform_filter1d(g, int(0.2 * SR), mode='wrap' if loop else 'nearest')
    return y * g[:, None]

def master(y, rms_db, peak_db=-1.5, even=True):
    if even:   # a loop: filter it as if it had been going round already, so the seam matches
        n = int(0.5 * SR); y = hpf(np.concatenate([y[-n:], y]), 35)[n:]
    else: y = hpf(y, 35)
    if even: y = level(y)
    r = np.sqrt(np.mean(y ** 2)) + 1e-9
    y = y * (10 ** (rms_db / 20) / r)
    pk = np.abs(y).max(); lim = 10 ** (peak_db / 20)
    if pk > lim:   # soft knee: squash only the top
        k = lim * 0.7
        s = np.sign(y); a = np.abs(y)
        a = np.where(a > k, k + (lim - k) * np.tanh((a - k) / (lim - k)), a); y = s * a
    return y

def marker_wrap(y):
    """[0.05 s quiet][one spike][0.05 s quiet][the loop][the loop's first 0.25 s again]. The game finds the spike, so it
    knows to the sample where the loop starts whatever the decoder adds; the repeat at the end means a few samples of
    error still wrap smoothly"""
    head = np.zeros((int(0.1 * SR), 2)); head[int(0.05 * SR)] = 0.95
    return np.concatenate([head, y, y[:int(0.25 * SR)]])

def mp3(y, path, kbps, mono=False):
    wav = path + '.wav'
    sf.write(wav, (y.mean(1) if mono else y).astype(np.float32), SR, subtype='FLOAT')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1' if mono else '2', '-codec:a', 'libmp3lame', '-b:a', f'{kbps}k', path], check=True)
    os.remove(wav)

# ------------------------------------------------------------------ playing helpers
def travis(p, chords, bpb, lo_bass=43, lo_top=55, vel=58, bars=None):
    """fingerpicked guitar: thumb alternates root/fifth on the beats, fingers pick chord tones on the off-beats"""
    for i, c in enumerate(chords):
        b0 = i * bpb; top = voice(c, lo_top, 4)
        for k in range(bpb):
            bass = root(c, lo_bass) if k % 2 == 0 else fifth(c, lo_bass)
            p.add(b0 + k, 0.9, bass, vel + 6)
            p.add(b0 + k + 0.5, 0.45, top[(k * 2 + 1 + i) % 4 if k % 2 else (k + 2) % 4], vel - 6 + (4 if k == 1 else 0))
        p.add(b0, 1.8, top[2], vel - 10)

def strum(p, c, b0, lo, pattern, vel, n=5, gap=0.018):
    """pattern: list of (beat, 'd'|'u', dur, accent). a down strum rolls low to high, up high to low"""
    vs = voice(c, lo, n)
    for (bt, dr, dur, acc) in pattern:
        notes = vs if dr == 'd' else list(reversed(vs[1:]))
        for j, nn in enumerate(notes):
            p.add(b0 + bt + j * gap * (1 if dr == 'd' else 0.7), dur, nn, vel * acc - j * 1.5)

def bass_rf(p, chords, bpb, lo=35, vel=70, walk=True):
    for i, c in enumerate(chords):
        b0 = i * bpb; r = root(c, lo); f = fifth(c, lo)
        if f - r > 7: f -= 12
        p.add(b0, bpb / 2 * 0.9, r, vel)
        p.add(b0 + bpb / 2, bpb / 2 * 0.8, f if f >= lo - 5 else f + 12, vel - 8)
        nxt = chords[(i + 1) % len(chords)]
        if walk and nxt != c and bpb == 4:
            nr = root(nxt, lo); app = nr - 1 if nr > r else nr + 1
            p.add(b0 + 3.5, 0.45, app, vel - 12)

def per_bar(chords_str):
    """'G | C D | Em' -> one chord per bar, or a list per bar when a bar has two"""
    return [b.split() for b in chords_str.split('|')]

def flat(bars, bpb):
    """chord per beat-slot: [(beat, len, chord)]"""
    out = []
    for i, cs in enumerate(bars):
        l = bpb / len(cs)
        for j, c in enumerate(cs): out.append((i * bpb + j * l, l, c))
    return out

def drums(p, bars, bpb, kit):
    for i in range(bars):
        b0 = i * bpb
        for (bt, n, v) in kit(i): p.add(b0 + bt, 0.2, n, v)

# GM drum notes
KICK, SNARE, SNR2, RIM, HATC, HATP, HATO, RIDE, CRASH, TAMB, SHAKER, CABASA, TOM_L, TOM_M, TIMP = 36, 38, 40, 37, 42, 44, 46, 51, 49, 54, 70, 69, 45, 47, 0

SONGS = {}
def song(name):
    def deco(fn): SONGS[name] = fn; return fn
    return deco

# ================================================================== 1. THE DRIVEWAY: Saturday morning, coffee, the street waking up
@song('driveway')
def _():
    s = Song(92, 4, 16, seed=1)
    ch = 'G | Cmaj7 | G | D | Em | C | Am7 | D | C | G | C | G | Em | Am7 | D | D7'.split('|'); ch = [c.strip() for c in ch]
    gtr = s.part(24, vol=96, pan=50, rev=45)          # nylon guitar, fingerpicked
    travis(gtr, ch, 4, vel=56)
    bass = s.part(32, vol=92, pan=64, rev=20)         # acoustic bass
    bass_rf(bass, ch, 4, vel=66)
    vib = s.part(11, vol=118, pan=78, rev=60)          # vibraphone tune, soft
    tune = mel('D5/1.5 B4/.5 D5/1 G5/1 | E5/2 r/1 D5/.5 C5/.5 | B4/1.5 A4/.5 G4/1 B4/1 | A4/3 r/1 | '
               'G4/1 B4/1 E5/1.5 D5/.5 | C5/1 E5/1 G5/2 | E5/1.5 D5/.5 C5/1 A4/1 | D5/2 r/2 | '
               'r/1 G5/.5 E5/.5 C5/1 E5/1 | D5/3 r/1 | r/1 G5/.5 A5/.5 G5/1 E5/1 | D5/2 B4/2 | '
               'B4/1 E5/1 G5/1 F#5/1 | E5/1.5 C5/.5 A4/2 | A4/1 D5/1 F#5/1 A5/1 | F#5/1 E5/1 D5/1 C5/1', 4)
    vib.line(tune, 84, 0.9)
    br = s.part(40, drum=True, vol=70, rev=30)        # brush kit, barely there
    drums(br, 16, 4, lambda i: [(0, KICK, 40), (2, KICK, 32), (1, SNARE, 34), (3, SNARE, 36)] + [(k * 0.5, SHAKER, 30 + 10 * (k % 2)) for k in range(8)])
    # LIFT: glockenspiel an octave over the tune, ukulele chops on the off-beats, tambourine
    lift = [s.part(9, vol=100, pan=84, rev=55), s.part(24, bank=8, vol=88, pan=40, rev=30), s.part(0, drum=True, vol=78, rev=25)]
    lift[0].line([(b, d, n + 12) for b, d, n in tune], 52, 0.8)
    for i, c in enumerate(ch):
        for k in range(4): strum(lift[1], c, i * 4, 60, [(k + 0.5, 'd', 0.3, 1)], 50, n=4, gap=0.012)
    drums(lift[2], 16, 4, lambda i: [(1, TAMB, 50), (3, TAMB, 56), (0, KICK, 58), (2.5, KICK, 40)] + [(k * 0.5 + 0.25, SHAKER, 28) for k in range(8)])
    return s, lift

# ================================================================== 2. GAS STATION: edge of town at sunset, lazy, a little dusty-jazzy
@song('gas')
def _():
    s = Song(80, 4, 16, swing=1 / 6, seed=2)
    bars = per_bar('Dmaj7 | Bm7 | Em7 | A7 | Dmaj7 | Bm7 | Gmaj7 | A7 | Gmaj7 | F#m7 | Em7 | A7 | Gmaj7 | F#m7 | Em7 A7 | Dmaj7')
    ep = s.part(4, vol=92, pan=52, rev=50, cho=40)    # Rhodes
    for b, l, c in flat(bars, 4):
        vs = voice(c, 54, 4)
        hits = [(0, 1.4, 1)] if l == 2 else [(0, 1.4, 1), (2.5, 0.4, 0.8), (3.5, 0.4, 0.65)]
        for bt, d, a in hits:
            if bt >= l: continue
            for j, n in enumerate(vs): ep.add(b + bt + j * 0.008, d, n, (52 - j * 2) * a)
    bass = s.part(33, vol=96, rev=15)                 # fingered bass, two-feel
    chs = [c for b in bars for c in ([b[0]] if len(b) == 1 else b)]
    for b, l, c in flat(bars, 4):
        r = root(c, 33); f = fifth(c, 33); f = f - 12 if f - r > 7 else f
        bass.add(b, min(l, 2) * 0.9, r, 70)
        if l == 4:
            bass.add(b + 2, 1.4, f if f >= 28 else f + 12, 62)
            bass.add(b + 3.5, 0.4, r + 2 if r + 2 < 48 else r - 1, 50)
    slide = s.part(26, bank=8, vol=64, pan=76, rev=65)   # Hawaiian / slide guitar sings the tune
    tune = mel('r/1 F#4/.5 A4/.5 C#5/2 | B4/1.5 A4/.5 F#4/2 | r/1 G4/.5 B4/.5 D5/1 E5/1 | C#5/3 r/1 | '
               'r/1 A4/.5 C#5/.5 E5/2 | D5/1.5 C#5/.5 B4/2 | r/.5 B4/.5 D5/1 F#5/1 E5/1 | E5/2 r/2 | '
               'r/1 D5/1 B4/1 A4/1 | A4/3 r/1 | r/1 B4/1 G4/1 E4/1 | G4/1.5 A4/.5 C#5/2 | '
               'r/.5 F#5/.5 F#5/1 E5/1 D5/1 | C#5/2 A4/2 | B4/1 D5/1 C#5/1 G4/1 | F#4/3 r/1', 4)
    slide.line(tune, 58, 0.92)
    br = s.part(40, drum=True, vol=74, rev=35)
    def kit(i):
        k = [(0, KICK, 34), (1, HATP, 40), (3, HATP, 42), (1, SNARE, 30), (3, SNARE, 34)]
        k += [(0, RIDE, 40), (1, RIDE, 44), (1.5, RIDE, 30), (2, RIDE, 40), (3, RIDE, 44), (3.5, RIDE, 30)]
        return k
    drums(br, 16, 4, kit)
    # LIFT: vibes noodling the chord tones on the swung eighths, shaker
    lift = [s.part(11, vol=80, pan=36, rev=55), s.part(0, drum=True, vol=74, rev=20)]
    rng = random.Random(4)
    for b, l, c in flat(bars, 4):
        vs = voice(c, 67, 4)
        for k in range(int(l * 2)):
            if rng.random() < 0.7: lift[0].add(b + k * 0.5, 0.4, vs[(k * 3 + int(b)) % 4], 46 + (8 if k % 2 == 0 else 0))
    drums(lift[1], 16, 4, lambda i: [(k * 0.5, SHAKER, 46 if k % 2 else 34) for k in range(8)] + [(1, TAMB, 44), (3, TAMB, 48)])
    return s, lift

# ================================================================== 3. THE HIGHWAY: noon, wheat to the sky, the open road
@song('highway')
def _():
    s = Song(116, 4, 32, seed=3)
    half = 'A | A | D | A | E | D | A | E | D | D | A | F#m | D | E | A | E'.split('|'); ch = [c.strip() for c in half] * 2
    gtr = s.part(25, vol=92, pan=44, rev=30)          # steel guitar: boom-chick strum
    for i, c in enumerate(ch):
        strum(gtr, c, i * 4, 52, [(1, 'd', 0.45, 1), (1.5, 'u', 0.3, 0.7), (3, 'd', 0.45, 1), (3.5, 'u', 0.3, 0.75)], 56, n=5)
    bass = s.part(32, vol=96, rev=15)
    bass_rf(bass, ch, 4, lo=33, vel=72)
    br = s.part(40, drum=True, vol=78, rev=25)        # train beat on brushes
    drums(br, 32, 4, lambda i: [(0, KICK, 46), (2, KICK, 44)] + [(k * 0.5, SNARE, 26 + (18 if k in (2, 6) else 0) + (6 if k % 2 == 0 else 0)) for k in range(8)])
    harp = s.part(22, vol=84, pan=70, rev=45)         # harmonica, first time round
    tune = mel('E5/1 C#5/1 A4/2 | r/1 C#5/.5 E5/.5 F#5/1 E5/1 | F#5/1.5 E5/.5 D5/2 | C#5/3 r/1 | '
               'B4/1 E5/1 G#5/1 E5/1 | F#5/1 E5/1 D5/1 B4/1 | C#5/1.5 B4/.5 A4/2 | B4/2 r/2 | '
               'r/1 A4/.5 D5/.5 F#5/1 A5/1 | F#5/2 E5/1 D5/1 | E5/1.5 C#5/.5 A4/2 | r/1 A4/1 C#5/1 F#5/1 | '
               'F#5/1 A5/1 F#5/1 D5/1 | E5/2 B4/1 G#4/1 | A4/3 r/1 | r/2 E5/.5 D5/.5 C#5/.5 B4/.5', 4)
    harp.line(tune, 62, 0.9)
    fid = s.part(110, vol=78, pan=82, rev=60)         # fiddle, long lazy notes the second time round
    fl = mel('C#5/4 | E5/2 C#5/2 | D5/4 | C#5/4 | B4/2 G#4/2 | A4/2 F#4/2 | A4/4 | G#4/4 | '
             'A4/4 | F#4/2 A4/2 | C#5/4 | A4/2 C#5/2 | D5/2 F#5/2 | E5/2 D5/2 | C#5/4 | B4/4', 4)
    fid.line([(b + 64, d, n) for b, d, n in fl], 58, 0.97)
    # LIFT: banjo forward rolls + tambourine, harmonica doubled on the second time round
    lift = [s.part(105, vol=82, pan=30, rev=25), s.part(0, drum=True, vol=74, rev=20), s.part(22, vol=72, pan=60, rev=45)]
    for i, c in enumerate(ch):
        v = voice(c, 57, 3); roll = [v[0], v[1], v[2], v[0], v[1], v[2], v[0], v[2]]
        for k in range(8): lift[0].add(i * 4 + k * 0.5, 0.45, roll[k] + (12 if k in (2, 5) else 0), 46 + (10 if k % 3 == 0 else 0))
    drums(lift[1], 32, 4, lambda i: [(1, TAMB, 58), (3, TAMB, 62)] + [(k * 0.5 + 0.25, SHAKER, 30) for k in range(8)] + ([(0, CRASH, 40)] if i % 8 == 0 else []))
    lift[2].line([(b + 64, d, n) for b, d, n in tune], 54, 0.9)
    return s, lift

# ================================================================== 4. HAILSTORM: tiptoe-tense, a bit silly (it's fine, it's small)
@song('hail')
def _():
    s = Song(104, 4, 16, seed=4)
    ch = [c.strip() for c in 'Em | Em | C | B7 | Em | Em | Am | B7 | C | C | Am | Am | Em | C | B7 | B7'.split('|')]
    piz = s.part(45, vol=96, pan=46, rev=45)          # pizzicato strings, tiptoeing
    for i, c in enumerate(ch):
        r = root(c, 40); v = voice(c, r, 3)
        pat = [r, v[2], r + 12, v[2], v[1], v[2], r + 12, v[2]]
        for k in range(8): piz.add(i * 4 + k * 0.5, 0.3, pat[k], 58 + (10 if k % 2 == 0 else 0) + (8 if k == 0 else 0))
    low = s.part(48, vol=70, pan=64, rev=60)          # string bed, low and quiet
    for i, c in enumerate(ch):
        for n in voice(c, 47, 3): low.add(i * 4, 3.9, n, 40)
    tim = s.part(47, vol=90, rev=50)                  # timpani
    for i, c in enumerate(ch):
        r = root(c, 40)
        if i % 4 == 0: tim.add(i * 4, 1, r, 70)
        if i % 4 == 3: [tim.add(i * 4 + 2 + k * 0.25, 0.25, r, 40 + k * 6) for k in range(8)]
    bsn = s.part(70, vol=96, pan=70, rev=40)          # bassoon: the sneaky tune
    bsn.line(mel('E3/1 r/.5 G3/.5 B3/1 r/1 | C4/.5 B3/.5 A#3/.5 B3/.5 G3/2 | r/1 E3/.5 G3/.5 C4/1 E4/1 | D#4/1.5 C4/.5 B3/2 | '
                 'E4/1 r/.5 D4/.5 B3/1 G3/1 | F#3/.5 G3/.5 A3/.5 B3/.5 E3/2 | A3/1 C4/1 E4/1 C4/1 | B3/2 F#3/2 | '
                 + ' | '.join(['r/4'] * 8), 4), 74, 0.8)
    cla = s.part(71, vol=88, pan=80, rev=50)          # clarinet answers
    cla.line(mel(' | '.join(['r/4'] * 8) + ' | r/.5 E5/.5 G5/1 E5/1 C5/1 | D5/.5 E5/.5 D5/.5 C5/.5 G4/2 | A4/1 C5/1 E5/1.5 D5/.5 | C5/3 r/1 | '
                 'B4/1 E5/1 G5/1 F#5/1 | E5/1.5 D5/.5 C5/2 | D#5/1 F#5/1 A5/1 F#5/1 | D#5/2 B4/2', 4), 62, 0.85)
    br = s.part(40, drum=True, vol=70, rev=40)
    drums(br, 16, 4, lambda i: [(0, KICK, 44), (2.5, KICK, 30), (1, RIM, 36), (3, RIM, 40)])
    # LIFT: tremolo strings swell, toms on the eighths
    lift = [s.part(44, vol=78, pan=30, rev=55), s.part(0, drum=True, vol=80, rev=35)]
    for i, c in enumerate(ch):
        for n in voice(c, 59, 3): lift[0].add(i * 4, 3.95, n, 46)
    drums(lift[1], 16, 4, lambda i: [(k * 0.5, TOM_L if k % 4 < 2 else TOM_M, 40 + (16 if k % 2 == 0 else 0)) for k in range(8)] + [(1, SNARE, 54), (3, SNARE, 60)])
    return s, lift

# ================================================================== THE MAP: a little waltz, "are we there yet"
@song('map')
def _():
    s = Song(108, 3, 32, seed=5)
    ch = [c.strip() for c in ('C | C | G7 | G7 | G7 | G7 | C | C | C | C7 | F | F | C | G7 | C | C | '
                              'F | F | C | C | G7 | G7 | C | C | F | F | C | A7 | Dm | G7 | C | G7').split('|')]
    gtr = s.part(24, vol=92, pan=46, rev=45)          # oom-pah-pah on nylon guitar
    for i, c in enumerate(ch):
        b0 = i * 3; r = root(c, 40) if i % 2 == 0 else fifth(c, 40)
        if r > 50: r -= 12
        gtr.add(b0, 0.9, r, 64)
        for k in (1, 2):
            for j, n in enumerate(voice(c, 55, 3)): gtr.add(b0 + k + j * 0.01, 0.5, n, 44 - (4 if k == 2 else 0))
    bass = s.part(32, vol=80, rev=20)
    for i, c in enumerate(ch): bass.add(i * 3, 1.5, root(c, 33), 58)
    tA = mel('G4/1 C5/1 E5/1 | G5/2 E5/1 | F5/1 D5/1 B4/1 | G4/3 | F4/1 G4/1 B4/1 | D5/2 F5/1 | E5/1 D5/1 C5/1 | E5/2 r/1 | '
             'G4/1 C5/1 E5/1 | G5/2 A#5/1 | A5/1 G5/1 F5/1 | C5/3 | E5/1 G5/1 E5/1 | D5/1 F5/1 B4/1 | C5/3 | r/3', 3)
    tB = mel('A4/1 C5/1 F5/1 | A5/2 F5/1 | G5/1 E5/1 C5/1 | E5/2 r/1 | D5/1 F5/1 G5/1 | F5/2 D5/1 | E5/1 C5/1 G4/1 | C5/3 | '
             'C5/1 F5/1 A5/1 | G5/1 F5/1 C5/1 | E5/1 G5/1 C6/1 | A5/1 G5/1 E5/1 | F5/2 D5/1 | F5/1 D5/1 B4/1 | C5/3 | r/1 G4/1 B4/1', 3)
    fl = s.part(73, vol=80, pan=74, rev=60)           # flute first
    fl.line(tA, 60, 0.9)
    acc = s.part(21, bank=8, vol=96, pan=80, rev=50)  # then the accordion
    acc.line([(b + 48, d, n) for b, d, n in tB], 56, 0.92)
    br = s.part(0, drum=True, vol=60, rev=30)
    drums(br, 32, 3, lambda i: [(1, SHAKER, 60), (2, SHAKER, 66)])
    lift = [s.part(9, vol=70, pan=30, rev=55)]
    lift[0].line([(b, d, n + 12) for b, d, n in tA + [(b + 48, d, n) for b, d, n in tB]], 64, 0.6)
    return s, lift

# ================================================================== stingers (one-shots, not loops)
def stinger_win():
    s = Song(120, 4, 2, seed=8)
    gtr = s.part(25, vol=100, pan=48, rev=50)
    strum(gtr, 'C', 0, 52, [(0, 'd', 0.25, 0.9), (0.5, 'u', 0.25, 0.7), (1, 'd', 0.25, 0.9), (1.5, 'd', 3, 1.1)], 74, n=6)
    gl = s.part(9, vol=96, pan=80, rev=60)
    for k, n in enumerate(['C5', 'E5', 'G5', 'C6', 'E6']): gl.add(0.15 + k * 0.25, 1.5, pn(n), 80)
    vib = s.part(11, vol=90, pan=30, rev=60)
    for n in voice('Cmaj7', 64, 4): vib.add(1.5, 3, n, 60)
    bass = s.part(32, vol=96); bass.add(0, 0.4, pn('C2'), 80); bass.add(1, 0.4, pn('G2'), 70); bass.add(1.5, 3, pn('C2'), 90)
    br = s.part(40, drum=True, vol=90); [br.add(t, 0.2, n, v) for t, n, v in [(0, KICK, 70), (1, SNARE, 60), (1.5, KICK, 80), (1.5, CRASH, 60), (1.5, TAMB, 70)]]
    return s

def stinger_lose():
    s = Song(90, 4, 2, seed=9)
    bsn = s.part(70, vol=100, pan=60, rev=45)
    for k, (n, d) in enumerate([('G3', 0.6), ('F#3', 0.6), ('F3', 0.6), ('E3', 2.5)]): bsn.add(0.2 + k * 0.66, d, pn(n), 82 - k * 4)
    piz = s.part(45, vol=90, pan=40, rev=50)
    for k, n in enumerate(['C4', 'B3', 'A#3', 'A3']): piz.add(0.2 + k * 0.66, 0.3, pn(n), 64)
    tub = s.part(58, vol=80, rev=40); tub.add(2.18, 2.4, pn('C2'), 66)
    gtr = s.part(24, vol=86, pan=70, rev=50)
    for j, n in enumerate(voice('Am7', 52, 4)): gtr.add(2.18 + j * 0.06, 2.6, n, 50)
    return s


# ================================================================== STORY MODE, THE HOUSE: something is very wrong and Dad says it's fine.
# A sneaky caper: plucked bass walking down, muted guitar ticks, a marimba tune that keeps looking over its shoulder (Luke 2026-12-23: "cool background music")
@song('home')
def _():
    s = Song(104, 4, 16, swing=1 / 6, seed=11)
    bars = per_bar('Am | Am | Dm7 | E7 | Am | F | Dm7 | E7 | F | C | Dm7 | E7 | Am | F | Dm7 E7 | Am')
    bass = s.part(32, vol=104, pan=60, rev=18)        # upright bass, the creeping line
    for i, (b, l, c) in enumerate(flat(bars, 4)):
        r = root(c, 33); f = fifth(c, 33); f = f - 12 if f - r > 7 else f; _, iv = chord(c); t3 = r + iv[1]
        if l == 4:
            bass.add(b, 0.8, r, 76); bass.add(b + 1.5, 0.4, t3, 58); bass.add(b + 2, 0.8, f if f >= 28 else f + 12, 68); bass.add(b + 3, 0.45, t3, 56); bass.add(b + 3.5, 0.4, r + 1 if i % 4 == 3 else r - 2, 50)
        else:
            bass.add(b, 0.8, r, 74); bass.add(b + 1, 0.8, f if f >= 28 else f + 12, 62)
    gtr = s.part(28, vol=74, pan=34, rev=25)          # muted guitar: two dry ticks a bar, like a clock
    for b, l, c in flat(bars, 4):
        vs = voice(c, 57, 3)
        for bt in ([1, 2.5, 3] if l == 4 else [1]):
            for j, n in enumerate(vs): gtr.add(b + bt + j * 0.006, 0.14, n, 50 - j * 3)
    mar = s.part(12, vol=112, pan=74, rev=45)         # marimba tune
    tune = mel('r/1 A4/.5 C5/.5 E5/1 D#5/.5 E5/.5 | r/2 C5/.5 B4/.5 A4/1 | r/1 D5/.5 F5/.5 A5/1 G5/.5 F5/.5 | E5/1.5 G#4/.5 B4/2 | '
               'r/1 A4/.5 C5/.5 E5/1 D#5/.5 E5/.5 | F5/1.5 E5/.5 C5/2 | r/.5 D5/.5 F5/.5 D5/.5 A4/1 D5/1 | B4/1 G#4/1 E4/2 | '
               'r/1 C5/.5 F5/.5 A5/1.5 G5/.5 | E5/1 G5/1 C5/2 | r/1 F5/.5 E5/.5 D5/1 A4/1 | G#4/.5 B4/.5 D5/.5 E5/.5 G#5/2 | '
               'A5/1 E5/.5 C5/.5 A4/2 | r/1 A4/.5 C5/.5 F5/1 E5/1 | D5/1 F5/1 E5/1 G#4/1 | A4/3 r/1', 4)
    mar.line(tune, 80, 0.8)
    viol = s.part(45, vol=70, pan=50, rev=40)         # pizzicato strings answer in the gaps
    for i, (b, l, c) in enumerate(flat(bars, 4)):
        if l == 4 and i % 2 == 1:
            vs = voice(c, 64, 3); viol.add(b + 2.5, 0.3, vs[2], 52); viol.add(b + 3, 0.3, vs[1], 48); viol.add(b + 3.5, 0.3, vs[0], 44)
    br = s.part(40, drum=True, vol=72, rev=28)        # brushes + finger snaps on two and four
    drums(br, 16, 4, lambda i: [(0, KICK, 36), (2.5, KICK, 26), (1, RIM, 46), (3, RIM, 50)] + [(k * 0.5, HATC, 30 if k % 2 else 22) for k in range(8)])
    # LIFT (when it gets busy): vibraphone shadows the tune a third below-ish, shaker
    lift = [s.part(11, vol=84, pan=30, rev=55), s.part(0, drum=True, vol=70, rev=20)]
    lift[0].line([(b, d, n - 12) for b, d, n in tune], 46, 0.9)
    drums(lift[1], 16, 4, lambda i: [(k * 0.5, SHAKER, 44 if k % 2 else 30) for k in range(8)] + [(1, TAMB, 40), (3, TAMB, 46)])
    return s, lift

# ================================================================== STORY MODE, THE GAS STATION: one pump, no traffic, heat coming off the road.
# A slow desert shuffle: twangy baritone guitar tune with room around it, tremolo chords, brushes, a far-off harmonica
@song('station')
def _():
    s = Song(84, 4, 16, swing=1 / 6, seed=12)
    bars = per_bar('Em | Em | G | A | Em | Em | C | B7 | Am | Em | C | B7 | Em | G | A B7 | Em')
    trem = s.part(27, vol=70, pan=38, rev=60, cho=70)   # clean electric guitar, slow strums
    for b, l, c in flat(bars, 4):
        strum(trem, c, b, 52, [(0, 'd', 1.8, 1)] + ([(2.5, 'u', 0.5, 0.7), (3, 'd', 0.9, 0.8)] if l == 4 else []), 46, n=4, gap=0.03)
    bass = s.part(33, vol=100, rev=15)
    for i, (b, l, c) in enumerate(flat(bars, 4)):
        r = root(c, 28); f = fifth(c, 28); f = f - 12 if f - r > 7 else f
        bass.add(b, 1.3, r, 72)
        if l == 4: bass.add(b + 1.5, 0.4, r, 54); bass.add(b + 2, 1.2, f if f >= 26 else f + 12, 64); bass.add(b + 3.5, 0.4, r - 2 if i % 2 else r + 3, 50)
    twang = s.part(26, vol=108, pan=70, rev=65)       # the tune, low and twangy (jazz guitar patch an octave down reads baritone)
    tune = mel('E4/1.5 G4/.5 B4/2 | r/1 A4/.5 G4/.5 E4/2 | r/1 D4/.5 G4/.5 B4/1 D5/1 | C#5/1.5 A4/.5 E4/2 | '
               'E4/1.5 G4/.5 B4/1.5 D5/.5 | E5/2 r/1 B4/.5 A4/.5 | G4/1 E4/1 C4/1 E4/1 | F#4/1.5 D#4/.5 B3/2 | '
               'r/1 A4/.5 C5/.5 E5/1.5 D5/.5 | B4/2 G4/2 | r/1 G4/.5 C5/.5 E5/1 G5/1 | F#5/1 D#5/1 B4/2 | '
               'E5/1.5 D5/.5 B4/1 G4/1 | D5/1.5 B4/.5 G4/2 | A4/1 C#5/1 B4/1 D#4/1 | E4/3 r/1', 4)
    twang.line([(b, d, n - 12) for b, d, n in tune], 84, 0.95)
    harp = s.part(22, vol=58, pan=84, rev=75)         # harmonica, far away, only the long notes of the second half
    harp.line([(b, d, n) for b, d, n in tune if b >= 32 and d >= 1.5], 50, 1.0)
    br = s.part(40, drum=True, vol=74, rev=35)
    drums(br, 16, 4, lambda i: [(0, KICK, 38), (2, KICK, 30), (1, SNARE, 30), (3, SNARE, 34)] + [(k * 0.5, SHAKER, 36 if k % 2 == 0 else 24) for k in range(8)] + ([(3.5, TOM_L, 40)] if i % 4 == 3 else []))
    lift = [s.part(11, vol=78, pan=30, rev=55), s.part(0, drum=True, vol=70, rev=20)]
    rng = random.Random(13)
    for b, l, c in flat(bars, 4):
        vs = voice(c, 64, 4)
        for k in range(int(l * 2)):
            if rng.random() < 0.55: lift[0].add(b + k * 0.5, 0.4, vs[(k * 3 + int(b)) % 4], 44 + (8 if k % 2 == 0 else 0))
    drums(lift[1], 16, 4, lambda i: [(1, TAMB, 44), (3, TAMB, 48), (1.5, CABASA, 34), (3.5, CABASA, 34)])
    return s, lift

# ------------------------------------------------------------------ build
def build_loop(name):
    s, lift = SONGS[name]()
    os.makedirs(TMP, exist_ok=True)
    base = [p for p in s.parts if p not in lift]
    out = {}
    for stem, parts, rms, kb, mono in (("bed", base, -19, 80, False), ("lift", lift, -24, 48, True)):
        mid = os.path.join(TMP, f'{name}_{stem}.mid'); wav = os.path.join(TMP, f'{name}_{stem}.wav')
        s.midi(mid, only=parts)
        y = loop_cut(s, render(mid, wav))
        y = master(y, rms)
        sf.write(os.path.join(TMP, f'{name}_{stem}_loop.wav'), y.astype(np.float32), SR, subtype='FLOAT')
        mp3(marker_wrap(y), os.path.join(OUT, f'{name}_{stem}.mp3'), kb, mono)
    return {'secs': round(s.secs, 4), 'bpm': s.bpm}

def build_stinger(name, s, tail=1.5):
    mid = os.path.join(TMP, f'{name}.mid'); wav = os.path.join(TMP, f'{name}.wav')
    s.midi(mid, passes=1, hum=0.004)
    x = render(mid, wav)
    a = int(0.55 * SR); y = x[a:a + int((s.secs + tail) * SR)]
    fade = int(0.4 * SR); y[-fade:] *= np.linspace(1, 0, fade)[:, None]
    y = master(y, -17, even=False)
    mp3(y, os.path.join(OUT, f'{name}.mp3'), 96)
    return {'secs': round(len(y) / SR, 3)}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
    want = sys.argv[1:]
    manp = os.path.join(OUT, 'manifest.json')
    man = json.load(open(manp)) if os.path.exists(manp) else {}
    for n in SONGS:
        if want and n not in want: continue
        man[n] = build_loop(n); print(n, man[n])
    for n, f in (('win', stinger_win), ('lose', stinger_lose)):
        if want and n not in want: continue
        man[n] = build_stinger(n, f()); print(n, man[n])
    json.dump(man, open(manp, 'w'), indent=1)
