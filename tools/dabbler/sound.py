# python3 tools/dabbler/sound.py : the Dabbler World sound logo pieces -> public/dabbler/snd/*.mp3
# pssht = a can of pop opened (the cork pop's snap + a fizz), tock = a letter tile landing on the wall, boing = the last letter
# landing crooked (the real cartoon boing, CC0, tools/sfx/raw), click = the remote, snore = Dad gone.
import numpy as np, soundfile as sf, subprocess, os, scipy.signal as ss
SR = 44100; R = os.path.dirname(__file__) + '/../sfx/raw/'; OUT = os.path.dirname(__file__) + '/../../public/dabbler/snd/'
os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(3)
def load(f):
    a = subprocess.run(['ffmpeg', '-v', 'error', '-i', R + f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(a, np.float32).copy()
def bp(x, lo, hi): b, a = ss.butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); return ss.lfilter(b, a, x)
def env(n, att, dec): t = np.arange(n) / SR; return np.minimum(1, t / att) * np.exp(-t / dec)
def out(name, x, peak=0.85):
    x = x / (np.abs(x).max() + 1e-9) * peak; fade = min(len(x), int(0.01 * SR)); x[-fade:] *= np.linspace(1, 0, fade)
    sf.write('/tmp/' + name + '.wav', x.astype(np.float32), SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/' + name + '.wav', '-codec:a', 'libmp3lame', '-b:a', '96k', OUT + name + '.mp3'])
# pssht: snap (cork pop, top cut) then a hiss that settles into fizz
pop = load('cork-pop__622150.mp3')[: int(0.12 * SR)]; pop = bp(pop, 1500, 9000) * env(len(pop), 0.001, 0.04)
n = int(0.75 * SR); hiss = bp(rng.standard_normal(n), 3000, 11000) * env(n, 0.004, 0.16) * 0.55
fz = int(0.9 * SR); fizz = bp(rng.standard_normal(fz) * (rng.random(fz) < 0.03), 2500, 9000) * np.exp(-np.arange(fz) / SR / 0.35) * 0.9
x = np.zeros(int(1.0 * SR)); x[:len(pop)] += pop * 1.2; x[int(0.01 * SR):int(0.01 * SR) + n] += hiss; x[int(0.05 * SR):int(0.05 * SR) + fz][:len(x) - int(0.05 * SR)] += fizz[:len(x) - int(0.05 * SR)]
out('pssht', x, 0.7)
# tock: a small wooden tile hitting a papered wall
n = int(0.12 * SR); t = np.arange(n) / SR
x = (np.sin(2 * np.pi * 520 * t) * 0.6 + np.sin(2 * np.pi * 1340 * t) * 0.25) * env(n, 0.0008, 0.028) + bp(rng.standard_normal(n), 800, 4000) * env(n, 0.0005, 0.006) * 0.5
out('tock', x, 0.6)
# boing: the real one
b = load('cartoon-boing__540790.mp3'); out('boing', b[: int(0.9 * SR)], 0.75)
# click: a remote button (short plastic tick)
n = int(0.05 * SR); x = bp(rng.standard_normal(n), 2000, 7000) * env(n, 0.0003, 0.004); x[int(0.018 * SR):] += bp(rng.standard_normal(n - int(0.018 * SR)), 1500, 5000) * env(n - int(0.018 * SR), 0.0003, 0.003) * 0.6
out('click', x, 0.55)
# snore: one slow breath in (a rattly buzz) and out
n = int(1.6 * SR); t = np.arange(n) / SR
buzz = ss.sawtooth(2 * np.pi * (38 + 6 * np.sin(2 * np.pi * 0.6 * t)) * t) * (0.6 + 0.4 * (rng.random(n) < 0.5))
inh = bp(buzz, 120, 900) * np.clip(np.sin(np.pi * t / 0.9), 0, None) * (t < 0.9)
exh = bp(rng.standard_normal(n), 300, 1500) * np.clip(np.sin(np.pi * (t - 0.95) / 0.6), 0, None) * (t > 0.95) * 0.35
out('snore', inh + exh, 0.5)
print('ok', sorted(os.listdir(OUT)))
