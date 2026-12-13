# Small DSP kit for the Road Trip foley (tools/sfx/make.py). numpy + scipy only.
# Everything is mono float at SR. Sounds are built from physical-ish parts:
#   bubbles (Minnaert model, the way liquid sounds are modelled: a sine whose pitch rises as it decays),
#   resonant noise grains (wet crackle, squelch), voiced "blort" pulses through formants (air forced through goo),
#   modal hits (glass, metal, plastic), filtered noise sweeps (air, rubber, tyres).
import numpy as np
import scipy.signal as ss

SR = 44100
R = np.random.default_rng(1)


def seed(n):
    global R
    R = np.random.default_rng(n)


def rnd(a, b):
    return a + (b - a) * R.random()


def buf(d):
    return np.zeros(int(round(round(d * SR))) + 1)


def add(dst, src, at, g=1.0):
    i = int(round(round(at * SR)))
    if i >= len(dst):
        return dst
    n = min(len(src), len(dst) - i)
    dst[i:i + n] += src[:n] * g
    return dst


def t_(d):
    return np.arange(int(round(round(d * SR)))) / SR


def noise(d):
    return R.standard_normal(int(round(round(d * SR))))


def pink(d):
    n = int(round(round(d * SR)))
    w = R.standard_normal(n)
    b, a = [0.049922035, -0.095993537, 0.050612699, -0.004408786], [1, -2.494956002, 2.017265875, -0.522189400]
    return ss.lfilter(b, a, w) * 3.5


def env_ad(n, att, dec, curve=4.0):
    """attack (s) then exponential-ish decay to the end (n samples)"""
    t = np.arange(n) / SR
    a = np.clip(t / max(att, 1e-4), 0, 1)
    d = np.exp(-np.maximum(t - att, 0) / max(dec, 1e-4))
    return a * a * (3 - 2 * a) * d


def env_pts(n, pts):
    """piecewise linear envelope through (time, value) points"""
    t = np.arange(n) / SR
    xs, ys = zip(*pts)
    return np.interp(t, xs, ys)


def bpf(x, f, q=1.0, order=2):
    f = np.clip(f, 30, SR * 0.45)
    bw = f / q
    lo, hi = max(20, f - bw / 2), min(SR * 0.49, f + bw / 2)
    sos = ss.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos')
    return ss.sosfilt(sos, x)


def lpf(x, f, order=2):
    sos = ss.butter(order, min(f, SR * 0.45), 'lowpass', fs=SR, output='sos')
    return ss.sosfilt(sos, x)


def hpf(x, f, order=2):
    sos = ss.butter(order, f, 'highpass', fs=SR, output='sos')
    return ss.sosfilt(sos, x)


def peak(x, f, q):
    b, a = ss.iirpeak(min(f, SR * 0.45), q, fs=SR)
    return ss.lfilter(b, a, x)


def tv_svf(x, fc, q, mode='bp'):
    """time-varying state variable filter (TPT form); fc is an array (Hz) as long as x, or a number"""
    n = len(x)
    fc = np.broadcast_to(np.asarray(fc, float), (n,))
    q = np.broadcast_to(np.asarray(q, float), (n,))
    g = np.tan(np.pi * np.clip(fc, 20, SR * 0.45) / SR)
    k = 1.0 / q
    a1 = 1 / (1 + g * (g + k))
    a2 = g * a1
    a3 = g * a2
    ic1 = ic2 = 0.0
    y = np.empty(n)
    # plain loop: fast enough for the short sounds here
    for i in range(n):
        v3 = x[i] - ic2
        v1 = a1[i] * ic1 + a2[i] * v3
        v2 = ic2 + a2[i] * ic1 + a3[i] * v3
        ic1 = 2 * v1 - ic1
        ic2 = 2 * v2 - ic2
        y[i] = v1 if mode == 'bp' else v2 if mode == 'lp' else x[i] - k[i] * v1 - v2
    return y


def sweep(n, f0, f1, curve='exp'):
    u = np.linspace(0, 1, n)
    return f0 * (f1 / f0) ** u if curve == 'exp' else f0 + (f1 - f0) * u


def osc(freq, kind='sine', ph0=0.0):
    ph = 2 * np.pi * np.cumsum(freq) / SR + ph0
    if kind == 'sine':
        return np.sin(ph)
    if kind == 'saw':
        return 2 * ((ph / (2 * np.pi)) % 1) - 1
    if kind == 'tri':
        return 2 * np.abs(2 * ((ph / (2 * np.pi)) % 1) - 1) - 1
    if kind == 'sq':
        return np.sign(np.sin(ph))
    raise ValueError(kind)


# ---------------------------------------------------------------- liquid
def bubble(f0, amp=1.0, rise=1.0, dmul=1.0):
    """one bubble (Minnaert): pitch rises as it rings down. f0 Hz"""
    d = (0.043 * f0 + 0.0014 * f0 ** 1.5) * dmul
    dur = min(0.4, 6.0 / d)
    t = t_(dur)
    sig = 0.1 * d * rise
    f = f0 * (1 + sig * t)
    e = np.exp(-d * t) * np.clip(t / 0.0012, 0, 1)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * e * amp


def bubbles(d, rate, fmin, fmax, amp=1.0, dens=None, rise=1.0, dmul=1.0):
    """a stream of bubbles: rate per second, density curve dens(u) 0..1"""
    out = buf(d + 0.4)
    t = 0.0
    while t < d:
        u = t / d
        k = dens(u) if dens else 1.0
        if R.random() < k:
            f = np.exp(rnd(np.log(fmin), np.log(fmax)))
            a = amp * rnd(0.3, 1.0) * (400 / f) ** 0.35
            add(out, bubble(f, a, rise * rnd(0.6, 1.6), dmul), t)
        t += R.exponential(1 / rate)
    return out


