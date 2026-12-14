# Writes public/music/harmony.json: for each looping stop theme, its tempo and the notes (pitch classes 0-11, C = 0) sounding
# on every beat, strongest first. The game uses it to tune the glass hits to the chord that is playing (roadsfx.ts tune()).
# python3 tools/music/harmony.py      (needs mido, like make.py; it only builds the songs, it renders nothing)
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make import SONGS, OUT

out = {}
for name, fn in SONGS.items():
    s, lift = fn()
    w = [[0.0] * 12 for _ in range(int(s.beats))]
    for p in s.parts:
        if p.drum or p in lift:
            continue
        for b, d, n, v in p.notes:
            for k in range(int(b), min(int(s.beats), int(b + max(d, 0.01) - 1e-6) + 1)):
                ov = min(b + d, k + 1) - max(b, k)
                if ov > 0:
                    w[k][n % 12] += ov * v * (1.6 if n < 52 else 1.0)    # bass notes count more: they say what the chord is
    beats = []
    for row in w:
        top = sorted(range(12), key=lambda i: -row[i]); mx = row[top[0]] or 1
        beats.append([i for i in top if row[i] > mx * 0.3][:4])
    out[name] = {'bpm': s.bpm, 'bpb': s.bpb, 'beats': beats}
json.dump(out, open(os.path.join(OUT, 'harmony.json'), 'w'), separators=(',', ':'))
print({k: (v['bpm'], len(v['beats']), v['beats'][:4]) for k, v in out.items()})
