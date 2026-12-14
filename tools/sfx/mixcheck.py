# Measures the renders of tools/sfx/mixcheck.cjs: each sound's level in the game, old mix vs new mix (laptop) vs new (phone),
# full range and through a phone speaker band. python3 tools/sfx/mixcheck.py [name ...]
import json, sys, os
import numpy as np
from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from loud import measure  # noqa: E402

D = '/tmp/mixcheck'
lst = json.load(open(f'{D}/list.json'))
GAP, SR = 2.5, 44100
res = {}
for mode in ('old', 'new', 'phone'):
    x = np.fromfile(f'{D}/{mode}.f32', np.float32).astype(np.float64)
    for i, e in enumerate(lst):
        seg = resample_poly(x[int(i * GAP * SR):int((i + 1) * GAP * SR)], 160, 147)
        k, ph = measure(seg)
        res.setdefault(e.split(':')[0], {}).setdefault(mode, []).append((k, ph, (k + ph) / 2))
only = sys.argv[1:]
print(f"{'sound':15s} {'old':>12s} {'new':>12s} {'phone':>12s}   spread old->new   (blend dB, phone-band dB)")
for n in sorted(res, key=lambda n: -np.mean([v[2] for v in res[n]['new']])):
    if only and n not in only: continue
    r = res[n]
    f = lambda m: f"{np.mean([v[2] for v in r[m]]):6.1f}/{np.mean([v[1] for v in r[m]]):5.1f}"
    sp = lambda m: max(v[2] for v in r[m]) - min(v[2] for v in r[m])
    print(f"{n:15s} {f('old')} {f('new')} {f('phone')}   {sp('old'):4.1f} -> {sp('new'):4.1f}")