def grains(d, rate, fc0, fc1, q=4.0, amp=1.0, glen=(0.003, 0.014), dens=None):
    """wet crackle: short noise grains through a resonant band that glides fc0 -> fc1"""
    out = buf(d + 0.05)
    t = 0.0
    while t < d:
        u = t / d
        k = dens(u) if dens else 1.0
        if R.random() < k:
            gl = rnd(*glen)
            g = noise(gl); g = g * np.hanning(len(g))
            fc = fc0 * (fc1 / fc0) ** u * rnd(0.75, 1.3)
            g = bpf(g, fc, q * rnd(0.7, 1.3))
            add(out, g / (np.abs(g).max() + 1e-9) * amp * rnd(0.35, 1.0), t)
        t += R.exponential(1 / rate)
    return out


def blort(d, f0, f1, F1=(650, 330), F2=(1500, 800), jit=0.09, amp=1.0, env=None, breath=0.25, F3=None):
    """air pushed through goo: a rough pulse train (period jitter) through gliding formants. The juicy 'schl-OOP' body."""
    n = int(round(round(d * SR)))
    src = np.zeros(n)
    t = 0.0
    while t < d:
        u = t / d
        f = f0 * (f1 / f0) ** u
        i = int(round(t * SR))
        if i < n:
            src[i] += rnd(0.5, 1.0)
        t += (1 / f) * (1 + rnd(-jit, jit))
    # glottal-ish pulse shape: soften the clicks
    src = lpf(src, 2400, 1)
    src += noise(d) * breath * 0.08
    u = np.linspace(0, 1, n)
    f1c = F1[0] * (F1[1] / F1[0]) ** u
    f2c = F2[0] * (F2[1] / F2[0]) ** u
    y = tv_svf(src, f1c, 5.0) * 1.0 + tv_svf(src, f2c, 7.0) * 0.55
    if F3:
        y += tv_svf(src, F3, 9.0) * 0.25
    y = lpf(y, 2800, 2)
    e = env(u) if env else np.sin(np.pi * u) ** 0.6
    y *= e
    return y / (np.abs(y).max() + 1e-9) * amp


# ---------------------------------------------------------------- solids
def modal(freqs, decays, amps, d, strike=0.0015, jit=0.0):
    """struck object: sum of damped sines. decays in seconds (time to -60 dB)"""
    t = t_(d)
    y = np.zeros(len(t))
    for f, dc, a in zip(freqs, decays, amps):
        f = f * (1 + rnd(-jit, jit))
        y += a * np.sin(2 * np.pi * f * t + rnd(0, 6.28)) * np.exp(-6.9 * t / dc)
    y *= np.clip(t / strike, 0, 1)
    return y


def thump(f0, f1, d, amp=1.0, click=0.3):
    """low body thump (a sine that drops) with a little click on top"""
    n = int(round(round(d * SR)))
    y = osc(sweep(n, f0, f1), 'sine') * env_ad(n, 0.002, d / 4)
    c = hpf(noise(0.006), 1500); c = c * np.hanning(len(c)) * click
    y[:len(c)] += c
    return y * amp


def air(d, f0, f1, q=1.2, amp=1.0, env=None):
    n = int(round(round(d * SR)))
    u = np.linspace(0, 1, n)
    y = tv_svf(noise(d), sweep(n, f0, f1), q)
    e = env(u) if env else np.sin(np.pi * u) ** 1.5
    return y * e * amp / (np.abs(y * e).max() + 1e-9)


def squeak(d, f0, f1, jit=0.03, amp=1.0, env=None, bright=1.0, chatter=0.0):
    """rubber stick-slip: a jittery pulse train, bright formants (wet rubber on glass)"""
    n = int(round(round(d * SR)))
    f = sweep(n, f0, f1) * (1 + 0.04 * np.sin(2 * np.pi * rnd(5, 9) * np.arange(n) / SR))
    ph = np.cumsum(f * (1 + R.standard_normal(n) * jit)) / SR
    saw = 2 * (ph % 1) - 1
    y = bpf(saw, 1800 * bright, 1.2) + bpf(saw, 3600 * bright, 2.0) * 0.6 + lpf(saw, 900) * 0.4
    y = lpf(y, 6500, 2)
    if chatter:
        y *= 1 - chatter * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * rnd(28, 40) * np.arange(n) / SR)))
    u = np.linspace(0, 1, n)
    e = env(u) if env else np.minimum(1, u * 12) * (1 - u) ** 0.7
    y *= e
    return y / (np.abs(y).max() + 1e-9) * amp


def room(x, wet=0.12, size=0.09, damp=3500):
    """a small, dull space (the car's glass is outdoors, so just a hint of body)"""
    ir = noise(size) * np.exp(-np.arange(int(round(size * SR))) / (size * SR / 5))
    ir = lpf(ir, damp)
    ir /= np.sqrt((ir ** 2).sum()) + 1e-9
    w = ss.fftconvolve(x, ir)[:len(x)]
    return x + w * wet * 4


def soft_clip(x, drive=1.0):
    return np.tanh(x * drive) / np.tanh(drive)


def finish(x, peak_db=-1.0, fade=0.01, hp=35):
    x = hpf(x, hp, 2)
    # trim trailing silence
    a = np.abs(x)
    thr = a.max() * 10 ** (-58 / 20)
    idx = np.where(a > thr)[0]
    if len(idx):
        x = x[:min(len(x), idx[-1] + int(round(0.02 * SR)))]
    n = int(round(fade * SR))
    if len(x) > n:
        x[-n:] *= np.linspace(1, 0, n)
    pk = np.abs(x).max() + 1e-9
    return x / pk * 10 ** (peak_db / 20)
